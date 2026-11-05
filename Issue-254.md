# Agent P5：终端会话、输出与进程生命周期

[执行 Issue #254](https://github.com/ShaoClean/Alune/issues/254) · [总计划 #248](Issue-248) · [P4](Issue-253) · [代码 PR #265](https://github.com/ShaoClean/Alune/pull/265)

2026-11-05（北京时间）。P5 基于 P4 的 `18a7e60`，提交 [0513847](https://github.com/ShaoClean/Alune/commit/05138473fb787816fb2f20e4ed6305247121a3c3)。本机实现及验收通过，远端矩阵在运行；未合并、未发布。

## 入口和生命周期

- 独立 Node Agent 仅接受已登记的本机仓库资源，不接受客户端指定的 cwd、可执行文件或窗口 ID。协议 1.4 增加 `terminals.create/list/input/resize/ack/close`；协商到 1.3 及以前不会公布这些能力。终端操作回执只在会话内保存，不记录命令行或输出。
- 桌面显式选用 `?terminalExecutor=agent`，每个已认证的窗口通道有自己的 AgentSession。旧版 Socket.IO 和 SSH 客户端仍可用；二者与新路径复用会话规则。桌面退出、删除登记和 Worktree 删除均检查同一个注册表。P7 负责远端 Agent 部署，P8 决定默认入口。
- 每窗口最多 8 个终端；控制消息与 PTY 数据分别处理。每个终端只允许一个待解析输出包，xterm 完成解析后按序 ACK。单包最多 16 KiB，64 KiB 暂停读，256 KiB 为上限。可靠事件的传输确认与终端解析确认独立。超过传输上限或超时会显式停止，不自动重放输入。
- shell 由独立 worker 持有，控制走 IPC，输出走管道。父进程退出或被杀时，worker 监测 IPC 断开并回收 shell/前台作业；正常退出等待 OS 进程和输出管道都关闭。会话不跨重启恢复；已断线 SSH 通道不声称远程命令已成功结束。

## 验收记录

| 场景 | 实际结果 |
| --- | --- |
| macOS arm64，Node 22.23.3，工作区 | 协议/SDK 23 项通过；Agent 103 项通过、3 项既有条件跳过；服务端 372 项、Web 326 项通过。浏览器依赖和包边界检查通过。 |
| 源码真实 stdio | 并发创建两个终端、暂缓 A 的 ACK、B 读取文件/resize 正常；恢复 A 后按序收到输出，退出码 7、关闭确认与移除事件正确。EOF 正常退出、强制结束 Agent 两种情形下前台 Node 作业 PID 均消失，重启为空且不能继续输入旧会话。 |
| 兼容及 RPC 网关 | 同一真实 PTY 集成套件在两条入口分别运行。验证登记路径、窗口隔离、SSH 通道隔离、Ctrl+C、stty resize、删除确认、输出上限、关闭期间取消、前后台作业清理。Windows 特有 SSH 用例留给 Windows runner。 |
| 独立发行包 | macOS arm64 自带官方 Node 22.22.0，1,229 个文件散列通过，包内真实 PTY 输入/resize/逐终端 ACK/退出/关闭通过；SQLite 与仓库读写、恢复回归通过。 |
| 桌面打包 | 本地 macOS arm64 安装包真实 xterm 输入、12,000 行历史、面板隐藏/恢复、alternate screen、缩放、确认取消、exit 0/7、应用正常退出通过。早期冒烟发现主动断开 IPC 后未必触发子进程 close，改为分别等待进程退出及管道关闭后重测通过。 |
| 四平台矩阵 | [独立 Agent 包](https://github.com/ShaoClean/Alune/actions/runs/41978365167)、[真实终端与桌面包](https://github.com/ShaoClean/Alune/actions/runs/41978365642)，结果待核对。 |

复验入口：[stdio 生命周期](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/packages/agent/tests/terminals.test.cjs)、[双入口 SSH/PTY 集成](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/apps/server/test/terminal.integration.cjs)、[桌面确认和历史](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/apps/desktop/src/terminal-smoke.cjs)。

### 首轮跨平台与补充验收（0513847）

- Linux x64、macOS arm64/x64 的独立包及桌面终端 job 全部通过。Windows 的双窗口、旧/新网关与 SSH 集成通过；桌面安装包在 12,000 行输出及缩放后执行 `exit /b 0`，界面显示已断开，未正确显示退出码。[Windows 桌面日志](https://github.com/ShaoClean/Alune/actions/runs/41978365642/job/127082446929)。
- Windows 独立 Agent 的正常终端、Agent 强制结束后回收前台进程均通过；stdio EOF 回收超过 3 秒导致 Agent 非零退出。[Windows 独立 Agent 日志](https://github.com/ShaoClean/Alune/actions/runs/41978365167/job/127082444875)。以上两项不算通过。
- macOS 另用隔离 Electron 验收驱动加载打包后的同一 app.asar：发送单行粘贴并读取标记文件，多行粘贴弹出预览，取消生效；关闭仓库标签再从仓库列表重开，终端 ID 与历史输出均保留。完整测试进程正常退出。
