package review

import (
	"bytes"
	"encoding/json"
	"regexp"
	"strings"
)

const ClaudeMatcher = "^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__[A-Za-z0-9_.-]+__[A-Za-z0-9_.-]+)$"

var mcp = regexp.MustCompile("^mcp__[A-Za-z0-9_.-]+__[A-Za-z0-9_.-]+$")

// Object displays every input field, without clipping or converting large numbers.
func Object(raw json.RawMessage) (string, bool) {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 || len(raw) > 8192 || raw[0] != '{' {
		return "", false
	}
	// Inspect decoded strings as well as the visible JSON, including nested MCP inputs.
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	for dec.InputOffset() < int64(len(raw)) {
		tok, err := dec.Token()
		if err != nil {
			return "", false
		}
		if v, ok := tok.(string); ok && !Clean("x"+v, 8193) {
			return "", false
		}
	}
	var out bytes.Buffer
	if json.Indent(&out, raw, "", "  ") != nil {
		return "", false
	}
	s := out.String()
	if len(s) > 8192 || strings.Count(s, "\n") > 40 {
		// Keep every argument even if indentation alone exceeds the display budget.
		out.Reset()
		if json.Compact(&out, raw) != nil {
			return "", false
		}
		s = out.String()
	}
	return s, Clean(s, 8192)
}

func claudeInput(tool string, raw json.RawMessage) (string, bool) {
	var obj map[string]json.RawMessage
	if json.Unmarshal(raw, &obj) != nil {
		return "", false
	}
	hasField := func(obj map[string]json.RawMessage, k string, empty bool) bool {
		var v string
		return len(obj[k]) > 0 && obj[k][0] == '"' && json.Unmarshal(obj[k], &v) == nil && (empty && v == "" || Clean(v, 8192))
	}
	has := func(k string, empty bool) bool { return hasField(obj, k, empty) }
	switch tool {
	case "Edit":
		if !has("file_path", false) || !has("old_string", true) || !has("new_string", true) {
			return "", false
		}
	case "Write":
		if !has("file_path", false) || !has("content", true) {
			return "", false
		}
	case "MultiEdit":
		var edits []json.RawMessage
		if !has("file_path", false) || json.Unmarshal(obj["edits"], &edits) != nil || len(edits) == 0 {
			return "", false
		}
		for _, entry := range edits {
			var item map[string]json.RawMessage
			if json.Unmarshal(entry, &item) != nil || !hasField(item, "old_string", true) || !hasField(item, "new_string", true) {
				return "", false
			}
		}
	case "NotebookEdit":
		if !has("notebook_path", false) || (!has("new_source", true) && string(obj["edit_mode"]) != "\"delete\"") {
			return "", false
		}
	default:
		if !mcp.MatchString(tool) {
			return "", false
		}
	}
	pretty, ok := Object(raw)
	if !ok {
		return "", false
	}
	// Render only known file shapes this way. Extra fields must remain visible.
	var fields []string
	switch tool {
	case "Edit":
		fields = []string{"file_path"}
		if _, ok := obj["replace_all"]; ok {
			fields = append(fields, "replace_all")
		}
		fields = append(fields, "old_string", "new_string")
	case "Write":
		fields = []string{"file_path", "content"}
	case "NotebookEdit":
		fields = []string{"notebook_path"}
		for _, k := range []string{"cell_id", "cell_type", "edit_mode", "new_source"} {
			if _, ok := obj[k]; ok {
				fields = append(fields, k)
			}
		}
	}
	if len(fields) == 0 || len(fields) != len(obj) {
		return pretty, true
	}
	var view strings.Builder
	for _, key := range fields {
		var v string
		if key == "replace_all" && (string(obj[key]) == "true" || string(obj[key]) == "false") {
			v = string(obj[key])
		} else if !has(key, true) || json.Unmarshal(obj[key], &v) != nil {
			return pretty, true
		}
		view.WriteString(key + ":\n│ ")
		view.WriteString(strings.ReplaceAll(strings.ReplaceAll(v, "\r\n", "\n"), "\n", "\n│ "))
		view.WriteString("\n")
	}
	if view.Len() > 8192 || strings.Count(view.String(), "\n") > 40 {
		return pretty, true
	}
	return view.String(), true
}

type Packet struct {
	Workspace string          `json:"cwd,omitempty"`
	Agent     string          `json:"agent"`
	Session   string          `json:"session_id"`
	Event     string          `json:"hook_event_name"`
	Tool      string          `json:"tool_name"`
	Input     json.RawMessage `json:"tool_input"`
}

func (p Packet) Normalize() (Request, bool) {
	if p.Agent == "" {
		p.Agent = "codex"
	}
	q := Request{Workspace: p.Workspace, Agent: p.Agent, Session: p.Session, Tool: p.Tool, Transport: "hook"}
	h, ok := Hooks[p.Agent]
	if !ok || p.Event != h.Event {
		return q, false
	}
	q.Mode = h.Mode
	if p.Agent == "claude" && p.Tool != "Bash" {
		q.Detail, ok = claudeInput(p.Tool, p.Input)
		if !ok {
			return q, false
		}
	} else {
		var v struct {
			Command string `json:"command"`
			Unsafe  bool   `json:"dangerouslyDisableSandbox"`
		}
		if json.Unmarshal(p.Input, &v) != nil || v.Unsafe {
			return q, false
		}
		q.Detail = strings.ReplaceAll(v.Command, "\r\n", "\n")
		if p.Agent == "codex" {
			q.Tool = "Shell"
		}
	}
	return q, q.Valid()
}
