package desktop

import (
	"agentfocus/internal/config"
	"agentfocus/internal/locale"
	"agentfocus/internal/review"
	"agentfocus/scripts"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"golang.org/x/sys/windows"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"syscall"
	"time"
)

const Version = "0.8.0"

var managed = []string{"windsurf", "trae", "droid", "codex", "claude", "gemini", "cursor", "copilot", "antigravity", "deepseek", "opencode", "pi"}
var events = map[string][]string{"windsurf": {"pre_user_prompt", "post_cascade_response"}, "trae": {"UserPromptSubmit", "Stop"}, "droid": {"UserPromptSubmit", "Stop", "SessionEnd"}, "cursor": {"beforeSubmitPrompt", "stop"}, "copilot": {"userPromptSubmitted", "agentStop", "sessionEnd"}, "antigravity": {"PreInvocation", "Stop"}, "codex": {"UserPromptSubmit", "PermissionRequest", "Stop"}, "claude": {"UserPromptSubmit", "PermissionRequest", "Stop", "StopFailure", "SessionEnd"}, "gemini": {"BeforeAgent", "BeforeTool", "AfterAgent", "SessionEnd"}}

const first = "# === AgentFocus hooks (managed by install.ps1) ==="
const last = "# === end AgentFocus hooks ==="

type Preferences struct {
	Open            bool
	Native          bool
	Return          bool
	AutoUpdate      bool
	LowPower        bool
	DoNotDisturb    bool
	AllowFullscreen bool
	InstantDeck     bool
	ReturnLast      bool
	Timeout         int
	Delay           int
	Language        string
	Connect         map[string]bool
	Repair          map[string]bool
	Rules           map[string]Rule
}
type Model struct {
	Health            map[string]Diagnostic
	Logos             map[string]string
	Upgrade           bool
	Catalog           json.RawMessage
	Executable, Patch string
	Pref              Preferences
	Detected          map[string]bool
	Version, Path     string
	Setup             bool
	Memory, Cache     int64
	CPU               float64
	Signed            bool
}

