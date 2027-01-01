package desktop

import (
	"agentfocus/scripts"
	"bytes"
	"encoding/json"
	"fmt"
	"golang.org/x/sys/windows"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"unsafe"
)

type Diagnostic struct{ Path, Version, Config, Check string }

// Inspect PE version resources without running third-party programs.
func fileVersion(path string) string {
	if !strings.EqualFold(filepath.Ext(path), ".exe") || strings.HasPrefix(path, "\\") {
		return ""
	}
	n, err := windows.GetFileVersionInfoSize(path, nil)
	if err != nil || n < 16 || n > 4<<20 {
		return ""
	}
	data := make([]byte, n)
	if windows.GetFileVersionInfo(path, 0, n, unsafe.Pointer(&data[0])) != nil {
		return ""
	}
	var v *[4]uint32
	var size uint32
	if windows.VerQueryValue(unsafe.Pointer(&data[0]), "\\", unsafe.Pointer(&v), &size) != nil || size < 16 || v == nil || v[0] != 0xfeef04bd {
		return ""
	}
	return fmt.Sprintf("%d.%d.%d.%d", v[2]>>16, v[2]&65535, v[3]>>16, v[3]&65535)
}
func hookCheck(raw []byte, a, exe string, veto bool) string {
	switch {
	case plugin(a):
		if bytes.Equal(raw, pluginData(a, exe)) {
			if a == "deepseek" {
				p, e := os.ReadFile(patchFile())
				if e != nil || !bytes.Equal(p, patchData()) {
					return "repair"
				}
			}
			return "ok"
		}
	case a == "codex":
		probe, e := os.ReadFile(filepath.Join(filepath.Dir(exe), "hook_probe.ps1"))
		next, err := codexBlock(raw, exe, true)
		if e == nil && err == nil && bytes.Equal(probe, scripts.Codex) && bytes.Equal(next, raw) && bytes.Count(raw, []byte(first)) == 1 {
			return "ok"
		}
	default:
		next, e := updateJSON(raw, exe, a, true, veto)
		var before, after any
		if e == nil && json.Unmarshal(bytes.TrimPrefix(raw, []byte{239, 187, 191}), &before) == nil && json.Unmarshal(next, &after) == nil && reflect.DeepEqual(before, after) {
			return "ok"
		}
	}
	return "repair"
}
