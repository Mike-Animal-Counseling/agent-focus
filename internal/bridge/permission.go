package bridge

import (
	"agentfocus/internal/review"
	"bytes"
	"context"
	"encoding/json"
	"io"
	"strconv"
	"sync"
	"time"
)

// A packetWriter has one stream producer. Decisions may arrive concurrently,
// but can only enter between whole NDJSON frames, never inside a tool update.
type packetWriter struct {
	dst       io.Writer
	mu        sync.Mutex
	buf       []byte
	streaming bool
	handle    func([]byte) bool
}

func (w *packetWriter) emit(line []byte) error {
	w.mu.Lock()
	defer w.mu.Unlock()
	_, err := w.dst.Write(line)
	return err
}
func (w *packetWriter) Write(data []byte) (int, error) {
	size := len(data)
	for len(data) > 0 {
		n := bytes.IndexByte(data, '\n') + 1
		end := n > 0
		if !end {
			n = len(data)
		}
		if !w.streaming && len(w.buf)+n > maxFrame {
			w.mu.Lock()
			w.streaming = true
			if _, err := w.dst.Write(w.buf); err != nil {
				w.mu.Unlock()
				w.streaming = false
				return 0, err
			}
			w.buf = nil
		}
		if w.streaming {
			_, err := w.dst.Write(data[:n])
			if end || err != nil {
				w.streaming = false
				w.mu.Unlock()
			}
			if err != nil {
				return 0, err
			}
		} else {
			w.buf = append(w.buf, data[:n]...)
			if end {
				line := w.buf
				w.buf = nil
				if !w.handle(line) {
					if err := w.emit(line); err != nil {
						return 0, err
					}
				}
			}
		}
		data = data[n:]
	}
	return size, nil
}
func (w *packetWriter) finish() {
	if w.streaming {
		w.streaming = false
		w.mu.Unlock()
	} else if len(w.buf) > 0 {
		_ = w.emit(w.buf)
		w.buf = nil
	}
}

type permission struct {
	session string
	cancel  context.CancelFunc
}
type router struct {
	mu       sync.Mutex
	agent    string
	ask      review.Ask
	in, out  *packetWriter
	sessions map[string]string
	started  map[string]time.Time
	pending  map[string]*permission
	closed   bool
}

func newRouter(agent string, ask review.Ask, in, out io.Writer) *router {
	r := &router{agent: agent, ask: ask, sessions: map[string]string{}, started: map[string]time.Time{}, pending: map[string]*permission{}}
	r.in = &packetWriter{dst: in, handle: r.fromClient}
	r.out = &packetWriter{dst: out, handle: r.fromAgent}
	return r
}
func (r *router) close() {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.closed = true
	for id, p := range r.pending {
		delete(r.pending, id)
		p.cancel()
	}
}
func rpcID(raw json.RawMessage) (string, bool) {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 || len(raw) > 1024 || string(raw) == "null" {
		return "", false
	}
	if raw[0] == '"' {
		var v string
		if json.Unmarshal(raw, &v) != nil {
			return "", false
		}
		return "s" + v, true
	}
	var n int64
	if json.Unmarshal(raw, &n) != nil {
		return "", false
	}
	return "n" + strconv.FormatInt(n, 10), true
}
func (r *router) fromClient(line []byte) bool {
	var msg struct {
		JSONRPC, Method string
		ID              json.RawMessage
		Params          struct{ SessionID string }
	}
	if json.Unmarshal(line, &msg) != nil || msg.JSONRPC != "2.0" || msg.Params.SessionID == "" {
		return false
	}
	r.mu.Lock()
	if id, ok := rpcID(msg.ID); msg.Method == "session/prompt" && ok && len(msg.Params.SessionID) <= 2048 {
		if len(r.sessions) >= 2048 {
			for key, start := range r.started {
				if time.Since(start) < 24*time.Hour {
					continue
				}
				live := false
				for _, p := range r.pending {
					if p.session == r.sessions[key] {
						live = true
						break
					}
				}
				if !live {
					delete(r.sessions, key)
					delete(r.started, key)
				}
			}
		}
		if _, exists := r.sessions[id]; exists {
			r.sessions[id] = ""
		} else if len(r.sessions) < 2048 {
			r.started[id] = time.Now()
			r.sessions[id] = msg.Params.SessionID
		}
	}
	if msg.Method != "session/cancel" {
		r.mu.Unlock()
		return false
	}
	for k, s := range r.sessions {
		if s == msg.Params.SessionID {
			delete(r.sessions, k)
			delete(r.started, k)
		}
	}
	for _, p := range r.pending {
		if p.session == msg.Params.SessionID {
			p.cancel()
		}
	}
	r.mu.Unlock()
	return false
}

