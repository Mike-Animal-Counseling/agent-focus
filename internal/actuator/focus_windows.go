//go:build windows

package actuator

import (
	"golang.org/x/sys/windows"
	"os"
	"path/filepath"
	"strings"
	"unsafe"
)

type Target struct{ ref windowRef }

func (t Target) Valid() bool {
	return t.ref.handle != 0 && owner(t.ref.handle) == t.ref.pid && isVisible(windows.HWND(t.ref.handle))
}
func (t Target) Return() bool  { return t.Valid() && t.ref.restore() }
func (t Target) Current() bool { return t.Valid() && foreground() == t.ref }
func (b *BrowserActuator) IsDeck() bool {
	w := foreground()
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.relaxProc != nil && !b.relaxDead && w.pid == uint32(b.relaxProc.Pid)
}
func CurrentTarget() Target { return Target{foreground()} }
func WorkTarget() Target {
	w := foreground()
	if w.pid == 0 || w.pid == uint32(os.Getpid()) {
		return Target{}
	}
	h, err := windows.OpenProcess(windows.PROCESS_QUERY_LIMITED_INFORMATION, false, w.pid)
	if err != nil {
		return Target{}
	}
	defer windows.CloseHandle(h)
	buf := make([]uint16, 1024)
	size := uint32(len(buf))
	if windows.QueryFullProcessImageName(h, 0, &buf[0], &size) != nil {
		return Target{}
	}
	switch strings.ToLower(filepath.Base(windows.UTF16ToString(buf))) {
	case "code.exe", "code - insiders.exe", "cursor.exe", "windsurf.exe", "windowsterminal.exe", "wezterm-gui.exe", "conhost.exe", "powershell.exe", "pwsh.exe", "codex.exe", "claude.exe", "opencode.exe", "trae.exe", "antigravity.exe", "zed.exe", "idea64.exe", "goland64.exe", "pycharm64.exe", "webstorm64.exe", "rider64.exe", "devenv.exe", "kiro.exe", "qoder.exe", "alacritty.exe", "mintty.exe", "warp.exe":
		return Target{w}
	}
	return Target{}
}

var queryState = windows.NewLazySystemDLL("shell32.dll").NewProc("SHQueryUserNotificationState")
var monitorFor = user32.NewProc("MonitorFromWindow")
var infoFor = user32.NewProc("GetMonitorInfoW")
var windowRect = user32.NewProc("GetWindowRect")

type rect struct{ L, T, R, B int32 }
type monitor struct {
	Size       uint32
	Area, Work rect
	Flags      uint32
}

func Busy() bool {
	var state uint32
	if queryState.Find() == nil {
		if hr, _, _ := queryState.Call(uintptr(unsafe.Pointer(&state))); hr == 0 && state >= 1 && state <= 4 {
			return true
		}
	}
	w := foreground()
	if isCallWindow(w.pid) {
		return true
	}
	var rc rect
	m, _, _ := monitorFor.Call(w.handle, 2)
	var mi monitor
	mi.Size = uint32(unsafe.Sizeof(mi))
	a, _, _ := infoFor.Call(m, uintptr(unsafe.Pointer(&mi)))
	b, _, _ := windowRect.Call(w.handle, uintptr(unsafe.Pointer(&rc)))
	return a != 0 && b != 0 && rc == mi.Area
}

// Place the surface inside the foreground monitor's work area, including negative coordinates.
func Place(hwnd uintptr, corner bool, source Target) {
	m, _, _ := monitorFor.Call(source.ref.handle, 2)
	var mi monitor
	mi.Size = uint32(unsafe.Sizeof(mi))
	if ok, _, _ := infoFor.Call(m, uintptr(unsafe.Pointer(&mi))); ok == 0 {
		return
	}
	dpi := uintptr(96)
	get := user32.NewProc("GetDpiForWindow")
	if get.Find() == nil {
		if n, _, _ := get.Call(source.ref.handle); n > 0 {
			dpi = n
		}
	}
	scale := func(v int) int { return v * int(dpi) / 96 }
	a := mi.Work
	ww, hh := int(a.R-a.L), int(a.B-a.T)
	w, h := min(scale(730), ww-16), min(scale(632), hh-16)
	x, y := int(a.L)+(ww-w)/2, int(a.T)+(hh-h)/2
	if corner {
		w = min(scale(482), ww-16)
		h = min(scale(568), hh-16)
		x = int(a.R) - w - 8
		y = int(a.B) - h - 8
	}
	user32.NewProc("SetWindowPos").Call(hwnd, ^uintptr(0), uintptr(x), uintptr(y), uintptr(w), uintptr(h), 0x10)
}

// Treat foreground meeting clients conservatively. No title or microphone inspection.
func isCallWindow(pid uint32) bool {
	h, e := windows.OpenProcess(windows.PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
	if e != nil {
		return false
	}
	defer windows.CloseHandle(h)
	buf := make([]uint16, 1024)
	n := uint32(len(buf))
	if windows.QueryFullProcessImageName(h, 0, &buf[0], &n) != nil {
		return false
	}
	switch strings.ToLower(filepath.Base(windows.UTF16ToString(buf))) {
	case "ms-teams.exe", "teams.exe", "zoom.exe", "wemeetapp.exe", "webex.exe", "ciscocollabhost.exe":
		return true
	}
	return false
}
