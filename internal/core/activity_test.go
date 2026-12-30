package core

import (
	"agentfocus/internal/config"
	"agentfocus/internal/event"
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func TestLiveActivity(t *testing.T) {
	e := New(config.Default())
	send := func(agent string, kind event.EventKind, at time.Time, fail bool) []event.Action {
		return e.Process(event.Event{Agent: agent, Kind: kind, Timestamp: at, ThreadID: "private-session", Detail: "private-prompt", Failed: fail})
	}
	now := time.Now()
	for _, seconds := range []int{32, 48, 170} {
		send("Codex", event.SessionStarted, now.Add(-time.Duration(seconds)*time.Second), false)
		send("Codex", event.TaskCompleted, now, false)
	}
	send("Codex", event.SessionStarted, now, false)
	send("Claude Code", event.SessionStarted, now, false)
	view := e.Activity()
	a := view.Agents["Codex"]
	if a.Samples != 3 || a.Seconds < 47 || a.Seconds > 48 || a.Completed != 3 || view.Count != 2 || view.Generation != 4 {
		t.Fatal(view)
	}
	b, _ := json.Marshal(view)
	if strings.Contains(string(b), "private-") {
		t.Fatal("sensitive fields in dashboard")
	}
	if len(send("Claude Code", event.TaskCompleted, now, true)) != 0 || !e.Activity().Agents["Claude Code"].Failed {
		t.Fatal("premature restore or missing failure")
	}
	out := send("Codex", event.TaskCompleted, now, false)
	if len(out) != 1 || out[0].Kind != event.RestoreIDE || e.Activity().Count != 0 {
		t.Fatal("missing final restore")
	}
}
