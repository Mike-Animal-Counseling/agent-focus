package watcher

import (
	"context"
	"net"
	"os"
	"path/filepath"
	"testing"
)

func TestOccupiedPortPreservesToken(t *testing.T) {
	root := t.TempDir()
	t.Setenv("APPDATA", root)
	auth := filepath.Join(root, "AgentFocus", "auth")
	if e := os.MkdirAll(auth, 0700); e != nil {
		t.Fatal(e)
	}
	token := filepath.Join(auth, "hook.token")
	if e := os.WriteFile(token, []byte("original"), 0600); e != nil {
		t.Fatal(e)
	}
	ln, e := net.Listen("tcp", "127.0.0.1:0")
	if e != nil {
		t.Fatal(e)
	}
	defer ln.Close()
	h := NewHTTPSource(ln.Addr().(*net.TCPAddr).Port, nil).(*httpSource)
	if h.StartChecked(context.Background()) == nil {
		h.Stop()
		t.Fatal("occupied port")
	}
	h.Stop()
	if b, e := os.ReadFile(token); e != nil || string(b) != "original" {
		t.Fatal("token changed")
	}
}
