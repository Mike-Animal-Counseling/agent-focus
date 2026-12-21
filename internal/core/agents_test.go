package core

import (
	"agentfocus/internal/config"
	"agentfocus/internal/event"
	"testing"
)

func TestAgentsShareOneBreak(t *testing.T) {
	e := New(config.Default())
	send := func(agent, turn string, kind event.EventKind, expected ...event.ActionKind) {
		t.Helper()
		actions := e.Process(event.Event{Agent: agent, ThreadID: "same", TurnID: turn, Kind: kind})
		if len(actions) != len(expected) || len(actions) > 0 && actions[0].Kind != expected[0] {
			t.Fatalf("%v: %v", kind, actions)
		}
	}
	send("Codex", "old", event.SessionStarted, event.OpenRelax)
	send("Claude Code", "", event.SessionStarted)
	send("Codex", "new", event.SessionStarted)
	send("Codex", "old", event.TaskCompleted)
	if n, name, _ := e.Status(); n != 2 || name != "Agents" {
		t.Fatalf("%d %s", n, name)
	}
	send("Claude Code", "", event.TaskCompleted)
	send("Claude Code", "", event.TaskCompleted)
	send("Codex", "new", event.TaskCompleted, event.RestoreIDE)
	send("Gemini CLI", "", event.SessionStarted, event.OpenRelax)
	e.SetEnabled(false)
	e.SetEnabled(true)
	send("Codex", "next", event.SessionStarted, event.OpenRelax)
	send("Codex", "next", event.TaskCompleted, event.RestoreIDE)
}

func TestNewWorkAndPauseInvalidateRestore(t *testing.T) {
	e := New(config.Default())
	for _, pause := range []bool{false, true} {
		e.Process(event.Event{Kind: event.SessionStarted})
		a := e.Process(event.Event{Kind: event.TaskCompleted})[0]
		if pause {
			e.SetEnabled(false)
			e.SetEnabled(true)
		} else {
			e.Process(event.Event{Kind: event.SessionStarted})
		}
		select {
		case <-a.Cancel:
		default:
			t.Fatal("stale restore still pending")
		}
	}
}

func TestBrowserRetriesStopAtEndOfBreak(t *testing.T) {
	for _, pause := range []bool{true, false} {
		e := New(config.Default())
		first := event.Event{Kind: event.SessionStarted, ThreadID: "a"}
		opening := e.Process(first)[0].Cancel
		e.Process(event.Event{Kind: event.SessionStarted, ThreadID: "b"})
		e.Process(event.Event{Kind: event.TaskCompleted, ThreadID: "b"})
		select {
		case <-opening:
			t.Fatal("cancelled before final task")
		default:
		}
		if pause {
			e.SetEnabled(false)
		} else {
			first.Kind = event.TaskCompleted
			e.Process(first)
		}
		select {
		case <-opening:
		default:
			t.Fatal("pending browser activation could steal focus")
		}
	}
}