func (r *router) fromAgent(line []byte) bool {
	var envelope struct {
		JSONRPC, Method   string
		ID, Result, Error json.RawMessage
	}
	if json.Unmarshal(line, &envelope) != nil || envelope.JSONRPC != "2.0" || len(envelope.ID) == 0 {
		return false
	}
	if envelope.Method != "session/request_permission" {
		if envelope.Method == "" && (envelope.Result != nil || envelope.Error != nil) {
			r.mu.Lock()
			key, _ := rpcID(envelope.ID)
			if session, ok := r.sessions[key]; ok {
				delete(r.sessions, key)
				delete(r.started, key)
				for id, p := range r.pending {
					if p.session == session {
						p.cancel()
						delete(r.pending, id)
					}
				}
			}
			r.mu.Unlock()
		}
		return false
	}
	if len(line) > 64<<10 {
		return false
	}
	var msg struct {
		JSONRPC, Method string
		ID              json.RawMessage
		Params          struct {
			SessionID string
			ToolCall  struct {
				Title, Kind string
				RawInput    json.RawMessage
			}
			Options []struct{ OptionID, Name, Kind string }
		}
	}
	if json.Unmarshal(line, &msg) != nil || msg.JSONRPC != "2.0" || msg.Method != "session/request_permission" || len(msg.ID) == 0 {
		return false
	}
	id, valid := rpcID(msg.ID)
	if !valid {
		return false
	}
	p := msg.Params
	// Never substitute an "always" option for a one-time choice. Require
	// unambiguous options and complete input. Other requests belong to the client.
	ids := map[string]bool{}
	options := map[string]string{}
	for _, o := range p.Options {
		if !review.Clean(o.OptionID, 512) || ids[o.OptionID] {
			return false
		}
		ids[o.OptionID] = true
		if o.Kind == "allow_once" || o.Kind == "reject_once" {
			if options[o.Kind] != "" || !review.Clean(o.Name, 120) {
				return false
			}
			options[o.Kind] = o.OptionID
		}
	}
	tool := p.ToolCall
	if options["allow_once"] == "" || options["reject_once"] == "" || !review.Clean(tool.Title, 256) || len(tool.RawInput) == 0 || tool.RawInput[0] != '{' {
		return false
	}
	input, ok := review.Object(tool.RawInput)
	if !ok {
		return false
	}
	detail := tool.Title + "\n" + input
	if len(detail) > 8192 {
		var compact bytes.Buffer
		if json.Compact(&compact, tool.RawInput) != nil {
			return false
		}
		detail = tool.Title + "\n" + compact.String()
	}
	label := "ACP"
	if tool.Kind != "" {
		label += " · " + tool.Kind
	}
	q := review.Request{Agent: r.agent, ID: id, Session: p.SessionID, Tool: label, Detail: detail, Mode: "decide", Transport: "acp"}
	if !q.Valid() {
		return false
	}
	r.mu.Lock()
	active := false
	for key, session := range r.sessions {
		if p.SessionID == session && time.Since(r.started[key]) <= 24*time.Hour {
			active = true
			break
		}
	}
	if previous := r.pending[id]; previous != nil {
		previous.cancel()
		delete(r.pending, id)
		r.mu.Unlock()
		return false
	}
	if !active || r.closed || len(r.pending) >= 16 {
		r.mu.Unlock()
		return false
	}
	ctx, cancel := context.WithCancel(context.Background())
	entry := &permission{p.SessionID, cancel}
	r.pending[id] = entry
	r.mu.Unlock()
	go func() {
		defer cancel()
		result := r.ask(ctx, q)
		r.mu.Lock()
		if r.pending[id] != entry {
			r.mu.Unlock()
			return
		}
		delete(r.pending, id)
		cancelled := ctx.Err() != nil
		r.mu.Unlock()
		var outcome any
		switch {
		case cancelled:
			outcome = map[string]string{"outcome": "cancelled"}
		case result.Decision == "allow" || result.Decision == "deny":
			kind := "reject_once"
			if result.Decision == "allow" {
				kind = "allow_once"
			}
			outcome = map[string]string{"outcome": "selected", "optionId": options[kind]}
		default:
			_ = r.out.emit(line)
			return
		}
		reply, _ := json.Marshal(map[string]any{"jsonrpc": "2.0", "id": msg.ID, "result": map[string]any{"outcome": outcome}})
		_ = r.in.emit(append(reply, '\n'))
	}()
	return true
}
