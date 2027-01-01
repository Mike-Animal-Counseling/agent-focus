package desktop

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/config"
	"agentfocus/internal/core"
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"time"
)

//go:embed adapter.mjs
var adapter string

type Rule struct {
	NoReview   bool
	ReviewACP  bool
	ReviewVeto bool
	Delay      int
	Limit      int
	Priority   bool
	Stay       bool
	Quiet      bool
}

func (p Preferences) Rule(name string) Rule { return p.Rules[agents.ID(name)] }
func rulesValid(rules map[string]Rule) bool {
	for id, r := range rules {
		if id == "" || agents.Name(id) == "" || r.Delay < 0 || r.Delay > 300 || r.Limit != 0 && r.Limit != 30 && r.Limit != 60 && r.Limit != 180 {
			return false
		}
	}
	return true
}
func plugin(a string) bool { return a == "opencode" || a == "pi" || a == "deepseek" }
func extra(a string) bool {
	return a == "windsurf" || a == "trae" || a == "droid" || a == "cursor" || a == "antigravity" || a == "copilot"
}
func pluginData(a, exe string) []byte {
	source := strings.ReplaceAll(adapter, "\r\n", "\n")
	base, _, _ := strings.Cut(source, "// @")
	_, part, _ := strings.Cut(source, "// @"+a+"\n")
	part, _, _ = strings.Cut(part, "// @")
	path, _ := json.Marshal(exe)
	return []byte(strings.NewReplacer("__EXE__", string(path), "__AGENT__", a).Replace(base + part))
}
func patchFile() string { return filepath.Join(filepath.Dir(Path()), "deepseek", "cordis.yml") }
func patchData() []byte {
	s, _ := json.Marshal(filepath.ToSlash(target("", "deepseek")))
	return []byte("- insert:\n    - id: agentfocus\n      name: " + string(s) + "\n")
}
func ownFile(raw, expected []byte, on bool) ([]byte, error) {
	if raw != nil && !bytes.Equal(raw, expected) {
		return nil, errors.New("plugin file conflict")
	}
	if on {
		return expected, nil
	}
	return nil, nil
}
func hookEntry(a, exe string, i int) map[string]any {
	kind := []string{"start", "stop", "stop"}[i]
	cmd := fmt.Sprintf("\"%s\" -hook %s %s", filepath.ToSlash(exe), a, kind)
	switch a {
	case "copilot":
		return map[string]any{"type": "command", "exec": exe, "args": []any{"-hook", a, kind}, "timeoutSec": json.Number("5")}
	case "droid", "trae":
		return map[string]any{"hooks": []any{map[string]any{"type": "command", "command": cmd, "timeout": json.Number("5")}}}
	case "windsurf":
		return map[string]any{"command": cmd, "show_output": false}
	case "cursor":
		return map[string]any{"command": cmd}
	default:
		return map[string]any{"command": cmd, "type": "command", "timeout": json.Number("5")}
	}
}
func nativeJSON(root map[string]any, exe, a string, on bool) ([]byte, error) {
	key := "hooks"
	if a == "cursor" || a == "trae" {
		if v, exists := root["version"]; exists && v != json.Number("1") {
			return nil, errors.New("unsupported version")
		}
		root["version"] = 1
	}
	if a == "antigravity" {
		key = "agentfocus"
	}
	groups, ok := root[key].(map[string]any)
	if a == "droid-flat" {
		groups = root
		ok = true
		a = "droid"
	}
	if !ok {
		if _, exists := root[key]; exists {
			return nil, errors.New("invalid hooks")
		}
		groups = map[string]any{}
		root[key] = groups
	}
	for i, event := range events[a] {
		list, ok := groups[event].([]any)
		if _, exists := groups[event]; exists && !ok {
			return nil, errors.New("malformed event")
		}
		own := hookEntry(a, exe, i)
		var keep []any
		for _, item := range list {
			if !reflect.DeepEqual(item, own) {
				keep = append(keep, item)
			}
		}
		if on {
			keep = append(keep, own)
		}
		if len(keep) == 0 {
			delete(groups, event)
		} else {
			groups[event] = keep
		}
	}
	if len(groups) == 0 {
		delete(root, key)
	}
	return json.MarshalIndent(root, "", "  ")
}

