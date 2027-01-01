package core

import (
	"agentfocus/internal/event"

	"time"
)

type sample struct {
	segment
	key     [2]string
	seconds int
}
type AgentStats struct {
	Ready     bool `json:"ready,omitempty"`
	Elapsed   int  `json:"elapsed"`
	Waiting   int  `json:"waiting,omitempty"`
	Active    int  `json:"active"`
	Completed int  `json:"completed"`
	Failed    bool `json:"failed"`
	Seconds   int  `json:"seconds"`
	Samples   int  `json:"samples"`
}
type Activity struct {
	Limit      int                   `json:"limit,omitempty"`
	Count      int                   `json:"count"`
	Agent      string                `json:"agent"`
	Enabled    bool                  `json:"enabled"`
	Agents     map[string]AgentStats `json:"agents"`
	Generation int                   `json:"generation"`
}
type tracker struct {
	seq        uint64
	live       map[[2]string]Task
	recent     []Task
	since      map[[2]string]time.Time
	samples    []sample
	stats      map[string]AgentStats
	generation int
}

func (t *tracker) record(key [2]string, ev event.Event) {
	now := ev.Timestamp
	if now.IsZero() {
		now = time.Now()
	}
	if t.since == nil {
		t.since = make(map[[2]string]time.Time)
		if t.stats == nil {
			t.stats = make(map[string]AgentStats)
		}
	}
	a := t.stats[key[0]]
	if ev.Kind == event.SessionStarted {
		if len(t.since) == 0 {
			t.generation++
		}
		t.since[key] = now
		t.begin(key, ev, now)
		a.Failed = false
	} else {
		elapsed := int(now.Sub(t.since[key]).Seconds())
		v := t.live[key]
		t.end(key, elapsed, ev.Failed)
		delete(t.since, key)
		a.Completed++
		a.Failed = ev.Failed
		if !ev.Failed && elapsed > 0 && elapsed <= 3600 {
			t.samples = append(t.samples, sample{segment{v.Project, v.Category}, key, elapsed})
			if len(t.samples) > 64 {
				t.samples = t.samples[1:]
			}
		}
	}
	t.stats[key[0]] = a
}
func (e *engine) Activity() Activity {
	e.mu.Lock()
	defer e.mu.Unlock()
	t := &e.tracker
	out := Activity{Count: len(e.active), Enabled: e.enabled, Generation: t.generation, Agents: make(map[string]AgentStats)}
	for name, a := range t.stats {
		out.Agents[name] = a
	}
	for k, start := range t.since {
		name := k[0]
		if out.Agent == "" {
			out.Agent = name
		} else if out.Agent != name {
			out.Agent = "Agents"
		}
		a := out.Agents[name]
		a.Active++
		elapsed := max(0, int(time.Since(start).Seconds()))
		a.Elapsed = max(a.Elapsed, elapsed)
		left, n := t.predict(k, elapsed)
		if left > a.Seconds || a.Active == 1 {
			a.Seconds = left
			a.Samples = n
		}
		out.Agents[name] = a
	}
	for k := range e.permissions {
		a := out.Agents[k[0]]
		a.Waiting++
		out.Agents[k[0]] = a
	}
	return out
}
