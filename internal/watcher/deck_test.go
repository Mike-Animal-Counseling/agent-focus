package watcher

import (
	"agentfocus/internal/deck"
	"agentfocus/internal/event"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestDeckIsolation(t *testing.T) {
	h := &httpSource{addr: "127.0.0.1:27182", deck: deck.Handler(func() (int, string, bool) { return 1, "Claude Code", true })}
	handler := h.routes(http.NotFoundHandler())
	for _, tc := range []struct {
		host, path, site string
		status           int
	}{
		{h.addr, "/deck/", "none", 200},
		{h.addr, "/deck/state", "same-origin", 200},
		{h.addr, "/deck/play16.webp", "same-origin", 200},
		{h.addr, "/deck/state", "cross-site", 403},
		{"other.test", "/deck/", "none", 403},
		{h.addr, "/deck/../approval", "none", 404},
		{h.addr, "/hook", "same-origin", 415},
	} {
		r := httptest.NewRequest("GET", "http://"+tc.host+tc.path, nil)
		r.Header.Set("X-Deck", "1")
		r.Header.Set("Sec-Fetch-Site", tc.site)
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		if w.Code != tc.status {
			t.Fatalf("%s %d", tc.path, w.Code)
		}
		if tc.path == "/deck/" && w.Code == 200 && !strings.Contains(w.Body.String(), "AgentFocus") {
			t.Fatal("missing app")
		}
	}
}
func TestAgentHooks(t *testing.T) {
	for _, tc := range []struct {
		agent, hook, name string
		kind              event.EventKind
	}{
		{"claude", "UserPromptSubmit", "Claude Code", event.SessionStarted},
		{"claude", "Stop", "Claude Code", event.TaskCompleted},
		{"gemini", "BeforeAgent", "Gemini CLI", event.SessionStarted},
		{"gemini", "AfterAgent", "Gemini CLI", event.TaskCompleted},
		{"generic", "start", "Agent", event.SessionStarted},
		{"generic", "stop", "Agent", event.TaskCompleted},
	} {
		ev, ok := parseHookPayload([]byte(`{"agent":"` + tc.agent + `","hook_event_name":"` + tc.hook + `","session_id":"one"}`))
		if !ok || ev.Agent != tc.name || ev.Kind != tc.kind {
			t.Fatal(tc)
		}
	}
}
