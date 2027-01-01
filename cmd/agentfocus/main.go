// Command agentfocus assembles the full pipeline:
//
//	watcher (Codex App Server) -> core (state machine) -> dispatcher (actuators)
//
// plus a system tray for pause/resume/config/quit and an approval popup. The
// systray event loop owns the main goroutine; the watcher->core->dispatcher
// pump runs in a background goroutine. Ctrl-C and the tray "退出" item both
// funnel through one context cancel for an orderly shutdown.
package main

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/bridge"
	"agentfocus/internal/deck"
	"agentfocus/internal/desktop"
	rev "agentfocus/internal/review"
	"agentfocus/internal/updater"
	"context"
	"fmt"
	"log"
	"net"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/getlantern/systray"

	"agentfocus/internal/actuator"
	"agentfocus/internal/config"
	"agentfocus/internal/core"
	"agentfocus/internal/event"
	"agentfocus/internal/locale"
	"agentfocus/internal/ui"
	"agentfocus/internal/watcher"
)

type reviewGate struct {
	ui      *ui.Manager
	board   *center
	enabled func() bool
}

func (g reviewGate) Review(ctx context.Context, q rev.Request) rev.Result {
	skip := rev.Result{Decision: "skip"}
	if !q.Valid() || !g.enabled() {
		return skip
	}
	allowed := func() bool {
		p := desktop.Read()
		rule := p.Rules[q.Agent]
		if rule.Quiet || q.Transport == "acp" && !rule.ReviewACP || q.Mode == "veto" && !rule.ReviewVeto || q.Transport != "acp" && q.Mode == "decide" && rule.NoReview {
			return false
		}
		return g.enabled() && !p.DoNotDisturb && (p.AllowFullscreen || g.board.browser.IsDeck() || !actuator.Busy())
	}
	if !allowed() {
		return skip
	}
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	go func() {
		ticker := time.NewTicker(250 * time.Millisecond)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if !allowed() {
					cancel()
					return
				}
			}
		}
	}()
	name := agents.Name(q.Agent)
	pos := g.board.note(name, q.Session, 1)
	defer g.board.note(name, q.Session, -1)
	deadline, _ := ctx.Deadline()
	result := g.ui.RequestApproval(ui.ApprovalRequest{Expires: deadline.UnixMilli(), Position: pos, Workspace: q.Workspace, Transport: q.Transport, Agent: name, Mode: q.Mode, Tool: q.Tool, Command: q.Detail, Context: ctx})
	if ctx.Err() != nil || !allowed() {
		return skip
	}
	return q.Decide(string(result))
}

