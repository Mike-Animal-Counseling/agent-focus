# AgentFocus v0.7.1 预览版使用说明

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
| 配置叠加 | DeepSeek Harness | 保存后点开详情，复制生成的 dsh web --patch 命令在 PowerShell 启动 Web 版。授权适配仅支持网页版。 |
| ACP | OpenCode、Gemini CLI、GitHub Copilot CLI、Antigravity、Kimi Code、Goose、Qwen Code、Kiro CLI、Junie、OpenHands、Cline、Qoder CLI | 将详情里的命令和参数复制到 ACP 客户端的自定义助手配置。需先安装对应的 ACP 服务端。 |
| ACP 客户端 | Zed | 详情给出 OpenCode 示例。把条目合并到原 agent_servers 中，不要覆盖其他助手。任务记在服务端名下。 |
| VS Code 扩展 | Roo Code | 选择「从 VSIX 安装」，加载 AgentFocus-Roo.vsix。在本机 Windows 可信工作区启动 Roo Code。便携版在用户设置中填写 agentfocus.executable 绝对路径。 |
| 进程检测 | Aider、Amp、Continue CLI | 复制包装命令并追加一次性任务参数。常驻进程不能按每轮对话识别。 |
| 自定义 | 其他工具 | 使用 agentfocus.cjs 或 -hook 调用，为并发任务分配不同的任务 ID。 |

ACP 桥接只处理由它启动的本地标准输入输出连接。程序不会自动监听已打开的 IDE 或远程会话。推荐填写原生可执行文件的绝对路径。若使用 npm 命令包装脚本，改为 node.exe 加实际的 JavaScript 入口和参数。默认由原客户端处理授权。

## 审查设置

打开助手中心，选择具体助手并保存。Codex 和 Claude Code 可交回客户端授权。Gemini 的每条 Shell 命令检查改为默认关闭。静默模式也会关闭审查弹窗。

ACP 单次授权须在提供方的助手详情里开启，保存后重启 ACP 连接。仅接管活动会话中具备明确单次允许、单次拒绝选项和可完整显示参数的请求。工具参数可能含敏感信息。跳过、超时或托盘不可用时交还原客户端；任务取消时回复 cancelled。目录测试使用本地模拟对端，不能代替各助手真实账号联调。

### 升级与接入

退出旧版托盘，运行新版安装器。便携版覆盖程序后，在助手中心保存一次即可刷新已启用的 Codex、Claude Code、Gemini CLI 和 DeepSeek 接入。保存后重启对应客户端。所有授权开关均为开启即启用。Gemini 的 Shell 检查关闭时，保存会移除本安装注册的 BeforeTool。

- Claude Code 在真正发出授权请求时支持 Bash、Edit、Write、MultiEdit、NotebookEdit 和命名的 MCP 工具。参数不完整、过长或需要交互的问题交回原客户端。只决定本次请求。
- DeepSeek Harness 网页版需要按详情里的 `dsh web --patch` 命令启动。插件收到授权事件且能匹配当前会话、工具名和调用 ID 时才弹窗。跳过或匹配失败会交回原网页授权流程。该功能为实验性，受宿主版本、插件作用域和回调顺序影响，桌面版不在接入范围。
- Custom Agent 通过 Node SDK 的 `review({tool, detail, signal})` 接入。仅 `allow` 表示批准，`deny` 拒绝，`skip` 继续原生检查。取消操作后不要执行原请求。

超出 8 KiB 审查上限的内容交回原客户端处理。完整文件内容和工具参数可能出现在本机屏幕上，请注意共享屏幕时的隐私。排队和显示合计限时 90 秒。

弹窗默认选中「跳过」。暂停跟踪或关闭 `popupEnabled` 后由客户端处理。Gemini CLI 的 Hook 只能拦截 Shell 命令，继续检查和跳过均保留原生授权。

## 并行规则和移除

同一批任务中，第一个任务决定弹出延迟和推荐时长。全部任务在延迟结束前完成时不弹窗，也不抢焦点。最后一个任务决定是否回切，同时受全局设置和静默模式限制。10 秒模拟只验证本机链路，不代表第三方账号联调成功。

断开时在原安装位置关闭开关并保存。ACP 还需移除客户端里的启动配置，DeepSeek 需停用叠加配置，Roo Code 需卸载扩展。系统会保留配置备份。详见 [接口说明](agent-hub.md)。
