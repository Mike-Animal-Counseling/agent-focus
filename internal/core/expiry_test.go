package core

import (
	"agentfocus/internal/config"
	"agentfocus/internal/event"
	"testing"
	"time"
)

func TestExpiryHeartbeat(t *testing.T) {
	e := New(config.Config{})
	now := time.Now()
	ev := event.Event{Agent: "test", ThreadID: "one", Kind: event.SessionStarted, Timestamp: now}
	e.Process(ev)
	ev.Kind = event.Heartbeat
	ev.Timestamp = now.Add(4 * time.Minute)
	e.Process(ev)
	if e.Expire(now.Add(6*time.Minute), 5*time.Minute) != 0 || e.Expire(now.Add(10*time.Minute), 5*time.Minute) != 1 {
		t.Fatal("heartbeat timeout")
	}
	e.Process(ev)
	if e.Expire(now.Add(time.Hour), time.Minute) != 0 {
		t.Fatal("revived")
	}
}
