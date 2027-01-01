package ui

import (
	"agentfocus/internal/locale"
	_ "embed"
	"log"
	"os/exec"

	"github.com/getlantern/systray"
)

//go:embed icon.ico
var trayIcon []byte

// TrayController wires the system tray menu to the rest of the app. All fields
// are supplied by the caller (cmd/agentfocus) so the ui package stays decoupled
// from core/watcher concrete types.
func TasksLabel() string {
	switch locale.Code() {
	case "zh-CN":
		return "任务中心"
	case "zh-TW":
		return "任務中心"
	case "ja":
		return "タスクセンター"
	}
	return "Task center"
}

type TrayController struct {
	Tasks    func()
	OpenDeck func()
	Settings func()
	// SetEnabled toggles the engine (pause/resume).
	SetEnabled func(enabled bool)
	// ConfigPath is the path to config.json, opened by the menu.
	ConfigPath string
	// Quit performs an orderly shutdown (context cancel + watcher stop). It is
	// invoked before systray.Quit on the "退出" menu item.
	Quit func()
}

// Run starts the systray event loop. It BLOCKS until the tray exits, so it must
// be called on the main goroutine (systray requirement on Windows/macOS).
func (t *TrayController) Run() {
	systray.Run(t.onReady, t.onExit)
}

func (t *TrayController) onReady() {
	systray.SetIcon(trayIcon)
	systray.SetTitle("AgentFocus")
	systray.SetTooltip("AgentFocus")

	labels := locale.Current()
	mTasks := systray.AddMenuItem(TasksLabel(), "")
	mDeck := systray.AddMenuItem(labels.Draw, "")
	mToggle := systray.AddMenuItem(labels.Pause, "")
	languageTitle := func() string {
		name := locale.Current().Language
		if name == "Language" {
			return name
		}
		return name + " / Language"
	}
	mLanguage := systray.AddMenuItem(languageTitle(), "")
	picks := map[string]*systray.MenuItem{}
	for _, option := range [][2]string{{"zh-CN", "简体中文"}, {"zh-TW", "繁體中文"}, {"en", "English"}, {"ja", "日本語"}} {
		key := option[0]
		item := mLanguage.AddSubMenuItemCheckbox(option[1], "", locale.Code() == key)
		picks[key] = item
		go func() {
			for range item.ClickedCh {
				if err := locale.Set(key); err != nil {
					log.Print("Could not save language")
				}
			}
		}()
	}
	mConfig := systray.AddMenuItem(labels.Settings, "")
	systray.AddSeparator()
	mQuit := systray.AddMenuItem(labels.Quit, "")

	go func() {
		paused := false
		for {
			select {
			case <-locale.Changes():
				labels = locale.Current()
				mDeck.SetTitle(labels.Draw)
				mTasks.SetTitle(TasksLabel())
				mConfig.SetTitle(labels.Settings)
				mQuit.SetTitle(labels.Quit)
				mLanguage.SetTitle(languageTitle())
				if paused {
					mToggle.SetTitle(labels.Resume)
				} else {
					mToggle.SetTitle(labels.Pause)
				}
				for code, item := range picks {
					if code == locale.Code() {
						item.Check()
					} else {
						item.Uncheck()
					}
				}
			case <-mTasks.ClickedCh:
				if t.Tasks != nil {
					t.Tasks()
				}
			case <-mDeck.ClickedCh:
				if t.OpenDeck != nil {
					t.OpenDeck()
				}
			case <-mToggle.ClickedCh:
				paused = !paused
				if paused {
					mToggle.SetTitle(locale.Current().Resume)
					if t.SetEnabled != nil {
						t.SetEnabled(false)
					}
					log.Printf("[tray] paused")
				} else {
					mToggle.SetTitle(locale.Current().Pause)
					if t.SetEnabled != nil {
						t.SetEnabled(true)
					}
					log.Printf("[tray] resumed")
				}

			case <-mConfig.ClickedCh:
				if t.Settings != nil {
					t.Settings()
				} else {
					t.openConfig()
				}

			case <-mQuit.ClickedCh:
				log.Printf("[tray] quit requested")
				if t.Quit != nil {
					t.Quit()
				}
				systray.Quit()
				return
			}
		}
	}()
}

func (t *TrayController) onExit() {
	log.Printf("[tray] exited")
}

// openConfig opens the config file with the OS default program.
func (t *TrayController) openConfig() {
	if t.ConfigPath == "" {
		log.Printf("[tray] no config path to open")
		return
	}
	// cmd /c start "" <path> — the empty title arg avoids start treating a
	// quoted path as a window title.
	cmd := exec.Command("cmd", "/c", "start", "", t.ConfigPath)
	// Hide the transient cmd.exe console window so it doesn't flash on screen.
	hideChildWindow(cmd)
	if err := cmd.Start(); err != nil {
		log.Printf("[tray] failed to open config %s: %v", t.ConfigPath, err)
		return
	}
	go func() { _ = cmd.Wait() }()
	log.Printf("[tray] opened config %s", t.ConfigPath)
}
