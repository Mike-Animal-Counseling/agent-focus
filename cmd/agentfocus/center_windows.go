package main

import (
	"agentfocus/internal/actuator"
	"agentfocus/internal/agents"

	"agentfocus/internal/config"
	"agentfocus/internal/core"
	"agentfocus/internal/desktop"
	"agentfocus/internal/event"
	"agentfocus/internal/ui"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"sync"
	"time"
)

type center struct {
	mu              sync.Mutex
	engine          core.Engine
	browser         *actuator.BrowserActuator
	windows         map[uint64]actuator.Target
	waiting         map[[2]string]int
	port, preferred int
	recovered       bool
	origin          actuator.Target
	started         bool
	sessions        map[[2]string]uint64
}
type row struct {
	core.Task
	Brand     string
	CanReturn bool
	Waiting   bool
}
type snapshot struct {
	Rows                             []row
	Pending, Active, Port, Preferred int
	Enabled, Recovered, Quiet        bool
}

func (c *center) note(agent, session string, change int) int {
	c.mu.Lock()
	defer c.mu.Unlock()
	key := [2]string{agent, session}
	c.waiting[key] += change
	if c.waiting[key] <= 0 {
		delete(c.waiting, key)
	}
	n := 0
	for _, v := range c.waiting {
		n += v
	}
	return n
}
func (c *center) observe(e event.Event) {

	target := actuator.WorkTarget()
	tasks := c.engine.Tasks()
	c.mu.Lock()
	defer c.mu.Unlock()
	active := map[uint64]bool{}
	for _, v := range tasks {
		active[v.ID] = true
		if e.Kind != event.SessionStarted && v.State != "running" && v.Agent == e.Agent && v.ID == c.sessions[[2]string{e.Agent, e.ThreadID}] {
			p := desktop.Read()
			if p.ReturnLast || p.Rule(e.Agent).Priority {
				c.origin = c.windows[v.ID]
			}
			if c.engine.Activity().Count > 0 && !p.Rule(e.Agent).Quiet && p.Rule(e.Agent).Priority && !p.Rule(e.Agent).Stay && p.Return && !p.DoNotDisturb && c.browser.IsDeck() {
				c.windows[v.ID].Return()
			}
		}
		if e.Kind != event.SessionStarted {
			continue
		}
		if v.State == "running" && v.Session == e.ThreadID && v.Agent == e.Agent {
			if c.sessions == nil {
				c.sessions = map[[2]string]uint64{}
			}
			c.sessions[[2]string{e.Agent, e.ThreadID}] = v.ID
			if _, known := c.windows[v.ID]; known {
				continue
			}
			if !target.Valid() {
				if c.engine.Activity().Count == 1 {
					c.origin = actuator.Target{}
				}
				continue
			}
			if _, ok := c.windows[v.ID]; !ok {
				c.windows[v.ID] = target
				if c.engine.Activity().Count == 1 || !c.origin.Valid() {
					c.origin = target
				}
			}
		}
	}
	for k, id := range c.sessions {
		if !active[id] || k == [2]string{e.Agent, e.ThreadID} && e.Kind != event.SessionStarted {
			delete(c.sessions, k)
		}
	}
	for k := range c.windows {
		if !active[k] {
			delete(c.windows, k)
		}
	}
}
func (c *center) capture() snapshot {
	a := c.engine.Activity()
	tasks := c.engine.Tasks()
	p := desktop.Read()
	c.mu.Lock()
	defer c.mu.Unlock()
	s := snapshot{Rows: []row{}, Active: a.Count, Port: c.port, Preferred: c.preferred, Enabled: a.Enabled, Recovered: c.recovered, Quiet: p.DoNotDisturb}
	for _, n := range c.waiting {
		s.Pending += n
	}
	for name, stat := range a.Agents {
		counts := 0
		for k, n := range c.waiting {
			if k[0] == name {
				counts += n
			}
		}
		if stat.Waiting > counts {
			s.Pending += stat.Waiting - counts
		}
	}
	for _, t := range tasks {
		stat := a.Agents[t.Agent]
		wait := (c.waiting[[2]string{t.Agent, t.Session}] > 0 || stat.Active == 1 && stat.Waiting > 0) && t.State == "running"
		s.Rows = append(s.Rows, row{t, agents.ID(t.Agent), c.windows[t.ID].Valid(), wait})
	}
	return s
}
func (c *center) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Action string
		ID     uint64
	}
	if r.Method != "POST" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input) != nil {
		http.Error(w, "invalid", 400)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	switch input.Action {
	case "state":
		_ = json.NewEncoder(w).Encode(c.capture())
	case "focus":
		c.mu.Lock()
		t := c.windows[input.ID]
		c.mu.Unlock()
		_ = json.NewEncoder(w).Encode(t.Return())

	default:
		http.Error(w, "unknown", 400)
	}
}
func centerCall(action string, id uint64) any {
	res := post("tasks", map[string]any{"Action": action, "ID": id}, 1500*time.Millisecond)
	if res == nil {
		return nil
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil
	}
	var v any
	if json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&v) != nil {
		return nil
	}
	return v
}
func reserve(port int) (net.Listener, error) {
	if port < 1 || port > 65535 {
		return nil, fmt.Errorf("invalid hook port")
	}
	ln, err := net.Listen("tcp4", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		return net.Listen("tcp4", "127.0.0.1:0")
	}
	return ln, nil
}
func publishPort(path string, port int) error {
	f := filepath.Join(filepath.Dir(path), "auth", "active.port")
	return desktop.WriteRuntime(f, []byte(strconv.Itoa(port)))
}
func runReview(req ui.ApprovalRequest) ui.Decision {
	exe, err := os.Executable()
	if err != nil {
		return ui.DecisionSkip
	}
	ctx := req.Context
	if ctx == nil {
		ctx = context.Background()
	}
	cmd := exec.CommandContext(ctx, exe, "-review-window")
	cmd.WaitDelay = time.Second
	rd, wr := io.Pipe()
	cmd.Stdin = rd
	defer rd.Close()
	go func() { defer wr.Close(); _ = json.NewEncoder(wr).Encode(req) }()
	raw, err := cmd.Output()
	if ctx.Err() != nil {
		return ui.DecisionSkip
	}
	if err != nil || string(raw) == "unavailable" {
		return ui.ShowApproval(req)
	}
	switch string(raw) {
	case "allow":
		return ui.DecisionAllow
	case "deny":
		return ui.DecisionDeny
	}
	return ui.DecisionSkip
}
func (p *center) launch(ctx context.Context, exe string) {
	cmd := exec.CommandContext(ctx, exe, "-tasks")
	cmd.WaitDelay = time.Second
	if cmd.Start() == nil {
		go cmd.Wait()
	}
}
func taskChild() {
	desktop.Surface(nil, centerCall)
}
func reviewChild() {
	var req ui.ApprovalRequest
	if json.NewDecoder(io.LimitReader(os.Stdin, 128<<10)).Decode(&req) != nil {
		return
	}
	fmt.Fprint(os.Stdout, desktop.Surface(&req, nil))
}