func main() {
	if len(os.Args) == 2 {
		switch os.Args[1] {
		case "-tasks":
			taskChild()
			return
		case "-review-window":
			reviewChild()
			return
		}
	}
	if len(os.Args) == 3 && os.Args[1] == "-demo" {
		id := os.Args[2]
		if id != "" && agents.Name(id) != "" {
			job := fmt.Sprintf("demo-%d", time.Now().UnixNano())
			if sendSignal(id, "start", job) {
				time.Sleep(10 * time.Second)
				sendSignal(id, "stop", job)
			}
		}
		return
	}
	if len(os.Args) > 1 && (os.Args[1] == "-acp" || os.Args[1] == "-run") {
		var ask rev.Ask
		if os.Args[1] == "-acp" && len(os.Args) > 2 && agents.HasACP(os.Args[2]) && desktop.Read().Rules[os.Args[2]].ReviewACP {
			ask = askLocal
		}
		os.Exit(bridge.Run(os.Args[1] == "-acp", os.Args[2:], sendSignal, ask))
	}
	if len(os.Args) > 1 && os.Args[1] == "-hook" {
		forward(os.Args[2:])
		return
	}
	exe, err := os.Executable()
	if err != nil {
		return
	}
	arg := ""
	if len(os.Args) > 1 {
		arg = os.Args[1]
	}
	switch arg {
	case "-uninstall":
		desktop.Uninstall(exe)
		return
	case "-deck":
		desktop.Game()
		return
	case "-settings":
		desktop.Panel(false)
		return
	case "-setup":
		desktop.Panel(true)
		return
	case "-apply":
		_ = updater.Install(desktop.Base())
		return
	}
	if strings.Contains(strings.ToLower(filepath.Base(exe)), "setup") {
		desktop.Panel(true)
		return
	}
	unlock, err := desktop.Lock("instance")
	if err != nil {
		desktop.Alert("AgentFocus is already running. Open Settings from the tray.")
		return
	}
	defer unlock()
	installed := strings.EqualFold(exe, filepath.Join(desktop.Base(), "AgentFocus.exe"))
	if installed && arg == "" && updater.Launch(exe) {
		return
	}
	if installed && (arg == "-rollback" || arg == "-verify-start") {
		go func() {
			for i := 0; i < 25; i++ {
				time.Sleep(2 * time.Second)
				if _, err := os.Stat(exe + ".next.exe.pending"); !os.IsNotExist(err) {
					return
				}
				if err := os.Remove(exe + ".next.exe"); err == nil || os.IsNotExist(err) {
					return
				}
			}
		}()
	}
	log.SetFlags(log.LstdFlags | log.Lmicroseconds)

	cfg, cfgPath, err := config.LoadOrCreate()
	if err != nil {
		log.Printf("[main] config load failed, using defaults: %v", err)
		desktop.Alert("Invalid configuration. Repair config.json before restarting.")
		return
	}
	log.Printf("[main] config loaded from %s (hookPort=%d, relax=%v, popup=%v)",
		cfgPath, cfg.HookServerPort, cfg.RelaxEnabled, cfg.PopupEnabled)

	// --- assemble the pipeline ------------------------------------------------

	// UI manager: a dedicated goroutine (locked to one OS thread) that runs all
	// Win32 UI — the approval dialog and the countdown toast — one at a time.
	locale.Load(cfgPath)
	ln, err := reserve(cfg.HookServerPort)
	if err != nil {
		desktop.Alert("Cannot bind local hook server")
		return
	}
	defer ln.Close()
	actual := ln.Addr().(*net.TCPAddr).Port
	uiMgr := ui.NewManager()
	uiMgr.Dialog = runReview
	uiStop := make(chan struct{})
	go func() {
		runtime.LockOSThread()
		uiMgr.Run(uiStop)
	}()

	// Events arrive from Codex hooks POSTed to our local HTTP server:
	//   /hook     -> UserPromptSubmit, Stop (fire-and-forget, drive the engine)
	//   /approval -> PermissionRequest (synchronous; uiMgr shows Allow/Deny/Skip)
	prefs := desktop.Read()
	cfg.RelaxEnabled = prefs.Open
	engine := core.New(cfg)
	var limit atomic.Int32
	board := &center{engine: engine, windows: map[uint64]actuator.Target{}, waiting: map[[2]string]int{}, port: actual, preferred: cfg.HookServerPort}
	src := watcher.NewReservedSource(ln, reviewGate{uiMgr, board, func() bool { _, _, active := engine.Status(); return active && popupEnabled() }}, deck.Live(func() core.Activity {
		a := engine.Activity()
		a.Limit = int(limit.Load())
		return a
	}), board)
	cards := actuator.NewDeck(fmt.Sprintf("http://127.0.0.1:%d/deck/", actual))
	cards.Native = prefs.Native
	browser := cards
	if !cfg.DeckEnabled {
		browser = actuator.NewBrowser(cfg.RelaxURLs)
	}

	// RestoreIDE is handled by the countdown actuator (shows the toast, then
	// brings the IDE forward). It registers under "ide", so it replaces the bare
	// IDE actuator in the dispatcher; the bare actuator is passed in for the
	// actual foreground restore.
	ide := actuator.NewIDE()
	ide.Title = cfg.IDETitle
	browser.Origin = ide
	board.browser = browser
	dispatcher := actuator.NewDispatcher(
		browser,
		ui.NewCountdownActuator(uiMgr, board, prefs.Delay),
	)

	// --- shared lifecycle -----------------------------------------------------

	ctx, cancel := context.WithCancel(context.Background())

	// shutdownOnce guarantees the orderly teardown runs exactly once whether it
	// is triggered by Ctrl-C, SIGTERM, or the tray "退出" item.
	var shutdownOnce sync.Once
	shutdown := func() {
		shutdownOnce.Do(func() {
			log.Printf("[main] shutting down")
			cancel()      // stop the event pump and signal goroutines
			close(uiStop) // stop the UI goroutine
			board.finish(cfgPath)
			src.Stop() // stop the hook HTTP server, close Events()
		})
	}

	// Hard-exit safety net: if an orderly shutdown ever wedges, force the
	// process to exit so the tray "退出" item can never hang.
	forceExit := func() {
		go func() {
			time.Sleep(4 * time.Second)
			log.Printf("[main] shutdown timed out; forcing exit")
			os.Exit(0)
		}()
	}

	// OS signals -> shutdown, then quit the tray so the main goroutine returns.
	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	go func() {
		select {
		case <-sigCh:
			log.Printf("[main] signal received")
			forceExit()
			shutdown()
			systray.Quit()
		case <-ctx.Done():
		}
	}()

	// Start the watcher and the event pump in the background.
	if err := src.(interface{ StartChecked(context.Context) error }).StartChecked(ctx); err != nil {
		desktop.Alert("AgentFocus could not start. Check the hook port and configuration permissions.")
		cancel()
		close(uiStop)
		return
	}
	if err := board.begin(cfgPath); err != nil {
		shutdown()
		desktop.Alert("Cannot publish local hook port")
		return
	}
	defer shutdown()
	if installed && arg == "-verify-start" {
		if e := desktop.WriteRuntime(exe+".ready", []byte("ready")); e != nil {
			shutdown()
			return
		}
	}
	if installed && prefs.AutoUpdate && arg == "" {
		go func() { _, _ = updater.Check(ctx, exe, desktop.Version) }()
	}
	go pump(ctx, src, engine, dispatcher, &limit, board)

	// --- system tray (blocks the main goroutine) ------------------------------

	tray := &ui.TrayController{
		Settings: func() {
			cmd := exec.Command(exe, "-settings")
			if cmd.Start() == nil {
				go func() {
					_ = cmd.Wait()
					if raw, e := os.ReadFile(filepath.Join(filepath.Dir(cfgPath), "language.txt")); e == nil {
						_ = locale.Set(strings.TrimSpace(string(raw)))
					}
				}()
			}
		},
		Tasks:      func() { board.launch(ctx, exe) },
		OpenDeck:   func() { _ = cards.Do(event.Action{Kind: event.OpenRelax}) },
		SetEnabled: engine.SetEnabled,
		ConfigPath: cfgPath,
		Quit: func() {
			forceExit() // arm the hard-exit safety net first
			shutdown()  // then attempt orderly teardown
		},
	}
	log.Printf("[main] starting system tray")
	tray.Run() // returns after systray.Quit()

	log.Printf("[main] bye")
}

