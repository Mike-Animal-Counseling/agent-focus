package actuator

import (
	"errors"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"time"

	"agentfocus/internal/event"
)

// raiseRelaxWindow brings the relax Chrome window (owned by pid) to the
// foreground. The window may take a moment to appear after launch, so it retries
// briefly. Safe to call in a goroutine.
func raiseRelaxWindow(pid uint32, cancel <-chan struct{}) {
	for i := 0; i < 20; i++ { // up to ~4s
		select {
		case <-cancel:
			return
		default:
		}
		if err := raiseWindowByPID(pid, "browser"); err == nil {
			return
		}
		time.Sleep(200 * time.Millisecond)
	}
	logf("[actuator:browser] could not raise relax window pid=%d (gave up)", pid)
}

// BrowserActuator opens "relax" URLs in a dedicated Chrome instance and reuses
// it across prompts. It handles OpenRelax. (CloseRelax is no longer emitted by
// the engine — the browser is intentionally left open so the user keeps their
// pages; it is still handled here as a no-op-ish safety.)
//
// Reuse logic: the relax pages open in an isolated Chrome profile
// (--user-data-dir), which (unlike the user's normal Chrome) yields a real,
// long-lived process we can track. On OpenRelax we check whether that process
// is still alive:
//   - alive  -> the user hasn't closed it; do nothing (reuse existing pages)
//   - gone   -> the user closed it; launch a fresh relax window
type BrowserActuator struct {
	deck       bool
	Native     bool
	Origin     *IDEActuator
	urls       []string
	chromePath string // "" if Chrome not found (falls back to `cmd /c start`)
	profileDir string

	mu        sync.Mutex
	relaxProc *os.Process // current relax Chrome process (nil if none)
	relaxDead bool        // set true by the Wait goroutine when it exits
}

// NewDeck uses a dedicated window with no tabs or address bar.
func NewDeck(url string) *BrowserActuator {
	b := NewBrowser([]string{url})
	b.deck = true
	b.profileDir = filepath.Join(os.Getenv("LOCALAPPDATA"), "AgentFocus", "deck-profile")
	return b
}

// NewBrowser returns a BrowserActuator that opens the given URLs on OpenRelax.
func NewBrowser(urls []string) *BrowserActuator {
	return &BrowserActuator{
		urls:       urls,
		chromePath: findChrome(),
		profileDir: filepath.Join(os.Getenv("LOCALAPPDATA"), "AgentFocus", "relax-profile"),
	}
}

// findChrome returns the path to chrome.exe, or "" if not found.
func findChrome() string {
	candidates := []string{
		filepath.Join(os.Getenv("ProgramFiles"), `Google\Chrome\Application\chrome.exe`),
		filepath.Join(os.Getenv("ProgramFiles(x86)"), `Google\Chrome\Application\chrome.exe`),
		filepath.Join(os.Getenv("LOCALAPPDATA"), `Google\Chrome\Application\chrome.exe`),
	}
	for _, c := range candidates {
		if c != "" {
			if _, err := os.Stat(c); err == nil {
				return c
			}
		}
	}
	return ""
}

// Name identifies this actuator for dispatch and logging.
func (b *BrowserActuator) Name() string { return "browser" }

// Do carries out OpenRelax / CloseRelax. Unsupported actions are ignored.
func (b *BrowserActuator) Do(a event.Action) error {
	switch a.Kind {
	case event.OpenRelax:
		return b.openRelax(a.Cancel)
	case event.CloseRelax:
		return b.closeRelax()
	default:
		logf("[actuator:browser] ignoring unsupported action=%s", a.Kind)
		return nil
	}
}

func (b *BrowserActuator) openRelax(cancel <-chan struct{}) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	for _, raw := range b.urls {
		parsed, err := url.Parse(raw)
		if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" || parsed.User != nil {
			return errors.New("relax URLs must use HTTP(S)")
		}
	}

	// Only hook-triggered opens carry a lifetime. Manual tray opens should
	// never replace the window we intend to return to.
	if b.Origin != nil && cancel != nil {
		var skip uint32
		if b.relaxProc != nil && !b.relaxDead {
			skip = uint32(b.relaxProc.Pid)
		}
		b.Origin.capture(skip)
	}
	// Reuse: if the relax window is still open, just bring it to the foreground.
	if b.relaxProc != nil && !b.relaxDead {
		pid := uint32(b.relaxProc.Pid)
		logf("[actuator:browser] relax window still open (pid=%d); reusing + raising", pid)
		go raiseRelaxWindow(pid, cancel)
		return nil
	}

	// No Chrome found: fall back to opening URLs via the default browser
	// (cannot track reuse in this mode, but still opens the pages).
	if b.chromePath == "" && !b.Native {
		return b.openViaDefault()
	}

	// Launch a dedicated relax Chrome window with all URLs, maximized.
	args := []string{"--user-data-dir=" + b.profileDir, "--no-first-run", "--no-default-browser-check", "--start-maximized"}
	if b.deck {
		args = append(args, "--app="+b.urls[0])
	} else {
		args = append(args, "--new-window")
		args = append(args, b.urls...)
	}
	cmd := exec.Command(b.chromePath, args...)
	if b.Native && b.deck {
		exe, err := os.Executable()
		if err != nil {
			return err
		}
		cmd = exec.Command(exe, "-deck")
	}
	// Chrome is the UI itself. SW_HIDE leaves a running but invisible window.
	if err := cmd.Start(); err != nil {
		logf("[actuator:browser] failed to launch relax Chrome: %v", err)
		return err
	}

	b.relaxProc = cmd.Process
	b.relaxDead = false
	logf("[actuator:browser] opened relax window (pid=%d, %d urls)", cmd.Process.Pid, len(b.urls))

	// Bring the newly opened window to the foreground once it appears.
	go raiseRelaxWindow(uint32(cmd.Process.Pid), cancel)

	// Watch for the process exiting (user closed the window) so the next
	// OpenRelax knows to launch a fresh one.
	proc := cmd.Process
	go func() {
		_, _ = cmd.Process.Wait()
		b.mu.Lock()
		if b.relaxProc == proc {
			b.relaxDead = true
			logf("[actuator:browser] relax window closed (pid=%d); will reopen next time", proc.Pid)
		}
		b.mu.Unlock()
	}()
	return nil
}

// openViaDefault opens each URL with the OS default browser via `cmd /c start`.
// Used only when chrome.exe is not found; reuse tracking is unavailable here.
func (b *BrowserActuator) openViaDefault() error {
	for _, raw := range b.urls {
		if err := openDefaultBrowser(raw); err != nil {
			return err
		}
	}
	return nil
}

// closeRelax closes the dedicated relax window if we launched one. The engine no
// longer emits CloseRelax, but we keep this functional for completeness.
func (b *BrowserActuator) closeRelax() error {
	b.mu.Lock()
	defer b.mu.Unlock()

	if b.relaxProc != nil && !b.relaxDead {
		if err := b.relaxProc.Kill(); err != nil {
			logf("[actuator:browser] could not close relax window pid=%d: %v", b.relaxProc.Pid, err)
		} else {
			logf("[actuator:browser] closed relax window pid=%d", b.relaxProc.Pid)
		}
	}
	b.relaxProc = nil
	b.relaxDead = false
	return nil
}
