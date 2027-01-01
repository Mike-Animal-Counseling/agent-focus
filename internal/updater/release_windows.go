package updater

import (
	"agentfocus/internal/winpath"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

var Publisher string // SHA-256 of the pinned publisher certificate, set at build time
const project = "Mike-Animal-Counseling/agent-focus"
const verifyScript = "$ErrorActionPreference='Stop';$s=Get-AuthenticodeSignature -LiteralPath $env:AF_BINARY;if($s.Status -ne 'Valid' -or !$s.TimeStamperCertificate){exit 1};$h=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($s.SignerCertificate.RawData)).Replace('-','');if($h -ne $env:AF_PUBLISHER){exit 2}"

func Trusted(file string) bool {
	if len(Publisher) != 64 || !winpath.Plain(file) {
		return false
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command", verifyScript)
	cmd.Env = append(os.Environ(), "AF_BINARY="+file, "AF_PUBLISHER="+Publisher)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Run() == nil
}
func permitted(u *url.URL) bool {
	if u.Scheme != "https" || u.User != nil {
		return false
	}
	switch u.Host {
	case "api.github.com", "github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com":
		return true
	}
	return false
}
func fetch(ctx context.Context, raw string, cap int64) ([]byte, error) {
	c := http.Client{Timeout: 90 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error {
		if !permitted(req.URL) || len(via) > 4 {
			return invalid
		}
		return nil
	}}
	req, e := http.NewRequestWithContext(ctx, "GET", raw, nil)
	if e != nil || !permitted(req.URL) {
		return nil, invalid
	}
	r, e := c.Do(req)
	if e != nil {
		return nil, e
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, invalid
	}
	data, e := io.ReadAll(io.LimitReader(r.Body, cap+1))
	if int64(len(data)) > cap {
		return nil, invalid
	}
	return data, e
}

type asset struct{ Name, Digest string }

func matches(data []byte, digest string) bool {
	return fmt.Sprintf("sha256:%x", sha256.Sum256(data)) == digest
}
func Check(ctx context.Context, exe, current string) (string, error) {
	if !Trusted(exe) {
		return "preview", nil
	}
	raw, e := fetch(ctx, "https://api.github.com/repos/"+project+"/releases/latest", 1<<20)
	if e != nil {
		return "", e
	}
	var r struct {
		Tag               string `json:"tag_name"`
		Assets            []asset
		Draft, Prerelease bool
	}
	if json.Unmarshal(raw, &r) != nil || r.Draft || r.Prerelease {
		return "", invalid
	}
	if !newer(r.Tag, current) {
		return "current", nil
	}
	base := "https://github.com/" + project + "/releases/download/" + r.Tag + "/"
	var digest, delta string
	name := "from-v" + current + ".afd"
	for _, a := range r.Assets {
		if a.Name == "AgentFocus.exe" {
			digest = a.Digest
		}
		if a.Name == name {
			delta = a.Digest
		}
	}
	if !strings.HasPrefix(digest, "sha256:") {
		return "", invalid
	}
	var data []byte
	if delta != "" {
		if patch, e := fetch(ctx, base+name, limit); e == nil && matches(patch, delta) {
			if old, e := os.ReadFile(exe); e == nil {
				data, _ = Apply(old, patch)
			}
		}
	}
	if !matches(data, digest) {
		data, e = fetch(ctx, base+"AgentFocus.exe", limit)
		if e != nil || !matches(data, digest) {
			return "", invalid
		}
	}
	path := exe + ".next.exe"
	if !updatePaths(exe) {
		return "", invalid
	}
	f, e := os.CreateTemp(filepath.Dir(exe), ".af-stage-*.exe")
	if e != nil {
		return "", e
	}
	defer os.Remove(f.Name())
	_, e = f.Write(data)
	closeErr := f.Close()
	if e != nil || closeErr != nil || !Trusted(f.Name()) {
		return "", invalid
	}
	if e = os.Rename(f.Name(), path); e != nil {
		return "", e
	}
	if !updatePaths(exe) {
		return "", invalid
	}
	marker, err := os.CreateTemp(filepath.Dir(exe), ".af-pending-*")
	if err != nil {
		return "", err
	}
	defer os.Remove(marker.Name())
	_, err = marker.WriteString(digest)
	closed := marker.Close()
	if err != nil || closed != nil {
		return "", invalid
	}
	if e = os.Rename(marker.Name(), path+".pending"); e != nil {
		return "", e
	}
	return "staged", nil
}

// Only the installed executable may replace itself. The staged binary acts
// as the helper while Windows holds the previous image open.
func Launch(exe string) bool {
	if !updatePaths(exe) {
		return false
	}
	next := exe + ".next.exe"
	if _, e := os.Stat(next); e != nil || !Trusted(exe) || !Trusted(next) {
		return false
	}
	if _, err := os.Stat(exe + ".previous"); !os.IsNotExist(err) {
		return false
	}
	old, e1 := os.ReadFile(exe)
	staged, e2 := os.ReadFile(next)
	if e1 != nil || e2 != nil {
		return false
	}
	pending := next + ".pending"
	digest, err := os.ReadFile(pending)
	if err != nil || !matches(staged, string(digest)) {
		return false
	}
	if sha256.Sum256(old) == sha256.Sum256(staged) {
		_ = os.Remove(pending)
		_ = os.Remove(next)
		return false
	}
	return exec.Command(next, "-apply").Start() == nil
}
func Install(dir string) error {
	exe := filepath.Join(dir, "AgentFocus.exe")
	if !updatePaths(exe) {
		return invalid
	}
	self, e := os.Executable()
	if e != nil || !strings.EqualFold(self, exe+".next.exe") || !Trusted(self) || !Trusted(exe) {
		return invalid
	}
	pending := self + ".pending"
	digest, err := os.ReadFile(pending)
	src, readErr := os.ReadFile(self)
	if err != nil || readErr != nil || !matches(src, string(digest)) || os.Remove(pending) != nil {
		return invalid
	}
	return swap(exe, src, Trusted, func(arg string) *exec.Cmd { return exec.Command(exe, arg) })
}
func updatePaths(exe string) bool {
	for _, suffix := range []string{"", ".previous", ".ready", ".next.exe", ".next.exe.pending"} {
		if !winpath.Plain(exe + suffix) {
			return false
		}
	}
	return true
}
func replaceRetry(from, to string) error {
	var err error
	for i := 0; i < 80; i++ {
		if !winpath.Plain(from) || !winpath.Plain(to) {
			return invalid
		}
		if err = os.Rename(from, to); err == nil {
			return nil
		}
		time.Sleep(150 * time.Millisecond)
	}
	return err
}
func swap(exe string, src []byte, verify func(string) bool, command func(string) *exec.Cmd) error {
	if !updatePaths(exe) {
		return invalid
	}
	backup, marker := exe+".previous", exe+".ready"
	if _, e := os.Lstat(backup); !os.IsNotExist(e) {
		return invalid
	}
	// Never remove the installed image until the complete candidate is verified.
	f, e := os.CreateTemp(filepath.Dir(exe), ".af-verify-*.exe")
	if e != nil {
		return e
	}
	defer os.Remove(f.Name())
	_, e = f.Write(src)
	closed := f.Close()
	if e != nil || closed != nil || !verify(f.Name()) || !updatePaths(exe) {
		return invalid
	}
	if e = os.Remove(marker); e != nil && !os.IsNotExist(e) {
		return e
	}
	if e = os.Link(exe, backup); e != nil {
		return e
	}
	if e = replaceRetry(f.Name(), exe); e != nil {
		_ = os.Remove(backup)
		return e
	}
	restore := func() error {
		if e := replaceRetry(backup, exe); e != nil {
			return fmt.Errorf("rollback failed, previous image retained: %w", e)
		}
		return command("-rollback").Start()
	}
	if !verify(exe) {
		return restore()
	}
	child := command("-verify-start")
	if e = child.Start(); e != nil {
		return restore()
	}
	done := make(chan error, 1)
	go func() { done <- child.Wait() }()
	for i := 0; i < 120; i++ {
		select {
		case <-done:
			return restore()
		case <-time.After(250 * time.Millisecond):
		}
		if _, e = os.Stat(marker); e == nil && updatePaths(exe) {
			_ = os.Remove(marker)
			_ = os.Remove(backup)
			return nil
		}
	}
	_ = child.Process.Kill()
	<-done
	return restore()
}
