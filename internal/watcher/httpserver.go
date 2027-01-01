package watcher

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/review"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"agentfocus/internal/event"
)

// Approver decides a PermissionRequest. Implemented by the UI layer; it blocks
// until the user chooses and returns "allow", "deny", or "skip". It must be safe
// for concurrent calls (the UI layer serializes them).
type Approver interface {
	Review(context.Context, review.Request) review.Result
}

// httpSource is a watcher.Source that receives Codex hook payloads over HTTP
// instead of connecting to the app-server. Codex hooks (configured in
// config.toml) POST their JSON payload to:
//   - /hook     for fire-and-forget events (UserPromptSubmit, Stop)
//   - /approval for PermissionRequest, which blocks until the user decides and
//     returns the decision so the hook script can hand it back to Codex.
type httpSource struct {
	reserved net.Listener
	tasks    http.Handler
	deck     http.Handler
	token    string
	active   chan struct{}
	addr     string
	out      chan event.Event
	server   *http.Server
	approver Approver
	ctx      context.Context // source lifetime; cancelled on Stop
	cancel   context.CancelFunc
	done     chan struct{} // closed when the server goroutine exits
}

// NewHTTPSource returns a Source that listens on localhost:<port>. approver may
// be nil (then /approval always returns skip).
func NewHTTPSource(port int, approver Approver) Source {
	return &httpSource{
		addr:     fmt.Sprintf("127.0.0.1:%d", port),
		out:      make(chan event.Event),
		approver: approver,
		done:     make(chan struct{}),
	}
}

func NewDeckSource(port int, approver Approver, page http.Handler) Source {
	h := NewHTTPSource(port, approver).(*httpSource)
	h.deck = page
	return h
}

// NewReservedSource keeps ownership of the bound socket through startup.
func NewReservedSource(ln net.Listener, approver Approver, page, tasks http.Handler) Source {
	h := NewDeckSource(ln.Addr().(*net.TCPAddr).Port, approver, page).(*httpSource)
	h.reserved = ln
	h.tasks = tasks
	return h
}
func (h *httpSource) Events() <-chan event.Event { return h.out }

func (h *httpSource) Start(ctx context.Context) {
	if err := h.StartChecked(ctx); err != nil {
		log.Printf("hook startup failed: %v", err)
	}
}
func (h *httpSource) StartChecked(ctx context.Context) error {
	// Reserve the port before changing credentials used by an existing instance.
	ln := h.reserved
	var err error
	if ln == nil {
		ln, err = net.Listen("tcp", h.addr)
	}
	if err != nil {
		close(h.out)
		close(h.done)
		return err
	}
	ctx, h.cancel = context.WithCancel(ctx)
	h.ctx = ctx
	token := make([]byte, 32)
	if _, err := rand.Read(token); err != nil {
		close(h.out)
		close(h.done)
		ln.Close()
		h.cancel()
		return err
	}
	h.token = hex.EncodeToString(token)
	if err := writeHookToken(h.token); err != nil {
		log.Print("[watcher] cannot create private hook authentication file")
		close(h.out)
		close(h.done)
		ln.Close()
		h.cancel()
		return err
	}
	h.active = make(chan struct{}, 16)

	mux := http.NewServeMux()
	if h.tasks != nil {
		mux.Handle("/tasks", h.tasks)
	}
	mux.HandleFunc("/hook", h.handleHook)
	mux.HandleFunc("/approval", h.handleApproval)
	h.server = &http.Server{Addr: h.addr, Handler: h.routes(mux), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Minute, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 8192}

	go h.serve(ctx, ln)
	return nil
}

// serve runs the HTTP server and shuts it down when the context is cancelled.
// It closes the output channel and done channel when finished.
func (h *httpSource) serve(ctx context.Context, ln net.Listener) {
	defer close(h.out)
	defer close(h.done)

	// Shut the server down on cancellation.
	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_ = h.server.Shutdown(shutdownCtx)
	}()

	log.Printf("[watcher] hook HTTP server listening on http://%s/hook", h.addr)
	if err := h.server.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Printf("[watcher] hook HTTP server error: %v", err)
	}
}

// handleHook parses one Codex hook POST and, if it maps to a known event,
// forwards it on the output channel.
func (h *httpSource) handleHook(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "POST only", http.StatusMethodNotAllowed)
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 64<<10))
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}

	// Append every received POST to a debug log so we can confirm hooks fire
	// and inspect their payloads. Best-effort; never blocks the response.

	// Always 200 the hook quickly: the hook script must not fail or block
	// Codex regardless of whether we recognized the payload.
	w.WriteHeader(http.StatusOK)

	ev, ok := parseHookPayload(body)
	if !ok {
		return // unknown or malformed payload: ignore
	}

	// Deliver to the consumer. Do NOT key this on r.Context(): the hook client
	// (a short-lived PowerShell POST) often closes the connection the instant
	// it gets the 200 above, cancelling r.Context() before we hand the event to
	// the pump — which would silently drop the event. Only give up if the whole
	// source is shutting down, or after a safety timeout.
	select {
	case h.out <- ev:
	case <-h.ctx.Done():
	case <-time.After(5 * time.Second):
		log.Printf("[watcher] dropped hook event kind=%s (no consumer)", ev.Kind)
	}
}

