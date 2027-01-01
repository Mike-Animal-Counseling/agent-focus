package core

import (
	"sync"
	"time"

	"agentfocus/internal/config"
	"agentfocus/internal/event"
)

// engine is the default Engine implementation. It holds the current state and
// delegates each decision to the pure transition function.
type engine struct {
	permissions map[[2]string]time.Time
	last        map[[2]string]time.Time
	tracker     tracker
	mu          sync.Mutex
	state       State
	cfg         config.Config
	enabled     bool
	active      map[[2]string]string
	pending     chan struct{}
	opening     chan struct{}
}

// New returns the default Engine, starting in the Idle state and enabled.
func New(cfg config.Config) Engine {
	return &engine{
		permissions: make(map[[2]string]time.Time), last: make(map[[2]string]time.Time), state: Idle, active: make(map[[2]string]string),
		cfg:     cfg,
		enabled: true,
	}
}

// SetEnabled toggles processing. When disabled, Process is a no-op. The state
// machine resets on pause because completion events may be missed.
func (e *engine) SetEnabled(enabled bool) {
	e.mu.Lock()
	e.enabled = enabled
	if !enabled {
		e.stopOpening()
		e.cancelRestore()
		clear(e.permissions)
		clear(e.active)
		clear(e.last)
		clear(e.tracker.since)
		clear(e.tracker.live)
		e.state = Idle
	}
	e.mu.Unlock()
}

// Process advances the state machine for one event and returns the actions to
// perform. When disabled it returns no actions. Guarded by a mutex so the
// systray goroutine can toggle enabled while events are processed.
func (e *engine) Process(ev event.Event) []event.Action {
	e.mu.Lock()
	defer e.mu.Unlock()

	if !e.enabled {
		return nil
	}
	key := [2]string{ev.Agent, ev.ThreadID}
	at := ev.Timestamp
	if at.IsZero() {
		at = time.Now()
	}
	switch ev.Kind {
	case event.AgentReady:
		if e.tracker.stats == nil {
			e.tracker.stats = map[string]AgentStats{}
		}
		a := e.tracker.stats[ev.Agent]
		a.Ready = true
		e.tracker.stats[ev.Agent] = a
		return nil
	case event.PermissionPending:
		if len(e.active) > 0 && len(e.permissions) < 2048 {
			e.permissions[key] = at
		}
		return nil
	case event.PermissionResolved:
		delete(e.permissions, key)
		return nil
	case event.Heartbeat:
		if current, ok := e.active[key]; ok && (ev.TurnID == "" || current == ev.TurnID) {
			e.last[key] = at
		}
		return nil
	case event.SessionStarted:
		e.last[key] = at
		e.cancelRestore()
		if old, exists := e.active[key]; !exists || old != ev.TurnID {
			e.tracker.record(key, ev)
		}
		e.active[key] = ev.TurnID
	case event.TaskCompleted, event.SessionEnded:
		turn, exists := e.active[key]
		if !exists || (ev.Kind == event.TaskCompleted && ev.TurnID != "" && turn != "" && turn != ev.TurnID) {
			return nil
		}
		e.tracker.record(key, ev)
		delete(e.last, key)
		delete(e.active, key)
		e.clearPending(ev.Agent)
		if len(e.active) > 0 {
			return nil
		}
		e.stopOpening()
	}
	next, actions := transition(e.state, ev, e.cfg)
	e.state = next
	for i := range actions {
		if actions[i].Kind == event.OpenRelax {
			e.stopOpening()
			e.opening = make(chan struct{})
			actions[i].Cancel = e.opening
		}
		if actions[i].Kind == event.RestoreIDE {
			e.cancelRestore()
			e.pending = make(chan struct{})
			actions[i].Cancel = e.pending
		}
	}
	return actions
}

func (e *engine) stopOpening() {
	if e.opening != nil {
		close(e.opening)
		e.opening = nil
	}
}

func (e *engine) cancelRestore() {
	if e.pending != nil {
		close(e.pending)
		e.pending = nil
	}
}

func (e *engine) Status() (int, string, bool) {
	e.mu.Lock()
	defer e.mu.Unlock()
	name := ""
	for key := range e.active {
		if name != "" && key[0] != name {
			name = "Agents"
			break
		}
		name = key[0]
	}
	return len(e.active), name, e.enabled
}

// Expiration must never bring a window forward on an inferred completion.
func (e *engine) Expire(now time.Time, timeout time.Duration) int {
	e.mu.Lock()
	defer e.mu.Unlock()
	n := 0
	for k, t := range e.permissions {
		if timeout > 0 && now.Sub(t) >= timeout {
			delete(e.permissions, k)
		}
	}
	for k, t := range e.last {
		if timeout > 0 && now.Sub(t) >= timeout {
			delete(e.last, k)
			delete(e.active, k)
			e.clearPending(k[0])
			delete(e.tracker.since, k)
			delete(e.tracker.live, k)
			n++
		}
	}
	if n > 0 && len(e.active) == 0 {
		e.stopOpening()
		e.cancelRestore()
		e.state = Idle
	}
	return n
}
func (e *engine) clearPending(name string) {
	for k := range e.active {
		if k[0] == name {
			return
		}
	}
	for k := range e.permissions {
		if k[0] == name {
			delete(e.permissions, k)
		}
	}
}
func (e *engine) Configure(open, popup bool) {
	e.mu.Lock()
	defer e.mu.Unlock()
	e.cfg.RelaxEnabled = open
	e.cfg.PopupEnabled = popup
}