func popupEnabled() bool { cfg, _, err := config.LoadOrCreate(); return err == nil && cfg.PopupEnabled }
func (c *center) canOpen() bool {
	p := desktop.Read()
	return p.Open && !p.DoNotDisturb && (p.AllowFullscreen || !actuator.Busy())
}
func browserActive(c *center) bool { return c.browser.IsDeck() && !desktop.Read().DoNotDisturb }
func (c *center) Restore() {
	c.mu.Lock()
	t := c.origin
	c.mu.Unlock()
	if browserActive(c) && c.engine.Activity().Count == 0 && desktop.Read().Return {
		t.Return()
	}
}
func (c *center) begin(path string) error {
	c.mu.Lock()
	defer c.mu.Unlock()
	_, err := os.Stat(filepath.Join(filepath.Dir(path), "auth", "active.port"))
	c.recovered = err == nil
	err = publishPort(path, c.port)
	c.started = err == nil
	if c.started {
		desktop.RecordLifecycle("start", c.recovered, c.port != c.preferred)
	}
	return err
}
func (c *center) finish(path string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.started && config.RuntimePort(c.preferred) == c.port {
		_ = os.Remove(filepath.Join(filepath.Dir(path), "auth", "hook.token"))
		_ = os.Remove(filepath.Join(filepath.Dir(path), "auth", "active.port"))
		desktop.RecordLifecycle("exit", false, false)
		c.started = false
	}
}
