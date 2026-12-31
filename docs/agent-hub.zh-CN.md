# AgentFocus v0.7.0 预览版使用说明

适用于 Windows x64，需要 Microsoft Edge WebView2 运行时。[助手图标来源与校验值](agent-icons.md)可离线查看。本包的 EXE 和 VSIX 均未签名，自动更新已关闭。请保留原来的配置备份。

## 先体验一次抽卡

1. 退出旧版托盘。解压完整包，运行 AgentFocus-Setup.exe 进行当前用户安装，或直接运行 AgentFocus.exe。便携版启用接入后不要移动文件。
2. 右键托盘图标，打开「设置中心 → 助手中心」。点任意助手名称，例如 OpenCode。
3. 在「等待多久后弹出」选择「立即」，关闭「仅记录任务」，点「完成」再点「保存设置」。确保全局「自动打开休息窗口」已启用。
4. 再次打开该助手，点「模拟任务 · 10 秒」。无需连接模型。模拟遵循已保存的配置。其他任务仍在运行时不会提前回切。

## 选择接入方式

同一助手选一种接入方式即可，避免重复计数。检测结果来自可执行文件或配置目录，已配置表示本机有对应条目。实际连接还要看助手是否加载了配置并发出事件。

| 类型 | 工具 | 如何使用 |
|---|---|---|
| Hook | Codex、Claude Code、Gemini CLI、Cursor、GitHub Copilot CLI、Antigravity、Droid | 打开对应开关并保存，重启客户端，检查新加入的 Hook 和信任提示。 |
| 实验性 Hook | Windsurf、Trae | 先确认客户端支持相应事件和配置格式。 |
| 本地插件 | OpenCode、Pi | 保存后重启。OpenCode 需要支持 V1 对象入口或 V2 服务端插件。Pi 需要 agent_settled 事件。 |
| 配置叠加 | DeepSeek Harness | 保存后点开详情，复制生成的 dsh web --patch 命令在 PowerShell 启动 Web 版。桌面版需另行加载插件。 |
| ACP | OpenCode、Gemini CLI、GitHub Copilot CLI、Antigravity、Kimi Code、Goose、Qwen Code、Kiro CLI、Junie、OpenHands、Cline、Qoder CLI | 将详情里的命令和参数复制到 ACP 客户端的自定义助手配置。需先安装对应的 ACP 服务端。 |
| ACP 客户端 | Zed | 详情给出 OpenCode 示例。把条目合并到原 agent_servers 中，不要覆盖其他助手。任务记在服务端名下。 |
| VS Code 扩展 | Roo Code | 选择「从 VSIX 安装」，加载 AgentFocus-Roo.vsix。在本机 Windows 可信工作区启动 Roo Code。便携版在用户设置中填写 agentfocus.executable 绝对路径。 |
| 进程检测 | Aider、Amp、Continue CLI | 复制包装命令并追加一次性任务参数。常驻进程不能按每轮对话识别。 |
| 自定义 | 其他工具 | 使用 agentfocus.cjs 或 -hook 调用，为并发任务分配不同的任务 ID。 |

ACP 桥接只处理由它启动的本地标准输入输出连接。程序不会自动监听已打开的 IDE 或远程会话。推荐填写原生可执行文件的绝对路径。若使用 npm 命令包装脚本，改为 node.exe 加实际的 JavaScript 入口和参数。权限请求交给原客户端决定。

## 命令审查

Codex 和 Claude Code（仅 Bash 授权请求）可以允许一次、拒绝或跳过。Gemini CLI 仅支持在执行 Shell 命令前拦截，继续检查和跳过均保留原有授权流程。ACP 只提示等待授权。审查时命令会发到本机托盘并显示在屏幕上，Codex 转发原始事件。默认选中跳过。暂停跟踪或关闭 popupEnabled 后由客户端处理。

## 并行规则和移除

同一批任务中，第一个任务决定弹出延迟和推荐时长。全部任务在延迟结束前完成时不弹窗，也不抢焦点。最后一个任务决定是否回切，同时受全局设置和静默模式限制。10 秒模拟只验证本机链路，不代表第三方账号联调成功。

断开时在原安装位置关闭开关并保存。ACP 还需移除客户端里的启动配置，DeepSeek 需停用叠加配置，Roo Code 需卸载扩展。系统会保留配置备份。详见 [接口说明](agent-hub.md)。
