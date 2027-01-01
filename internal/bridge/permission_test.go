package bridge

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/review"
	"context"
	"encoding/json"
	"strconv"
	"strings"
	"testing"
	"time"
)

type messages chan string

func (m messages) Write(p []byte) (int, error) { m <- string(p); return len(p), nil }
func (m messages) next(t *testing.T) string {
	t.Helper()
	select {
	case v := <-m:
		return v
	case <-time.After(2 * time.Second):
		t.Fatal("packet timeout")
	}
	return ""
}

const promptPacket = "{\"jsonrpc\":\"2.0\",\"method\":\"session/prompt\",\"params\":{\"sessionId\":\"s\"},\"id\":1}\n"
const permissionPacket = `{"jsonrpc":"2.0","id":"req","method":"session/request_permission","params":{"sessionId":"s","toolCall":{"kind":"edit","title":"Edit example","rawInput":{"file":"example.txt"}},"options":[{"kind":"allow_always","name":"Always","optionId":"never"},{"kind":"allow_once","name":"Once","optionId":"ok"},{"kind":"reject_once","name":"No","optionId":"no"}]}}` + "\r\n"

func TestAgentMatrix(t *testing.T) {
	for _, profile := range agents.All {
		t.Run(profile.ID, func(t *testing.T) {
			for _, choice := range []string{"allow", "deny", "skip", "cancel"} {
				in, out := make(messages, 6), make(messages, 6)
				r := newRouter(profile.ID, func(ctx context.Context, q review.Request) review.Result {
					if q.Agent != profile.ID || q.Session != "s" || !strings.Contains(q.Detail, "example.txt") {
						t.Error("wrong context")
					}
					if choice == "cancel" {
						<-ctx.Done()
						return review.Result{Decision: "allow"}
					}
					return review.Result{Decision: choice}
				}, in, out)
				defer r.close()
				r.in.Write([]byte(promptPacket))
				in.next(t)
				for i := 0; i < len(permissionPacket); i += 7 {
					r.out.Write([]byte(permissionPacket[i:min(i+7, len(permissionPacket))]))
				}
				if len(profile.ACP) == 0 || choice == "skip" {
					if out.next(t) != permissionPacket {
						t.Fatal("lost original request")
					}
					continue
				}
				if choice == "cancel" {
					r.out.Write([]byte("update\n"))
					if out.next(t) != "update\n" {
						t.Fatal("blocked updates")
					}
					r.in.Write([]byte(`{"jsonrpc":"2.0","method":"session/cancel","params":{"sessionId":"s"}}` + "\n"))
				}
				line := in.next(t)
				if strings.Contains(line, "session/cancel") {
					line = in.next(t)
				}
				var msg struct {
					ID     string
					Result struct {
						Outcome struct{ Outcome, OptionID string }
					}
				}
				if json.Unmarshal([]byte(line), &msg) != nil || msg.ID != "req" {
					t.Fatal(line)
				}
				o := msg.Result.Outcome
				if choice == "cancel" {
					if o.Outcome != "cancelled" || o.OptionID != "" {
						t.Fatal(line)
					}
				} else if o.Outcome != "selected" || o.OptionID != map[string]string{"allow": "ok", "deny": "no"}[choice] {
					t.Fatal(line)
				}
				if len(out) != 0 {
					t.Fatal("duplicate client prompt")
				}
			}
		})
	}
}
func TestNativeFallback(t *testing.T) {
	in, out := make(messages, 8), make(messages, 8)
	r := newRouter("opencode", func(context.Context, review.Request) review.Result { t.Error("unsafe review"); return review.Result{} }, in, out)
	defer r.close()
	r.in.Write([]byte(promptPacket))
	for _, line := range []string{strings.Replace(permissionPacket, "allow_once", "allow_always", 1), strings.Replace(permissionPacket, "example.txt", strings.Repeat("x", 9000), 1), strings.Replace(permissionPacket, `"s"`, `"different"`, 1), strings.Replace(permissionPacket, "rawInput", "other", 1)} {
		r.out.Write([]byte(line))
		if out.next(t) != line {
			t.Fatal("native fallback changed")
		}
	}
}

func TestPacketIDs(t *testing.T) {
	a, _ := rpcID([]byte(` "a" `))
	b, _ := rpcID([]byte(`"\u0061"`))
	x, _ := rpcID([]byte(`"1"`))
	y, _ := rpcID([]byte(` 1 `))
	if a != b || x == y {
		t.Fatal("request identity")
	}
}
func TestEmptyObjectMissingKind(t *testing.T) {
	in, out := make(messages, 8), make(messages, 8)
	r := newRouter("opencode", func(ctx context.Context, q review.Request) review.Result {
		if q.Tool != "ACP" || q.Detail != "Edit example\n{}" {
			t.Error(q)
		}
		return review.Result{Decision: "skip"}
	}, in, out)
	defer r.close()
	r.in.Write([]byte(promptPacket))
	line := strings.Replace(strings.Replace(permissionPacket, `"kind":"edit",`, "", 1), `{"file":"example.txt"}`, "{}", 1)
	r.out.Write([]byte(line))
	if out.next(t) != line {
		t.Fatal("fallback changed")
	}
}

func TestSaturatedRouterAndCompactInput(t *testing.T) {
	in, out := make(messages, 8), make(messages, 8)
	seen := make(chan string, 1)
	r := newRouter("opencode", func(_ context.Context, q review.Request) review.Result {
		seen <- q.Detail
		return review.Result{Decision: "skip"}
	}, in, out)
	defer r.close()
	for i := 0; i < 2048; i++ {
		key := "old" + strconv.Itoa(i)
		r.sessions[key] = "abandoned"
		r.started[key] = time.Now().Add(-25 * time.Hour)
	}
	r.in.Write([]byte(promptPacket))
	if len(r.sessions) != 1 {
		t.Fatal("stale prompts not released")
	}
	input := `{"file":"` + strings.Repeat("a", 8164) + `"}`
	line := strings.Replace(permissionPacket, `{"file":"example.txt"}`, input, 1)
	r.out.Write([]byte(line))
	if out.next(t) != line {
		t.Fatal("changed original packet")
	}
	select {
	case detail := <-seen:
		if detail != "Edit example\n"+input {
			t.Fatal("lost fields")
		}
	default:
		t.Fatal("missed review")
	}
}
