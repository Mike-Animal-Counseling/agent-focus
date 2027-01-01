package desktop

import (
	"agentfocus/internal/actuator"
	"agentfocus/internal/agents"
	"agentfocus/internal/config"
	"agentfocus/internal/locale"
	"agentfocus/internal/ui"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	syncatomic "sync/atomic"

	webview "github.com/jchv/go-webview2"
)

//go:embed surface.html
var surfacePage string

func WriteRuntime(path string, data []byte) error { return atomic(path, data) }

func Surface(req *ui.ApprovalRequest, call func(string, uint64) any) string {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	path, _ := config.Path()
	locale.Load(path)
	title := "AgentFocus · " + ui.TasksLabel()
	id := ""
	if req != nil {
		title = "AgentFocus · " + req.Agent
		id = agents.ID(req.Agent)
	} else {
		release, e := Lock("tasks")
		if e != nil {
			return "skip"
		}
		defer release()
	}
	secret := make([]byte, 32)
	if _, e := rand.Read(secret); e != nil {
		return "skip"
	}
	token := hex.EncodeToString(secret)
	opts := webview.WebViewOptions{AutoFocus: true, DataPath: filepath.Join(os.Getenv("LOCALAPPDATA"), "AgentFocus", "surfaces"), WindowOptions: webview.WindowOptions{Title: title, Width: 690, Height: 628, Center: true}}
	source := actuator.CurrentTarget()
	v := webview.NewWithOptions(opts)
	if v == nil {
		return "unavailable"
	}
	defer v.Destroy()
	watchParent(v.Window())
	actuator.Place(uintptr(v.Window()), req == nil, source)
	var decision syncatomic.Int32
	if e := v.Bind("surfaceAction", func(key, action string, target uint64) any {
		if key != token {
			return nil
		}
		if req == nil {
			switch action {
			case "state", "focus":
				return call(action, target)
			case "close":
				v.Dispatch(v.Terminate)
			}
			return nil
		}
		var pick int32
		switch action {
		case "skip":
			pick = 1
		case "deny":
			pick = 2
		case "allow":
			if req.Mode != "decide" {
				return nil
			}
			pick = 3
		default:
			return nil
		}
		if decision.CompareAndSwap(0, pick) {
			v.Dispatch(v.Terminate)
		}
		return nil
	}); e != nil {
		return "unavailable"
	}
	icons := brandIcons()
	if req != nil {
		icons = map[string]string{id: icons[id]}
	}
	model, _ := json.Marshal(map[string]any{"review": req, "brand": id, "logos": icons, "lang": locale.Code()})
	v.SetHtml(strings.NewReplacer("__DATA__", string(model), "__KEY__", token).Replace(surfacePage))
	v.Run()
	switch decision.Load() {
	case 2:
		return "deny"
	case 3:
		return "allow"
	}
	return "skip"
}
