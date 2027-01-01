package main

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/config"
	rev "agentfocus/internal/review"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

type signalPayload struct {
	Cwd      string `json:"cwd,omitempty"`
	Category string `json:"task_type,omitempty"`
	Agent    string `json:"agent"`
	Session  string `json:"session_id"`
	Event    string `json:"hook_event_name"`
}

// Read only lifecycle metadata. Do not pass prompt content or tool inputs.
func signalFrom(args []string, in io.Reader) (signalPayload, bool) {
	var p signalPayload
	switch {
	case len(args) == 3 && args[0] != "" && agents.Name(args[0]) != "" && (args[1] == "start" || args[1] == "stop" || args[1] == "heartbeat"):
		p = signalPayload{Agent: args[0], Session: args[2], Event: args[1]}
	case len(args) == 2 && (args[0] == "droid" || args[0] == "trae" || args[0] == "windsurf" || args[0] == "copilot" || args[0] == "cursor" || args[0] == "antigravity") && (args[1] == "start" || args[1] == "stop"):
		var h struct {
			Cwd          string `json:"cwd"`
			Session      string `json:"sessionId"`
			Snake        string `json:"session_id"`
			Trajectory   string `json:"trajectory_id"`
			Conversation string `json:"conversation_id"`
			ID           string `json:"conversationId"`
			Root         string `json:"rootConversationId"`
		}
		if json.NewDecoder(io.LimitReader(in, 8<<20)).Decode(&h) != nil {
			return p, false
		}
		p = signalPayload{Agent: args[0], Session: h.Session, Event: args[1], Cwd: h.Cwd}
		if p.Session == "" {
			p.Session = h.Snake
		}
		if args[0] == "windsurf" {
			p.Session = h.Trajectory
		}
		if args[0] == "cursor" {
			p.Session = h.Conversation
		}
		if args[0] == "antigravity" {
			if h.Root != "" && h.Root != h.ID {
				return p, false
			}
			p.Session = h.ID
		}
	case len(args) == 1 && (args[0] == "claude" || args[0] == "gemini"):
		if json.NewDecoder(io.LimitReader(in, 8<<20)).Decode(&p) != nil {
			return p, false
		}
		p.Agent = args[0]
		switch p.Event {
		case "UserPromptSubmit", "Stop", "StopFailure", "SessionEnd", "BeforeAgent", "AfterAgent":
		default:
			return p, false
		}
	case len(args) == 2 && (args[0] == "heartbeat" || args[0] == "start" || args[0] == "stop"):
		p = signalPayload{Agent: "generic", Session: args[1], Event: args[0]}
	default:
		return p, false
	}
	return p, p.Session != "" && len(p.Session) <= 512
}

func forward(args []string) {
	if len(args) == 2 && args[1] == "review" && (args[0] == "deepseek" || args[0] == "generic") {
		var q rev.Request
		data, err := io.ReadAll(io.LimitReader(os.Stdin, 65537))
		result := rev.Result{Decision: "skip"}
		if err == nil && len(data) <= 65536 && json.Unmarshal(data, &q) == nil && q.Agent == args[0] && (q.Transport == "sdk" || q.Transport == "plugin") && q.Valid() {
			result = askLocal(context.Background(), q)
		}
		_ = json.NewEncoder(os.Stdout).Encode(result)
		return
	}
	if len(args) == 2 && args[1] == "review" && rev.Hooks[args[0]].Event != "" {
		fmt.Fprint(os.Stdout, review(args[0], os.Stdin))
		return
	}
	if len(args) == 2 && args[0] == "cursor" && args[1] == "start" {
		defer fmt.Fprint(os.Stdout, `{"continue":true}`)
	} else if len(args) > 0 && (args[0] == "gemini" || args[0] == "cursor" || args[0] == "antigravity" || args[0] == "copilot") {
		defer fmt.Fprint(os.Stdout, "{}")
	}
	p, ok := signalFrom(args, os.Stdin)
	if !ok {
		return
	}
	sendPacket(p)
}
func sendSignal(agent, kind, job string) bool {
	return sendPacket(signalPayload{Agent: agent, Session: job, Event: kind})
}
func sendPacket(p signalPayload) bool {
	if p.Cwd == "" && len(os.Args) > 1 && (os.Args[1] == "-acp" || os.Args[1] == "-run") {
		p.Cwd, _ = os.Getwd()
		p.Category = os.Args[1][1:]
	}
	if p.Cwd != "" {
		p.Cwd = filepath.Base(p.Cwd)
	}
	if p.Category == "" {
		p.Category = os.Getenv("AGENTFOCUS_TASK_TYPE")
	}
	res := post("hook", p, 2*time.Second)
	if res == nil {
		return false
	}
	defer res.Body.Close()
	return res.StatusCode == http.StatusOK
}

func review(agent string, in io.Reader) string {
	var p rev.Packet
	data, err := io.ReadAll(io.LimitReader(in, 8<<20))
	if err != nil || len(data) >= 8<<20 || json.Unmarshal(data, &p) != nil {
		return "{}"
	}
	p.Agent = agent
	if _, ok := p.Normalize(); !ok {
		return "{}"
	}
	res := post("approval", p, 110*time.Second)
	if res == nil {
		return "{}"
	}
	defer res.Body.Close()
	var reply struct{ Decision string }
	if res.StatusCode == 200 && json.NewDecoder(io.LimitReader(res.Body, 1024)).Decode(&reply) == nil {
		return reviewOutput(agent, reply.Decision)
	}
	return "{}"
}

func reviewOutput(agent, choice string) string {
	if rev.Hooks[agent].Mode == "decide" && (choice == "allow" || choice == "deny") {
		return `{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"` + choice + `"}}}`
	}
	if agent == "gemini" && choice == "deny" {
		return `{"decision":"deny","reason":"User declined this command in AgentFocus."}`
	}
	return "{}"
}
func post(endpoint string, p any, timeout time.Duration) *http.Response {
	return postCtx(context.Background(), endpoint, p, timeout)
}
func postCtx(ctx context.Context, endpoint string, p any, timeout time.Duration) *http.Response {
	path, err := config.Path()
	if err != nil {
		return nil
	}
	token, err := os.ReadFile(filepath.Join(filepath.Dir(path), "auth", "hook.token"))
	if err != nil || len(token) != 64 {
		return nil
	}
	cfg, _, err := config.LoadOrCreate()
	if err != nil {
		return nil
	}
	data, _ := json.Marshal(p)
	req, err := http.NewRequestWithContext(ctx, "POST", fmt.Sprintf("http://127.0.0.1:%d/%s", config.RuntimePort(cfg.HookServerPort), endpoint), bytes.NewReader(data))
	if err != nil {
		return nil
	}
	req.Header.Set("Authorization", "Bearer "+string(token))
	req.Header.Set("Content-Type", "application/json")
	client := http.Client{Timeout: timeout, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Do(req)
	if err != nil {
		return nil
	}
	return res
}

func askLocal(ctx context.Context, q rev.Request) rev.Result {
	skip := rev.Result{Decision: "skip"}
	res := postCtx(ctx, "approval", q, 95*time.Second)
	if res == nil {
		return skip
	}
	defer res.Body.Close()
	var result rev.Result
	if res.StatusCode != 200 || json.NewDecoder(io.LimitReader(res.Body, 1024)).Decode(&result) != nil {
		return skip
	}
	return q.Decide(result.Decision)
}
