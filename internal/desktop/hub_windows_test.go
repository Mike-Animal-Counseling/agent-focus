package desktop

import (
	"agentfocus/internal/agents"
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestHubRoundTrip(t *testing.T) {
	h := t.TempDir()
	for _, k := range []string{"APPDATA", "LOCALAPPDATA", "USERPROFILE"} {
		t.Setenv(k, h)
	}
	t.Setenv("CODEX_HOME", filepath.Join(h, ".codex"))
	exe := filepath.Join(h, "Apps With Spaces", "AgentFocus.exe")
	p := Preferences{Delay: 3, Timeout: 120, Language: "en", Connect: map[string]bool{}, Repair: map[string]bool{}, Rules: map[string]Rule{"opencode": {Delay: 3, Limit: 60, Stay: true}}}
	for _, a := range managed {
		p.Connect[a] = true
		if extra(a) {
			if e := atomic(target(h, a), []byte(`{"untouched":1234567890123456789}`)); e != nil {
				t.Fatal(e)
			}
		}
	}
	if e := save(h, exe, "", p, nil); e != nil {
		t.Fatal(e)
	}
	for _, a := range managed {
		raw, e := os.ReadFile(target(h, a))
		if e != nil || !connected(raw, a, exe) {
			t.Fatal(a, e)
		}
		if plugin(a) && (!bytes.Contains(raw, []byte("export ")) || bytes.Contains(raw, []byte("__EXE__"))) {
			t.Fatal(a)
		}
		p.Repair[a] = true
	}
	if e := save(h, exe, "", p, p.Connect); e != nil {
		t.Fatal(e)
	}
	if Read().Rule("OpenCode").Limit != 60 {
		t.Fatal("preference")
	}
	old := p.Connect
	p.Connect = nil
	if e := save(h, exe, "", p, old); e != nil {
		t.Fatal(e)
	}
	for _, a := range managed {
		raw, e := os.ReadFile(target(h, a))
		if plugin(a) && !os.IsNotExist(e) || connected(raw, a, exe) {
			t.Fatal(a)
		}
		if extra(a) && (!json.Valid(raw) || !bytes.Contains(raw, []byte("1234567890123456789")) || bytes.Contains(raw, []byte("AgentFocus.exe"))) {
			t.Fatal(a)
		}
	}
	if _, e := os.Stat(patchFile()); !os.IsNotExist(e) {
		t.Fatal("overlay left")
	}
	if e := atomic(target(h, "pi"), []byte("user")); e != nil {
		t.Fatal(e)
	}
	p.Connect = old
	if save(h, exe, "", p, nil) == nil {
		t.Fatal("overwrote foreign plugin")
	}
	if len(agents.All) < 26 {
		t.Fatal("catalog")
	}
}
func TestCatalogArtwork(t *testing.T) {
	icons := brandIcons()
	if len(icons) != len(agents.All)-1 {
		t.Fatal("expected one icon per product")
	}
	for _, profile := range agents.All {
		if profile.ID != "generic" && len(icons[profile.ID]) < 100 {
			t.Fatal(profile.ID)
		}
	}
}

func TestApprovalRegistrationMigration(t *testing.T) {
	h := t.TempDir()
	for _, k := range []string{"APPDATA", "LOCALAPPDATA", "USERPROFILE"} {
		t.Setenv(k, h)
	}
	exe := filepath.Join(h, "AgentFocus.exe")
	old := legacyDeepSeek(exe)
	if err := atomic(target(h, "deepseek"), old); err != nil {
		t.Fatal(err)
	}
	if !connected(old, "deepseek", exe) || connected(append(old, ' '), "deepseek", exe) {
		t.Fatal("unexpected plugin ownership")
	}
	p := Preferences{Delay: 3, Timeout: 120, Language: "en", Connect: map[string]bool{"claude": true, "deepseek": true, "gemini": true}, Repair: map[string]bool{"deepseek": true}, Rules: map[string]Rule{}}
	if err := save(h, exe, "", p, map[string]bool{"deepseek": true}); err != nil {
		t.Fatal(err)
	}
	read := func(id string) []byte {
		data, e := os.ReadFile(target(h, id))
		if e != nil {
			t.Fatal(e)
		}
		return data
	}
	if !bytes.Contains(read("deepseek"), []byte("approval/request")) || bytes.Contains(read("gemini"), []byte("BeforeTool")) {
		t.Fatal("incorrect migration")
	}
	raw := bytes.ReplaceAll(read("claude"), []byte("^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__[A-Za-z0-9_.-]+__[A-Za-z0-9_.-]+)$"), []byte("^Bash$"))
	if !bytes.Contains(raw, []byte("^Bash$")) {
		t.Fatal("missing matcher")
	}
	if err := atomic(target(h, "claude"), raw); err != nil {
		t.Fatal(err)
	}
	p.Repair = nil
	for _, on := range []bool{true, false} {
		p.Rules["gemini"] = Rule{ReviewVeto: on}
		if e := save(h, exe, "", p, p.Connect); e != nil {
			t.Fatal(e)
		}
		if bytes.Contains(read("gemini"), []byte("BeforeTool")) != on || bytes.Count(read("claude"), []byte("claude review")) != 1 || !bytes.Contains(read("claude"), []byte("mcp__")) {
			t.Fatal("stale registration")
		}
	}
}

func TestCodexReviewPath(t *testing.T) {
	exe := filepath.Join(t.TempDir(), "AgentFocus.exe")
	raw, err := codexBlock(nil, exe, true)
	if err != nil || !connected(raw, "codex", exe) {
		t.Fatal(err)
	}
	if connected(bytes.Replace(raw, []byte(exe), []byte(exe+".other"), 1), "codex", exe) {
		t.Fatal("foreign executable")
	}
	if _, err := codexBlock(nil, exe+"\"bad", true); err == nil {
		t.Fatal("quoted path")
	}
}

func TestNoUnrelatedConfigRewrite(t *testing.T) {
	h := t.TempDir()
	for _, env := range []string{"APPDATA", "LOCALAPPDATA", "USERPROFILE"} {
		t.Setenv(env, h)
	}
	t.Setenv("CODEX_HOME", filepath.Join(h, ".codex"))
	exe := filepath.Join(h, "AgentFocus.exe")
	p := Read()
	p.Language = "en"
	for _, a := range []string{"codex", "claude", "gemini"} {
		p.Connect[a] = true
	}
	if err := save(h, exe, "", p, nil); err != nil {
		t.Fatal(err)
	}
	originals := map[string][]byte{}
	for id := range p.Connect {
		f := target(h, id)
		data, e := os.ReadFile(f)
		if e != nil {
			t.Fatal(e)
		}
		if id == "codex" {
			data = append(data, []byte("\n[user]\nother = true\n")...)
		} else {
			var buf bytes.Buffer
			if err := json.Indent(&buf, data, "", "    "); err != nil {
				t.Fatal(err)
			}
			data = append([]byte{239, 187, 191}, buf.Bytes()...)
		}
		originals[f] = data
		if err := os.WriteFile(f, data, 0600); err != nil {
			t.Fatal(err)
		}
	}
	for i := 0; i < 2; i++ {
		p.LowPower = !p.LowPower
		if err := save(h, exe, "", p, p.Connect); err != nil {
			t.Fatal(err)
		}
	}
	for path, before := range originals {
		after, err := os.ReadFile(path)
		backups, _ := filepath.Glob(path + ".agentfocus-*.bak")
		if err != nil || !bytes.Equal(before, after) || len(backups) != 0 {
			t.Error("unrelated rewrite", filepath.Base(path))
		}
	}
}
