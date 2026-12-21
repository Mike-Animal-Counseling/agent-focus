# AgentFocus

[![CI](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml/badge.svg)](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Mike-Animal-Counseling/agent-focus)](https://github.com/Mike-Animal-Counseling/agent-focus/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Go](https://img.shields.io/badge/Go-1.27.5%2B-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6?logo=windows&logoColor=white)](https://github.com/Mike-Animal-Counseling/agent-focus)

**Code runs. You play.** Draw a timed activity while Codex, Claude Code or Gemini CLI works. AgentFocus runs in the Windows tray and brings your work window back when the last task finishes.

[![Watch the English demo of AgentFocus](docs/deck.webp)](docs/AgentFocus.mp4)

[Download for Windows](https://github.com/Mike-Animal-Counseling/agent-focus/releases/latest) · [24-second demo with sound](https://github.com/Mike-Animal-Counseling/agent-focus/releases/latest/download/AgentFocus.mp4) · [中文指南](docs/QUICKSTART.zh-CN.md)

## Install

1. Download **AgentFocus-Windows.zip** from the [latest release](https://github.com/Mike-Animal-Counseling/agent-focus/releases/latest) and extract it to a permanent folder on Windows 10 or 11. Exit the old tray app before upgrading.
2. Start **AgentFocus.exe**. Right-click its tray icon and choose **Draw a card** (抽一张休息卡) to try the deck. Chrome opens a dedicated window. If Chrome is unavailable, AgentFocus uses your default browser with limited window control.
3. Choose **Language** in the tray or use the globe menu on the deck. Switch between **简体中文 · 繁體中文 · English · 日本語** without losing your timer or score. The tray, countdown, deck and new Codex approval prompts share the same preference, saved in `%APPDATA%\AgentFocus\language.txt`. The initial language is Simplified Chinese.

To try the 12 activities without any agent or tray process, open **AgentFocus.html**. The standalone deck stores its own language and collection in the browser.

## Connect an agent

Run the matching command in PowerShell from the extracted folder. Restart the client, then review and trust the AgentFocus hooks. Claude Code and Gemini CLI registration needs Node.js 18+ and standard JSON settings. Append `--remove` to either Node command before moving your installation.

| Agent | Setup | Permissions |
|---|---|---|
| Codex | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\install.ps1` | Allow, deny or skip supported command requests in the AgentFocus dialog |
| Claude Code | `node scripts/agents.cjs claude` | Handled by Claude Code |
| Gemini CLI | `node scripts/agents.cjs gemini` | Handled by Gemini CLI |
| Other runners | Call `AgentFocus.exe -hook start job-1` before work and `AgentFocus.exe -hook stop job-1` on completion, failure or cancellation | Handled by the runner |

Use a unique ID for each concurrent job. Local terminal, IDE and desktop clients must load and trust the corresponding Windows hooks. Remote and WSL sessions require a bridge. Direct ACP connections are unsupported.

## What happens during a task

The first prompt opens the deck. Pick a time limit and draw a card for a 30-second to 5-minute game, melody or creative challenge. The time shown belongs to the activity. It does not predict model latency.

Overlapping jobs share the deck. After the last job ends, a three-second countdown returns you to the window that was in front when the first hook arrived. New work cancels the countdown. If the original window is gone, AgentFocus tries the configured title. Windows can restrict focus changes. Pause and resume tracking to clear a stale job after an unexpected client exit.

The deck uses a dedicated Chrome profile under `%LOCALAPPDATA%\AgentFocus\deck-profile`. Website mode keeps the earlier `relax-profile` and its collection.

## Build from source

Use Go 1.27.5 or a newer patched version on Windows.

```powershell
git clone https://github.com/Mike-Animal-Counseling/agent-focus.git
cd agent-focus
go test ./...
go vet ./...
go build -trimpath -ldflags="-H windowsgui" -o AgentFocus.exe ./cmd/agentfocus
```

## Configuration

Settings live in `%APPDATA%\AgentFocus\config.json` (created on first run):

| Key | Default | Meaning |
|---|---|---|
| `deckEnabled` | `true` | Use the bundled activity deck, including on upgrades |
| `ideTitle` | Visual Studio Code | Fallback title match when the original window cannot be restored |
| `relaxURLs` | douyin + xiaohongshu | Sites to open with deckEnabled set to false |
| `relaxEnabled` | `true` | Open the relax browser at all |
| `popupEnabled` | `true` | Show the approval dialog |
| `hookServerPort` | `27182` | Local HTTP port hooks POST to |

Edit it (the tray's "open config file" opens it for you), then restart AgentFocus.

---

## Project layout

```
cmd/agentfocus/      entry point + assembly; app icon/manifest resource (.syso)
internal/event/      event & action types (pure data)
internal/watcher/    HTTP hook server (httpserver.go); codex.go/fake.go are spare
internal/core/       state machine: events → actions
internal/actuator/   browser (relax), ide (foreground), dispatcher
internal/deck/       embedded activity deck and language preference endpoint
internal/locale/     shared language and native translations
internal/ui/         tray, approval dialog (TaskDialog), countdown toast
internal/config/     config struct + JSON load/save
scripts/             Codex installer and forwarder, Claude Code and Gemini CLI registration
```

See [FUTURE_TODO.md](FUTURE_TODO.md) for planned features and ideas.

---

## Build notes

- The build embeds `cmd/agentfocus/rsrc_windows_amd64.syso`, which bundles the **app icon** and a **manifest declaring comctl32 v6** — the approval dialog (`TaskDialogIndirect`) requires v6, so don't remove the syso/manifest.
- To regenerate the icon: `go run _probe/genicon/main.go internal/ui/icon.ico`, then rebuild the syso with [go-winres](https://github.com/tc-hib/go-winres).
- `go build ./...`, `go vet ./...`, and `go test ./...` should all pass.

---

## License

MIT (see LICENSE).

## Security and deployment

Read the [security policy](SECURITY.md) and [production requirements](docs/PRODUCTION_SECURITY.md) before deployment.
