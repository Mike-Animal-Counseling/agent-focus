package core

import (
	"agentfocus/internal/config"
	"agentfocus/internal/event"
	"bytes"
	"encoding/json"
	"testing"
	"time"
)

func TestSegmentedEstimate(t *testing.T) {
	e := New(config.Default())
	now := time.Now()
	run := func(project string, start time.Time, seconds int) {
		ev := event.Event{Kind: event.SessionStarted, Timestamp: start, Agent: "A", Project: project, Category: "test", ThreadID: "private-id"}
		e.Process(ev)
		if seconds > 0 {
			ev.Kind = event.TaskCompleted
			ev.Timestamp = start.Add(time.Duration(seconds) * time.Second)
			e.Process(ev)
		}
	}
	for i := 0; i < 15; i++ {
		run("other", now.Add(-time.Hour), 300)
	}
	for _, n := range []int{32, 42, 52} {
		run("target", now.Add(-time.Hour), n)
	}
	run("target", now.Add(-10*time.Second), 0)
	r := e.Tasks()
	if len(r) != 13 || r[0].Remaining+r[0].Elapsed != 42 || r[0].Samples != 3 {
		t.Fatal(r[0])
	}
	data, _ := json.Marshal(r)
	if bytes.Contains(data, []byte("private-id")) {
		t.Fatal("session leaked")
	}
	data, _ = json.Marshal(e.Activity())
	if bytes.Contains(data, []byte("target")) {
		t.Fatal("project leaked")
	}
	e.Expire(now.Add(time.Hour), time.Minute)
	if len(e.Tasks()) != 12 {
		t.Fatal("stale task retained")
	}
}
