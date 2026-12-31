package updater

import (
	"bytes"
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestUpdate(t *testing.T) {
	old := bytes.Repeat([]byte("a"), block*3)
	next := append(old[:len(old):len(old)], []byte("new")...)
	delta, e := Make(old, next)
	if e != nil || len(delta) >= len(next) {
		t.Fatal("delta")
	}
	data, e := Apply(old, delta)
	if e != nil || !bytes.Equal(data, next) {
		t.Fatal("restore")
	}
	if _, e = Apply(next, delta); e == nil {
		t.Fatal("wrong base")
	}
	if _, e = Apply(old, delta[:len(delta)-1]); e == nil {
		t.Fatal("truncated")
	}
	if newer("v1.1.1/../../", "0.6.0") || newer("v0.6.0", "0.6.0") || !newer("v0.10.0", "0.6.0") {
		t.Fatal("version")
	}
	if s, e := Check(context.Background(), "preview.exe", "0.6.0"); e != nil || s != "preview" {
		t.Fatal("preview check")
	}
}
func TestRollback(t *testing.T) {
	exe := filepath.Join(t.TempDir(), "AgentFocus.exe")
	if e := os.WriteFile(exe, []byte("old"), 0600); e != nil {
		t.Fatal(e)
	}
	var args []string
	err := swap(exe, []byte("new"), func(string) bool { return true }, func(arg string) *exec.Cmd {
		args = append(args, arg)
		return exec.Command(os.Args[0], "-test.run=^$")
	})
	data, e := os.ReadFile(exe)
	if err != nil || e != nil || string(data) != "old" || len(args) != 2 || args[1] != "-rollback" {
		t.Fatal("failed rollback", args, err, e)
	}
}
