package core

import (
	"sync"

	"agentfocus/internal/config"
	"agentfocus/internal/event"
)

// engine is the default Engine implementation. It holds the current state and
// delegates each decision to the pure transition function.
type engine struct {
	tracker tracker
	mu      sync.Mutex
	state   State
	cfg     config.Config
	enabled bool
	active  map[[2]string]string
	pending chan struct{}
	opening chan struct{}
}

// New returns the default Engine, starting in the Idle state and enabled.
func New(cfg config.Config) Engine {
	return &engine{
		state: Idle, active: make(map[[2]string]string),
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
		clear(e.active)
		clear(e.tracker.since)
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
	switch ev.Kind {
	case event.SessionStarted:
		e.cancelRestore()
		if old, exists := e.active[key]; !exists || old != ev.TurnID || old == "" {
			e.tracker.record(key, ev)
		}
		e.active[key] = ev.TurnID
	case event.TaskCompleted, event.SessionEnded:
		turn, exists := e.active[key]
		if !exists || (ev.Kind == event.TaskCompleted && ev.TurnID != "" && turn != "" && turn != ev.TurnID) {
			return nil
		}
		e.tracker.record(key, ev)
		delete(e.active, key)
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
