//go:build windows

package ui

import (
	"agentfocus/internal/locale"
	"context"
	"encoding/binary"
	"log"
	"runtime"
	"strings"
	"sync"
	"sync/atomic"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Approval dialog via Win32 TaskDialogIndirect (comctl32 v6 — requires the
// application manifest in cmd/agentfocus). Confined to this file.
//
// TASKDIALOGCONFIG and TASKDIALOG_BUTTON are declared #pragma pack(1) in the
// Windows headers (byte-packed, no padding). Go structs use natural alignment,
// which would insert padding after the uint32 fields and corrupt the layout
// (TaskDialogIndirect then returns E_INVALIDARG / 0x80070057). So we build the
// structures as raw byte buffers at the exact documented offsets.

var (
	comctl32               = windows.NewLazySystemDLL("comctl32.dll")
	procTaskDialogIndirect = comctl32.NewProc("TaskDialogIndirect")
)

// Custom button IDs (>= 100 to avoid colliding with common-button IDs).
const (
	idAllow = 101
	idDeny  = 102
	idSkip  = 103
)

const tdfAllowDialogCancellation = 0x0008

// putPtr / putU32 / putI32 write little-endian values at an offset.
func putPtr(b []byte, off int, p *uint16) {
	binary.LittleEndian.PutUint64(b[off:], uint64(uintptr(unsafe.Pointer(p))))
}
func putRaw(b []byte, off int, v uintptr) {
	binary.LittleEndian.PutUint64(b[off:], uint64(v))
}
func putU32(b []byte, off int, v uint32) {
	binary.LittleEndian.PutUint32(b[off:], v)
}

// buildButtons builds the packed TASKDIALOG_BUTTON array (12 bytes each:
// int32 id at 0, pointer at 4). Returns the buffer; texts must stay alive.
func buildButtons(ids []int32, texts []*uint16) []byte {
	const sz = 12
	buf := make([]byte, sz*len(ids))
	for i := range ids {
		binary.LittleEndian.PutUint32(buf[i*sz:], uint32(ids[i]))
		binary.LittleEndian.PutUint64(buf[i*sz+4:], uint64(uintptr(unsafe.Pointer(texts[i]))))
	}
	return buf
}

// showApprovalDialog shows the Allow/Deny/Skip task dialog and returns the
// user's choice. Must run on the UI goroutine.
var dialogIDs atomic.Uint64
var dialogContexts sync.Map
var postDialogMessage = user32.NewProc("PostMessageW")
var dialogTimer = windows.NewCallback(func(hwnd, msg, w, l, key uintptr) uintptr {
	if msg == 4 { // TDN_TIMER
		if v, ok := dialogContexts.Load(key); ok && v.(context.Context).Err() != nil {
			postDialogMessage.Call(hwnd, 0x400+102, idSkip, 0) // TDM_CLICK_BUTTON
		}
	}
	return 0
})

func showApprovalDialog(req ApprovalRequest) Decision {
	// Keep all UTF-16 strings alive for the duration of the call.
	title := mustUTF16("AgentFocus · " + req.Agent)
	labels := locale.Current()
	if req.Agent != "" {
		labels.Prompt = strings.ReplaceAll(labels.Prompt, "Codex", req.Agent)
		labels.Command = strings.ReplaceAll(labels.Command, "Codex", req.Agent)
		labels.SkipHint = strings.ReplaceAll(labels.SkipHint, "Codex", req.Agent)
	}
	if req.Mode == "decide" {
		switch locale.Code() {
		case "zh-CN":
			labels.Allow, labels.Deny, labels.SkipHint = "允许一次", "拒绝一次", "跳过后交给原客户端处理。"
		case "zh-TW":
			labels.Allow, labels.Deny, labels.SkipHint = "允許一次", "拒絕一次", "略過後交給原用戶端處理。"
		case "ja":
			labels.Allow, labels.Deny, labels.SkipHint = "今回のみ許可", "今回のみ拒否", "スキップすると元のクライアントに戻ります。"
		default:
			labels.Allow, labels.Deny, labels.SkipHint = "Allow once", "Deny once", "Skip to return this request to the original client."
		}
	}
	if req.Tool != "" {
		labels.Command = req.Tool
	}
	if req.Mode == "veto" {
		labels.Prompt = req.Agent + " · " + req.Tool
		labels.Allow, labels.SkipHint = "Continue", "Continue or Skip keeps normal permission checks. Deny blocks this call."
		switch locale.Code() {
		case "zh-CN":
			labels.Allow, labels.SkipHint = "继续检查", "继续检查或跳过均交给原客户端正常授权。拒绝会阻止本次调用。"
		case "zh-TW":
			labels.Allow, labels.SkipHint = "繼續檢查", "繼續檢查或略過均交給原用戶端正常授權。拒絕會阻擋本次呼叫。"
		case "ja":
			labels.Allow, labels.SkipHint = "確認を続ける", "続行またはスキップで 元のアプリの通常の確認に戻ります。拒否すると今回の実行を止めます。"
		}
	}

	instruction := mustUTF16(labels.Prompt)
	content := mustUTF16(buildContent(req.Command, labels))
	allow := mustUTF16(labels.Allow)
	deny := mustUTF16(labels.Deny)
	skip := mustUTF16(labels.Skip)

	ids := []int32{idAllow, idDeny, idSkip}
	texts := []*uint16{allow, deny, skip}
	btnBuf := buildButtons(ids, texts)

	// TASKDIALOGCONFIG packed layout, total 160 bytes.
	const cfgSize = 160
	cfg := make([]byte, cfgSize)
	putU32(cfg, 0, cfgSize) // cbSize
	// hwndParent (4), hInstance (12) left zero
	putU32(cfg, 20, tdfAllowDialogCancellation) // dwFlags
	// dwCommonButtons (24) zero
	putPtr(cfg, 28, title) // pszWindowTitle
	// pszMainIcon (36) zero
	putPtr(cfg, 44, instruction)                            // pszMainInstruction
	putPtr(cfg, 52, content)                                // pszContent
	putU32(cfg, 60, uint32(len(ids)))                       // cButtons
	putRaw(cfg, 64, uintptr(unsafe.Pointer(&btnBuf[0])))    // pButtons
	binary.LittleEndian.PutUint32(cfg[72:], uint32(idSkip)) // nDefaultButton
	// remaining fields (radio buttons, verification, expanded, footer,
	// callback, cxWidth) left zero.

	if req.Context != nil {
		key := uintptr(dialogIDs.Add(1))
		dialogContexts.Store(key, req.Context)
		defer dialogContexts.Delete(key)
		putU32(cfg, 20, tdfAllowDialogCancellation|0x800)
		putRaw(cfg, 140, dialogTimer)
		putRaw(cfg, 148, key)
	}
	var pressed int32
	ret, _, _ := procTaskDialogIndirect.Call(
		uintptr(unsafe.Pointer(&cfg[0])),
		uintptr(unsafe.Pointer(&pressed)),
		0, // pnRadioButton
		0, // pfVerificationFlagChecked
	)
	// Keep referenced buffers alive until the syscall has returned.
	runtime.KeepAlive(title)
	runtime.KeepAlive(instruction)
	runtime.KeepAlive(content)
	runtime.KeepAlive(allow)
	runtime.KeepAlive(deny)
	runtime.KeepAlive(skip)
	runtime.KeepAlive(btnBuf)

	if ret != 0 { // S_OK == 0
		log.Printf("[ui] TaskDialogIndirect failed (hr=%#x); defaulting to skip", ret)
		return DecisionSkip
	}
	switch pressed {
	case idAllow:
		return DecisionAllow
	case idDeny:
		return DecisionDeny
	default:
		return DecisionSkip
	}
}

// buildContent renders the dialog body showing the command, or a fallback.
func buildContent(command string, labels locale.Text) string {
	if command == "" {
		return labels.SkipHint
	}
	return labels.Command + "\n\n" + command + "\n\n" + labels.SkipHint
}

func mustUTF16(s string) *uint16 {
	p, err := windows.UTF16PtrFromString(s)
	if err != nil {
		p, _ = windows.UTF16PtrFromString("")
	}
	return p
}
