package desktop

import (
	"agentfocus/scripts"
	"bytes"
	"fmt"
	"golang.org/x/sys/windows"
	"os"
	"path/filepath"
	"strings"
	"time"
	"unsafe"
)

func sameProcess(pid uint32) bool {
	if pid == 0 {
		return false
	}
	handle, e := windows.OpenProcess(windows.PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
	if e != nil {
		return false
	}
	defer windows.CloseHandle(handle)
	var path [32768]uint16
	n := uint32(len(path))
	file, e := os.Executable()
	return e == nil && windows.QueryFullProcessImageName(handle, 0, &path[0], &n) == nil && strings.EqualFold(file, windows.UTF16ToString(path[:n]))
}

// Only follow our own tray process. A shell that launches a standalone view may exit.
func watchParent(ptr unsafe.Pointer) {
	pid := os.Getppid()
	if pid <= 0 {
		return
	}
	parent, e := windows.OpenProcess(windows.SYNCHRONIZE|windows.PROCESS_QUERY_LIMITED_INFORMATION, false, uint32(pid))
	if e != nil {
		return
	}
	var path [32768]uint16
	n := uint32(len(path))
	file, _ := os.Executable()
	if windows.QueryFullProcessImageName(parent, 0, &path[0], &n) != nil || !strings.EqualFold(file, windows.UTF16ToString(path[:n])) {
		windows.CloseHandle(parent)
		return
	}
	hwnd := uintptr(ptr)
	go func() {
		defer windows.CloseHandle(parent)
		if status, e := windows.WaitForSingleObject(parent, windows.INFINITE); e == nil && status == windows.WAIT_OBJECT_0 {
			windows.NewLazySystemDLL("user32.dll").NewProc("PostMessageW").Call(hwnd, 0x10, 0, 0)
		}
	}()
}

// Two generations of operational metadata. No prompts, commands or workspace names.
func RecordLifecycle(kind string, recovered, fallback bool) {
	if kind != "start" && kind != "exit" {
		return
	}
	path := filepath.Join(filepath.Dir(Path()), "auth", "runtime.log")
	if link(filepath.Dir(path)) || link(path) || link(path+".1") {
		return
	}
	var data []byte
	if info, e := os.Stat(path); e == nil {
		if !info.Mode().IsRegular() {
			return
		}
		if info.Size() > 65536-128 {
			if os.Rename(path, path+".1") != nil {
				return
			}
		} else {
			data, e = os.ReadFile(path)
			if e != nil {
				return
			}
		}
	}
	data = fmt.Appendf(data, "%s %s recovered=%t fallback=%t\n", time.Now().UTC().Format(time.RFC3339), kind, recovered, fallback)
	_ = atomic(path, data)
}

func uninstallFiles(home, source string) error {
	exe := filepath.Join(Base(), "AgentFocus.exe")
	if !filepath.IsAbs(home) || !filepath.IsAbs(Base()) || link(Base()) || strings.EqualFold(exe, source) || !knownPreview(exe, source) {
		return fmt.Errorf("unrecognized installation")
	}
	p := Read()
	prior := map[string]bool{}
	for _, id := range managed {
		file := target(home, id)
		raw, e := os.ReadFile(file)
		if e != nil && !os.IsNotExist(e) {
			return e
		}
		prior[id] = connected(raw, id, exe)
	}
	if e := save(home, exe, "", p, prior); e != nil {
		return e
	}
	if !knownPreview(exe, source) {
		return fmt.Errorf("installation changed")
	}
	if e := os.Remove(exe); e != nil {
		return e
	}
	probe := filepath.Join(Base(), "hook_probe.ps1")
	if !link(probe) {
		if data, e := os.ReadFile(probe); e == nil && bytes.Equal(data, scripts.Codex) {
			_ = os.Remove(probe)
		}
	}
	return nil
}

// Run from a separate setup copy. Preserve user preferences and third-party files.
func Uninstall(source string) {
	unlock, e := Lock("instance")
	if e != nil {
		Alert("Quit AgentFocus first.")
		return
	}
	defer unlock()
	panel, e := Lock("panel")
	if e != nil {
		Alert("Close Settings first.")
		return
	}
	defer panel()
	home, e := os.UserHomeDir()
	if e != nil {
		return
	}
	title, _ := windows.UTF16PtrFromString("AgentFocus")
	message, _ := windows.UTF16PtrFromString("Remove the installed AgentFocus executable and disconnect managed integrations? Preferences, shortcuts and manual integrations will be kept.")
	result, e := windows.MessageBox(0, message, title, windows.MB_YESNO|windows.MB_DEFBUTTON2|windows.MB_ICONQUESTION)
	if e != nil || result != 6 {
		return
	}
	if e := uninstallFiles(home, source); e != nil {
		Alert("Could not complete removal. Check installation ownership and permissions.")
		return
	}
	Alert("AgentFocus removed. Remove any remaining shortcuts and manual integrations separately.")
}