func Base() string { return filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "AgentFocus") }
func Path() string { p, _ := config.Path(); return filepath.Join(filepath.Dir(p), "desktop.json") }
func Read() Preferences {
	cfg, _, _ := config.LoadOrCreate()
	p := Preferences{Open: cfg.RelaxEnabled, Native: true, Return: true, Timeout: 120, Delay: 3, Language: locale.Code()}
	if data, e := os.ReadFile(Path()); e == nil {
		candidate := p
		if json.Unmarshal(data, &candidate) == nil && candidate.valid() {
			p = candidate
		}
	}
	p.Connect = map[string]bool{}
	return p
}
func (p Preferences) valid() bool {
	return rulesValid(p.Rules) && p.Timeout >= 5 && p.Timeout <= 1440 && p.Delay >= 1 && p.Delay <= 10 && locale.Valid(p.Language)
}
func target(home, a string) string {
	switch a {
	case "opencode":
		return filepath.Join(home, ".config", "opencode", "plugins", "agentfocus.js")
	case "pi":
		return filepath.Join(home, ".pi", "agent", "extensions", "agentfocus.ts")
	case "deepseek":
		return filepath.Join(filepath.Dir(Path()), "deepseek", "agentfocus.mjs")
	case "windsurf":
		return filepath.Join(home, ".codeium", "windsurf", "hooks.json")
	case "trae":
		return filepath.Join(home, ".trae", "hooks.json")
	case "droid":
		for _, rel := range []string{"hooks.json", "hooks/hooks.json"} {
			path := filepath.Join(home, ".factory", rel)
			if _, e := os.Stat(path); !os.IsNotExist(e) {
				return path
			}
		}
		return filepath.Join(home, ".factory", "settings.json")
	case "cursor":
		return filepath.Join(home, ".cursor", "hooks.json")
	case "antigravity":
		return filepath.Join(home, ".gemini", "config", "hooks.json")
	}
	if a == "codex" {
		dir := os.Getenv("CODEX_HOME")
		if dir == "" {
			dir = filepath.Join(home, ".codex")
		}
		return filepath.Join(dir, "config.toml")
	}
	return filepath.Join(home, "."+a, "settings.json")
}
func link(path string) bool {
	p, e := windows.UTF16PtrFromString(path)
	if e != nil {
		return true
	}
	attr, e := windows.GetFileAttributes(p)
	return e == nil && attr&windows.FILE_ATTRIBUTE_REPARSE_POINT != 0
}
func atomic(path string, data []byte) error {
	dir := filepath.Dir(path)
	if e := os.MkdirAll(dir, 0700); e != nil {
		return e
	}
	if link(dir) || link(path) {
		return errors.New("linked target")
	}
	f, e := os.CreateTemp(dir, ".af-write-*")
	if e != nil {
		return e
	}
	defer os.Remove(f.Name())
	_, e = f.Write(data)
	if e == nil {
		e = f.Sync()
	}
	closeErr := f.Close()
	if e != nil {
		return e
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(f.Name(), path)
}

var errHookPath = errors.New("unsupported hook path")

func codexBlock(raw []byte, exe string, on bool) ([]byte, error) {
	s := string(raw)
	i, j := strings.Index(s, first), strings.Index(s, last)
	if strings.Count(s, first) != strings.Count(s, last) || strings.Count(s, first) > 1 || j < i {
		return nil, errors.New("invalid markers")
	}
	if i >= 0 {
		s = s[:i] + s[j+len(last):]
	}
	if !on {
		return []byte(s), nil
	}
	adapter := filepath.Join(filepath.Dir(exe), "hook_probe.ps1")
	if strings.ContainsAny(adapter, "\"'\r\n%$!") {
		return nil, errHookPath
	}
	cmd := "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File \"" + adapter + "\""
	s = strings.TrimRight(s, "\n\r") + "\r\n\r\n" + first + "\r\n"
	for _, ev := range events["codex"] {
		eventCmd := cmd
		timeout := 30
		if ev == "PermissionRequest" {
			timeout = 120
			if strings.ContainsAny(exe, "\"'\r\n%$!") {
				return nil, errHookPath
			}
			eventCmd = fmt.Sprintf("\"%s\" -hook codex review", exe)
		}
		s += fmt.Sprintf("[[hooks.%s]]\r\nmatcher = \".*\"\r\n[[hooks.%s.hooks]]\r\ntype = \"command\"\r\ncommand = \"true\"\r\ncommand_windows = '%s'\r\ntimeout = %d\r\nstatusMessage = \"AgentFocus\"\r\n", ev, ev, eventCmd, timeout)
	}
	if i >= 0 {
		// Replace only the managed section, preserving the surrounding TOML verbatim.
		original := string(raw)
		block := s[strings.Index(s, first):] + last
		if !strings.Contains(original[i:j], "\r\n") {
			block = strings.ReplaceAll(block, "\r\n", "\n")
		}
		return []byte(original[:i] + block + original[j+len(last):]), nil
	}
	return []byte(s + last + "\r\n"), nil
}
func updateJSON(raw []byte, exe, a string, on bool, veto bool) ([]byte, error) {
	out, err := renderJSON(raw, exe, a, on, veto)
	if err == nil && len(raw) != 0 {
		// Compare without converting large JSON integers to floating point.
		var buf bytes.Buffer
		dec := json.NewDecoder(bytes.NewReader(bytes.TrimPrefix(raw, []byte{239, 187, 191})))
		dec.UseNumber()
		var original any
		if dec.Decode(&original) == nil && json.Compact(&buf, out) == nil {
			canonical, e := json.Marshal(original)
			if e == nil && bytes.Equal(canonical, buf.Bytes()) {
				return raw, nil
			}
		}
	}
	return out, err
}
func renderJSON(raw []byte, exe, a string, on bool, veto bool) ([]byte, error) {
	if strings.ContainsAny(exe, "\r\n\"%$!"+string(rune(96))) {
		return nil, errHookPath
	}
	root := map[string]any{}
	if len(raw) > 0 {
		dec := json.NewDecoder(bytes.NewReader(bytes.TrimPrefix(raw, []byte{239, 187, 191})))
		dec.UseNumber()
		if dec.Decode(&root) != nil || root == nil || dec.Decode(new(any)) != io.EOF {
			return nil, errors.New("malformed settings")
		}
	}
	if extra(a) || a == "droid-flat" {
		return nativeJSON(root, exe, a, on)
	}
	hooks, ok := root["hooks"].(map[string]any)
	if !ok {
		if _, set := root["hooks"]; set {
			return nil, errors.New("invalid hooks")
		}
		hooks = map[string]any{}
		root["hooks"] = hooks
	}
	cmd := fmt.Sprintf("\"%s\" -hook %s", filepath.ToSlash(exe), a)
	for _, ev := range events[a] {
		var matcher any
		if ev == "PermissionRequest" {
			matcher = review.ClaudeMatcher
		}
		if ev == "BeforeTool" {
			matcher = "^run_shell_command$"
		}
		command := cmd
		if matcher != nil {
			command += " review"
		}
		groups, ok := hooks[ev].([]any)
		if !ok && hooks[ev] != nil {
			return nil, errors.New("invalid group")
		}
		keep := []any{}
		index := -1
		for _, item := range groups {
			group, _ := item.(map[string]any)
			list, _ := group["hooks"].([]any)
			if len(list) == 1 && (group["matcher"] == matcher || ev == "PermissionRequest" && (group["matcher"] == "^Bash$" || group["matcher"] == "^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__.+__.+)$")) {
				entry, _ := list[0].(map[string]any)
				if entry["command"] == command && entry["type"] == "command" {
					if index < 0 {
						index = len(keep)
					}
					continue
				}
			}
			keep = append(keep, item)
		}
		if on && (ev != "BeforeTool" || veto) {
			seconds := 5
			if a == "gemini" {
				seconds = 5000
			}
			group := map[string]any{}
			if matcher != nil {
				seconds *= 24
				group["matcher"] = matcher
			}
			group["hooks"] = []any{map[string]any{"type": "command", "command": command, "timeout": seconds}}
			if index < 0 {
				index = len(keep)
			}
			keep = append(keep, nil)
			copy(keep[index+1:], keep[index:])
			keep[index] = group
		}
		if len(keep) > 0 {
			hooks[ev] = keep
		} else {
			delete(hooks, ev)
		}
	}
	return json.MarshalIndent(root, "", "  ")
}
func connected(raw []byte, a, exe string) bool {
	if plugin(a) {
		return bytes.Equal(raw, pluginData(a, exe)) || a == "deepseek" && previousDeepSeek(raw, exe)
	}
	if extra(a) {
		if len(raw) == 0 {
			return false
		}
		var root map[string]any
		d := json.NewDecoder(bytes.NewReader(bytes.TrimPrefix(raw, []byte{239, 187, 191})))
		d.UseNumber()
		if d.Decode(&root) != nil {
			return false
		}
		key := "hooks"
		if a == "antigravity" {
			key = "agentfocus"
		}
		h, _ := root[key].(map[string]any)
		if a == "droid" && h == nil {
			h = root
		}
		for i, k := range events[a] {
			items, _ := h[k].([]any)
			for _, it := range items {
				if reflect.DeepEqual(it, hookEntry(a, exe, i)) {
					return true
				}
			}
		}
		return false
	}
	if a == "codex" {
		_, tail, ok := strings.Cut(string(raw), first)
		block, _, end := strings.Cut(tail, last)
		if !ok || !end {
			return false
		}
		script := filepath.Join(filepath.Dir(exe), "hook_probe.ps1")
		reviewLine := fmt.Sprintf("\"%s\" -hook codex review", exe)
		if strings.Contains(block, " -hook codex review") {
			return strings.Contains(block, reviewLine)
		}
		return strings.Contains(block, script)
	}
	return bytes.Contains(raw, []byte(filepath.ToSlash(exe))) && bytes.Contains(raw, []byte(" -hook "+a))
}

type change struct {
	path          string
	before, after []byte
	missing       bool
}

func apply(list []change) error {
	for i, c := range list {
		data, err := os.ReadFile(c.path)
		if (err != nil && !os.IsNotExist(err)) || os.IsNotExist(err) != c.missing || !bytes.Equal(data, c.before) {
			err = errors.New("configuration changed")
		} else {
			err = nil
			if !c.missing && c.path != Path() {
				backup := c.path + fmt.Sprintf(".agentfocus-%d.bak", time.Now().UnixNano())
				err = atomic(backup, data)
			}
			if err == nil {
				if c.after == nil {
					if link(c.path) {
						err = errors.New("linked file")
					} else {
						err = os.Remove(c.path)
					}
				} else {
					err = atomic(c.path, c.after)
				}
			}
		}
		if err != nil {
			for n := i - 1; n >= 0; n-- {
				prev := list[n]
				v, e := os.ReadFile(prev.path)
				if (e == nil && bytes.Equal(v, prev.after)) || (prev.after == nil && os.IsNotExist(e)) {
					if prev.missing {
						_ = os.Remove(prev.path)
					} else {
						_ = atomic(prev.path, prev.before)
					}
				}
			}
			return err
		}
	}
	return nil
}
func save(home, exe, source string, p Preferences, prior map[string]bool) error {
	if !p.valid() {
		return errors.New("invalid settings")
	}
	var list []change
	stage := func(path string, fn func([]byte) ([]byte, error)) error {
		raw, e := os.ReadFile(path)
		missing := os.IsNotExist(e)
		if e != nil && !missing {
			return e
		}
		out, e := fn(raw)
		if e != nil {
			return e
		}
		if !bytes.Equal(out, raw) || out == nil && !missing {
			list = append(list, change{path, raw, out, missing})
		}
		return nil
	}
	if source != "" {
		if !filepath.IsAbs(exe) || !filepath.IsAbs(source) {
			return errors.New("invalid install path")
		}
		if err := stage(exe, func(_ []byte) ([]byte, error) { return os.ReadFile(source) }); err != nil {
			return err
		}
	}
	for _, a := range managed {
		on := p.Connect[a]
		if a == "codex" && on {
			if e := stage(filepath.Join(filepath.Dir(exe), "hook_probe.ps1"), func([]byte) ([]byte, error) { return scripts.Codex, nil }); e != nil {
				return e
			}
		}
		if on == prior[a] && !(on && (p.Repair[a] || a == "gemini" || a == "deepseek" || a == "codex" || a == "claude")) {
			continue
		}
		if a == "deepseek" {
			if err := stage(patchFile(), func(raw []byte) ([]byte, error) { return ownFile(raw, patchData(), on) }); err != nil {
				return err
			}
		}
		if err := stage(target(home, a), func(raw []byte) ([]byte, error) {
			if connected(raw, a, exe) != prior[a] {
				return nil, errors.New("hook changed")
			}
			if a == "codex" {
				if on && !prior[a] && bytes.Contains(raw, []byte(first)) {
					return nil, errors.New("another installation owns these hooks")
				}
				return codexBlock(raw, exe, on)
			}
			if plugin(a) {
				if a == "deepseek" && previousDeepSeek(raw, exe) {
					raw = nil
				}
				return ownFile(raw, pluginData(a, exe), on)
			}
			if a == "droid" && filepath.Base(target(home, a)) == "hooks.json" {
				if !json.Valid(bytes.TrimPrefix(raw, []byte{239, 187, 191})) {
					return nil, errors.New("invalid hooks")
				}
				return updateJSON(raw, exe, "droid-flat", on, false)
			}
			return updateJSON(raw, exe, a, on, p.Rules[a].ReviewVeto)
		}); err != nil {
			return err
		}
	}
	p.Connect = nil
	p.Repair = nil
	if err := stage(Path(), func([]byte) ([]byte, error) { return json.MarshalIndent(p, "", "  ") }); err != nil {
		return err
	}
	return apply(list)
}
func Shortcut(exe string) error {
	programs := filepath.Join(os.Getenv("APPDATA"), "Microsoft", "Windows", "Start Menu", "Programs")
	if !filepath.IsAbs(programs) {
		return errors.New("invalid programs path")
	}
	if err := os.MkdirAll(programs, 0700); err != nil {
		return err
	}
	cmd := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command",
		"$ErrorActionPreference='Stop';$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine($env:AF_PROGRAMS,'AgentFocus.lnk'));$s.TargetPath=$env:AF_SHORTCUT;$s.WorkingDirectory=[IO.Path]::GetDirectoryName($env:AF_SHORTCUT);$s.Save()")
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	cmd.Env = append(os.Environ(), "AF_SHORTCUT="+exe, "AF_PROGRAMS="+programs)
	return cmd.Run()
}
