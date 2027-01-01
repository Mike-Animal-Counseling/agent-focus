// Package review normalizes local permission requests. Decisions are never persisted.
package review

import (
	"agentfocus/internal/agents"
	"context"
	"encoding/json"
	"strings"
	"unicode"
	"unicode/utf8"
)

type Request struct {
	Workspace string `json:"cwd,omitempty"`
	Agent     string `json:"agent"`
	Session   string `json:"session_id"`
	ID        string `json:"request_id"`
	Tool      string `json:"tool"`
	Detail    string `json:"detail"`
	Transport string `json:"transport"`
	Mode      string `json:"mode"`
}
type Result struct {
	Decision string `json:"decision"`
}
type Ask func(context.Context, Request) Result

type Hook struct{ Event, Tool, Mode string }

var Hooks = map[string]Hook{
	"codex":  {"PermissionRequest", "Shell", "decide"},
	"claude": {"PermissionRequest", "Bash", "decide"},
	"gemini": {"BeforeTool", "run_shell_command", "veto"},
}

func Clean(s string, limit int) bool {
	return len(s) <= limit && strings.TrimSpace(s) != "" && strings.IndexFunc(strings.ReplaceAll(s, "\r\n", "\n"), func(c rune) bool {
		return unicode.IsControl(c) && c != '\n' && c != '\t' || unicode.Is(unicode.Cf, c) || c == utf8.RuneError
	}) < 0
}

func (q Request) Valid() bool {
	if q.Workspace != "" && (!Clean(q.Workspace, 1024) || strings.ContainsAny(q.Workspace, "\r\n\t")) {
		return false
	}
	if !Clean(q.Detail, 8192) || !Clean(q.Tool, 128) || strings.ContainsAny(q.Tool, "\n\t") || len(q.Session) > 2048 {
		return false
	}
	if q.Transport == "plugin" || q.Transport == "sdk" {
		return ((q.Transport == "plugin" && q.Agent == "deepseek") || (q.Transport == "sdk" && q.Agent == "generic")) && q.Mode == "decide" && Clean(q.Session, 512) && Clean(q.ID, 512)
	}
	if q.Transport == "acp" {
		return agents.HasACP(q.Agent) && q.Mode == "decide" && q.Session != "" && q.ID != "" && len(q.ID) <= 1024
	}
	if q.Transport != "hook" {
		return false
	}
	if q.Agent == "codex" {
		return q.Mode == "decide" && q.Tool == "Shell"
	}
	h, ok := Hooks[q.Agent]
	return ok && (q.Tool == h.Tool || q.Agent == "claude" && (q.Tool == "Edit" || q.Tool == "Write" || q.Tool == "MultiEdit" || q.Tool == "NotebookEdit" || mcp.MatchString(q.Tool))) && q.Mode == h.Mode && q.Session != "" && len(q.Session) <= 512
}

// Decode accepts older hook senders, but never trusts a caller-supplied capability.
func Decode(body []byte) (Request, bool) {
	var q Request
	var header struct{ Transport string }
	if json.Unmarshal(body, &header) != nil {
		return q, false
	}
	if header.Transport != "" {
		if header.Transport == "hook" || json.Unmarshal(body, &q) != nil {
			return q, false
		}
		return q, q.Valid()
	}
	var p Packet
	if json.Unmarshal(body, &p) != nil {
		return q, false
	}
	return p.Normalize()
}

func (q Request) Decide(choice string) Result {
	if choice == "deny" || choice == "allow" && q.Mode == "decide" {
		return Result{choice}
	}
	return Result{"skip"}
}
