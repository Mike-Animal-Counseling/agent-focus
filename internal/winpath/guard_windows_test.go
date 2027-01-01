package winpath

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestRejectLinkedParent(t *testing.T) {
	root := t.TempDir()
	a, b := filepath.Join(root, "original"), filepath.Join(root, "junction")
	if err := os.Mkdir(a, 0700); err != nil {
		t.Fatal(err)
	}
	if !Plain(filepath.Join(a, "future")) {
		t.Fatal("normal path")
	}
	if err := exec.Command("cmd.exe", "/d", "/c", "mklink", "/J", b, a).Run(); err != nil {
		t.Skip("junction not available")
	}
	defer os.Remove(b)
	if Plain(b) || Plain(filepath.Join(b, "file")) {
		t.Fatal("allowed junction")
	}
}