// Each authenticated request gets a deadline covering both the UI queue and the dialog.
// On cancellation or expiry, authorization stays with the original client.
func (h *httpSource) handleApproval(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "POST only", http.StatusMethodNotAllowed)
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 64<<10))
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}

	q, ok := review.Decode(body)
	if !ok {
		http.Error(w, "Invalid review", http.StatusBadRequest)
		return
	}
	result := review.Result{Decision: "skip"}
	if h.approver != nil {
		ctx, cancel := context.WithTimeout(r.Context(), 90*time.Second)
		defer cancel()
		r := h.approver.Review(ctx, q)
		if ctx.Err() == nil {
			result = q.Decide(r.Decision)
		}
	}
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(result)
}

func (h *httpSource) Stop() {
	if h.cancel != nil {
		h.cancel()
	}
	<-h.done
}

func (h *httpSource) routes(api http.Handler) http.Handler {
	protected := h.protect(api)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if h.deck != nil && r.Host == h.addr && strings.HasPrefix(r.URL.Path, "/deck/") {
			h.deck.ServeHTTP(w, r)
			return
		}
		protected.ServeHTTP(w, r)
	})
}

// protect permits only authenticated non-browser clients and bounds concurrency.
func (h *httpSource) protect(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		host := r.Host
		if host != h.addr && host != strings.Replace(h.addr, "127.0.0.1", "localhost", 1) || r.Header.Get("Origin") != "" {
			http.Error(w, "Forbidden", http.StatusForbidden)
			return
		}
		if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
			http.Error(w, "JSON required", http.StatusUnsupportedMediaType)
			return
		}
		token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		if len(h.token) != 64 || subtle.ConstantTimeCompare([]byte(token), []byte(h.token)) != 1 {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		select {
		case h.active <- struct{}{}:
			defer func() { <-h.active }()
		default:
			http.Error(w, "Busy", http.StatusTooManyRequests)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// --- Codex hook protocol knowledge is confined below this line --------------

// hookPayload is the JSON Codex sends to a command hook on stdin (which our
// hook script forwards to us verbatim). Only the fields we use are declared.
type hookPayload struct {
	Cwd           string `json:"cwd"`
	Category      string `json:"task_type"`
	Agent         string `json:"agent"`
	SessionID     string `json:"session_id"`
	TurnID        string `json:"turn_id"`
	HookEventName string `json:"hook_event_name"`
}

// parseHookPayload decodes a Codex hook JSON payload and maps it to an
// event.Event. It returns ok == false for malformed JSON or any hook event we
// do not handle. This is the ONLY place that knows the Codex hook protocol.
func parseHookPayload(data []byte) (event.Event, bool) {
	var p hookPayload
	if err := json.Unmarshal(data, &p); err != nil {
		return event.Event{}, false
	}

	name := agents.Name(p.Agent)
	if len(p.SessionID) > 512 || name == "" || (p.Agent != "" && p.SessionID == "") {
		return event.Event{}, false
	}
	ev := event.Event{Agent: name,
		ThreadID:  p.SessionID,
		TurnID:    p.TurnID,
		Timestamp: time.Now(),
	}

	if p.Cwd != "" && len(p.Cwd) < 4096 && review.Clean(p.Cwd, 4096) && !strings.ContainsAny(p.Cwd, "\n\t") {
		ev.Project = filepath.Base(filepath.Clean(p.Cwd))
	}
	switch p.Category {
	case "build", "test", "edit", "research", "review", "run", "acp":
		ev.Category = p.Category
	}
	switch p.HookEventName {
	case "waiting", "resolved":
		if p.Agent == "" || p.SessionID == "" {
			return event.Event{}, false
		}
		ev.Kind = event.PermissionPending
		if p.HookEventName == "resolved" {
			ev.Kind = event.PermissionResolved
		}
		return ev, true
	case "ready":
		if !agents.HasACP(p.Agent) || p.SessionID == "" {
			return event.Event{}, false
		}
		ev.Kind = event.AgentReady
		return ev, true
	case "heartbeat":
		if p.SessionID == "" {
			return event.Event{}, false
		}
		ev.Kind = event.Heartbeat
		return ev, true
	case "UserPromptSubmit", "BeforeAgent", "start":
		// Turn-level "start": each submitted prompt opens the relax surface.
		ev.Kind = event.SessionStarted
		return ev, true
	case "Stop", "AfterAgent", "SessionEnd", "StopFailure", "stop":
		ev.Kind = event.TaskCompleted
		ev.Failed = p.HookEventName == "StopFailure"
		return ev, true
	default:
		// PermissionRequest is handled synchronously by /approval, not here, so
		// it is intentionally not mapped on the fire-and-forget /hook path.
		return event.Event{}, false
	}
}
