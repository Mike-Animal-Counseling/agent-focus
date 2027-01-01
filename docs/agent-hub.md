# AgentFocus 0.8.0 · Agent Hub preview

Windows x64, WebView2. This preview is unsigned. The installer accepts the known 0.6.0, 0.7.0 and 0.7.1 previews or the identical build, backs up the replaced file and refuses unknown existing executables. Quit the previous tray before upgrading. Keep the executable name AgentFocus-Setup.exe to launch setup, or run AgentFocus.exe -setup. The portable executable also supports -settings.

## Choose one connection per agent

Start the tray, open Settings → Agent Hub, then click the agent name. The list distinguishes local detection, configuration, active work and ACP permission waits. Detection uses command discovery or configuration directories and is only a hint. A configured hook still needs to load in the actual agent. The 10-second simulation exercises the local tray, not the vendor client.

| Transport | Profiles | Setup and limits |
|---|---|---|
| Hooks | Codex, Claude Code, Gemini CLI | Enable and save. Restart the client and review hook trust. See approval settings below. |
| Hooks | Cursor, GitHub Copilot CLI, Antigravity, Droid | Local user config. Cursor uses beforeSubmitPrompt/stop, Copilot CLI uses userPromptSubmitted/agentStop/sessionEnd. Antigravity starts at PreInvocation and ignores child conversations with a different root. Droid respects existing standalone hook files. |
| Experimental hooks | Windsurf Cascade, Trae | Check your client’s hook schema before enabling. Uses trajectory_id or session_id. These clients have changed formats across versions. |
| Plugin | OpenCode | Global .config/opencode/plugins/agentfocus.js. Requires the V1 object entrypoint or V2 server plugin API. |
| Plugin | DeepSeek Harness | Save and use the generated **dsh web --patch** command. No silent changes to the base Cordis profile. Web only. Desktop approval is unsupported. |
| Plugin | Pi | Global extension for versions with agent_settled. An intermediate retry does not end a task. |
| ACP stdio | Kimi Code, Goose, Qwen Code, Kiro CLI, JetBrains Junie, OpenHands, Cline, Qoder CLI | Copy the launch configuration from Agent Hub into an ACP client. Requires the provider’s ACP-capable CLI. |
| Alternative ACP stdio | OpenCode, Gemini CLI, Copilot CLI, Antigravity | Disable hooks or plugins for that agent before switching to ACP to avoid duplicate counts. |
| ACP client | Zed | Copy the OpenCode example into agent_servers, merging existing entries. Activity appears under the provider name. |
| VS Code | Roo Code | Install the optional unsigned AgentFocus-Roo.vsix from the preview bundle in a trusted local Windows workspace. Activate Roo Code and reload VS Code. Set agentfocus.executable in user settings for a portable installation. Uninstall the extension to disconnect. |
| Process | Aider, Amp, Continue CLI | Wrap a one-shot command. A long-running terminal or IDE process does not expose individual prompts. |
| Hook SDK | Custom Agent | Call start/heartbeat/stop or use agentfocus.cjs from the bundle. |

## Runtime behavior

The first task sets the opening delay and preferred activity duration. If the group finishes before the delay, the deck stays closed and focus is left alone. The final task controls whether to restore focus, subject to the global switch and silent mode. Pausing or new work cancels a pending return. Settings apply to subsequent work. Simulation respects saved settings and can therefore stay silent.

Agent Hub shows relative state from the local tray. Offline means the tray could not be reached. It does not mean the agent provider is offline. The installation switches manage local configuration, never credentials or third-party accounts. The settings UI does not run arbitrary text as a command.

## ACP client example

Launch AgentFocus as the child process of an ACP client. It starts the actual server and relays newline-delimited JSON-RPC over stdin/stdout. Use absolute native executable paths for both commands. For npm shims, use node.exe followed by the package’s actual JavaScript entrypoint and arguments. No implicit shell, downloads, ACP-over-HTTP or remote discovery.

~~~json
{
  "command": "AgentFocus.exe",
  "args": ["-acp", "opencode", "--", "opencode", "acp"]
}
~~~

Each session/prompt request is counted until its matching result or error. Cancellation waits for the provider reply or process exit. By default the bridge forwards permission requests to the client and reports only status with random task IDs. Opting in to ACP review sends eligible tool inputs, session and request IDs to the local tray for a decision. Lines over 8 MiB pass through without inspection. Tracking is bounded to 2,048 simultaneous prompts and a best-effort 4,096-event queue. Start the tray before the client. Stale tasks expire if the bridge is killed.

## Custom tools

~~~powershell
.\AgentFocus.exe -hook generic start job-1
.\AgentFocus.exe -hook generic heartbeat job-1
.\AgentFocus.exe -hook generic stop job-1
~~~

