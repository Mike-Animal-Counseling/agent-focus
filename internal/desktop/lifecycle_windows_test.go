package desktop

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestUpgradeDisconnectAndPreserve(t *testing.T) {
	home := t.TempDir()
	for _, name := range []string{"APPDATA", "USERPROFILE", "LOCALAPPDATA"} {
		t.Setenv(name, home)
	}
	t.Setenv("CODEX_HOME", filepath.Join(home, ".codex"))
	exe := filepath.Join(Base(), "AgentFocus.exe")
	source := filepath.Join(home, "AgentFocus-Setup.exe")
	if e := atomic(source, []byte("preview")); e != nil {
		t.Fatal(e)
	}
	p := Read()
	p.Language = "en"
	p.DoNotDisturb = true
	for _, a := range managed {
		p.Connect[a] = true
	}
	if e := save(home, exe, source, p, nil); e != nil {
		t.Fatal(e)
	}
	for _, a := range managed {
		raw, e := os.ReadFile(target(home, a))
		if e != nil || hookCheck(raw, a, exe, false) != "ok" {
			t.Errorf("diagnostic mismatch %s", a)
		}
	}
	if e := save(home, exe, source, p, p.Connect); e != nil {
		t.Fatal(e)
	}
	if !Read().DoNotDisturb {
		t.Fatal("lost settings")
	}
	if e := uninstallFiles(home, source); e != nil {
		t.Fatal(e)
	}
	if _, e := os.Stat(exe); !os.IsNotExist(e) {
		t.Fatal("executable retained")
	}
	for _, a := range managed {
		raw, _ := os.ReadFile(target(home, a))
		if connected(raw, a, exe) {
			t.Errorf("still registered %s", a)
		}
	}
	if !Read().DoNotDisturb {
		t.Fatal("uninstall lost settings")
	}
}
func TestBoundedLog(t *testing.T) {
	t.Setenv("APPDATA", t.TempDir())
	file := filepath.Join(filepath.Dir(Path()), "auth", "runtime.log")
	if e := atomic(file, bytes.Repeat([]byte("x"), 65536)); e != nil {
		t.Fatal(e)
	}
	RecordLifecycle("start", true, true)
	data, e := os.ReadFile(file)
	if e != nil || len(data) > 128 || !bytes.Contains(data, []byte("recovered=true")) {
		t.Fatal("rotation")
	}
	if _, e = os.Stat(file + ".1"); e != nil {
		t.Fatal(e)
	}
}
