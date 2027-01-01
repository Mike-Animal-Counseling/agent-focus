# AgentFocus · Windows preview

See [0.8.0 development preview](v0.8.0-preview.md) for the task center, review, focus and removal guide.

This build is unsigned. Automatic updates and manual update installation are disabled. The current public release remains separate.

## Try it

1. Exit the previous AgentFocus tray process. Keep your existing settings and game profile. Install the [WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) if it is missing.
2. Run AgentFocus-Setup.exe. Pick a language and enable only the agents you want to connect. Setup uses the current Windows user, creates a Start menu shortcut and backs up modified agent files. For safety, the preview refuses to replace an existing installed executable. To try the app without installing hooks, launch AgentFocus.exe directly.
3. Restart the selected agent and review its hook prompts. CLI integration requires supported lifecycle hooks. An editor or desktop app must actually emit these events. No ACP server is required.
4. Use the tray settings to change window mode, return delay, lost-task timeout and power saving. Restart the tray after changing the window mode or delay. Reopen the deck after changing power saving.
5. Before removing the app, disconnect agents from the same copy, save, quit the tray and close the deck. Remove only the installed program files and shortcut. Keep the app data and backup files if you plan to return.

For a local demo, run these PowerShell commands from the application directory with the tray running.

~~~powershell
.\AgentFocus.exe -hook start demo
.\AgentFocus.exe -hook heartbeat demo
.\AgentFocus.exe -hook stop demo
~~~

## Data boundaries

The tray uses %APPDATA%\AgentFocus. The per-user installation lives in %LOCALAPPDATA%\Programs\AgentFocus. The deck uses a separate WebView2 profile. Browser mode and different hook ports have independent storage. To continue an older browser save, use the original browser profile and port. Version 1 checkpoints upgrade on resume using the remaining time, score and scene where available. New saves include 3D state or a bounded game input replay. Text drafts are excluded. High-frequency games can fall back to score and time after 18,000 recorded events. Replay may vary with timing and viewport.

CPU and RAM describe the tray when launched from its menu. The cache figure covers the native deck, settings and review profiles’ Cache, Code Cache and GPUCache folders. Cleanup skips linked paths and locked files and targets entries older than seven days. A check runs when the deck opens above 256 MiB. Task expiry defaults to 120 minutes without a lifecycle signal. Expiry clears stale activity without forcing a foreground switch. Generic adapters can send heartbeats for long jobs.

## Maintainers

Use scripts/build.ps1 for local previews. Install Playwright, Pillow and Playwright Chromium before running scripts/desktop_test.py. The test uses fixture data for agent availability and resource numbers. Windows CI checks layout, colors, all card mounts, selected checkpoint reloads and old checkpoint migration.

For a formal build, run scripts/release.ps1 -Thumbprint <certificate-thumbprint> in a clean Windows tree with the SDK SignTool on PATH and a trusted code signing certificate in CurrentUser\My. The script checks tests, signs the application with SHA-256 and a timestamp, and verifies both executables before promoting the staging directory to dist. Pass -Previous <signed-exe> -PreviousVersion v0.6.0 to generate a verified delta. Publish only verified artifacts. The preview cannot update itself into a signed release.

Installed signed builds check the latest stable GitHub release on request or at startup if enabled. A delta is optional. Downloads require a release asset digest, a valid timestamped signature and a matching pinned certificate. Rotation needs a manual installer. Restart applies the staged binary and waits for the hook listener. A failed startup attempts to restore the previous executable. If interrupted during file replacement, keep the .previous file for manual recovery. A real two-version signed upgrade must be validated before public release.
