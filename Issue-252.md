# Issue #252：P3 仓库、文件与 Git 只读能力

- 类型：架构重构
- 状态：P3 已完成阶段验收；默认入口未切换，代码尚未合并。
- Issue：https://github.com/ShaoClean/Alune/issues/252
- PR：https://github.com/ShaoClean/Alune/pull/263（基于 P2 PR #262）
- 日期：2026-11-05（北京时间）
- 当前冻结提交：`f171a798953dc61a8f6d367658630aa777ecb828`
- 初次实现：`bb2b3a705996bcfb7f22fc9d312ebdbf5ef6f012`；冻结旧实现：`99b56d5bb44f1f037ac35591f4f9f796deacc2e5`

## 范围与实现

原 `ssh-client` 的读取解析器迁入 `agent/modules/git`，旧导出继续转发；Git 写方法继承读取类，仍保留原执行者。纯 DTO、Diff/LFS 模型进入 `domain`，协议 1.2 和 SDK 提供唯一查询契约。Agent 仓库模块不依赖 SSH、Nest、Electron 或旧 shared 包，原生 I/O 通过进程/文件系统端口。

[逐入口映射](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/migration-map.json) 对应 P0 入口 ID。总计划 F02/F03/F04/F08/F09/F10 的读取部分已接入；写入、远程路由和默认 UI 切换仍按 P4/P7/P8 的原阶段执行，不能把旧 UI 仍可用等同于完成 P8。

| 旧能力 | Agent 入口 |
| --- | --- |
| 发现、打开、登记、收藏、目录 | repositories.inspect/discover/register/openRelated/pin/list/get/unregister |
| 状态、上下文、只读 Worktree | repositories.read 的 status/context/worktrees |
| 分支、标签、远端、储藏 | branches/tags/remotes/stashes/stashDiff |
| 工作区/暂存/提交 Diff、整文件、图片、按行预览 | diff/diffImage/editableDiff/commitFiles |
| 图、分页、筛选、重命名历史、Blame | log/blame/blameCommit |
| 文件树、忽略、文本/图片/Markdown/编码边界 | tree/file |
| 统计、签名、子模块、LFS | analytics/signing/signatures/submodules/lfs；repositories.analytics 批量调度 |
| P4 快照与新旧协调 | snapshot；repositories.invalidate/changed |

## 身份、生命周期与副作用

资源由 agentId + resourceId 标识，登记规范化路径并保留导入 ID。SSH 登记可以列出，但 P3 不把它误作本机路径。Worktree 快照返回独立 Git 目录和共享 common 目录；HEAD 与原始索引摘要读取两遍核对，文件写入仍需自己的内容快照。

状态查询合并并独立计数消费方；后台 10 秒、前台从任务开始计时 120 秒，取消一个消费方不影响其他消费方。最后消费方取消或会话关闭后，Agent 等待所拥有的原生进程和文件句柄回收。运行中和已取消但尚未回收的任务共同计入 64 项限额。

结果最多 32 MiB，32 KiB 分块；快照缓存最多 64 MiB/16 项，60 秒过期并绑定会话。统计最多 20 个仓库一批、3 路采集、40 项等待队列、1,000 项缓存，保留仅查询缓存、显式采集与刷新语义。

原生读取关闭 Git 可选索引刷新。不能据此声称绝对无副作用：Git 内容过滤器及部分克隆仍可能访问缓存/补取对象，沿用代理并在错误时中止。LFS 预览只读取本地缓存。对照使用隔离仓库；离线读取不依赖无关的 AI/账户密钥。

UI 接缝固定每次任务的执行者。旧写入前后使读取/统计失效；写入成功后失效通知失败，不把写入伪装成未执行，也不重放。过期、取消或仓库切换的结果不会覆盖新状态。正式默认入口保持旧路径。

## 已完成验证

