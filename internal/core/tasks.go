package core

import (
	"agentfocus/internal/event"
	"sort"
	"time"
)

// Task is for the local tray only. Never serialize a session key or directory to the deck.
type Task struct {
	ID                          uint64
	Agent, Project, Category    string
	Started                     int64
	Elapsed, Remaining, Samples int
	State                       string
	Session                     string `json:"-"`
}
type segment struct{ project, kind string }

func (t *tracker) begin(key [2]string, ev event.Event, at time.Time) {
	if t.live == nil {
		t.live = make(map[[2]string]Task)
	}
	t.seq++
	t.live[key] = Task{ID: t.seq, Agent: key[0], Project: ev.Project, Category: ev.Category, Started: at.UnixMilli(), Session: key[1], State: "running"}
}
func (t *tracker) end(key [2]string, elapsed int, failed bool) {
	v, ok := t.live[key]
	if !ok {
		return
	}
	delete(t.live, key)
	v.Elapsed = max(0, elapsed)
	v.State = "done"
	if failed {
		v.State = "failed"
	}
	v.Session = ""
	t.recent = append([]Task{v}, t.recent...)
	if len(t.recent) > 12 {
		t.recent = t.recent[:12]
	}
}

// Use only runs that actually lasted longer than the elapsed time.
// Never show a prediction from fewer than three observations.
func (t *tracker) predict(key [2]string, elapsed int) (int, int) {
	var buckets [4][]int
	v := t.live[key]
	for _, s := range t.samples {
		if s.key[0] != key[0] || s.seconds <= elapsed {
			continue
		}
		b := 0
		if v.Category != "" && s.kind == v.Category {
			b = 1
		}
		if v.Project != "" && s.project == v.Project && (v.Category == "" || s.kind == v.Category) {
			b = 2
		}
		if key == s.key && v.Project == s.project && v.Category == s.kind {
			b = 3
		}
		for i := 0; i <= b; i++ {
			buckets[i] = append(buckets[i], s.seconds)
		}
	}
	for b := 3; b >= 0; b-- {
		a := buckets[b]
		n := len(a)
		if n < 3 {
			continue
		}
		sort.Ints(a)
		if n >= 5 && a[n*3/4] > 4*a[n/4] {
			continue
		}
		return a[n/2] - elapsed, n
	}
	return 0, len(buckets[0])
}
func (e *engine) Tasks() []Task {
	e.mu.Lock()
	defer e.mu.Unlock()
	t := &e.tracker
	out := make([]Task, 0, len(t.live)+len(t.recent))
	for key, v := range t.live {
		v.Elapsed = max(0, int(time.Since(t.since[key]).Seconds()))
		v.Remaining, v.Samples = t.predict(key, v.Elapsed)
		out = append(out, v)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID > out[j].ID })
	return append(out, t.recent...)
}
