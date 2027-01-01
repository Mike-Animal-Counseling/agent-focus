// Package bridge observes ACP stdio without becoming a protocol endpoint.
package bridge

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/review"
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"sync"
	"time"
)

type Send func(agent, kind, job string) bool
type Monitor struct {
	mu          sync.Mutex
	prefix      string
	initID      string
	started     map[string]time.Time
	next        int
	tasks       map[string]string
	permissions map[string]string

	notify func(kind, job string)
}

func New(notify func(string, string)) *Monitor {
	var b [16]byte
	rand.Read(b[:])
	return &Monitor{started: map[string]time.Time{}, prefix: hex.EncodeToString(b[:]), tasks: map[string]string{}, permissions: map[string]string{}, notify: notify}
}

// Tasks use random local IDs. The original RPC IDs, prompts, responses and
// session identifiers never leave this process via the side channel.
func (m *Monitor) observe(client bool, line []byte) {
	var packet struct {
		RPC    string          `json:"jsonrpc"`
		ID     json.RawMessage `json:"id"`
		Method string          `json:"method"`
		Params struct {
			Session string `json:"sessionId"`
		} `json:"params"`
		Result json.RawMessage `json:"result"`
		Error  json.RawMessage `json:"error"`
	}
	if json.Unmarshal(line, &packet) != nil || packet.RPC != "2.0" || len(packet.ID) == 0 || len(packet.ID) > 1024 || len(packet.Params.Session) > 2048 {
		return
	}
	id, ok := rpcID(packet.ID)
	if !ok {
		return
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	if client && packet.Method == "initialize" {
		m.initID = id
		return
	}
	if !client && packet.Method == "" && m.initID != "" && id == m.initID {
		m.initID = ""
		var init struct {
			Version int `json:"protocolVersion"`
		}
		if len(packet.Error) == 0 && json.Unmarshal(packet.Result, &init) == nil && init.Version > 0 {
			m.notify("ready", m.prefix)
		}
		return
	}
	if client && packet.Method == "session/prompt" && packet.Params.Session != "" && m.tasks[id] == "" && len(m.tasks) < 2048 {
		m.next++
		job := fmt.Sprintf("%s-%d", m.prefix, m.next)
		m.tasks[id] = job
		m.started[id] = time.Now()
		m.notify("start", job)
		return
	}
	if !client && packet.Method == "session/request_permission" && len(m.tasks) > 0 && len(m.permissions) < 2048 {
		if _, ok := m.permissions[id]; !ok {
			m.next++
			job := fmt.Sprintf("%s-approval-%d", m.prefix, m.next)
			m.permissions[id] = job
			m.notify("waiting", job)
		}
		return
	}
	if packet.Method != "" || packet.Result == nil && packet.Error == nil {
		return
	}
	if client {
		if job := m.permissions[id]; job != "" {
			delete(m.permissions, id)
			m.notify("resolved", job)
		}
	} else if job := m.tasks[id]; job != "" {
		delete(m.tasks, id)
		delete(m.started, id)
		if len(m.tasks) == 0 {
			m.resolve()
		}
		m.notify("stop", job)
	}
}
func (m *Monitor) resolve() {
	for id, job := range m.permissions {
		delete(m.permissions, id)
		m.notify("resolved", job)
	}
}
func (m *Monitor) finish() {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.resolve()
	for id, job := range m.tasks {
		delete(m.tasks, id)
		delete(m.started, id)
		m.notify("stop", job)
	}
}
func (m *Monitor) beat() {
	m.mu.Lock()
	defer m.mu.Unlock()
	// Stop heartbeats for orphaned prompts. Let the tray expire them silently.
	for id, job := range m.tasks {
		if time.Since(m.started[id]) > 24*time.Hour {
			delete(m.tasks, id)
			delete(m.started, id)
			continue
		}
		m.notify("heartbeat", job)
	}
}

const maxFrame = 8 << 20

type tap struct {
	dst       io.Writer
	m         *Monitor
	client    bool
	buf       []byte
	oversized bool
}

func (t *tap) Write(p []byte) (int, error) {
	// Register outgoing requests before forwarding to a fast responder.
	rest := p
	for len(rest) > 0 {
		i := bytes.IndexByte(rest, '\n')
		size := i
		if i < 0 {
			size = len(rest)
		}
		if len(t.buf)+size > maxFrame {
			t.oversized = true
			t.buf = nil
		}
		if !t.oversized {
			t.buf = append(t.buf, rest[:size]...)
		}
		if i < 0 {
			break
		}
		if !t.oversized {
			t.m.observe(t.client, t.buf)
		}
		t.buf = nil
		t.oversized = false
		rest = rest[i+1:]
	}
	return t.dst.Write(p)
}

// Run accepts only explicit user-provided argv. No shell parsing or command
// execution from the settings WebView is permitted.
func Run(acp bool, args []string, send Send, ask review.Ask) int {
	if len(args) < 3 || args[0] == "" || agents.Name(args[0]) == "" || args[1] != "--" || args[2] == "" {
		fmt.Fprintln(os.Stderr, "AgentFocus: expected <agent-id> -- <executable> [args...]")
		return 2
	}
	cmd := exec.Command(args[2], args[3:]...)
	cmd.Stderr = os.Stderr
	type signal struct{ kind, job string }
	queue := make(chan signal, 4096)
	done := make(chan struct{})
	go func() {
		defer close(done)
		for s := range queue {
			send(args[0], s.kind, s.job)
		}
	}()
	m := New(func(k, j string) {
		select {
		case queue <- signal{k, j}:
		default:
		}
	})
	var input io.WriteCloser
	var client io.Writer
	var route *router
	if acp {
		var err error
		input, err = cmd.StdinPipe()
		if err != nil {
			return 1
		}
		client = &tap{dst: input, m: m, client: true}
		cmd.Stdout = &tap{dst: os.Stdout, m: m}
		if ask != nil && agents.HasACP(args[0]) {
			route = newRouter(args[0], ask, client, os.Stdout)
			client = route.in
			cmd.Stdout = &tap{dst: route.out, m: m}
		}
	} else {
		cmd.Stdin = os.Stdin
		cmd.Stdout = os.Stdout
	}
	cmd.WaitDelay = 2 * time.Second
	if err := cmd.Start(); err != nil {
		fmt.Fprintln(os.Stderr, "AgentFocus: could not start executable. Use an absolute path to a native executable.")
		close(queue)
		return 1
	}
	if acp {
		go func() {
			defer input.Close()
			_, _ = io.Copy(client, os.Stdin)
			if route != nil {
				route.close()
				route.in.finish()
			}
		}()
	} else {
		m.tasks["process"] = m.prefix
		m.notify("start", m.prefix)
	}
	exited := make(chan error, 1)
	go func() { exited <- cmd.Wait() }()
	tick := time.NewTicker(30 * time.Second)
	defer tick.Stop()
	for {
		select {
		case <-tick.C:
			m.beat()
		case err := <-exited:
			if route != nil {
				route.close()
				route.out.finish()
			}
			m.finish()
			m.mu.Lock()
			m.notify = func(string, string) {}
			close(queue)
			m.mu.Unlock()
			select {
			case <-done:
			case <-time.After(2200 * time.Millisecond):
			}
			if err == nil {
				return 0
			}
			var exit *exec.ExitError
			if errors.As(err, &exit) {
				return exit.ExitCode()
			}
			return 1
		}
	}
}
