# AgentFocus 快速上手

Windows 10/11 x64。先退出旧版托盘程序，保留原配置。将整个项目放到固定目录，启动根目录的 AgentFocus.exe。右键托盘图标选「抽一张休息卡」即可试玩。只玩卡片也可直接打开 internal/deck/web/index.html，无需启动程序。

## 接入你的工具

在 Windows 托盘右键菜单的「语言 / Language」，或卡牌右上角的地球图标旁，可选简体中文、繁體中文、English 和日本語。两处共用一份偏好，保存在 `%APPDATA%\AgentFocus\language.txt`。语言切换不会重置当前活动、成绩或计时。已打开的权限对话框仍保持原语言，下次弹出时使用新语言。独立 HTML 版在浏览器中单独保存偏好。

当前采用生命周期 Hooks 和命令行事件，暂不支持直接连接 ACP。并行任务共用一副卡牌。回切倒计时期间收到新任务或暂停监听，应用会取消本次回切。

在项目根目录打开 PowerShell。只运行你需要的命令，完成后重启相应的 CLI，查看并确认新增的钩子。

| 工具 | 安装命令 | 事件 |
| --- | --- | --- |
| Claude Code | `node scripts/agents.cjs claude` | UserPromptSubmit → Stop、StopFailure 或 SessionEnd |
| Gemini CLI | `node scripts/agents.cjs gemini` | BeforeAgent → AfterAgent 或 SessionEnd |
| Codex | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/install.ps1` | UserPromptSubmit → Stop，原有权限弹窗保留 |

前两条命令需要 Node.js 18+。脚本会在用户目录的 .claude 或 .gemini 下更新 settings.json，修改已有文件时会先在同目录备份。仅支持标准 JSON。文件含注释或尾逗号时会中止，原文件保留。卸载时在原命令末尾加 ` --remove`，移动程序前请先卸载。新适配器只转发工具名、会话 ID 和事件名。权限请求留在各自的工具里处理。

其他能执行命令的 Agent 可在任务开始和结束时分别调用下面两条命令。并行任务使用不同 ID，同一任务的两次调用使用相同 ID。请将结束命令放在 finally 或同类清理步骤中。

```powershell
.\AgentFocus.exe -hook start demo-01
.\AgentFocus.exe -hook stop demo-01
```

## 玩一局

选 30 秒、1 分钟内、3 分钟内或不限，点「随机抽一张」。时长是活动预算，最长 5 分钟。移动鼠标或横向滑动查看不同角度。点击「开始活动」倒计时，可提前完成或换卡。收藏进度保存在当前浏览器。观察类活动无需相机权限。

Agent 全部完成后倒数 3 秒，优先切回首个任务开始时的前台窗口。应用仅在内存中记住窗口句柄与进程号。若在收到 Hook 前切换应用，记录的可能是其他窗口。原窗口失效时才按 ideTitle 匹配，Windows 也可能限制焦点切换。若漏发结束事件，暂停再恢复可清空跟踪状态。

CLI、VS Code 扩展和桌面端都需要在本机加载并信任对应的 Windows Hook。远程或 WSL 环境需要另行桥接。升级前请退出旧托盘程序及旧卡牌窗口。新版使用独立的 Chrome 卡牌配置，旧版收藏仍保留在原配置中。

新版默认打开卡牌。想继续使用原有网址，设 deckEnabled 为 false 后重启。Codex 旧转发器使用默认端口 27182。网页只展示活动数量、工具类别和暂停状态。

## 从源码构建

使用 go.mod 指定的 Go 版本，在 Windows PowerShell 运行以下命令。

```powershell
go test ./...
node --test scripts/agents.test.cjs
go build -trimpath -ldflags="-H windowsgui -s -w" -o AgentFocus.exe ./cmd/agentfocus
```

卡图已内嵌，无需安装 Blender。art/studio.py 是 Blender 5.3 建模及渲染脚本，会跳过已有输出。每个模型使用一张高清正面和 21 帧透明 WebP，按指针位置切换角度，配合 CSS 透视和反光。减少动态效果的系统设置会关闭翻转与视角联动。
