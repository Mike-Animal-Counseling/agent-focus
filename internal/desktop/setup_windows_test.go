package desktop

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestSetup(t *testing.T) {
	home := t.TempDir()
	for _, k := range []string{"APPDATA", "LOCALAPPDATA", "USERPROFILE"} {
		t.Setenv(k, home)
	}
	t.Setenv("CODEX_HOME", filepath.Join(home, ".codex"))
	exe := filepath.Join(Base(), "AgentFocus.exe")
	source := filepath.Join(home, "setup.exe")
	must := func(e error) {
		if e != nil {
			t.Fatal(e)
		}
	}
	must(os.WriteFile(source, []byte("test"), 0600))
	p := Preferences{Language: "en", Native: true, Open: true, Timeout: 60, Delay: 2, Connect: map[string]bool{"claude": true, "codex": true, "gemini": true}}
	file := target(home, "gemini")
	must(atomic(file, []byte("bad")))
	if save(home, exe, source, p, nil) == nil {
		t.Fatal("accepted malformed settings")
	}
	if _, e := os.Stat(exe); !os.IsNotExist(e) {
		t.Fatal("partial install")
	}
	must(atomic(file, []byte(`{"unrelated":1234567890123456789}`)))
	must(save(home, exe, source, p, nil))
	if Read().Delay != 2 {
		t.Fatal("read back")
	}
	for _, a := range []string{"codex", "gemini", "claude"} {
		raw, e := os.ReadFile(target(home, a))
		must(e)
		if !connected(raw, a, exe) {
			t.Fatal(a)
		}
	}
	prior := p.Connect
	p.Connect = nil
	must(save(home, exe, "", p, prior))
	for _, a := range []string{"codex", "gemini", "claude"} {
		raw, e := os.ReadFile(target(home, a))
		must(e)
		if connected(raw, a, exe) || a == "gemini" && !bytes.Contains(raw, []byte("1234567890123456789")) {
			t.Fatal(a)
		}
	}
	close, e := Lock("instance")
	must(e)
	defer close()
	if f, e := Lock("instance"); e == nil {
		f()
		t.Fatal("second instance")
	}
	dir := filepath.Join(cacheRoot(), "EBWebView", "Default")
	for _, name := range []string{"Cache", "Local Storage"} {
		f := filepath.Join(dir, name, "test")
		must(atomic(f, []byte("cached")))
		old := time.Now().Add(-200 * time.Hour)
		must(os.Chtimes(f, old, old))
	}
	if Cache(false) != 6 || Cache(true) != 0 {
		t.Fatal("cache policy")
	}
	_, e = os.Stat(filepath.Join(dir, "Local Storage", "test"))
	must(e)
}
