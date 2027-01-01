package review

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestDecode(t *testing.T) {
	for _, tc := range []struct{ raw, mode string }{
		{`{"hook_event_name":"PermissionRequest","tool_input":{"command":"echo 文"}}`, "decide"},
		{`{"agent":"claude","session_id":"s","hook_event_name":"PermissionRequest","tool_name":"Bash","tool_input":{"command":"echo 文"}}`, "decide"},
		{`{"agent":"gemini","session_id":"s","hook_event_name":"BeforeTool","tool_name":"run_shell_command","tool_input":{"command":"test"}}`, "veto"},
		{`{"agent":"gemini","session_id":"s","hook_event_name":"PermissionRequest","tool_name":"Bash","tool_input":{"command":"test"}}`, ""},
		{`{"agent":"unknown","hook_event_name":"PermissionRequest","tool_input":{"command":"test"}}`, ""},
		{`{"hook_event_name":"PermissionRequest","tool_input":{"command":"echo \u202e"}}`, ""},
		{`{"hook_event_name":"PermissionRequest","tool_input":{"command":"echo \u0000"}}`, ""},
		{`{"hook_event_name":"PermissionRequest","tool_input":{"command":"x","dangerouslyDisableSandbox":true}}`, ""},
	} {
		q, ok := Decode([]byte(tc.raw))
		if ok != (tc.mode != "") || ok && q.Mode != tc.mode {
			t.Fatal(tc.raw)
		}
		if ok && q.Mode == "veto" && q.Decide("allow").Decision != "skip" {
			t.Fatal("veto escalated")
		}
	}
}

func TestStructured(t *testing.T) {
	if !Clean("a\r\nb", 6) || Clean("a\rb", 6) {
		t.Fatal("line endings")
	}
	for _, tc := range []struct {
		name, input string
		ok          bool
	}{
		{"Edit", `{"file_path":"file","old_string":"a","new_string":"b\r\nc"}`, true},
		{"Write", `{"file_path":"file","content":""}`, true},
		{"NotebookEdit", `{"notebook_path":"example","new_source":"x"}`, true},
		{"MultiEdit", `{"file_path":"file","edits":[{"old_string":"x","new_string":"y"}]}`, true},
		{"mcp__server__search", `{}`, true},
		{"mcp__server__search", `{"q":"a\u202eb"}`, false},
		{"MultiEdit", `{"file_path":"foo","edits":[{}]}`, false},
		{"mcp__broken", `{}`, false},
		{"AskUserQuestion", `{}`, false},
		{"Edit", `{"file_path":"x"}`, false},
		{"Write", `{"file_path":"x","content":"a\rb"}`, false},
	} {
		p := Packet{Agent: "claude", Session: "s", Tool: tc.name, Input: []byte(tc.input), Event: "PermissionRequest"}
		if _, ok := p.Normalize(); ok != tc.ok {
			t.Fatal(tc)
		}
	}
	for _, tc := range []struct {
		agent, transport string
		ok               bool
	}{
		{"deepseek", "plugin", true}, {"generic", "sdk", true}, {"codex", "plugin", false}, {"deepseek", "sdk", false}, {"pi", "plugin", false},
	} {
		q := Request{Agent: tc.agent, Transport: tc.transport, ID: "id", Session: "s", Tool: "edit", Detail: "example", Mode: "decide"}
		if q.Valid() != tc.ok {
			t.Fatal(tc)
		}
	}
}

func TestFullReviewDisplay(t *testing.T) {
	raw := []byte("{\"values\":[" + strings.Repeat("123,", 100) + "456]}")
	s, ok := Object(raw)
	if !ok || s != string(raw) {
		t.Fatal("lost compact input")
	}
	var p Packet
	if json.Unmarshal([]byte(`{"agent":"claude","session_id":"s","tool_name":"Edit","hook_event_name":"PermissionRequest","tool_input":{"file_path":"foo","old_string":"old","new_string":"line1\r\n\"line2\""}}`), &p) != nil {
		t.Fatal("invalid fixture")
	}
	q, ok := p.Normalize()
	if !ok || !strings.Contains(q.Detail, "line1\n│ \"line2\"") {
		t.Fatal(q.Detail)
	}
}

func TestFilePreviewOptionalFields(t *testing.T) {
	for _, tc := range []struct{ tool, raw, shown string }{
		{"Edit", `{"file_path":"a","old_string":"x","new_string":"y","replace_all":true}`, "replace_all:\n│ true"},
		{"NotebookEdit", `{"notebook_path":"a","cell_id":"5","edit_mode":"delete","cell_type":"code"}`, "edit_mode:\n│ delete"},
		{"Edit", `{"file_path":"a","old_string":"x","new_string":"y","future":"visible"}`, `"future"`},
	} {
		text, ok := claudeInput(tc.tool, json.RawMessage(tc.raw))
		if !ok || !strings.Contains(text, tc.shown) {
			t.Fatal(text)
		}
	}
}
