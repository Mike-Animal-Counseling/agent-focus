# AgentFocus

[![CI](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml/badge.svg)](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Mike-Animal-Counseling/agent-focus?include_prereleases)](https://github.com/Mike-Animal-Counseling/agent-focus/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Go](https://img.shields.io/badge/Go-1.27.5%2B-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6?logo=windows&logoColor=white)](https://github.com/Mike-Animal-Counseling/agent-focus)

**Code runs. You play.** AgentFocus is a Windows tray app that turns long coding tasks into short game breaks. Track your agents, review requests and jump back to your editor when work finishes.

[![Draw a foil card, race through Aurora Rally, check four tasks and review a file edit. Play the English trailer with sound.](docs/deck.webp)](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/AgentFocus.mp4)

[**Windows installer · 0.8.0 preview**](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/AgentFocus-Setup.exe) · [Portable ZIP](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/AgentFocus-Windows.zip) · [Standalone HTML](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/AgentFocus.html) · [v0.8.0 trailer ↗](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/AgentFocus.mp4) · [中文指南](docs/QUICKSTART.zh-CN.md)

**Unsigned preview** for Windows x64 with WebView2. Automatic updates are disabled. Check [SHA256SUMS](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.8.0/SHA256SUMS) before running. [Stable v0.5.0](https://github.com/Mike-Animal-Counseling/agent-focus/releases/tag/v0.5.0) remains available.

**New in v0.8.0** · [Task center and focus controls](docs/v0.8.0-preview.md)

- **Track** active jobs, elapsed time and pending requests from the tray.
- **Review** commands, file changes and tool arguments for [supported agents](#agents-and-approvals). Press Esc to hand the decision back.
- **Return** to your editor after the last task. Switch away from the deck and AgentFocus leaves your focus alone.

## Inside the deck

- **Four 3D games.** Swerve through neon gates in Aurora Rally, steer a ship in Nebula Drift, time your flippers in Pulse Pinball or build a permanent home in Cloud Isles.
- **396 cards.** Draw a foil, search 124 games across 21 categories, or make your own challenge pack.
- **Meet PIP.** Feed your companion, unlock new looks and pop PIP into a floating window in supported browsers.
- **One break across agents.** Track Codex, Claude Code and Gemini CLI together. See a local time estimate and pick up where you left off on the next task.

## Install

1. Quit the previous tray. Run **AgentFocus-Setup.exe** or extract the entire portable ZIP to a permanent folder. Choose your agents in **Settings → Agent Hub**, save and restart your clients. After a portable upgrade, save once to refresh managed connections.
2. Start **AgentFocus.exe**. Right-click its tray icon and choose **Draw a card** (抽一张休息卡) to try the deck. The native deck uses WebView2. You can switch to browser mode in Settings.
3. Choose **Language** in the tray or use the globe menu on the deck. Switch between **简体中文 · 繁體中文 · English · 日本語** without losing your timer or score. The tray, countdown, deck and command prompts share the same preference, saved in `%APPDATA%\AgentFocus\language.txt`. The initial language is Simplified Chinese.

To play without a tray process, open **AgentFocus.html**. The standalone deck stores its own language and collection in the browser.

## The 396-card deck

Draw at random or open **Arcade** to choose a game. Browse 124 games across 21 categories, each with three levels (372 game cards), plus 12 original breaks and 12 wild cards. Existing collection IDs and personal bests are preserved. The shuffle avoids the last 20 game families when possible and favors cards you haven't collected.

Search for a game or category, or hit **Shuffle** to draw from just the visible entries. Try landing on the moon, baking bread, running a cargo dock, sliding across ice, herding frogs, protecting a forest from fire, flipping mirrors, running a café or untangling threads. Wild cards combine 12 formats with 16 characters, 16 props and 16 twists. Tap one row to reroll just that ingredient. Copy your draft from the results before leaving it. Drafts are not saved to disk.

## The Waiting Universe

**3D arcade** opens Aurora Rally, Nebula Drift, Pulse Pinball and Cloud Isles. Use the pointer or arrow keys. In Cloud Isles choose a tool, tap a plot and drag to rotate. Islands persist locally.

**My universe** contains a turn-based expedition, a companion, trophies, a card studio and the live task dashboard. Defeat a boss every fifth room, choose upgrades and start again after a defeat. Feed PIP to unlock finishes. In browsers with Document Picture-in-Picture support, open the optional desktop buddy from its panel. Each new work period grants one free strike in an active expedition. Each random draw can trigger weather, supplies, a boss or a secret flight. The five foil tiers N/R/SR/SSR/UR have 49/30/15/5/1 percent odds. No purchases.

Card Studio can export or append a JSON pack of up to 40 challenges built from existing games and levels. Imported names and goals are text only. Review your own text before sharing. Packs, scores, islands and checkpoints stay in the current browser profile. The standalone HTML and the tray profile have separate storage.

Time estimates use up to 64 successful runs in memory, preferring similar sessions, projects and task types. With fewer than three qualifying samples, you see elapsed time only. The deck receives aggregate activity without prompts, paths or session IDs.

When the last task ends the game pauses in the reused window. A new work period resumes it. After a reload the 3D games restore scene state, while older games restart the board with the remaining clock and supported arcade score. Writing drafts stay in memory. The manual resume button lets you play outside a task.

## Agents and approvals

Choose **one connection per agent** in Settings → Agent Hub. **Review** lets you allow once, deny once or skip to the client. **Tracking only** leaves all decisions in the client.

| Agent | Connection | Approval in AgentFocus |
|---|---|---|
| Codex | Hook | Review commands |
| Claude Code | Hook | Review Bash, file edits and MCP calls |
| DeepSeek Harness Web | Plugin via `dsh web --patch` | Review matched calls · experimental |
| Gemini CLI | Hook | Block shell calls only · opt-in |
| Cursor, GitHub Copilot CLI, Antigravity, Droid | Hook | Tracking only |
| Windsurf, Trae | Experimental hook | Tracking only |
| OpenCode, Pi | Plugin | Tracking only |
| Kimi Code, Goose, Qwen Code, Kiro CLI, JetBrains Junie, OpenHands, Cline, Qoder CLI | ACP via stdio | Review · opt-in, experimental |
| OpenCode, Gemini CLI, GitHub Copilot CLI, Antigravity | Alternative ACP connection | Review · opt-in, experimental |
| Zed | ACP client | Follows the connected agent |
| Roo Code | VS Code extension (VSIX) | Tracking only |
| Aider, Amp, Continue CLI | One-shot process wrapper | Tracking only |
| Custom Agent | Node SDK or CLI events | Review via SDK `review()` only |

ACP requires matching one-time options and complete tool input. Unmatched requests stay with the client. Coverage is tested with local fixtures, not every vendor account or version.

[Setup and privacy](docs/agent-hub.md) · [中文接入指南](docs/agent-hub.zh-CN.md)

## What happens during a task

The deck waits five seconds by default so quick jobs can finish quietly. Choose a different delay in Agent Hub or turn on **Do not disturb** to track work without interruptions.

Overlapping jobs share the deck. By default, a three-second countdown starts after the last job finishes if the deck is still in front. New work cancels it. AgentFocus checks the captured window and process before switching. Windows can restrict focus changes.

The native deck and browser profiles keep separate game progress. Use **Task center** in the tray to return to a recognized work window manually.

## Build from source

Use Go 1.27.5 or a newer patched version on Windows.

```powershell
git clone https://github.com/Mike-Animal-Counseling/agent-focus.git
cd agent-focus
go test ./...
node --test scripts/arcade.test.cjs
go vet ./...
go build -trimpath -ldflags="-H windowsgui" -o AgentFocus.exe ./cmd/agentfocus
```

## Configuration

Settings live in `%APPDATA%\AgentFocus\config.json` (created on first run):

| Key | Default | Meaning |
|---|---|---|
| `deckEnabled` | `true` | Use the bundled activity deck, including on upgrades |
| `ideTitle` | Visual Studio Code | Legacy setting. Automatic return requires a valid captured window. |
| `relaxURLs` | douyin + xiaohongshu | Sites to open with deckEnabled set to false |
| `relaxEnabled` | `true` | Open the relax browser at all |
| `popupEnabled` | `true` | Show the approval dialog |
| `hookServerPort` | `27182` | Preferred loopback port. A free port is selected if occupied. |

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
internal/ui/         tray, fallback dialog and countdown toast
internal/config/     config struct + JSON load/save
scripts/             Codex installer and forwarder, Claude Code and Gemini CLI registration
```

See [FUTURE_TODO.md](FUTURE_TODO.md) for planned features and ideas.

---

## Build notes

- The build embeds `cmd/agentfocus/rsrc_windows_amd64.syso`, which bundles the **app icon** and a **manifest declaring comctl32 v6** — the fallback dialog (`TaskDialogIndirect`) requires v6, so don't remove the syso/manifest.
- To regenerate the icon: `go run _probe/genicon/main.go internal/ui/icon.ico`, then rebuild the syso with [go-winres](https://github.com/tc-hib/go-winres).
- `go build ./...`, `go vet ./...`, and `go test ./...` should all pass.

---

## License

MIT (see LICENSE).

## Security and deployment

Read the [security policy](SECURITY.md) and [production requirements](docs/PRODUCTION_SECURITY.md) before deployment.
