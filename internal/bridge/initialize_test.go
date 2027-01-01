package bridge

import "testing"

func TestReadyOnlyAfterInitialize(t *testing.T) {
	var events []string
	m := New(func(kind, id string) { events = append(events, kind) })
	m.observe(true, []byte(`{"jsonrpc":"2.0","method":"initialize","id":0}`))
	m.observe(false, []byte(`{"jsonrpc":"2.0","result":{"protocolVersion":1},"id":"0"}`))
	if len(events) != 0 {
		t.Fatal(events)
	}
	for i := 0; i < 2; i++ {
		m.observe(false, []byte(`{"jsonrpc":"2.0","result":{"protocolVersion":1},"id":0}`))
	}
	if len(events) != 1 || events[0] != "ready" {
		t.Fatal(events)
	}
}
