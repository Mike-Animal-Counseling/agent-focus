package main

import (
	"agentfocus/internal/config"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

type signalPayload struct {
	Agent   string `json:"agent"`
	Session string `json:"session_id"`
	Event   string `json:"hook_event_name"`
}

// Read only lifecycle metadata. Do not pass prompt content or tool inputs.
func signalFrom(args []string, in io.Reader) (signalPayload, bool) {
	var p signalPayload
	switch {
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
	case len(args) == 2 && (args[0] == "start" || args[0] == "stop"):
		p = signalPayload{"generic", args[1], args[0]}
	default:
		return p, false
	}
	return p, p.Session != "" && len(p.Session) <= 512
}

func forward(args []string) {
	if len(args) == 1 && args[0] == "gemini" {
		defer fmt.Fprint(os.Stdout, "{}")
	}
	p, ok := signalFrom(args, os.Stdin)
	if !ok {
		return
	}
	path, err := config.Path()
	if err != nil {
		return
	}
	token, err := os.ReadFile(filepath.Join(filepath.Dir(path), "auth", "hook.token"))
	if err != nil || len(token) != 64 {
		return
	}
	cfg, _, err := config.LoadOrCreate()
	if err != nil {
		return
	}
	data, _ := json.Marshal(p)
	req, err := http.NewRequest("POST", fmt.Sprintf("http://127.0.0.1:%d/hook", cfg.HookServerPort), bytes.NewReader(data))
	if err != nil {
		return
	}
	req.Header.Set("Authorization", "Bearer "+string(token))
	req.Header.Set("Content-Type", "application/json")
	client := http.Client{Timeout: 2 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	if res, err := client.Do(req); err == nil {
		res.Body.Close()
	}
}