macOS arm64 / Node 22：旧服务 372 项、Web 325 项、SSH/Git 269 项通过（7 项平台相关跳过）；协议与 SDK 23 项通过。Agent 首轮 89 项通过、3 项跳过，后续新增的离线凭据边界和冻结旧版对照也通过。保留原本地/真实回环 SSH 测试，不以 mock 替代旧读取断言。

冻结 P2 与新 Agent 的 27 组结果对照通过：状态、引用、历史分页/筛选/重命名、三种 Diff、图片、文件树/编码、Blame、Worktree、标签、签名、LFS、统计与可编辑 Diff 快照；只归一化 JSON 日期、状态附加信息和统计采集时间。

实际 Ego 浏览器使用生产 Browser SDK → 测试 WebSocket 桥 → 真实 stdio Agent。新查询下验证整文件 Diff、可编辑预览、旧写路径暂存改动块并刷新、Markdown、图片、内容查找、历史及 Blame。测试后关闭页面、进程和临时仓库。

![Alune Agent 整文件 Diff](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/diff-full.png)
![Alune Agent 内容查找](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/content-find.png)
![Alune Agent Markdown](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/markdown.png)
![Alune Agent 历史](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/history.png)
![Alune Agent Blame](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/blame.png)

## 保留的失败与修正

- 受限沙箱初次拒绝回环端口/系统测试凭据；允许相应测试后回归通过，不将沙箱失败改记为代码通过。
- 首轮 Windows Agent CI 失败于验收脚本使用 JS realpath 的 8.3 路径和反斜杠，与运行时 native realpath 的规范长路径不一致；修正测试使用 native realpath 并显式固定夹具换行规则，不放宽路径断言。
- 首轮正式性能 51/56 项满足 P0 阈值，5 项不满足；原始结果与失败比较保留：[旧](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-initial-legacy.json)、[新](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-initial-agent.json)、[比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-initial-comparison.json)。其中 raw sha 是测量脚本所在提交；旧业务代码实际来自冻结的 99b56d5，比较文件明确区分。
- 修正方向：离线会话不预加载 HTTP/SOCKS 客户端和管理命令模块；两边采用同一个核心 HTTP 测量器，避免旧服务已初始化 fetch 依赖、新查询桥首次加载依赖造成计时偏差。仍计入首次 TCP 连接与解码，不做 OS 缓存清理，也不改变 P0 阈值。

