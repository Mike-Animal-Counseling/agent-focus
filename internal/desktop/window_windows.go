package desktop

import (
	"agentfocus/internal/agents"
	"agentfocus/internal/config"
	"agentfocus/internal/deck"
	"agentfocus/internal/locale"
	"agentfocus/internal/updater"
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	webview "github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

//go:embed center.html
var page string

//go:embed hub.css
var hubCSS string

//go:embed hub.js
var hubJS string

func Alert(text string) {
	title, _ := windows.UTF16PtrFromString("AgentFocus")
	msg, _ := windows.UTF16PtrFromString(text)
	windows.MessageBox(0, msg, title, windows.MB_OK|windows.MB_ICONWARNING)
}

func Lock(name string) (func(), error) {
	dir, e := os.UserConfigDir()
	if e != nil {
		return nil, e
	}
	if e = os.MkdirAll(filepath.Join(dir, "AgentFocus"), 0700); e != nil {
		return nil, e
	}
	p, e := windows.UTF16PtrFromString(filepath.Join(dir, "AgentFocus", name+".lock"))
	if e != nil {
		return nil, e
	}
	h, e := windows.CreateFile(p, windows.GENERIC_READ|windows.GENERIC_WRITE, 0, nil, windows.OPEN_ALWAYS, windows.FILE_ATTRIBUTE_NORMAL, 0)
	if e != nil {
		return nil, e
	}
	return func() { windows.CloseHandle(h) }, nil
}
func cacheRoot() string { return filepath.Join(os.Getenv("LOCALAPPDATA"), "AgentFocus", "native") }
func Cache(clean bool) int64 {
	return cacheSize(filepath.Join(filepath.Dir(cacheRoot()), "control"), clean) + cacheSize(cacheRoot(), clean) + cacheSize(filepath.Join(filepath.Dir(cacheRoot()), "surfaces"), clean)
}
func cacheSize(base string, clean bool) int64 {
	var total int64
	if !filepath.IsAbs(base) || link(filepath.Dir(base)) || link(base) {
		return 0
	}
	for _, kind := range []string{"Cache", "Code Cache", "GPUCache"} {
		dir := base
		for _, name := range []string{"EBWebView", "Default", kind} {
			dir = filepath.Join(dir, name)
			if link(dir) {
				dir = ""
				break
			}
		}
		if dir == "" {
			continue
		}
		_ = filepath.WalkDir(dir, func(p string, d os.DirEntry, e error) error {
			if e != nil {
				return nil
			}
			if link(p) {
				if d.IsDir() {
					return filepath.SkipDir
				}
				return nil
			}
			if d.IsDir() {
				return nil
			}
			info, e := d.Info()
			if e != nil || !info.Mode().IsRegular() {
				return nil
			}
			if clean && time.Since(info.ModTime()) > 7*24*time.Hour {
				file, err := windows.UTF16PtrFromString(p)
				if err == nil {
					h, err := windows.CreateFile(file, windows.GENERIC_READ|windows.DELETE, 0, nil, windows.OPEN_EXISTING, windows.FILE_FLAG_DELETE_ON_CLOSE, 0)
					if err == nil {
						windows.CloseHandle(h)
						return nil
					}
				}
			}
			total += info.Size()
			return nil
		})
	}
	return total
}

type counters struct {
	Size, Faults                    uint32
	Peak, Working, A, B, C, D, E, F uintptr
}

func metrics(pid uint32) (int64, uint64) {
	h, e := windows.OpenProcess(windows.PROCESS_QUERY_INFORMATION|windows.PROCESS_VM_READ, false, pid)
	if e != nil {
		return 0, 0
	}
	defer windows.CloseHandle(h)
	var m counters
	m.Size = uint32(unsafe.Sizeof(m))
	windows.NewLazySystemDLL("psapi.dll").NewProc("GetProcessMemoryInfo").Call(uintptr(h), uintptr(unsafe.Pointer(&m)), uintptr(m.Size))
	var a, b, k, u windows.Filetime
	windows.GetProcessTimes(h, &a, &b, &k, &u)
	return int64(m.Working), uint64(k.HighDateTime)<<32 + uint64(k.LowDateTime) + uint64(u.HighDateTime)<<32 + uint64(u.LowDateTime)
}

func Panel(setup bool) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	release, err := Lock("panel")
	if err != nil {
		Alert("AgentFocus settings are already open.")
		return
	}
	defer release()
	_, _, e := config.LoadOrCreate()
	if e != nil {
		Alert("Cannot read AgentFocus configuration.")
		return
	}
	path, _ := config.Path()
	locale.Load(path)
	exe, e := os.Executable()
	if e != nil {
		return
	}
	home, e := os.UserHomeDir()
	if e != nil {
		return
	}
	source := ""
	if setup {
		source = exe
		exe = filepath.Join(Base(), "AgentFocus.exe")
	}
	model := Model{Setup: setup, Pref: Read(), Version: Version, Path: filepath.Dir(exe), Detected: map[string]bool{}, Signed: len(updater.Publisher) == 64}
	model.Pref.Language = locale.Code()
	if setup {
		_, err := os.Stat(exe)
		model.Upgrade = err == nil
	}
	model.Catalog = agents.Catalog
	model.Logos = brandIcons()
	model.Executable = exe
	model.Patch = patchFile()
	inspectAgents(home, exe, &model)
	title := "AgentFocus  ·  Settings"
	if setup {
		title = "AgentFocus  ·  Setup"
	}
	v := webview.NewWithOptions(webview.WebViewOptions{AutoFocus: true, DataPath: filepath.Join(os.Getenv("LOCALAPPDATA"), "AgentFocus", "control"), WindowOptions: webview.WindowOptions{Title: title, Width: 1090, Height: 780, Center: true}})
	if v == nil {
		Alert("Install Microsoft Edge WebView2 Runtime to use AgentFocus.")
		return
	}
	defer v.Destroy()
	secret := make([]byte, 32)
	if _, err = rand.Read(secret); err != nil {
		return
	}
	token := hex.EncodeToString(secret)
	data, _ := json.Marshal(model)
	content := strings.NewReplacer("__MODEL__", string(data), "__TOKEN__", token, "__ART__", base64.StdEncoding.EncodeToString(deck.Mascot())).Replace(strings.NewReplacer("__HUB_CSS__", hubCSS, "__HUB_JS__", hubJS).Replace(page))
	pid := uint32(os.Getppid())
	if !sameProcess(pid) {
		pid = 0
	}
	_, prev := metrics(pid)
	then := time.Now()
	installedOK := false
	var updateResult chan string
	updateCtx, cancelUpdate := context.WithCancel(context.Background())
	defer cancelUpdate()
	err = v.Bind("desktopAction", func(key, action string, p Preferences) any {
		if key != token {
			return "denied"
		}
		if !setup && strings.HasPrefix(action, "test/") {
			id := strings.TrimPrefix(action, "test/")
			if id == "" || agents.Name(id) == "" || liveState() == nil {
				return "offline"
			}
			demo := exec.Command(exe, "-demo", id)
			demo.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
			if demo.Start() != nil {
				return "error"
			}
			go demo.Wait()
			return "ok"
		}
		switch action {
		case "live":
			return liveState()
		case "quit":
			v.Dispatch(v.Terminate)
			return "ok"
		case "inspect", "clean":
			if pid != 0 && !sameProcess(pid) {
				pid = 0
			}
			ram, now := metrics(pid)
			cpu := 0.0
			if now > prev && time.Since(then) > 0 {
				cpu = float64(now-prev) / 1e5 / time.Since(then).Seconds() / float64(runtime.NumCPU())
			}
			then = time.Now()
			prev = now
			return map[string]any{"available": pid != 0 && ram > 0, "memory": ram, "cpu": cpu, "cache": Cache(action == "clean")}
		case "reset":
			if !setup {
				if e := atomic(filepath.Join(filepath.Dir(Path()), "reset.request"), []byte("1")); e == nil {
					return "ok"
				}
			}
		case "update":
			if setup {
				return "denied"
			}
			if updateResult == nil {
				ch := make(chan string, 1)
				updateResult = ch
				go func() {
					result, err := updater.Check(updateCtx, exe, Version)
					if err != nil {
						result = "updateError"
					}
					ch <- result
				}()
			}
			select {
			case result := <-updateResult:
				updateResult = nil
				return result
			default:
				return "waiting"
			}
		case "save":
			if !model.Signed {
				p.AutoUpdate = false
			}
			if setup {
				unlock, err := Lock("instance")
				if err != nil {
					return "running"
				}
				defer unlock()
				if info, e := os.Stat(exe); e == nil && info.Size() > 0 && source != exe {
					if !model.Signed && !knownPreview(exe, source) || model.Signed && !updater.Trusted(source) {
						return "existing"
					}
				}
			}
			if err := save(home, exe, source, p, model.Pref.Connect); err != nil {
				if err == errHookPath {
					return "hookPath"
				}
				return "saveError"
			}
			if locale.Set(p.Language) != nil {
				return "saveError"
			}
			model.Pref = p
			if setup {
				installedOK = true
				if err := Shortcut(exe); err != nil {
					return "shortcutError"
				}
			}
			return "ok"
		case "start":
			if setup && installedOK && model.Pref.valid() && exec.Command(exe).Start() == nil {
				v.Dispatch(v.Terminate)
				return "ok"
			}
		}
		return "error"
	})
	if err != nil {
		return
	}
	v.SetHtml(content)
	v.Run()
}

func Game() {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	release, err := Lock("deck")
	if err != nil {
		return
	}
	defer release()
	cfg, _, e := config.LoadOrCreate()
	if e != nil {
		return
	}
	if Cache(false) > 256<<20 {
		Cache(true)
	}
	v := webview.NewWithOptions(webview.WebViewOptions{AutoFocus: true, DataPath: cacheRoot(), WindowOptions: webview.WindowOptions{Title: "AgentFocus", Width: 1280, Height: 820, Center: true}})
	if v == nil {
		Alert("WebView2 Runtime unavailable. Choose browser mode in settings.")
		return
	}
	defer v.Destroy()
	addr := fmt.Sprintf("http://127.0.0.1:%d/deck/", config.RuntimePort(cfg.HookServerPort))
	if Read().LowPower {
		addr += "?eco=1"
	}
	watchParent(v.Window())
	v.Navigate(addr)
	v.Run()
}
