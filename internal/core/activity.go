package core

import (
	"agentfocus/internal/event"
	"sort"
	"time"
)

type sample struct {
	key     [2]string
	seconds int
}
type AgentStats struct {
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
		t.stats = make(map[string]AgentStats)
	}
	a := t.stats[key[0]]
	if ev.Kind == event.SessionStarted {
		if len(t.since) == 0 {
			t.generation++
		}
		t.since[key] = now
		a.Failed = false
	} else {
		elapsed := int(now.Sub(t.since[key]).Seconds())
		delete(t.since, key)
		a.Completed++
		a.Failed = ev.Failed
		if !ev.Failed && elapsed > 0 && elapsed <= 3600 {
			t.samples = append(t.samples, sample{key, elapsed})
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
		var group, session []int
		elapsed := int(time.Since(start).Seconds())
		for _, v := range t.samples {
			if v.key[0] != name || v.seconds <= elapsed {
				continue
			}
			group = append(group, v.seconds)
			if v.key == k {
				session = append(session, v.seconds)
			}
		}
		if len(session) >= 3 {
			group = session
		}
		sort.Ints(group)
		left := 60 - elapsed
		if len(group) > 0 {
			left = group[len(group)/2] - elapsed
		}
		if left < 5 {
			left = 5
		}
		if left > a.Seconds {
			a.Seconds = left
			a.Samples = len(group)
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