Use a different job ID for concurrent tasks. The optional Node SDK calls stop on success or failure. No npm install is needed.

~~~js
const {createAgentFocus} = require('./integrations/agentfocus.cjs')
const focus = createAgentFocus({agent: 'generic'})
async function run(task) {
  return focus.track(task)
}
~~~

## Approval settings

Select an agent in Settings → Agent Hub and save your preferences.

- Codex and Claude Code can defer all decisions to the client. Gemini shell checks now require explicit opt-in. Quiet mode suppresses review dialogs.
- For ACP, enable one-time decisions on the **provider profile** and restart the bridge. This is independent of native hooks. A client profile such as Zed uses the provider's setting.
- Only active sessions with complete, bounded tool input and one unambiguous pair of allow-once and reject-once options qualify. Tool inputs may contain sensitive values and are shown on screen. Persistent options remain in the client. Skip, timeout and unavailability forward the original request. Session cancellation returns the ACP cancelled outcome.
- Test the Windows dialog locally with `python -B scripts/bridge_test.py ./AgentFocus.exe --dialogs`. It uses an isolated profile and a synthetic OpenCode peer. Protocol tests cover the catalog, not individual provider releases.

### Hook, web plugin and SDK adapters

**Upgrade** · Quit the old tray. Open Agent Hub in the new build, save once and restart the clients. This refreshes enabled Codex, Claude Code, Gemini CLI and DeepSeek adapters, including portable upgrades. Older Claude Bash matchers are replaced only for this executable. For Gemini CLI, saving the managed connection removes the shell hook when its switch is off.

- Claude Code uses [PermissionRequest](https://code.claude.com/docs/en/hooks#permissionrequest) for Bash, Edit, Write, MultiEdit, NotebookEdit and named MCP tools (`mcp__server__tool`). Only requests emitted by the client are eligible. Interactive questions, unsupported forms and oversized inputs stay in Claude. No permission rules are saved.
- DeepSeek Harness Web requires the generated `dsh web --patch` overlay. The plugin matches a live session's tool call by ID and tool name before answering [approval/request](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/approval.md). A skipped or unmatched request continues to the next handler. A withdrawn request is cancelled. This is experimental. Host scope and handler order can keep requests in the web UI. Desktop is outside this integration.
- For a Node integration use `createAgentFocus({executable}).review({tool, detail, signal})` from `integrations/agentfocus.cjs` with the default generic profile. Await the result. Grant only on `allow`, reject on `deny`, and use native checks on `skip`. An aborted signal withdraws the request. Never treat a missing decision as consent.

The local dialog can display file contents and tool arguments. Inputs exceeding the 8 KiB review budget stay in the original client without truncation. Enable it only where screen privacy is appropriate. The 90-second deadline includes queue time. Review adapters send input through stdin and an authenticated loopback endpoint. They do not add it to the task dashboard.

### Manual setup for portable builds

Skip these commands if Agent Hub manages your connection. From the extracted folder, use `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\install.ps1` for Codex or `node scripts/agents.cjs claude` / `node scripts/agents.cjs gemini` for standard JSON settings with Node.js 18+. Append `--remove` to either Node command before moving the folder.

The dialog defaults to Skip. [Gemini BeforeTool](https://geminicli.com/docs/hooks/reference/#beforetool) can block a shell call. Continue and Skip preserve Gemini's own checks. Pause tracking or turn off `popupEnabled` to leave decisions in your client. Restart the tray after a port change.

## Validation and removal

Go tests cover settings round trips, rollback, ID separation, interrupted prompts and bounded parsing. The Node tests use synthetic plugin contexts. The Windows process test uses a local ACP peer, independent temporary app data and no provider account. The native UI test checks setup and the OpenCode switch. These tests do not certify individual vendor releases.

To disconnect, turn off managed switches and save before moving the executable. Remove generated launch configurations from your client. Unload the Harness overlay before deleting its files. Keep backups if you edited configuration manually.

### Interface references

[ACP prompt turns](https://agentclientprotocol.com/protocol/v1/prompt-turn) · [OpenCode server plugins](https://opencode.ai/docs/build/plugins/server/) · [DeepSeek Harness plugins](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/index.md) · [DeepSeek sessions](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/session/README.md) · [Copilot hooks](https://docs.github.com/en/copilot/reference/hooks-reference) · [Antigravity hooks](https://antigravity.google/docs/hooks/) · [Cursor hooks](https://cursor.com/docs/hooks) · [Droid hooks](https://docs.factory.com/harness/hooks) · [Zed](https://zed.dev/docs/ai/external-agents)
