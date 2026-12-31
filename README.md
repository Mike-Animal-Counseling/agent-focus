# AgentFocus

[![CI](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml/badge.svg)](https://github.com/Mike-Animal-Counseling/agent-focus/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Mike-Animal-Counseling/agent-focus)](https://github.com/Mike-Animal-Counseling/agent-focus/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Go](https://img.shields.io/badge/Go-1.27.5%2B-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6?logo=windows&logoColor=white)](https://github.com/Mike-Animal-Counseling/agent-focus)

**Code runs. You play.** AgentFocus is a Windows tray app that opens a deck of short games while your coding agent works. When the last task finishes, your game pauses and focus returns to your work window.

[![Draw a foil card, race through Aurora Rally, explore Agent Hub and ACP and meet PIP. Click for the 24-second English trailer with sound.](docs/deck.webp)](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/AgentFocus.mp4)

[**Windows installer · 0.7 preview**](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/AgentFocus-Setup.exe) · [Portable ZIP](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/AgentFocus-Windows.zip) · [Standalone HTML](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/AgentFocus.html) · [English trailer ↗](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/AgentFocus.mp4) · [中文指南](docs/QUICKSTART.zh-CN.md)

**Unsigned preview** for Windows x64 with WebView2. Automatic updates are disabled. Check [SHA256SUMS](https://github.com/Mike-Animal-Counseling/agent-focus/releases/download/v0.7.0/SHA256SUMS) before running. [Stable v0.5.0](https://github.com/Mike-Animal-Counseling/agent-focus/releases/tag/v0.5.0) remains available.

## What's new in v0.7.0

- **Agent Hub.** Open Settings → Agent Hub to connect a tool, check live activity or simulate a ten-second task. The [connection guide](docs/agent-hub.md) covers 26 profiles including clients and generic runners.
- **ACP over stdio.** Launch a compatible agent through the bridge. Track concurrent sessions and pending permissions. The original client handles decisions. Choose one connection per agent to avoid counting work twice.
- **Command review.** Review Codex and Claude Code Bash requests while you play. Gemini CLI shell calls can be blocked, with final permission checks left to Gemini. The Codex adapter now reads the configured port.
- **[Desktop setup](docs/desktop-preview.md).** Choose a language, configure focus return and manage local settings from the tray.

The trailer uses simulated activity in the real Hub UI. Tests use local fixtures and an ACP peer. Individual provider accounts and versions have not all been tested.

## Inside the deck

- **Four 3D games.** Swerve through neon gates in Aurora Rally, steer a ship in Nebula Drift, time your flippers in Pulse Pinball or build a permanent home in Cloud Isles.
- **396 cards.** Draw a foil, search 124 games across 21 categories, or make your own challenge pack.
- **Meet PIP.** Feed your companion, unlock new looks and pop PIP into a floating window in supported browsers.
- **One break across agents.** Track Codex, Claude Code and Gemini CLI together. See a local time estimate and pick up where you left off on the next task.

## Install

1. Quit the previous tray. Run **AgentFocus-Setup.exe** or extract the entire portable ZIP to a permanent folder. Choose your agents in **Settings → Agent Hub**, save and restart the clients to review hook trust.
2. Start **AgentFocus.exe**. Right-click its tray icon and choose **Draw a card** (抽一张休息卡) to try the deck. Chrome opens a dedicated window. If Chrome is unavailable, AgentFocus uses your default browser with limited window control.
3. Choose **Language** in the tray or use the globe menu on the deck. Switch between **简体中文 · 繁體中文 · English · 日本語** without losing your timer or score. The tray, countdown, deck and command prompts share the same preference, saved in `%APPDATA%\AgentFocus\language.txt`. The initial language is Simplified Chinese.

To play without a tray process, open **AgentFocus.html**. The standalone deck stores its own language and collection in the browser.

## The 396-card deck

Draw at random or open **Arcade** to choose a game. Browse 124 games across 21 categories, each with three levels (372 game cards), plus 12 original breaks and 12 wild cards. Existing collection IDs and personal bests are preserved. The shuffle avoids the last 20 game families when possible and favors cards you haven't collected.

Search for a game or category, or hit **Shuffle** to draw from just the visible entries. Try landing on the moon, baking bread, running a cargo dock, sliding across ice, herding frogs, protecting a forest from fire, flipping mirrors, running a café or untangling threads. Wild cards combine 12 formats with 16 characters, 16 props and 16 twists. Tap one row to reroll just that ingredient. Copy your draft from the results before leaving it. Drafts are not saved to disk.

## The Waiting Universe

**3D arcade** opens Aurora Rally, Nebula Drift, Pulse Pinball and Cloud Isles. Use the pointer or arrow keys. In Cloud Isles choose a tool, tap a plot and drag to rotate. Islands persist locally.

**My universe** contains a turn-based expedition, a companion, trophies, a card studio and the live task dashboard. Defeat a boss every fifth room, choose upgrades and start again after a defeat. Feed PIP to unlock finishes. In browsers with Document Picture-in-Picture support, open the optional desktop buddy from its panel. Each new work period grants one free strike in an active expedition. Each random draw can trigger weather, supplies, a boss or a secret flight. The five foil tiers N/R/SR/SSR/UR have 49/30/15/5/1 percent odds. No purchases.

Card Studio can export or append a JSON pack of up to 40 challenges built from existing games and levels. Imported names and goals are text only. Review your own text before sharing. Packs, scores, islands and checkpoints stay in the current browser profile. The standalone HTML and the tray profile have separate storage.

The task dashboard shows per-agent counts and estimated time left. The tray keeps up to 64 successful durations in memory and uses the median of runs longer than the elapsed time, preferring the same session after three matching samples. With no samples the estimate starts at one minute. It never sends prompts or session IDs to the deck. Estimates guide the initial time filter and do not control desktop focus.

When the last task ends the game pauses in the reused window. A new work period resumes it. After a reload the 3D games restore scene state, while older games restart the board with the remaining clock and supported arcade score. Writing drafts stay in memory. The manual resume button lets you play outside a task.

## Agent Hub · 0.7.0 preview

Open **Settings → Agent Hub** in the tray. Search 25 named tools plus a custom entry. The hub manages 12 hook or plugin integrations, provides 12 overlapping ACP launch presets and includes per-agent delays, break lengths and focus preferences. Zed uses a client configuration, Roo Code uses a separate VSIX, and Aider, Amp and Continue CLI use process tracking. Windsurf and Trae are experimental. [See support levels and test coverage](docs/agent-hub.md).

## Manual connections for the portable preview

Skip this section if you used Agent Hub. Run the matching command in PowerShell from the extracted folder. Restart the client, then review and trust the AgentFocus hooks. Claude Code and Gemini CLI registration needs Node.js 18+ and standard JSON settings. Append `--remove` to either Node command before moving your installation.

| Agent | Setup | Permissions |
|---|---|---|
| Codex | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\install.ps1` | Allow, deny or skip supported command requests in the AgentFocus dialog |
| Claude Code | `node scripts/agents.cjs claude` | Allow once, deny or skip Bash permission requests |
| Gemini CLI | `node scripts/agents.cjs gemini` | Block a shell call or continue to normal Gemini checks |
| Other runners | Call `AgentFocus.exe -hook start job-1` before work and `AgentFocus.exe -hook stop job-1` on completion, failure or cancellation | Handled by the runner |

Refresh old hooks with Repair or rerun the matching registration script. The new adapters use the local hook port. See [command review and privacy](docs/agent-hub.md#command-review).

Use a unique ID for each concurrent job. Local terminal, IDE and desktop clients must load and trust the corresponding Windows hooks. Remote and WSL sessions require a bridge. The 0.7.0 preview supports ACP stdio through a local bridge configured in the client.

## What happens during a task

The first prompt opens the deck. The task indicator estimates how much time is left. Each card shows its own play time, from 30 seconds to 5 minutes. Choose a different time limit whenever you like.

Overlapping jobs share the deck. After the last job ends, a three-second countdown returns you to the window that was in front when the first hook arrived. New work cancels the countdown. If the original window is gone, AgentFocus tries the configured title. Windows can restrict focus changes. Pause and resume tracking to clear a stale job after an unexpected client exit.

The deck uses a dedicated Chrome profile under `%LOCALAPPDATA%\AgentFocus\deck-profile`. Website mode keeps the earlier `relax-profile` and its collection.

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