- `f2ca830` 的配对核心 HTTP 正式测量为 53/56：全部内存项通过，仍有多文件冷状态及两个历史 p95 项超限。保留 [比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-f2ca830-comparison.json)。进一步优化为仅对明确的元数据命令禁用 lazy fetch 并省去冗余 promisor 探测；status/log/show/diff 等对象读取继续逐命令检查代理，不能缓存“非部分克隆”判断。相关环境语义见 [Git 官方文档](https://git-scm.com/docs/git)。

- `2d4eb85` 为 55/56：仅小仓库热 Diff p95 超出阈值，内存、状态和历史已满足阈值。[保留比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-2d4eb85-comparison.json)。继续消除已知关闭代理时的无效探测，并测试配置变化后不可沿用旧提示；查询对象内容时不使用不受保护的直连回退。
- Windows 的原生路径修正已通过 P3 仓库用例；随后既有进程协议/截断输入用例因启动时限未通过。将测试文件并发限制为 2，保留所有原断言与时限复验，不把未完成或超时计为通过。

## 最终性能结果

冻结候选 `f171a79` 对照冻结旧实现 `99b56d5`，同机 macOS arm64 / Node 22.23.3 / Git LFS 3.8.1，四组夹具（小仓库、5,000 文件、64 MiB 文件、真实 LFS）各 20 个冷进程样本及 20 个热进程样本。

- 48 项 p50/p95 + 8 项进程集合峰值内存，共 **56/56** 满足 P0 阈值。
- 延迟基线 <50 ms：允许 +10 ms；其余允许 ×1.20；峰值内存允许 ×1.20。未放宽阈值。
- 两边均使用同一核心 HTTP 调用器，首次连接与解码计入；新侧包含真正 stdio Agent 和查询桥进程。旧侧运行冻结旧业务构建，不使用已迁移的兼容导出来冒充旧实现。
- 测量脚本在 `f2ca830` 后未改变；原始元数据分别记录测量脚本和业务实现提交，dirty=false。
- 25 ms 采样及退出后核对未发现已观察子进程遗留。采样仍可能漏过短命进程；不声称清空 OS 缓存、测量 UI 渲染或跨主机 SSH 性能。
- [旧原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-final-legacy.json)、[新原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-final-agent.json)、[56 项比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/performance-final-comparison.json)、[复算脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/compare-performance.py)。

补充回归：规范化部分 Diff 快照根目录，保证路径别名/Windows 路径拼写下旧写入口与新预览使用同一修订；统计失败缓存保留错误标记，失效后不恢复旧数据；目录结果绑定请求资源。冻结旧版验证还复现了 Diff 修订可被 Git 当作输出选项的问题，现共享读取模块及 RPC 双重拒绝，测试确认查询不再写出文件。Web 源码测试改为引用迁移后的纯解析器，干净检出不再依赖预先生成 Agent dist。

## 冻结提交的 CI 与交接

`f171a798953dc61a8f6d367658630aa777ecb828` 的 6 个 GitHub Actions 工作流全部成功：28 个任务通过，官网部署 1 项按 PR 策略跳过。[逐任务 CI 记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/ci-final.json)。

| 验收 | 实际结果 |
| --- | --- |
| [独立 Agent](https://github.com/ShaoClean/Alune/actions/runs/41959699711) | Windows x64、Linux x64、macOS arm64/x64 均通过。包内 Node/SQLite/PTY、协议、登记/状态/Diff/历史/文件读取、EOF/恢复均实测；包内不能解析 Electron 或旧 ssh-client。 |
| [单元、Git 与代理](https://github.com/ShaoClean/Alune/actions/runs/41959699743) | 15/15 个任务通过，包含三平台本地 Git 与代理、旧 SSH、Agent、SDK、协议、桌面、UI、Web 和服务端。Web 325/325；服务端 372/372。Linux 独立 Agent 单元任务为 93 通过、4 跳过，跳过不计为已验收。 |
| [桌面写入/恢复](https://github.com/ShaoClean/Alune/actions/runs/41959699710) | 四平台均通过，原默认入口仍可操作。 |
| [终端与原生包](https://github.com/ShaoClean/Alune/actions/runs/41959699749) | Windows、Linux、macOS 均通过；没有将 P5 终端迁移计入 P3。 |
| 新旧构建的进程互通 | 使用冻结检出的 SDK 和实际 CLI 子进程。P2 SDK → P3 Agent、P3 SDK → P2 Agent 均协商 1.1；健康、配置写入与存储查询通过，不暴露 1.2 RPC；双方正常退出。[复验脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/binary-compatibility.cjs)。 |
| 路径与空仓库 | 冻结提交实际进程验证发现深度、目录链接不跟随、同仓库别名复用 ID、未出生分支 inspect/log/snapshot；注销登记保留 Worktree 文件。 |
| UI 与副作用 | 首轮真实浏览器截图与场景见上。冻结头另经源码 Web 测试、本地/SSH Diff/部分改动和四平台桌面回归；桌面原有 Diff 全屏滚动/焦点恢复断言保留。修订参数不能创建输出文件。 |

**P3 放行，可以交接 P4 和 P5；本次工作停在 P3。** PR #263 仍基于 P2 分支，未合并、未发布。P7 负责实际 SSH Agent 路由；P8 负责默认 UI 切换；P9 负责正式安装升级和旧架构退役。真实 SSH 基线通过不等于已完成 P7，原型包通过不等于正式发行。
