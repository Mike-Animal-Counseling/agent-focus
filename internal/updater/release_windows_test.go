package updater

import (
	"bytes"
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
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

func TestRejectBeforeReplacingImage(t *testing.T) {
	dir := t.TempDir()
	exe := filepath.Join(dir, "AgentFocus.exe")
	if err := os.WriteFile(exe, []byte("old"), 0600); err != nil {
		t.Fatal(err)
	}
	if swap(exe, []byte("bad"), func(path string) bool { return false }, func(string) *exec.Cmd { t.Fatal("unexpected launch"); return nil }) == nil {
		t.Fatal("accepted")
	}
	files, _ := os.ReadDir(dir)
	data, e := os.ReadFile(exe)
	if e != nil || string(data) != "old" || len(files) != 1 {
		t.Fatal("changed installation")
	}
}

func TestRetryLockedDestination(t *testing.T) {
	dir := t.TempDir()
	src, dst := filepath.Join(dir, "previous"), filepath.Join(dir, "app")
	for _, name := range []string{src, dst} {
		if err := os.WriteFile(name, []byte(name), 0600); err != nil {
			t.Fatal(err)
		}
	}
	file, err := os.Open(dst)
	if err != nil {
		t.Fatal(err)
	}
	go func() { time.Sleep(350 * time.Millisecond); file.Close() }()
	if err := replaceRetry(src, dst); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(dst)
	if err != nil || string(data) != src {
		t.Fatal("failed restore")
	}
}