// pump moves events from the source through the engine into the dispatcher
// until the context is cancelled or the events channel closes.
func pump(ctx context.Context, src watcher.Source, engine core.Engine, act actuator.Actuator, limit *atomic.Int32, board *center) {
	events := src.Events()
	tick := time.NewTicker(5 * time.Second)
	defer tick.Stop()
	prefs := desktop.Read()
	var pending event.Action
	var openAt <-chan time.Time
	var skipReturn bool
	var source actuator.Target
	reset := filepath.Join(filepath.Dir(desktop.Path()), "reset.request")
	for {
		select {
		case <-ctx.Done():
			return
		case <-openAt:
			openAt = nil
			select {
			case <-pending.Cancel:
				continue
			default:
			}
			if source.Current() && board.canOpen() {
				_ = act.Do(pending)
				skipReturn = false
			}
		case now := <-tick.C:
			if path, err := config.Path(); err == nil {
				locale.Load(path)
			}
			prefs = desktop.Read()
			if cfg, _, err := config.LoadOrCreate(); err == nil {
				engine.Configure(prefs.Open, cfg.PopupEnabled)
			}
			if os.Remove(reset) == nil {
				engine.Expire(now.Add(365*24*time.Hour), time.Second)
			}
			engine.Expire(now, time.Duration(prefs.Timeout)*time.Minute)
		case e, ok := <-events:
			if !ok {
				return
			}
			log.Printf("[main] event kind=%s agent=%s", e.Kind, e.Agent)

			if e.Kind == event.SessionStarted {
				if engine.Activity().Count == 0 {
					prefs = desktop.Read()
					if cfg, _, err := config.LoadOrCreate(); err == nil {
						engine.Configure(prefs.Open, cfg.PopupEnabled)
					}
					rule := prefs.Rule(e.Agent)
					limit.Store(int32(rule.Limit))
					skipReturn = rule.Quiet
				}
			}
			actions := engine.Process(e)
			if e.Kind == event.SessionStarted || e.Kind == event.TaskCompleted || e.Kind == event.SessionEnded {
				board.observe(e)
			}
			for _, a := range actions {
				rule := prefs.Rule(e.Agent)
				if a.Kind == event.OpenRelax {
					openAt = nil
					skipReturn = true
					source = actuator.CurrentTarget()
					if !board.canOpen() || rule.Quiet {
						continue
					}
					if rule.Delay == 0 && !prefs.InstantDeck {
						rule.Delay = 5
					}
					skipReturn = false
					if rule.Delay > 0 {
						pending = a
						skipReturn = true
						openAt = time.After(time.Duration(rule.Delay) * time.Second)
						continue
					}
				}
				if a.Kind == event.RestoreIDE {
					openAt = nil
					if !prefs.Return || rule.Stay || skipReturn || !browserActive(board) {
						continue
					}
				}
				_ = act.Do(a)
			}
		}
	}
}
