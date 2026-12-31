package bridge

import (
	"bytes"
	"strings"
	"sync"
	"testing"
)

func TestACP(t *testing.T) {
	var got []string
	m := New(func(kind, job string) {
		if strings.Contains(job, "secret") {
			t.Fatal("session data leaked")
		}
		got = append(got, kind)
	})
	var out bytes.Buffer
	tap := tap{dst: &out, m: m, client: true}
	input := "{bad}\n" + `{"jsonrpc":"2.0","method":"session/prompt","id":1,"params":{"sessionId":"secret","prompt":[{"type":"text","text":"secret"}]}}` + "\r\n"
	for i := range []byte(input) {
		tap.Write([]byte(input[i : i+1]))
	}
	if out.String() != input {
		t.Fatal("modified stream")
	}
	m.observe(true, []byte(`{"jsonrpc":"2.0","id":1,"method":"session/prompt","params":{"sessionId":"secret"}}`))
	m.observe(true, []byte(`{"jsonrpc":"2.0","id":"1","method":"session/prompt","params":{"sessionId":"other"}}`))
	m.observe(false, []byte(`{"jsonrpc":"2.0","id":1,"method":"session/request_permission","params":{"sessionId":"secret"}}`))
	m.observe(true, []byte(`{"jsonrpc":"2.0","id":1,"result":{}}`))
	m.observe(true, []byte(`{"jsonrpc":"2.0","method":"session/cancel","params":{"sessionId":"secret"}}`))
	if len(m.tasks) != 2 || strings.Join(got, ",") != "start,start,waiting,resolved" {
		t.Fatal(got)
	}
	m.observe(false, []byte(`{"jsonrpc":"2.0","id":1,"result":{"stopReason":"cancelled"}}`))
	m.beat()
	m.observe(false, []byte(`{"jsonrpc":"2.0","id":"1","error":{"code":-1,"message":"bad"}}`))
	m.finish()
	if len(m.tasks) != 0 || strings.Join(got, ",") != "start,start,waiting,resolved,stop,heartbeat,stop" {
		t.Fatal(got)
	}
}
func TestOversizeAndExit(t *testing.T) {
	var got []string
	m := New(func(k, j string) { got = append(got, k) })
	var out bytes.Buffer
	tap := tap{dst: &out, m: m, client: true}
	input := strings.Repeat("x", maxFrame+10) + "\n" + `{"jsonrpc":"2.0","method":"session/prompt","id":0,"params":{"sessionId":"a"}}` + "\n"
	tap.Write([]byte(input))
	var wg sync.WaitGroup
	for i := 0; i < 4; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); m.finish() }()
	}
	wg.Wait()
	if out.String() != input || strings.Join(got, ",") != "start,stop" {
		t.Fatal(got)
	}
}
