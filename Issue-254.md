# Agent P5：终端会话、输出与进程生命周期

[执行 Issue #254](https://github.com/ShaoClean/Alune/issues/254) · [总计划 #248](Issue-248) · [P4](Issue-253) · [代码 PR #265](https://github.com/ShaoClean/Alune/pull/265)

2026-11-05（北京时间）。P5 基于 P4 的 `18a7e60`，提交 [0513847](https://github.com/ShaoClean/Alune/commit/05138473fb787816fb2f20e4ed6305247121a3c3)。首轮结果、Windows 修复及复验见下文。最终提交 [cad0347](https://github.com/ShaoClean/Alune/commit/cad03472365b8a9f86e5421fc3fcad3d9945b7e6) 已通过 P5 四平台验收；PR 未合并、未发布。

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
| 四平台矩阵 | [独立 Agent 包](https://github.com/ShaoClean/Alune/actions/runs/41978365167)、[真实终端与桌面包](https://github.com/ShaoClean/Alune/actions/runs/41978365642)，首轮结果见下文。 |

复验入口：[stdio 生命周期](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/packages/agent/tests/terminals.test.cjs)、[双入口 SSH/PTY 集成](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/apps/server/test/terminal.integration.cjs)、[桌面确认和历史](https://github.com/ShaoClean/Alune/blob/05138473fb787816fb2f20e4ed6305247121a3c3/apps/desktop/src/terminal-smoke.cjs)。

### 首轮跨平台与补充验收（0513847）

- Linux x64、macOS arm64/x64 的独立包及桌面终端 job 全部通过。Windows 的双窗口、旧/新网关与 SSH 集成通过；桌面安装包在 12,000 行输出及缩放后执行 `exit /b 0`，界面显示已断开，未正确显示退出码。[Windows 桌面日志](https://github.com/ShaoClean/Alune/actions/runs/41978365642/job/127082446929)。
- Windows 独立 Agent 的正常终端、Agent 强制结束后回收前台进程均通过；stdio EOF 回收超过 3 秒导致 Agent 非零退出。[Windows 独立 Agent 日志](https://github.com/ShaoClean/Alune/actions/runs/41978365167/job/127082444875)。以上两项不算通过。
- macOS 另用隔离 Electron 验收驱动加载打包后的同一 app.asar：发送单行粘贴并读取标记文件，多行粘贴弹出预览，取消生效；关闭仓库标签再从仓库列表重开，终端 ID 与历史输出均保留。完整测试进程正常退出。

[P0 逐入口迁移对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/migration-map.json) 保留了 P0 台账 119 个 terminals 条目的原 ID、场景和目标入口，包含 5 个 Socket.IO 请求、1 个 HTTP 影响查询以及桌面确认/渲染器事件。表中静态归属不代替上述动态验收。

### 性能对照（macOS arm64）

以 Node 22.23.3、Git LFS 3.8.1 运行 P0 相同规模的 small/many-files/large-file/LFS 临时仓库。各 20 个全新进程样本和 20 个同进程热样本（预热一次排除），从发送输入计时到收到完整 64 KiB 及结束标记；每 25 ms 采样测试进程及所有观察到的后代 RSS，退出后 100 ms 复查 PID。这里不测 shell 首次创建、SSH、UI 绘制或系统冷缓存。

- 以预先约定的 P0 原始基线比较，本机 P5 候选（cad0347）32/32 项达到阈值：8 组 p50、8 组 p95、8 组峰值内存、8 组进程残留。各组 p95 为 80.0–98.7 ms；未观察到遗留 PID。
- 补做同日仅运行终端的对照，冻结旧入口（99b56d5）的服务和测试客户端在同一 Node 进程；新入口使用测试客户端、独立 stdio Agent 和 PTY worker。延迟及进程残留通过；峰值 RSS 有 7/8 组超出旧值的 120%（新值 162.4–196.7 MiB）。此数据含额外进程及其独立运行时，是实际的内存开销；P0 原始基线还包含仓库读取负载，不能混为同一种测试。未据此切换默认入口。
- [候选原始样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/newperf.json) · [冻结旧入口同日样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/oldperf.json) · [逐项阈值及比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/performance-summary.json)。

### Windows 修复候选 cad0347

[修复提交](https://github.com/ShaoClean/Alune/commit/cad03472365b8a9f86e5421fc3fcad3d9945b7e6) 等待 IPC 交付原生退出状态，处理 ConPTY 在退出与输出排空之间拒绝 resize 的情况，并为 Windows 原生控制台清理保留独立的有界时间。继续执行原有测试和退出码断言。第二轮：[独立 Agent](https://github.com/ShaoClean/Alune/actions/runs/41981206780)、[桌面终端](https://github.com/ShaoClean/Alune/actions/runs/41981206750)。

该提交在本机另以真实 stdio Agent 同时打开同一新建 Worktree 的 8 个 PTY：第 9 个请求被拒；明确确认删除干净 Worktree 仍因活跃终端而被拒，目录和 Git 登记保留；确认关闭 8 个终端后，从主仓库删除该 Worktree 成功。

为分离测试客户端是否与旧服务同进程的影响，另将相同旧 Socket.IO 客户端移入独立 Node 进程，保持相同仓库、命令、样本、RSS 采样及关闭逻辑。旧入口 8 组峰值为 178–210 MiB，新入口 162–197 MiB；以这种相同客户端进程边界对比，8 组 p50、p95 和 RSS 均在阈值内。此结果不替代上面的原始 P0 或同进程对照，也不代表每个终端额外进程没有开销。[独立客户端旧样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/separate-client-legacy.json) · [基准脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/terminal-bench.cjs) · [拆分旧客户端脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-254/separate-client-bench.cjs)。运行时将 ALUNE_CHECKOUT 指向候选检出；旧路径另设 ALUNE_BASELINE_SOURCE_ROOT 指向已构建的冻结旧检出，stdio 路径使用 ALUNE_BASELINE_AGENT_READS=1。样本参数为 20。

### 最终放行：cad0347（2026-11-05）

| 目标 | 独立 Agent（官方 Node、SQLite、真实 PTY、EOF/强制结束和包内终端） | 桌面原生包（真实输入、历史和关闭/退出确认） |
| --- | --- | --- |
| Windows x64 / ConPTY | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206780/job/127091473273) | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206750/job/127091473639) |
| macOS arm64 | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206780/job/127091473203) | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206750/job/127091473223) |
| macOS x64 | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206780/job/127091472994) | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206750/job/127091473441) |
| Linux x64 | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206780/job/127091473261) | [通过](https://github.com/ShaoClean/Alune/actions/runs/41981206750/job/127091473750) |

两项 Windows 首轮失败均在修复提交上以相同断言通过。P5 的 F11 阶段放行；本阶段没有切换桌面默认入口、发布安装器或实施 P6/P7。跨 SSH 远端 Agent 仍属 P7；安装器的升级/恢复与旧架构退役属 P9。