// Never let an unsigned installer overwrite an unknown binary or a signed distribution.
func knownPreview(exe, source string) bool {
	info, err := os.Stat(exe)
	if err != nil || info.Size() > 64<<20 || link(exe) {
		return false
	}
	old, e := os.ReadFile(exe)
	if e != nil {
		return false
	}
	switch fmt.Sprintf("%x", sha256.Sum256(old)) {
	case "1a0f8127e2a0645b83bdc809ac0c0e021e251c8919889c2e435bfc94e0fbafe9",
		"b8b227dbdf6e24ef5c20e679979dbcfaa0fcf0ffd1030969c19cb3056333c171",
		"53088c3ae4cf270bd327a06ab5364308722f3e0c1aee0a3afa2588b682fe8c09",
		"31e916e6182e90cef5b09d5ed718cb7304f9bb17dc28577f4f8604e32278dadd",
		"da36d579f5f3bcaa7d7c7ac92a9709b05271bd24fadd7a2e1748b5d5843a8f46",
		"242831990916cae719b97588ccaf95847aa142398b51284c2b323b7266979954",
		"4b1886ffbf95e4b197d0b758205e0d8978089d11a1234884c78e8755b00e4bd4",
		"bdb84bb8da8971ad90a7b60552a88981ea310f2976e8608f1b2efe0dafe236c6",
		"2c690b5b8f8c6e11f41e219ddf27ff0c37d8b030a24e53a2d5727c57ceb49ec3":
		return true
	}
	next, e := os.ReadFile(source)
	return e == nil && bytes.Equal(old, next)
}
func inspectAgents(home, exe string, model *Model) {
	model.Health = map[string]Diagnostic{}
	for _, a := range agents.All {
		detected := false
		if a.Bin != "" {
			resolved, e := exec.LookPath(a.Bin)
			if e == nil && filepath.IsAbs(resolved) && !strings.Contains(strings.ToLower(filepath.ToSlash(resolved)), "/copilot-shim/") {
				model.Health[a.ID] = Diagnostic{Path: resolved, Version: fileVersion(resolved)}
			}
			detected = e == nil && !strings.Contains(strings.ToLower(filepath.ToSlash(resolved)), "/copilot-shim/")
		}
		if a.Dir != "" {
			if info, e := os.Stat(filepath.Join(home, a.Dir)); e == nil && info.IsDir() {
				detected = true
			}
		}
		if a.ID == "roo" {
			dirs, _ := filepath.Glob(filepath.Join(home, ".vscode", "extensions", "rooveterinaryinc.roo-cline-*"))
			detected = detected || len(dirs) > 0
		}
		if a.ID == "codex" || a.ID == "antigravity" {
			if _, e := os.Stat(filepath.Dir(target(home, a.ID))); e == nil {
				detected = true
			}
		}
		model.Detected[a.ID] = detected
	}
	for _, a := range managed {
		file := target(home, a)
		raw, _ := os.ReadFile(file)
		model.Pref.Connect[a] = connected(raw, a, exe)
		d := model.Health[a]
		d.Config = file
		if model.Pref.Connect[a] {
			d.Check = hookCheck(raw, a, exe, model.Pref.Rules[a].ReviewVeto)
		}
		model.Health[a] = d
	}
}
func liveState() any {
	cfg, _, err := config.LoadOrCreate()
	if err != nil {
		return nil
	}
	req, err := http.NewRequest("GET", fmt.Sprintf("http://127.0.0.1:%d/deck/state", config.RuntimePort(cfg.HookServerPort)), nil)
	if err != nil {
		return nil
	}
	req.Header.Set("X-Deck", "1")
	client := http.Client{Timeout: 450 * time.Millisecond, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, e := client.Do(req)
	if e != nil {
		return nil
	}
	defer res.Body.Close()
	var info core.Activity
	if res.StatusCode != 200 || json.NewDecoder(io.LimitReader(res.Body, 64<<10)).Decode(&info) != nil || info.Agents == nil {
		return nil
	}
	return info
}

// Match only the exact previously generated adapter when upgrading.
func previousDeepSeek(raw []byte, exe string) bool {
	if bytes.Equal(raw, legacyDeepSeek(exe)) {
		return true
	}
	// The earlier development build has a path-dependent header and a fixed web adapter.
	base, _, _ := strings.Cut(strings.ReplaceAll(adapter, "\r\n", "\n"), "// @")
	path, _ := json.Marshal(exe)
	prefix := []byte(strings.NewReplacer("__EXE__", string(path), "__AGENT__", "deepseek").Replace(base))
	if !bytes.HasPrefix(raw, prefix) {
		return false
	}
	hash := fmt.Sprintf("%x", sha256.Sum256(raw[len(prefix):]))
	return hash == "0440143c0a88c155fbf10f4615984db78eb4b834f70ec68e223c165bdbb51f7a" || hash == "e9a9ffaf026e8af971a6777eaa88a3c4cce4183bc41378802a36f820a47aef68"
}
func legacyDeepSeek(exe string) []byte {
	base, _, _ := strings.Cut(strings.ReplaceAll(adapter, "\r\n", "\n"), "// @")
	path, _ := json.Marshal(exe)
	return []byte(strings.NewReplacer("__EXE__", string(path), "__AGENT__", "deepseek").Replace(base + `export const name = 'agentfocus'
export const inject = ['sessions']
export function apply(ctx) {
  const flow = lifecycle()
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/start') flow.send(session.id, 'start')
    if (event.type === 'turn/end') flow.send(session.id, 'stop')
  })
  ctx.effect(() => () => flow.close())
}
`))
}
