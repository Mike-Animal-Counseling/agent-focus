# AgentFocus 0.7.0 · Agent Hub preview

Windows x64, WebView2. This local preview is unsigned. The installer accepts the known 0.6.0 and 0.7.0 previews or the identical build, backs up the replaced file and refuses unknown existing executables. Quit the previous tray before upgrading. Keep the executable name AgentFocus-Setup.exe to launch setup, or run AgentFocus.exe -setup. The portable executable also supports -settings.

## Choose one connection per agent

Start the tray, open Settings → Agent Hub, then click the agent name. The list distinguishes local detection, configuration, active work and ACP permission waits. Detection uses command discovery or configuration directories and is only a hint. A configured hook still needs to load in the actual agent. The 10-second simulation exercises the local tray, not the vendor client.

| Transport | Profiles | Setup and limits |
|---|---|---|
| Hooks | Codex, Claude Code, Gemini CLI | Enable and save. Restart the client and review hook trust. See command review below. |
| Hooks | Cursor, GitHub Copilot CLI, Antigravity, Droid | Local user config. Cursor uses beforeSubmitPrompt/stop, Copilot CLI uses userPromptSubmitted/agentStop/sessionEnd. Antigravity starts at PreInvocation and ignores child conversations with a different root. Droid respects existing standalone hook files. |
| Experimental hooks | Windsurf Cascade, Trae | Check your client’s hook schema before enabling. Uses trajectory_id or session_id. These clients have changed formats across versions. |
| Plugin | OpenCode | Global .config/opencode/plugins/agentfocus.js. Requires the V1 object entrypoint or V2 server plugin API. |
| Plugin | DeepSeek Harness | Save and use the generated **dsh web --patch** command. No silent changes to the base Cordis profile. The desktop client must load the overlay separately. |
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

Each session/prompt request is counted until its matching result or error. Cancellation waits for the provider reply or process exit. Permission requests are observed and forwarded without approval decisions. Local events use random identifiers. The bridge never sends prompts, tool inputs or answers to the tray. Lines over 8 MiB pass through without inspection. Tracking is bounded to 2,048 simultaneous prompts and a best-effort 4,096-event queue. Start the tray before the client. Stale tasks expire if the bridge is killed.

## Custom tools

~~~powershell
.\AgentFocus.exe -hook generic start job-1
.\AgentFocus.exe -hook generic heartbeat job-1
.\AgentFocus.exe -hook generic stop job-1
~~~

Use a different job ID for concurrent tasks. The optional Node SDK calls stop on success or failure. No npm install is needed.

~~~js
const {createAgentFocus} = require('./agentfocus.cjs')
const focus = createAgentFocus({agent: 'generic'})
async function run(task) {
  return focus.track(task)
}
~~~

## Command review

The native dialog defaults to Skip. Codex can forward command requests. [Claude Code PermissionRequest](https://code.claude.com/docs/en/hooks#permissionrequest) is limited to Bash. Allow applies to this request only. [Gemini CLI BeforeTool](https://geminicli.com/docs/hooks/reference/#beforetool) can block a run_shell_command call. Continue and Skip both preserve the ordinary Gemini permission flow. ACP only reports pending decisions.

Claude and Gemini lifecycle events carry session metadata. Review hooks additionally send the command to the authenticated local tray, where it may appear on screen. Codex forwards its original hook payload. Pause tracking or set popupEnabled to false to leave decisions to your client. If the tray is unavailable or the review times out, the adapters issue no approval. After a port change, restart the tray. Refresh older adapters in Agent Hub or rerun the manual setup scripts.

## Validation and removal

Go tests cover settings round trips, rollback, ID separation, interrupted prompts and bounded parsing. The Node tests use synthetic plugin contexts. The Windows process test uses a local ACP peer, independent temporary app data and no provider account. The native UI test checks setup and the OpenCode switch. These tests do not certify individual vendor releases.

To disconnect, turn off managed switches and save before moving the executable. Remove generated launch configurations from your client. Unload the Harness overlay before deleting its files. Keep backups if you edited configuration manually.

### Interface references

[ACP prompt turns](https://agentclientprotocol.com/protocol/v1/prompt-turn) · [OpenCode server plugins](https://opencode.ai/docs/build/plugins/server/) · [DeepSeek Harness plugins](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/index.md) · [DeepSeek sessions](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/session/README.md) · [Copilot hooks](https://docs.github.com/en/copilot/reference/hooks-reference) · [Antigravity hooks](https://antigravity.google/docs/hooks/) · [Cursor hooks](https://cursor.com/docs/hooks) · [Droid hooks](https://docs.factory.com/harness/hooks) · [Zed](https://zed.dev/docs/ai/external-agents)
