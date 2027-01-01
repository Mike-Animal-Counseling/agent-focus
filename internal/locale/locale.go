// Package locale shares a single display language between the tray and local deck.
package locale

import (
	"os"
	"path/filepath"
	"strings"
	"sync"
)

type Text struct {
	Draw, Pause, Resume, Settings, Quit, Language           string
	Countdown, Prompt, Command, SkipHint, Allow, Deny, Skip string
}

var catalog = map[string]Text{
	"zh-CN": {"抽一张休息卡", "暂停 AgentFocus", "恢复 AgentFocus", "设置中心", "退出", "语言", "任务已完成，%d 秒后返回工作窗口", "Codex 正在等待授权", "Codex 请求执行以下命令", "跳过后由 Codex 继续询问。", "允许", "拒绝", "跳过"},
	"zh-TW": {"抽一張休息卡", "暫停 AgentFocus", "繼續 AgentFocus", "設定中心", "結束", "語言", "任務已完成，%d 秒後返回工作視窗", "Codex 正在等待授權", "Codex 要求執行以下指令", "略過後由 Codex 繼續詢問。", "允許", "拒絕", "略過"},
	"en":    {"Draw a card", "Pause AgentFocus", "Resume AgentFocus", "Settings", "Quit", "Language", "Task complete. Returning in %d s", "Codex needs your approval", "Codex wants to run this command", "Skip to use the usual Codex prompt.", "Allow", "Deny", "Skip"},
	"ja":    {"カードを引く", "一時停止", "再開", "設定", "終了", "言語", "タスク完了。%d 秒後に戻ります", "Codex が許可を求めています", "実行するコマンド", "スキップすると Codex 側で確認できます。", "許可", "拒否", "スキップ"},
}

var mu sync.RWMutex
var code = "zh-CN"
var file string
var changed = make(chan struct{}, 1)

func Load(configPath string) {
	mu.Lock()
	defer mu.Unlock()
	if configPath == "" {
		return
	}
	file = filepath.Join(filepath.Dir(configPath), "language.txt")
	data, err := os.ReadFile(file)
	if lang := strings.TrimSpace(string(data)); err == nil && Valid(lang) && lang != code {
		code = lang
		select {
		case changed <- struct{}{}:
		default:
		}
	}
}
func Valid(lang string) bool   { _, ok := catalog[lang]; return ok }
func Code() string             { mu.RLock(); defer mu.RUnlock(); return code }
func Current() Text            { return catalog[Code()] }
func Changes() <-chan struct{} { return changed }
func Set(lang string) error {
	if !Valid(lang) {
		return os.ErrInvalid
	}
	mu.Lock()
	defer mu.Unlock()
	if lang == code {
		return nil
	}
	if file != "" {
		temp, err := os.CreateTemp(filepath.Dir(file), "language-*.tmp")
		if err != nil {
			return err
		}
		defer os.Remove(temp.Name())
		_, err = temp.WriteString(lang)
		closeErr := temp.Close()
		if err != nil {
			return err
		}
		if closeErr != nil {
			return closeErr
		}
		if err = os.Rename(temp.Name(), file); err != nil {
			return err
		}
	}
	code = lang
	select {
	case changed <- struct{}{}:
	default:
	}
	return nil
}
