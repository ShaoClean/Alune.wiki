# Issue #258：P9 原生包、性能与退役放行

> **2026-11-08 最新状态（`c81cbdf`）**：已冻结并推送本地默认切换/旧实现退役源码；从两个全新检出分别生成审计包与无插桩交付包。最终 Mac arm64 DMG 安装后 184 场景及完整 write/restore、独立包/SSH/协议与真实 DMG 故障回退通过。**整体验收仍未放行**：完整 P0、系统凭据升级/正常回退、线上更新和当前性能门槛未齐。保持 PR 草稿、Issue 开放、未合并未发布。详见[删旧后本轮完整记录](Issue-258-Post-Retirement-Mac)。其它三平台延期，不算通过；不再以 Actions 为前置条件。


## 此前的 2026-11-08 本地推进记录（历史状态，已由上方记录更新）

Mac 本地策略、证据哈希验证及完成标记已实现；四平台默认策略仍保留。本轮没有缩减 P0 台账。
已修复分支切换后焦点恢复时序及文件阅读位置在布局变化期间被覆盖的问题。
桌面单测 58/58、前端单测 343/343；分支定向原生场景 4/4、PR/MR 定向 15/15；
读取 43、Git 写入 60、设置 20、隔离托管工作流 27、运行时边界 3 个对照通过，
176 个模型导出签名/既有运行时样本通过，独立包及协议协商通过。
各记录保留实际执行源码，不把旧记录重标为当前候选。

完整原生回放仍未通过：最新一次在打开本地仓库对话框的取消关闭检查超时；此前失败及中断也保留。
未取得当前完整 write/restore 完成标记，因此不导出完整通过回执。
仍处于第二步功能验收；真实本地 Mac 安装周期、默认切换、删旧及删旧后回归均未完成。
[日志与原始报告](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/mac-local-20261108/archive.json)。

以下为此前验收记录（保留原源码和原平台范围）：

[Issue #258](https://github.com/ShaoClean/Alune/issues/258) · [PR #269](https://github.com/ShaoClean/Alune/pull/269) · [P8 候选验收](Issue-257) · [P0 阈值](Issue-249-Validation)

状态：执行删旧前验收。没有发布正式版本，未删除 apps/server、ssh-client、shared；删旧后的第二轮矩阵尚不适用。

独立包带官方 Node 22.22.0、对应平台 SQLite/PTY、源码版本与文件哈希。桌面候选同版本同平台捆绑，打包后复制并校验完整文件树，远程部署单独提供平台归档和 release.json。四个平台均需要源代码构建、独立包、实际桌面包启动及升级/恢复证据，跳过不计通过。

性能：macOS arm64，在同机 small、many-files、large-file、LFS 仓库上比较冻结旧版 HTTP/Socket.IO 和 UI 宿主 IPC 到 Agent 的 Git status、diff、50 条历史与 64 KiB 终端输出；冷为新进程，不清操作系统缓存。20 个冷样本、预热后 20 个热样本，25 ms 采样 worker 及观察到的子进程 RSS。该计时不包括实际 Chromium 绘制。
首轮[旧版](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/frozen-legacy.json)和[候选](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/first-ui.json)：延迟达标，6 个 RSS 单元超限。POSIX PTY 改用原生守护程序取代额外 Node worker；正常退出与强制中止 Agent 后的前台进程清理均实测。第一轮[打包程序交替对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/paired-first.json)：80 个延迟、RSS 与残留进程单元中仍有 5 项超过冻结阈值，此轮不能作为退役放行。

保留原始失败记录；后续复验注明 SHA、平台、实际安装版本和测量边界。P0 所有能力逐项通过、四平台升级和回退、签名/LFS/SSH/代理/协作/更新回归前，不切换默认入口。

## 性能复验

在同一个 Node 22.22.0 上运行冻结旧服务与候选测试客户端，候选业务由独立包内 Node 执行。相同仓库中交替运行各 20 个冷进程；分别预热后取 20 个同进程热样本。[中间测量](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/paired-intermediate.json) 的 LFS 热状态、PTY 输出 p95 仍超限。使用同一次 rev-parse 的结果读取 Worktree 状态与当前操作，终端在不延迟首个字符的情况下合并已排队的小分块，继续限制包大小并等待解析确认。

[最终原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/paired-final.json)：macOS arm64、Git LFS、small/many-files/large-file/LFS 四种规模，64 个延迟单元、8 个最大聚合 RSS 单元、8 个退出后残留进程单元全部达到 P0 标准。采样时为工作树（原始 JSON 保留 dirty），对应改动已提交为 [43e875c](https://github.com/ShaoClean/Alune/commit/43e875c07dfff647d7163421b8a9d112a34a620f)。延迟计时不含浏览器绘制，不能推广到公网或其他 CPU 性能。

独立二进制实测：P2 的 1.1 SDK/Agent 与候选双向协商；P3 的 1.2 SDK/Agent 与候选双向协商，旧协议不能调用新写入能力。与冻结 P3 的 Git service 对照暂存、提交、分支、stash、检出、标签与重置，共 15 个操作步骤；每一步均核对 HEAD、refs、索引记录、porcelain 状态与文件字节。使用 [P3 二进制脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-252/binary-compatibility.cjs) 及 [P4 冻结执行器对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/compare-frozen.cjs)，传入候选 checkout 和已构建的冻结 checkout。


## 四平台真实安装、更新与回退

PR 头 f479aba，CI 合并树 c0954eab9f8e8689a6d04a07cb74fd60d11c2d69。安装器在临时 hosted runner 中实际安装公开 v0.11.0，使用其真实渲染进程写入测试仓库、标签、代理设置和可用时的受保护令牌。关闭后导入候选、暂存真实文件、重启，再恢复旧数据库/偏好副本并用原版检查，核对 Git 索引与工作区没有被回退。候选安装器通过专用构建产生，Electron 进程没有旧 server/SSH client/SQLite/PTY。

为使真实更新源存在可升级版本，**只在一次性 CI 检出中**给候选使用 0.11.0-rc.1 版本号。生产更新器检查、下载已发布的 v0.11.0、执行重启安装，最后核对新启动的已打包稳定程序写出的版本日志。这不是发布 RC 或挂起待安装的模拟状态。

| 平台 | 安装、数据升级/恢复、真实更新重启 |
| --- | --- |
| Linux x64 AppImage | [通过](https://github.com/ShaoClean/Alune/actions/runs/42020401956/job/127221420100) |
| macOS arm64 DMG | [通过](https://github.com/ShaoClean/Alune/actions/runs/42020401956/job/127221420128) |
| macOS x64 DMG | [通过](https://github.com/ShaoClean/Alune/actions/runs/42020401956/job/127221420347) |
| Windows x64 NSIS | [通过](https://github.com/ShaoClean/Alune/actions/runs/42020401956/job/127221420153) |

[各安装器 SHA-256、源提交及作业编号](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/native-release-cycle.json)。首轮 Windows 强制停止旧应用时，持久密钥描述符未就绪，导入拒绝解密并保留旧数据；改为正常退出并检查 Chromium Local State。早期 macOS 遇到公开 REST 限流；受限时改用公开 Release 标签端点，下载仍校验同一 SHA-256。Windows 保留用户选择的安装目录，测试只操作已校验发布安装器的向导。此前失败记录不计为通过。四个平台的安装放行并不替代总功能台账。


## 逐入口核对（未完）

[P0 全表的核对视图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json) 保留 2,758 个原始 ID、目标模块、场景、可用的前期映射及当前逐条关联的候选执行回执。首批[机器可读回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/pre-gate-sample.json) 手工核对了 31 个 UI 回调；其它行仍需核对，不能以模块有测试或包可启动推断通过。这里的 31 是已关联的逐条回执数，不代表只通过了 31 项测试。

在仓库根目录运行 `node scripts/agent/check-release-evidence.mjs ledger.json pre-gate-sample.json missing.json` 可以显示未录入的 ID 和门槛。该样本预期返回非零。只有完整的删旧前及删旧后两份记录均验证通过，才可宣称最终退役；暂时保持阶段 Issue 开放。


### 退役时必须明确的文件边界

[127 个旧 HTTP 入口去向](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/http-route-ownership.json) 包含 P3～P6 已有映射和 P8/P9 的目录、连接、日志及代理入口。每项有目标不等于每项已经放行。

旧 `/files/list`、`/files/read`、`/files/write` 只需要 SSH connectionId 与绝对路径。以冻结旧 HTTP 服务和实际回环 SFTP 通道，在临时未登记目录中列举、读取、写入测试文件成功。候选 Agent 在同一场景中对三个请求均拒绝，文件字节保持不变。当前 Web 展示未调用该通用 API，但 P0 将其列入既有能力。旧服务器仍在，因此没有删除这条路径。必须决定是引入显式授权的目录资源，还是明确接受仅在已登记仓库/Worktree 内操作；不开放无约束 RPC，也不把安全边界差异写成等价通过。

[双入口复验脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/outside-registration.cjs)：在候选 checkout 以 Node 22 运行 `node --import ./apps/web/tests/resolve-ts.mjs outside-registration.cjs FROZEN_CHECKOUT`，传入已构建的冻结 P2 checkout。使用随机本机端口、临时 SSH 密码和临时文件；没有读取用户文件。清理原实现之前，目录访问范围需由维护者确认。


### 纯模型兼容性

在候选 checkout 以 Node 22 执行[冻结模型对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/check-model-parity.mjs)。从 Git 提取 P0 `packages/shared/src`，由同一 TypeScript 编译器对比原有公开符号与新 `domain` / `protocol` 归属。176/176 个导出双向可赋值；泛型使用泛型函数签名统一类型参数后比较。对于 31 个运行时导出，还用同一个冻结实现作为对照，执行 168 组常量、Diff、冲突标记、LFS 指针、rebase 计划、终端状态和文件动作等返回值／错误比较。[逐符号结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/model-parity.json) 已关联对应 P0 ID。此证据适用于共享模型，不替代 Git 副作用、原生安装或界面输入的断言。


## 交付候选与业务补验（ecf4b27）

本阶段仍为删旧前验收。代码 HEAD `ecf4b27d3cfd80f08054c4447009015445e57328` 与 CI 合并树提交 `5280ea11376e79d637004f5055df671ac24a26ab` 的 Git tree 均为 `7d11e8e07e21f7d290c092f7e6613399e27151cb`。已验证的安装器仅作为 Actions 工件保留 7 天，不是正式 Release：

| 平台 | 候选安装器（隔离验收） |
| --- | --- |
| macOS arm64 | [DMG](https://github.com/ShaoClean/Alune/actions/runs/42032478744/artifacts/13416654011) |
| macOS x64 | [DMG](https://github.com/ShaoClean/Alune/actions/runs/42032478744/artifacts/13418130868) |
| Windows x64 | [NSIS](https://github.com/ShaoClean/Alune/actions/runs/42032478744/artifacts/13418125286) |
| Linux x64 | [AppImage](https://github.com/ShaoClean/Alune/actions/runs/42032478744/artifacts/13416644194) |

本机从干净 HEAD 打包使用 Node 22.22.0，1,813 个文件摘要通过；控制 PATH 中无系统 Node/Electron 时，SQLite、PTY、Git 检测和独立包生命周期正常；移除 Git 时单列 Git 不可用，原生依赖仍可用。SSH 路由和真实 LFS/签名补验通过：目标机暂存、签名提交、验签、push 到隔离 bare 仓库，独立 clone 的 LFS 对象与预览字节一致。

[客户端 RPC 实际调用记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/rpc-outcomes.json) 只记录方法、受限枚举和成功/拒绝计数。macOS arm64 Agent 全套 107 项通过、3 项条件跳过；另运行工作区 API、独立包、SSH、[Git 边界写入](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/git-edge-actions.test.cjs)、[隔离协作](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/collaboration-replay.test.cjs)、[HTTP/SSH/Git 代理与已授权文件](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/proxy-files.test.cjs)。覆盖 29/29 种仓库读取和 45/45 种仓库写入的成功调用；隔离 GitHub/GitLab 写入验证相同 operationId 不重复发布，仅模拟托管平台/模型 HTTP，对未处理的外网请求一律拒绝。

[127 项旧 HTTP 入口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/http-route-ownership.json) 均有对应候选方法的成功调用记录。方法执行不等于所有输入输出、异常和资源范围完全相同，尤其不能覆盖已复现的 3 项仓库外文件范围差异。[全部 P0 入口进度](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json) 分开保留模型对照、RPC 和 UI 断言；尚不满足全量逐项放行。

复验时在已构建的候选 checkout 使用 Node 22、现有测试 TypeScript loader 和[只采集枚举的客户端记录器](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/trace-rpc.cjs)：`ALUNE_TRACE_RUN=新临时目录 node --import ./apps/web/tests/resolve-ts.mjs --require /path/trace-rpc.cjs --test /path/git-edge-actions.test.cjs`。代理/SSH 复验另设 `ALUNE_VERIFIED_BUNDLE` 指向经过独立校验的本机运行包。回退保留原始发布包和迁移前数据，尚未合并、发 tag 或删除源实现。

最终候选性能复测：HEAD `ecf4b27d3cfd80f08054c4447009015445e57328`、干净工作树（dirty=false），使用该 SHA 的已验证自带 Node 包与冻结旧构建，在同机交替测量。small/many-files/large-file/LFS 均使用 20 个冷样本和 20 个预热后热样本，80/80 项达标。[完整样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/head-performance.json) · [逐项阈值/结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/head-performance-comparison.json)。此结果仅对应运输层到真实 Git/PTY 的既定基线，不当作 888 个界面回调的验收证明。

## 冻结版与候选的仓库读取对照（fe8182b，2026-11-05）

以前的 127 个路由映射证明候选方法实际能被调用。这一轮在 macOS arm64、同一个中文路径的真实仓库中，直接比较 **P0 冻结版 HTTP 响应**和**候选 Agent 经前端 API 返回的结果**。冻结版来自 `git archive 3c05f640fcc1a04c864e47bfc2880483ad48c984`，按其锁文件安装、构建 shared/ssh-client/server；候选包清单须与干净的 [fe8182b](https://github.com/ShaoClean/Alune/commit/fe8182b51c73d14b67ad1e5fb64cbfdb987d53ec) 完全相同。夹具包含两个提交、两个 Worktree、分支/标签、stash、临时 bare 远端、图片、忽略文件和不同的暂存/工作区内容。

- [原始对照结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/fe8182b-read-parity.json)：涉及 22 个原 HTTP 路由，30 组成功响应完整值相等，另 3 组负向对照的界面语义一致：阅读历史分页期间引用变化，原版 HTTP 409 和 Agent conflict 均包含 HISTORY_CHANGED；文件消失、图片无旧版本都是缺失。所有场景结束后 HEAD、索引条目、工作区字节与 Git 状态不变。每个成功条目的哈希用于核对该次结果，不承诺不同临时仓库的原始路径或提交 ID 一致。
- 测试引出了两处用户可见的迁移差异。设置对话框原先把远端签名误报为本机；现在读、保存时都按实际执行主机显示，本机与 [SSH 真实往返](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/fe8182b-ssh-signing.log)验证了实际 Git 配置，即使表单传入相反来源也不能改变展示。历史变化、图片一侧缺失、文件树的缺失/权限判断现在也识别 Agent 的结构化错误，不再只依赖旧 HTTP 客户端。
- [对照驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-repository-reads.cjs)，使用 Node 22 从候选检出执行 `node --import ./apps/web/tests/resolve-ts.mjs <驱动> <已构建的冻结检出> <JSON输出>`；[SSH 签名驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/check-ssh-signing-ui.mjs) 使用已暂存的独立运行包及回环 SSH 测试端点。本机前端 327/327，独立 Web 网关与工作区两项集成测试通过，另有最新候选本机 Electron 工作区回放通过。
- [22 个原始台账 ID 的逐场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/fe8182b-read-receipts.json)已进入[逐入口核对表](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json)。这是当前夹具上已验证的一部分，不是全部 127 个路由的所有输入等价，也不是全量 P0 放行。
- [本提交的桌面作业](https://github.com/ShaoClean/Alune/actions/runs/42043400666)。先前 41ae1de 的 macOS arm64 安装作业在原版 v0.11.0 渲染请求上超时，另有 Intel macOS 打包依赖下载返回 504；未将这两个作业算为通过。旧的 80/80 性能对照和完整四平台安装结果保留原代码 SHA。

## 本机冻结版逐步读写比较（c441252，2026-11-05）

从 P0 冻结检出按锁文件构建旧 HTTP 服务；写入驱动在执行前核对 145 个原始源码 Git blob。候选从干净 [c441252](https://github.com/ShaoClean/Alune/commit/c4412526391058a152ae5fb5425295ef90c531cb) 的独立 Node 22.22.0 包运行，走工作区的真实前端 API。两轮写入从相同绝对路径、提交时间、初始提交、Git 配置与裸远端重新开始。每个操作先验证它应该改变（或保留）的内容，再比较 HEAD、分支、全部 refs、暂存对象、状态、文件字节、本地配置和裸远端 refs。

- [40 次 Git 操作，36 个路由](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/c441252-writes.json)：提交/修改提交、分支创建切换重命名合并删除、变基、标签推送与检出、真实本地裸远端的 push/fetch/pull、stash、revert/reset/cherry-pick、Worktree 创建与移除、预览及文件改名删除、仅放弃已跟踪文件等。没有推送到外部托管平台。
- [34 次仓库读取，22 个路由](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/c441252-reads.json)：30 组完整成功返回等值、3 组异常含义一致，另 1 组工作区 Blame 的未提交伪对象日期按实际调用时间核对，其余字段逐一等值。这个日期由 Git 取调用当时的秒数；先前一次跨秒实测只差一秒，因此不把这组记为逐字节等值。另有已提交版本的 Blame 作完整值对照。
- 两组共 74 个通过场景、57 个不同的旧 HTTP 路由（一个预览路由重合）。[正式场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/c441252-http-receipts.json)按原始 ID 关联。独立的 V8 观测在每次旧 HTTP 调用前清零，用编译源码映射、声明行和函数名称匹配了 210 个实际调用过的冻结版方法或导出。[台账](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json)中的 observedInPairedCalls 仅作追踪；不把“函数运行过”自动等同于该函数所有分支和所有平台通过。
- 复现：[读对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-repository-reads.cjs)、[写对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-git-writes.cjs)、[冻结版追踪](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/frozen-method-trace.cjs)。在候选检出中设置 ALUNE_P0_LEDGER 指向 Issue-249 的 ledger.json，以 Node 22 执行 `node --import ./apps/web/tests/resolve-ts.mjs <读或写驱动> <冻结版检出> <输出.json>`，脚本与追踪模块放在同一目录。驱动仅操作自己创建的临时目录。

c441252 同机性能重测：冻结 P0 真实 HTTP/Socket.IO 对照候选 IPC/Agent，用候选包自带的 Node 22.22.0 启动测量，明确提供 Git LFS 3.8.1；small、many-files、large-file、LFS 四种规模，每种各 20 冷和 20 热样本。64 项 p50/p95、8 项峰值聚合 RSS 和 8 项进程残留均满足 P0 阈值，**80/80**。[完整样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/c441252-performance.json) · [阈值及结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/c441252-performance-comparison.json) · [可复算的判定脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-paired-performance.cjs)。脚本要求四个规模齐全、各 20 个样本及干净 SHA，缺一即拒绝。上次 PATH 未包含 LFS，只采了三个规模，未计作通过。范围仍是 macOS arm64 的本机执行与传输，不含 Chromium 绘制和广域网。

## 更新：eee0857 的目录、设置和协作对照（2026-11-05）

[候选提交](https://github.com/ShaoClean/Alune/commit/eee0857cb30443e4963049c55c444522424d2393) · [四平台桌面与安装作业](https://github.com/ShaoClean/Alune/actions/runs/42053436455)。同一提交、macOS arm64 的 **130 个对照场景覆盖 102/127 个原 HTTP 路由**。[逐场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-http-receipts.json)与[台账](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json)分开记录业务断言和执行过的 333 个冻结方法或导出；后者不自动当作功能通过。

| 场景 | 实际对照范围 |
| --- | --- |
| [43 项读取及目录操作](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-reads.json) | 原有 34 项加上登记、磁盘探测、列出和获取登记、置顶后的实际顺序、采集统计、打开已存在的 Worktree、空闲操作状态及移除登记后保留工作区字节。登记 UUID 不要求相同；旧列表并非始终返回 pinned 或 worktreeKind 字段，核对的是排序和真实 Git Worktree。 |
| [40 项 Git 操作](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-writes.json) | 每步核对预期副作用及冻结版/候选的 Git 状态，覆盖 36 个路由。 |
| [20 项设置操作](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-settings.json) | 原 HTTP 与工作区 IPC 下的 Agent：离线主机、有无已存认证、令牌增改删、代理配置和连接状态、日志配置与真实上报历史、AI 模型/提交偏好。两侧只使用隔离的合成凭据，检查返回数据不会泄露值；独立 Agent 在本组使用隔离文件凭据后端，系统密钥库迁移另测。连接详情现在与列表一致，查无登记返回错误。工作区日志保留原 `web` 来源，通用客户端仍为 `client`，请求方不能伪装成 native。 |
| [27 项托管/AI 对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-hosted.json) | 真实 Git + 原 HTTP 或候选工作区 API/Agent；冻结夹具控制 GitHub/GitLab/AI 的 HTTP 响应，未匹配的非回环请求一律拒绝。两平台对照列表、详情、Diff、讨论、账号、可用动作、评论、创建预览与草稿。额外验证中心发现/查询、模型列表和测试、仅暂存内容生成草稿。旧版重发相同操作 ID 返回缓存结果，新版拒绝重发；两侧平台都只收到一条评论。此处不冒充对真实托管项目的写入。 |

复现时在 Wiki 同目录保存[设置驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-settings.cjs)、[协作驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-hosted-workflows.cjs)及前述冻结方法追踪模块；命令与读写对照相同。各组依据文件中的 scope 和 assertion 核对，不能将投影字段相等解释成协议所有字段完全相同。

eee0857 的干净包再次与冻结 P0 在同机对照，四种规模、每种各 20 个冷/热样本，80/80 指标达标。[原始样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-performance.json) · [逐项阈值](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-performance-comparison.json)。不含图形绘制、真实 WAN 和 Windows/Linux 的性能结论。

eee0857 最终[PR 检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-pr-checks.json)：50 通过，1 项官网部署按 PR 策略跳过。Windows x64、macOS arm64/x64、Linux x64 均在独立 runner 中由原版 0.11.0 创建测试数据，升级候选、重启、回退数据与程序，随后从测试 RC 实际下载、安装、重启并核实稳定版；[四份安装器 SHA-256、作业、回执及限时产物 ID](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-native-release-cycle.json)。测试 RC 未作为公开版本发布。安装回退、性能和 CI 通过不等于全量台账逐项完成；保留旧入口与删旧后的复验门禁。

### 补齐中断、变基、SSH 与代理回执

仍为 eee0857，同一代码树。新增 20 个 Git 对照场景（共 60 个），覆盖中止和继续合并、选择整文件/冲突块、跳过冲突提交、连续两次解决交互式变基冲突、子模块更新和打开、浅克隆补全及按块暂存；不只检查接口成功，还对比 Git 对象、索引和工作区的实际结果。[Git 逐步对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-writes.json)

[运行时对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-runtime.json)以真实的未返回 Git HTTP 请求验证取消会断开上游且不改仓库；以真实 PTY 对比桌面关闭范围和确认后的清空。旧启动端点是文本，Agent 给出结构化健康与会话身份，此项核对业务就绪，不是 wire 格式相同。[SSH 对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-ssh-scope.json)经主机指纹固定的临时 SSH 端点验证连接、目录扫描、保存新代理后的重连，以及 HTTP/SSH/Git 三种真实代理探测。

[当前对照回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-http-receipts.json)共 **159 个场景，124/127 个原 HTTP 路由**。403 个冻结方法或导出在这些请求执行期间被精确定位，属于观察记录。余下仅 GET /files/list、GET /files/read、POST /files/write：登记仓库内的普通文件能找到、内容相同，写入后仅工作区变化，暂存对象未被改动。仓库外三项均实测旧版放行，候选拒绝，未计入 124。旧版源码内查到这三个前端 API 的封装，未发现应用内调用者；这一点不能排除外部调用者。对应逐项政策仍待明确，不能因内置页面无需它们而悄然退役。复现使用同目录的 [SSH 驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-ssh-scope.cjs)、[运行时驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/compare-runtime.cjs)与原有 Git 驱动。

在干净的 acd7380 再次运行全部成对比较，[159 个场景对应 124/127 个旧路由](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-http-receipts.json)。三项尚有差异的仓库外文件操作仍单列在[SSH 对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-ssh-scope.json)，仓库内普通文件的成功未拿来替代仓库外权限决定。新设置及 MR 的实际桌面输入证据见 [P8](Issue-257)。

acd7380 的[176 个冻结共享导出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-model-parity.json)仍通过双向类型兼容检查，具运行时值的项另以常量或示例调用对照。macOS arm64 同机对照冻结 P0：四种仓库各 20 冷/20 热样本，[80/80 阈值通过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-performance-comparison.json) · [完整配对样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-performance.json)。仅为本机传输与执行路径测量，不含 Chromium 绘制和广域网络。

[本提交的四个安装器 SHA-256、作业和回退回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-native-release-cycle.json)已逐份核对。Windows x64、macOS arm64/x64 和 Linux x64 均完成真实旧版→私有测试 RC、旧数据恢复以及生产更新器下载→安装→重启稳定版。正式版本未发布，常规默认入口未改，删旧后的第二轮验收尚未开始。

三条未等价文件路由的具体用户示例、两种产品选择以及各自的放行条件见[SSH 仓库外文件范围](Issue-258-File-Scope)；该项仍待决定。

## 94c38ca：当前候选与退役前边界

[PR 检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-pr-checks.json)：50 项通过、1 项官网部署按 PR 策略跳过。[所有平台的安装器、作业、哈希及升级/回退实测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-native-release-cycle.json)：原版 0.11.0、仅测试构建的 RC、真实更新安装/重启均按作业核对，不是公开发布。Windows、Intel macOS 等上轮暴露过旧查询取消的无效提示，94c38ca 四个平台真实写入和恢复已通过。官方 Node 打包下载的暂时性网关/连接错误现在可在同一截止时间内有限重试，不绕过哈希、大小或取消检查。

同一干净提交的[159 个成对场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-http-receipts.json)覆盖 124/127 个冻结 HTTP 路由；三个文件接口的[仓库外行为](Issue-258-File-Scope)仍未决。另有[旧共享 API 类型兼容及运行时样例](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-model-parity.json)、[本机两阶段回放](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/94c38ca-local-workbench.json)和[逐条台账](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/reconciliation.json)。

为准备删旧，已盘点[旧工作区以外 35 个文件的 95 处直接模块/清单引用](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-retirement-imports.json)：53 处指向 apps/server、39 处指向 packages/ssh-client、3 处指向 packages/shared。apps/web/src 和 Agent/SDK/domain/protocol 的 src 没有这些直接依赖。这里包括普通桌面暂存的 ./server/ 别名和旧测试；不把静态引用当作运行证据。正式清理还需核对普通桌面 main 的 fallback、stage 的打包复制、Web 默认开发网关与 HTTP/Socket.IO 回退、依赖锁和 CI 命令；独立 Agent 的 SSH 打包验收目前还使用旧工作区下的测试对端。删旧前保留这些入口、历史对照与恢复能力，不能只靠删除测试让构建变绿。

性能首轮 79/80。[原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-performance-first.json) · [阈值](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-performance-first-comparison.json)。small 热态终端 64 KiB 输出 p95 为 65.06 ms，冻结版 51.29 ms，上限 61.55 ms。其他 79 项均通过。预先固定数量的[三轮专项诊断](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-warm-diagnosis.json)，沿用同份 worker、夹具和 20 冷/20 热样本，仅在中间一轮调换新旧热进程的顺序：候选 p95 分别为 48.43、41.47、45.33 ms，均低于各轮门槛。专项不取代完整矩阵，也未删掉首轮慢样本。

专项结束后按原条件重新执行四种仓库的完整成对测量，各 20 冷/20 热。[完整复核样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-performance-confirm.json) · [80/80 阈值结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-performance-confirm-comparison.json)。small 热态终端输出 p95 为 42.25 ms，冻结版 45.01 ms，上限 55.01 ms；未改变实现或阈值。结论为“首轮一项越线，三轮专项与完整复核未复现”，不是所有轮次全部通过。范围为 macOS arm64 本机执行与传输，仍不含 Chromium 绘制与广域网。

## 3b3a1c2：退役前的无旧源码构建

[独立检出实测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-local-clean-build.json)：macOS arm64 从零安装候选依赖，不检出旧 server、shared 或 ssh-client；独立 Agent 打包后核验 1,813 个文件，用包内 Node/SDK 在独立目录通过 SSH 部署、代理、PTY、断线、不重放写入与重连。Web 全部 332 个单测通过；另一份包含 Electron 打包工具的干净检出构建候选 DMG 和 ZIP。无旧源码的本机打包和四平台安装演练是不同证据。

[四平台安装、升级和回退](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-native-release-cycle.json)全部通过，核对真实安装器哈希和应用内下载/重启；该次托管安装器仍从完整检出构建。[1498fe2 的安装器作业](https://github.com/ShaoClean/Alune/actions/runs/42098256878)开始强制使用无旧源码检出。[旧依赖审计](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-retirement-imports.json)由 35 个文件 95 处降到 24 个文件 54 处：53 处旧 server、1 处旧 SSH、0 处旧 shared；计数只含静态引用和清单，不包含动态拼接。保留正式旧入口和历史回归。Windows 独立作业在原生依赖编译、Agent 测试后停在既有 Web 弹窗守卫测试的 Windows 盘符拼接错误；后续提交修正原测试，未跳过断言。macOS 单测 14 运行器被托管平台拒绝配置，改为受支持的 15 arm64。

[实际界面台账](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-ui-summary.json)：264 条场景回执，346/888 个原回调已关联，324 个四平台均有回执，542 个尚未关联。冻结旧版 3 个跨登记目录的文件操作仍待决定，未变更授权边界、普通默认入口或发布配置。本轮不作为删除旧代码后的第二轮验收。

## 1498fe2：四平台从未检出旧服务源码的候选安装器实际升级、回退

[四份作业、安装器哈希和原生更新回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1498fe2-native-release-cycle.json)：Windows x64、Linux x64、macOS arm64/x64 全部通过。每份作业先后在安装前后验证旧工作区、旧依赖与预构建输出不存在，然后从源码打包并在同一平台执行原版安装、候选升级/数据验证、回退和应用内下载重启。旧源码仍在仓库历史和普通入口；这不代替正式删旧后的第二轮验收。

1498fe2 的 Windows 独立 Agent 作业通过，包括此前失败的完整 Web 单测和独立打包 SSH；[Linux 网关进程](https://github.com/ShaoClean/Alune/actions/runs/42098256843/job/127493915064)在 Web 332 项通过后出现 SIGSEGV，没有 JS 错误栈。macOS 本机五轮网关/工作区未复现；83ed72c 增加托管 Linux 原生栈诊断，不上传进程内存、不自动重试、不放宽断言。仅安装器四平台全绿，不能据此把整套独立作业标绿。

83ed72c 从全新检出重建并核验[1,813 个文件和包内 SSH 原生能力](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-sparse-local.json)。[与冻结旧版的 159 个场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-http-receipts.json)再次关联 124/127 个不同 HTTP 入口；[已登记/未登记 SFTP 范围对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-ssh-scope.json)明确三个未放行的接口。对照工具可传入 ALUNE_BENCH_PACKAGE，仍验证源提交和 clean 标记，无需覆盖常规桌面构建。平台写入使用隔离的回环测试服务。

**83ed72c 性能：**同机 macOS arm64、官方 Node 22.22.0、冻结旧版和本次从干净检出打包的 Agent，small、5,000 文件、64 MiB 和 LFS 四组仓库各取冷/热 20 次。[交替采样原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-performance.json) · [80/80 个阈值单元通过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-performance-comparison.json)。仍保留前一候选 94c38ca 首轮的超限记录，不将本机结果外推到其他 CPU、网络和 UI 绘制。

## 83ed72c 与 8bb46a0：校验官方运行时与区分验收失败原因

83ed72c 的[四份独立源码安装器](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-native-release-cycle.json)均完成安装、升级、原生更新和回退；该次桌面 UI 不能算四平台通过。Intel macOS 的[桌面回放](https://github.com/ShaoClean/Alune/actions/runs/42101196234/job/127504126001)在变基期间收到“无法读取仓库状态 / Task cancelled”。[另一项独立打包作业](https://github.com/ShaoClean/Alune/actions/runs/42101196194/job/127504125999)在 Web 和网关测试通过后，下载 Node 官方校验清单三次连接超时。Linux 此轮已通过此前崩溃的真实网关测试；没有证据确认上次 SIGSEGV 的根因。

8bb46a0 使用 Node 官方发布密钥验证了 22.22.0 的签名清单，核对四份原始归档，并固定每个平台的可执行文件及许可证的长度、SHA-256。构建机仅在两份文件均匹配时复用；否则下载官方归档，再验证归档和提取后的两份文件。本机拒绝单字节篡改；断开下载仍能用已核验的发行包构建，两种输入生成相同清单。[签名密钥、四个平台指纹与本机稀疏检出实测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/8bb46a0-runtime-inputs.json)。本机独立包核验 1,813 个文件；Web 单测 333 项通过，包内 SSH/PTY/代理通过。[冻结版 159 个对照场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/8bb46a0-http-receipts.json)仍覆盖 124/127 个 HTTP 操作；跨未登记目录三项的权限边界没有变更。

## d446773：真实安装包的 1.0–1.6 协商矩阵

[8bb46a0 四个原生独立作业](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/8bb46a0-native-inputs.json)均通过，且四个平台实际复用了已核对可执行文件和 LICENSE 的官方 Node；不再要求重复下载相同字节。d446773 的[四份安装器及升级/回退](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d446773-native-release-cycle.json)也全部通过，但桌面 UI 的 Intel 缺口另计。

包内 Agent 的真实 stdio 握手暴露了两处未标版本的入口：1.0 客户端会获得 network.testProxy、workspace.remove；在一次性数据目录传入无效参数，旧包实际进入参数校验。设为最低 1.6 后，1.0 不再声明或调度它们。[旧/新包握手与越级调用对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d446773-old-client-boundary.json)，没有操作任何真实用户配置。

[四平台协议回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d446773-protocol-matrix.json)：1.0～1.6 分别公开 7、29、42、46、52、70、79 个方法；每个平台执行 228 次较低版本调用被隐藏方法的拒绝检查，全部在业务执行前返回 unknown-method。未来 minor 99 协商为 6，major 2 拒绝且握手前不能读取健康信息。现行协议文档及逐方法清单已更新；该矩阵描述普通 serve 的本机 stdio，会话权限还由宿主角色约束，不宣称不同角色能力相同。

## f841f2a：现行四平台安装器复验

[f841f2a 的四平台安装器](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/f841f2a-native-release-cycle.json)从无旧服务源码的检出构建，分别完成真实安装、升级、应用内更新和回退。此前 Intel macOS 普通桌面的更新设置回放，在 AI 设置页由 390px 恢复宽屏后失去后续导航；本轮测试等待真实 Chromium 视口和响应式布局恢复后才继续快捷键。普通桌面全量冒烟及进程重启在本机通过；四平台桌面 UI 的最终结论仍以具体 CI 作业为准，安装器成功不代替 UI 通过。

**f841f2a 完整检查：**[50 项通过、1 项官网部署跳过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/f841f2a-pr-checks.json)，其四平台 UI、安装、协议/SSH 独立包均已返回成功。

**6943d44 首轮性能未放行。**同机原条件 20 冷/20 热、small/many-files/large-file/LFS，[原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-performance.json)和[阈值结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-performance-comparison.json)保留。79/80 通过；small 冷态 64 KiB 终端输出 p95 候选 107.57 ms，旧版 72.87 ms，上限 87.44 ms。中位数为 42.24/50.80 ms，原始最大值为 151.45/177.16 ms。仅凭这轮不能分辨实现尾延迟和运行抖动。预先固定三轮 small 诊断，仅中间轮反转冷态成对顺序，再进行一次完整复核；使用同一包、worker、样本量和阈值，结果不取代或隐藏首轮失败。

**6943d44 性能诊断与完整复核已完成。**固定三轮 small 冷态诊断，[全部样本与测量顺序](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-cold-diagnostic.json)保留。候选 p95 为 56.22、48.87、47.14 ms，分别低于同轮 112.36、68.37、61.64 ms 上限；第二轮反转每对的先后顺序，其余方法不变。之后按原始四组仓库、20 冷/20 热执行[完整复核](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-performance-confirm.json)，[80/80 个阈值单元通过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-performance-confirm-comparison.json)。结论是首轮一个冷态尾延迟超限，三轮专项和完整复核未复现；不能描述成所有轮次都通过，亦未证实抖动的具体系统原因。

6943d44 的 Linux/macOS arm64 桌面回放在新加入的损坏标签读错误断言失败。Linux 原生 Git 输出 double free，macOS arm64 显示“标签操作失败”；旧断言仅接受 missing object 文案。后续测试核对可见错误、禁用标签修改、有效引用/HEAD 保留以及修复后显式重试恢复，不要求各版本 Git 的 stderr 字句一致。该改变没有跳过平台或错误处理场景。

**6410cb5 完整候选检查：**[50 项成功、1 项官网部署按策略跳过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-pr-checks.json)。[四平台安装器、哈希和实际升级/回退回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-native-release-cycle.json)均通过；独立 Agent 与包内版本矩阵同时通过。当前源码继续补验 UI，未把这些结果标为删旧后的第二轮，也没有放行三个未登记目录的文件接口或切换默认入口。

**1642bbb 四平台安装/回退：**[独立检出的安装器、哈希和升级/回退回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1642bbb-native-release-cycle.json)均成功，连同协议、独立运行包和桌面回放一起达到该候选的 50 个检查成功。仍不是删旧后放行；未改变三个文件接口的仓库外授权策略。

**44746bb 的原生剪贴板子场景已核验：**[四份原生日志证据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/44746bb-native-clipboard.json)均在实际系统剪贴板写入并读回不同的 fetch/push 地址，与各自 Git 配置一致。Intel macOS 后来在签名读取失效处失败，因此该证明只覆盖剪贴板子场景，不能替代整项 UI 作业通过。

**e6c721f 本机独立包：**[包内 Node、1,813 个文件、SDK/SSH/PTY/代理和协议矩阵](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/e6c721f-local-package.json)均通过，源树 clean；校验在仓库外的独立目录运行，没有从开发工作区解析 Electron 或旧服务。新的四平台矩阵仍以实际 CI 返回为准，默认入口和退役条件没有改变。

**e6c721f Intel macOS 的总验收时限：**作业已完成 99 个工作区场景后，在继续后续检查时达到候选 write 阶段原 300 秒总限并被终止。37b80d5 将扩展候选回放的整体上限设为 600 秒，普通桌面仍为 150 秒；单个界面断言、Git 条件与业务操作的等待上限不变，没有删减场景。该轮超时仍计失败，不把已打印的工作区成功当作整轮通过。新的完整 CI 另行保存结果。

## b40ab2c：Windows 最新回放与四平台安装证据（2026-11-06）

[实际四平台作业](https://github.com/ShaoClean/Alune/actions/runs/42188119007)全部结束。四份原生安装、升级/回退成功，[安装器与哈希记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-native-release-cycle.json)已归档；最新独立 Agent 作业亦四平台通过。桌面回放仅 Windows 完成，Linux 的 Worktree Escape 焦点、arm64 历史滚动恢复、Intel 标签并发保护场景失败，均保留失败结论。

[Windows 122 条通过回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-ui-receipts.json)关联 462/888 个原回调；此轮只含一个成功平台，四平台交集为 0，不能替换上一份完整四平台的 433/888、410 交集。[本轮逐项缺口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-ui-summary.json)与源/CI tree 已核对，不是项目完成率。后续修复待独立复验。

维护者已决定保留仓库外文件访问，采用[明确目录授权](Issue-258-File-Scope)，区分读取/读写、可撤销并绑定连接。真实托管平台写入复用 P6，结合本轮隔离回归。此决策尚不代表三条接口或退役门槛通过。

## 2d28c0f：显式目录授权、全 HTTP 对照与三平台 UI

[162 个成对场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-http-receipts.json)覆盖 127/127 个旧 HTTP 操作。三个文件入口在明确目录授权后得到相同普通文件内容/写入结果，并保持 Git 索引；授权前、只读写入、撤销后和 symlink 逃逸均拒绝。[可复现对照与边界](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-authorized-files.json)。授权要求是已接受的策略调整；不宣称无条件、所有 SFTP 元数据或任意大小文件完全等价。

[四个平台实际打包 SSH 的目录授权](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-file-access-native.json)全部通过，含只读、写入、撤销、越界与跨主机拒绝。[包内协议 1.0–1.7 矩阵](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-protocol-matrix.json)全部通过：1.6 保持 79 个方法，1.7 新增六个，低版本直接调用被隐藏方法在执行前拒绝。

[四份安装器、实际升级/回退](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-native-release-cycle.json)均通过；[检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-pr-checks.json)为 49 成功、1 Windows 桌面失败、1 官网部署跳过。Linux、macOS arm64/x64 的[366 条 UI 回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-ui-receipts.json)关联 483/888 个原回调；该轮 Windows 缺失，不能算四平台通过。Windows 在注入缺失提交树后并发出现签名读取错误，回放未处理该已知来源而停止；177949d 只识别包含该测试树完整哈希的签名通知，仍拒绝其它错误，并显式选择提交文件通知执行重试。

177949d 还加入实际 SSH 目录授权窗口的默认读取、明确读写、逐项撤销和真实 renderer 重载/重连后失效回放，并保留 UTF-8 BOM 与 CRLF 字节。当前新一轮结果待返回，默认入口与删旧后第二轮仍未执行。

[默认切换、版本兼容和回退步骤](Issue-258-Cutover)已汇总为独立执行记录，当前明确标记未放行；不将文档准备计为实际切换或删旧后验收完成。

## 177949d：四平台完整结果已归档

[50 成功、1 官网部署按策略跳过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-pr-checks.json)。[496 条四平台 UI 回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-ui-receipts.json)关联 484/888 个不同原回调，461 个四平台都有记录；[404 个尚未关联条目](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-ui-summary.json)保留。此轮已包含 Windows 历史异常恢复、导航和真实目录授权窗口；不再沿用 433/888 的旧头部数字，也不将 484 作为项目完成率。源码与 CI 合成提交的 tree 已核对相同。

[四平台安装器、升级及回退](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-native-release-cycle.json)、[实际 SSH 与授权窗口的读取/读写、撤销及重连失效](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-file-access-native.json)、[1.0–1.7 包内协商矩阵](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/177949d-protocol-matrix.json)均通过。HTTP 127/127 成对对照的授权策略与范围见 2d28c0f 记录；正式默认入口、退役及删旧后第二轮尚未执行。

3abaf87 另补了[分支总览的本机实际回放](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3abaf87-branch-overview-local.json)：读取/筛选与空态清除、故意损坏 Git 配置后的缓存分支标识、恢复原字节后显式刷新、详情及键盘打开，直接核对 refs/index/工作字节不变。本机合并工作区 116 场景通过，后续设置套件在原生焦点前置条件停止；该次不计完整桌面或四平台通过。

## 后续验证与修复：97de189、ebd76e3、4681b53、53a3a6c

97de189 的[三平台回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/97de189-ui-receipts.json)关联 505/888 个原回调；Intel 停在打开确认时远端状态尚未读取完，旧快照为空导致远端删除选项一直禁用。修复允许等待实际读取完成后由用户明确勾选，并在勾选时固定对象；不会让后台刷新替换已确认的对象。控制的本机 Git 传输屏障使用真实 bare refs，不是对真实用户 SSH 主机的连接测试。

ebd76e3 的[Linux/Windows 回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/ebd76e3-ui-receipts.json)关联 513/888 个原回调；两种 macOS 分别在日期筛选/分页交界和缓存历史滚动恢复停止。其[162 个成对场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/ebd76e3-http-receipts.json)仍覆盖 127/127 个旧 HTTP 操作，保留明确授权策略和比较范围。

4681b53 的[三平台回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4681b53-ui-receipts.json)关联 512/888 个原回调；历史滚动保护、日期提交及分页就绪检查在这些平台通过。Intel 在读取屏障的测试前置条件等待了自己的加载按钮；后续先确认已有读取结束，并接受已进入屏障的后台读取。[延迟帧的前后对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4681b53-history-frame-regression.json)明确是受控渲染时序，未修改 Git store：原组件恢复 80px 失败，修复后同一断言与所选提交通过。分页仍逐哈希对照 Git，无重复或省略。

53a3a6c 还收口两条文件授权生命周期路径：[本机前后对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/53a3a6c-host-lifecycle-local.json)。实际文件写入已发生但回复未交付时，移除主机必须 busy；终态回复后才允许，且只发出一次写入。关闭应用的运行中任务提示现在包含文件写入。删除连接也清除其旧归属缓存，重建新配置时须重新确认指纹，不继承旧授权；启动时忽略旧版本遗留的已删配置缓存。实际 SSH 隔离包和 111 项 Agent 测试通过，3 条件跳过单独记录。

最新完整四平台头部仍为 177949d 的 484/888、461 交集；上述部分平台结果不覆盖它。53a3a6c 新矩阵继续收集，macOS arm64 首轮在只读 hdiutil attach 返回“资源暂时不可用”，保留失败；未删除任何断言或平台。默认切换、退役和第二轮验收尚未执行。

## 当前性能门槛：完整采样 77/80，完整复核 79/80（未放行）

[d5d10da 首轮完整原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d5d10da-performance-first.json)与[阈值结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d5d10da-performance-first-comparison.json)为 77/80。large-file 冷/热 Diff p95 和 LFS 热 Diff p95 超限。另保留最早 PATH 缺少 Git LFS 的三组采样，缺组不算完整矩阵。

[固定三轮专项](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d5d10da-performance-diagnosis.json)只取 large-file/LFS，同一 worker、20 冷/20 热，仅中间轮反转热进程顺序。首轮与第二轮 Diff p95 在各自门槛内，第三轮 LFS 冷/热仍超限。第一轮与本机 UI 调查有重叠，该限制明确保留；专项不替代完整放行，不据此归因实现或系统。

随后在干净 `5a2fe73` 源码上按原四组、原样本量执行一次[完整复核](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/5a2fe73-performance-confirm.json)：[79/80](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/5a2fe73-performance-confirm-comparison.json)。large-file 冷 Diff p95 候选 57.58ms，冻结版 26.80ms，门槛 36.80ms，仍判失败。未修改阈值、删掉离群样本或反复取最好一轮。范围为 macOS arm64、官方 Node 22.22.0 的传输/Git/PTY；不含 Chromium 绘制、公网或 OS 冷缓存。

[诊断记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/5a2fe73-performance-diagnostic-notes.json)中两次慢 Diff 没有重叠的 Agent GC，首个 Git 子进程阶段约 49ms；启用 Git 内部跟踪时，41 次 Diff 未再出现同样慢样本。计时受诊断插桩影响，暂不作根因结论，也不作为门槛通过。此性能项与完整 P0 条目缺口未解决前，默认入口、旧实现及兼容层保持原状，删旧后的第二轮完整回归仍未执行。


## 42faf90：继续 P9，保留性能与 CI 阻塞（2026-11-07）

候选源码 [`42faf90`](https://github.com/ShaoClean/Alune/commit/42faf9034d008d3c93b159e6191dc677a0c40aa5)，工作树干净。[本轮验证总表](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-local-validation.json)。当前仍是删旧前验收；默认切换、旧实现退役及删旧后的第二轮回归均未执行。

工作区 Diff 的索引检查与有界差异读取改为并行，校验失败前等待两个子进程结束；校验通过前不返回差异。提前读取使用 `GIT_OPTIONAL_LOCKS=0`，不更新索引；目录、未跟踪文件、暂存 blob 大小、UTF-8 和输出上限保留原约束。终端输出由 EventQueue 立即验证并取得独立副本，去除进入队列前多余的 JSON 往返；状态事件仍清理 undefined 可选字段。增加并发排空、失败路径、预览限制及大段转义 Unicode 帧回归。

中间候选 `3e1713e` 尝试结构化 IPC，真实 Electron 与包内 Node 22.22.0 报 `Unable to deserialize cloned data due to invalid or unsupported version`。[原生失败记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/resume-intermediate-native-failure.json)保留，未计为通过。`42faf90` 已恢复跨版本 JSON IPC，随后实际桌面 write/restore 完整通过。

### 本候选已补齐的本机证据

- [核心验证](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-core.log)：142 通过、0 失败，2 项 Windows 专属条件跳过；指定冻结旧版目录的 Git 读取对照实际执行。
- [原生桌面 write/restore](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ui.log)：128 个工作区场景，另含外观、设置、弹窗和重启恢复。使用隔离旧数据库/偏好夹具，不能代替原版安装器升级或真实更新源下载/安装。[139 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ui-local-receipts.json)关联 513/888 个原回调，[375 个未关联条目](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ui-local-summary.json)仍保留。只代表 macOS arm64，未合并为新的四平台通过记录。
- [全新稀疏检出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-sparse-local.json)从未检出 apps/server、ssh-client 或 shared，也没有旧 dist：Agent 116 通过/3 条件跳过、协议 13、SDK 11、Web 340、独立 Web 网关 2、运行时下载 4 均无失败，浏览器边界和依赖边界通过。Agent 的第三个跳过是需要冻结旧版目录的对照，该项已在主工作树单独执行。最后源码仍干净。
- [包内 1,821 个文件、SQLite、PTY、临时 Keychain 与加密恢复](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-packaged.log)、[不依赖旧工作区的真实 SSH/代理/中断写入/重连](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ssh-isolated.log)、[1.0–1.7 握手和拒绝矩阵](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-protocol.log)均通过。
- [162 个成对场景覆盖 127/127 个旧 HTTP 操作](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-http-receipts.json)，继续使用真实临时 Git/文件与隔离服务对端；目录授权沿用已确认的策略调整，未宣称无条件 SFTP 元数据等价。真实托管写入仍按既定范围复用 P6。
- [冻结共享模型](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-model-parity.json)：176/176 个导出双向类型/值签名兼容，31 个运行时导出共 168 个值、结果和错误场景一致。这类证据只覆盖纯模型，不替代 I/O 与界面行为。

### 性能仍未放行

本轮完整矩阵全部保留：[f6b152b 79/80](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/f6b152b-resume-performance-comparison.json)、[中间候选 3e1713e 76/80](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3e1713e-resume-performance-comparison.json)，以及当前 [`42faf90` 原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-performance.json)和[76/80 判定](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-performance-comparison.json)。均使用原四组仓库、20 冷/20 热、冻结 P0 阈值，未删失败样本或放宽门槛。当前 Diff 的 16 个阈值单元均通过；余下失败为：

| 场景 | 冻结版 p95 | 候选 p95 | 上限 |
| --- | ---: | ---: | ---: |
| large-file 热态 status | 223.96 ms | 370.33 ms | 268.75 ms |
| large-file 热态 64 KiB 终端输出 | 59.48 ms | 86.46 ms | 71.38 ms |
| LFS 热态 status | 357.17 ms | 517.75 ms | 428.60 ms |
| LFS 热态 64 KiB 终端输出 | 84.19 ms | 130.43 ms | 101.03 ms |

[固定 41 轮 LFS 读操作诊断](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-gc-diagnostic.json)中，Agent 最长 GC 2.65 ms，调用方最长 GC 1.57 ms。一次 314.15 ms 的 status 没有重叠 GC，其 Git status 子进程占 312.45 ms；采样时 8 逻辑 CPU 主机的 loadavg 约为 11.36/22.74/23.93。这里只定位到该慢请求的子进程阶段，不能证明所有超限均由系统负载引起，也不把带观察器、没有 PTY 的诊断当成放行数据。

### CI 与完整台账门槛仍未满足

[CI 可用性诊断](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ci-unavailable.json)：认证 API 可读写公开仓库，Actions 开关开启、工作流 active；此前失败作业的插件/gh 重跑均返回 404。新提交两次推送、草稿 PR 关闭后重新打开，仍未生成本候选的 Actions 作业或 checks。公开 Release Atom 源在普通请求与无缓存请求均为 404；未给更新器注入私有凭据，也没有将更新验收跳过计绿。原因尚未确认，不宣称已修好 CI；GitHub 全局状态 operational 也不能解释本仓库的异常。

[删旧前部分回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-before-retirement-partial.json)与完整 2,758 个 P0 ID 运行同一门槛脚本，实际非零退出。[缺口报告](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-gate-missing.json)：816 个 ID 关联本候选断言，1,942 个未关联；当前源码的四平台原生安装/升级/更新证据未齐，性能门槛失败。这是证据关联状态，不是项目完成率，也不能用先前候选的四平台成功替代。

[当前放行状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/release-readiness.json)保持 not-approved。保留普通旧入口、全部旧实现、兼容层及迁移前副本；条件满足后继续按[切换/退役顺序](Issue-258-Cutover)执行，不重新请求已明确的执行授权。


## 1ca6c59：补齐文件/终端交互，并确认账号级 CI 阻塞（2026-11-07）

最新源码 [`1ca6c59`](https://github.com/ShaoClean/Alune/commit/1ca6c5978f0816a4db62fdb943397b9f85ed22d3)，工作树干净。新增修复在文件选择切换时核对 FileState 的请求路径，防止前一文件的已读内容、刷新内容或错误被标到新路径；同路径刷新仍保留旧内容，特殊文件的静态说明不标记为等待读取。[同一断言的旧代码失败/修复后通过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-preview-owner-regression.json)已归档。Markdown 测试夹具现在同步所选路径与读取结果路径，原有 Markdown 检测断言保留。

新增真实交互涵盖：长文件切换后的阅读位置、Blame 忽略空白/真实忽略文件仍固定父版本、返回工作区和提交信息浮层；终端 Home/End 与原生指针调整后用包内 Node 验证实际 PTY 行数，8 个独立会话达到上限并由全局列表逐个确认关闭；仓库提示显示规范 Worktree 路径，Escape 与选择标签均能关闭且不改变归属/顺序。滚动步骤等待真实 scroll 事件，焦点使用已有原生激活 helper。POSIX 夹具固定 /bin/sh，Windows 保留系统命令解释器。

本提交的[原生 write/restore](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-desktop-ui.log)完整通过，工作区场景从 128 增至 **134**。[145 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-ui-local-receipts.json)关联 **529/888** 个原回调（比 42faf90 增加 16），[359 个仍未关联](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-ui-local-summary.json)；只代表 macOS arm64，不是四平台通过或项目完成率。

[再次从全新稀疏检出验证](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-sparse-local.json)：从未检出三个旧工作区或旧 dist；Agent **116 通过/3 条件跳过**、协议 13、SDK 11、Web **342**、网关 2、运行时下载 4 均无失败。三个跳过包括 Windows 专属场景及需要旧检出的对照，不能计作平台通过。[包内 1,821 个文件与加密恢复](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-sparse-package-tests.log)、[隔离包真实 SSH](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-sparse-isolated-ssh.log)、[实际 1.0–1.7 协商/拒绝](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-protocol.log)通过，最后源码仍干净。主工作树另以冻结旧实现完成[162 场景、127/127 旧 HTTP 操作对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-http-receipts.json)，[176 个共享导出/168 个运行时场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-models.json)仍一致。

### CI 的明确阻塞原因

原先只能观察到 404 与新作业未生成；本轮用手动触发取得了更明确的[原始错误](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-dispatch.log)：

> HTTP 422: Actions has been disabled for this user.

[结构化记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-ci-disabled.json)保留命令、端点和源码。仓库开关 enabled、工作流 active 不能解除这个账号级限制；未创建成功作业。当前需要 GitHub 侧恢复账号 Actions，才可能生成新的四平台验收。未擅自改变仓库可见性、令牌权限或给更新器注入私有令牌。公开稳定版更新源先前返回 404，与 Actions 禁用是否同因尚无证据。

### 仍不放行切换和退役

本轮后续改动只涉及前端及验收代码。[包内 1,821 个文件均与 42faf90 同 SHA-256，计时所用 Agent/SDK/Git/PTY 源码也未改变](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-runtime-equivalence.json)。因此保留 **42faf90 完整矩阵 76/80 未通过**的结论，不重新取一轮较好样本，也不将它改写成新源码的性能通过。该计时一直不含 Chromium 渲染。

[本提交的部分放行回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-before-retirement-partial.json)再次用完整 2,758 个 ID 校验，[实际非零退出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1ca6c59-gate-missing.json)：**832 个关联断言、1,926 个未关联**，性能未放行，当前四平台原生安装/升级/更新缺失。不得以该数字推算项目完成率。

[最新状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/release-readiness.json)继续 not-approved。默认入口、旧实现、兼容层和迁移前副本均保留；账号限制解除后仍须补齐功能/性能及四平台证据，再按既定顺序执行切换、退役和删旧后的完整回归。


## 1025e6d：分支选择器真实指针与新建流程（2026-11-07）

候选 [`1025e6d`](https://github.com/ShaoClean/Alune/commit/1025e6d544ff28770b9491521a91a99daa84f0d2) 只新增桌面验收驱动及调用，业务、前端、Agent/SDK/Git/PTY 源码未变。仍为删旧前验收。

- [原生桌面完整 write/restore](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-desktop-ui.log)：macOS arm64 的 **138 个工作区场景**通过，设置/外观/弹窗和进程重启恢复通过。[桌面单测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-desktop-unit.log) **58/58**。
- 新增四场景：真实鼠标选择当前分支保持筛选焦点；取消新建不产生 refs 且重开清空草稿；空名/重名禁止提交，创建并切换精确新分支；筛选后用原生指针切回并恢复触发器焦点；PR/MR 入口带上实际当前 sourceBranch。逐步检查 HEAD、索引条目、refs、暂存及工作区文件字节，不向真实托管项目写入。
- [149 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-ui-local-receipts.json)关联 **539/888** 个原始 UI 回调，349 个未关联；比前轮多 10 个，其中 BranchPicker 从 4/13 到 **13/13**，另一个是在既有写入场景中关联到的 Git 操作完成回调。该数字不是项目完成率，也没有新的四平台交集。
- [首轮失败日志](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-pointer-first-failure.log)保留：筛选后立即按尚在移动的弹层坐标点击，未切换到 main。驱动现在等待目标连续三帧位置稳定且 elementFromPoint 命中，再发送原生鼠标事件；没有替换成直接调用切换接口。后续完整回放通过。
- [原始本机回执及源码校验](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-ui-local-raw.json)保留原始 null SHA/proof 元数据：回放从含这两份待提交测试改动的工作树启动，随后逐个核对所有 staged 桌面 CJS 与提交源码字节一致。派生回执以该验证关联源码 SHA 和原始工件 URL，不伪造 CI run。

[当前分支再次手动触发](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-dispatch.log)仍返回 HTTP 422、`Actions has been disabled for this user`，没有当前四平台作业。本轮没有改变性能路径或重取较好样本，继续保留 `42faf90` 的 76/80 失败和原始阈值；既有包/SSH/模型/HTTP 证据保留 `1ca6c59` 的原 SHA，不重标为本轮执行。

[仅本轮 UI 回执运行完整 P0 门槛](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1025e6d-gate-missing.json)实际非零退出：539/2,758 个 ID 关联、2,219 个未关联，平台及其它门槛未齐。这份输入只含本轮 UI 回执，不能与前轮含 HTTP/模型的 832 个合并关联数直接比较。[放行状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/release-readiness.json)仍为 not-approved，默认切换、退役和删旧后回归均未执行。


## 02226c2：放弃范围、修改提交恢复与仓库导航（2026-11-07）

候选 [`02226c2`](https://github.com/ShaoClean/Alune/commit/02226c275c8cd79270a5f8c5fcd714a62c4afaed) 只改四份桌面验收源码，业务、前端、Agent/SDK/Git/PTY 源码未变。本轮按既定安排继续本机验收，没有继续排查或手动重试 Actions 禁用原因。

[macOS arm64 原生 write/restore 完整日志](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-desktop-ui.log)：**150 个工作区场景**、设置/弹窗/外观和进程重启恢复通过；[桌面单测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-desktop-unit.log) **58/58**。本轮新增十二个场景：

- 新建隔离仓库，同时准备不同的 HEAD/暂存/工作版本、未跟踪文件、忽略文件、嵌套仓库和脏的 linked Worktree。文件列表筛选不缩小“放弃所有更改”预览；取消不写入，预览后并发修改使确认拒绝，显式重读重置确认；仅放弃已跟踪项恢复到索引，扩大范围需重新确认且只删除目标未跟踪文件。HEAD、全部 refs、索引条目、忽略文件、嵌套仓库和另一 Worktree 字节均独立核对。单文件丢弃也验证取消后须重新勾选及恢复精确 staged blob。
- 修改上次提交遇到真实无效 Git 配置时，提交入口不可用且编辑禁用；恢复原配置、明确重读取得原 HEAD，取消修改过的草稿仍保持 HEAD、索引和工作状态。
- 取消本地仓库打开不创建路径、不改保存的工作区会话；对照冻结版确认取消后保留路径草稿，重开仍不能把未检查路径当成可打开仓库。原生 Enter 只检查，有效结果再明确打开。
- 原生键盘打开仓库切换器、筛选到空结果、Escape 返回触发器；重开清空搜索，大小写不敏感筛选后 Down/Enter 打开精确仓库；管理连接入口关闭菜单并导航，完整规范路径筛选后返回原仓库，核对两仓库的 Git 状态及状态栏路径。

[161 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-ui-local-receipts.json)关联 **559/888** 个原 UI 回调，329 个未关联。[与 1025e6d 的差异](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-ui-association-delta.json)是新增关联 21 个、本次未关联旧记录中的一个操作完成回调，净增 20；未把旧回执拼入本提交。DiscardChangesDialog **5/5**、AmendCommitDialog **4/4**，RepositorySwitcher **9/10**。这些只是回执关联，不是项目完成率或四平台交集。

[原始回调记录及 72 份桌面 CJS 的提交/运行字节校验](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-ui-local-raw.json)保留完整源码 SHA，派生回执只补充原始工件链接，不伪造 CI run。早期失败未计通过：反馈使用对话框结果视图而非内联 alert，preload 保存读取需等待 Promise，P0 取消路径草稿本就保留；导航等待原生焦点/实际按键目标与菜单退场，新增登记路径使用 canonical path，夹具提供实际临时 bare 远端以隔离缺少远端的引导。冻结版行为未因此改写。

### 固定终端阶段诊断，未替代性能门槛

对现有 `42faf90` 官方 Node 22.22.0 独立包与已构建冻结 P0，在 large-file、LFS 两种仓库各执行 41 个同进程循环，保留首样本；每轮仍读真实 status/diff/history、建立 PTY 并输出 64 KiB。新增子进程内开始/写出时间标记，采集客户端收到标记时间；第二种规模反转先后顺序，循环后核对 HEAD/index/status 与无残留观察进程。

[完整诊断原始样本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-terminal-diagnostic-report.json)与[汇总和测量边界](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-terminal-diagnostic-summary.json)：候选 large-file/LFS 的终端 p95 为 52.70/60.97 ms，子进程写完到客户端收到的 p95 为 **2.50/2.81 ms**。此批较慢样本主要位于命令启动和子进程写出阶段；不能据此归因先前全部慢样本。LFS status p95 冻结版 243.87 ms、候选 331.97 ms，候选测量前主机 loadavg 从约 11.35 上升至 18.70；实现和系统负载的影响仍未分离。

这是带额外标记、仅两种规模/热态的诊断，**不是完整四规模 20 冷/20 热矩阵，也不申报新的性能通过**。`42faf90` 的 76/80 及四项失败、原始阈值继续保留。驱动和 worker 同目录归档：`02226c2-terminal-diagnostic-driver.cjs`、`02226c2-terminal-diagnostic-ui-worker.cjs`；脚本中的 checkout/冻结目录是本次实际绝对路径，复现需按本机位置设置，包的 manifest 保留实际源码 SHA。

[本轮 UI 部分回执运行完整 P0 门槛](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/02226c2-gate-missing.json)实际非零退出：559/2,758 个 ID 关联，2,199 个未关联。输入仅含本轮 UI，原 HTTP/模型/包/SSH 保留它们的实际执行 SHA；不能将此数与旧混合回执总数直接比较。当前四平台证据、完整功能和性能门槛仍未齐，默认切换、退役和删旧后回归均未执行。


## 4c2770f：冲突/协作回归与普通 Git 目录定位优化（2026-11-07）

候选 [`4c2770f`](https://github.com/ShaoClean/Alune/commit/4c2770f64a088291fc172499ff3ef5ec6b5ccea3) 在普通 `.git` 目录上通过原生 lstat/realpath 获取 Git 元数据目录，避免 status 额外创建 rev-parse 子进程；每次读取重新检查，无路径缓存。linked Worktree、子模块 gitfile、符号链接和读取异常继续由 Git 解析；取消仍传播，只读索引策略不变。

[三个新增真实 Git 等价测试及 Agent 全套](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-agent-tests.log)为 119 通过、3 条件跳过、无失败；[单独提供冻结版目录的读取对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-frozen-reads.log) 9/9 通过，执行了全套中因未提供目录而跳过的对照。测试核对普通 Unicode/空格/POSIX 换行路径、合并状态和未变的索引字节，并检查 linked/symlink 回退及关闭后的取消。跳过不算其他平台通过。

### 新增功能验收

[当前包接入后的完整 macOS arm64 桌面 write/restore](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-desktop-ui.log)含 **163 个工作区场景**，重启恢复通过；[桌面单测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-desktop-unit.log) 58/58。本轮增加 7 个冲突场景和 6 个 PR/MR 场景，并强化既有协作场景：

- 取消/确认中止合并，展开被折叠的真实冲突上下文，取消/确认暂存带冲突标记的原字节；普通 Git 变基的取消/确认跳过、中止；专注/关闭冲突视图后恢复面板，取消/确认整文件采用传入版本并完成合并。均由独立 Git 检查 HEAD、refs、stage 1/2/3、最终 blob、两个父提交和工作区字节。
- 仓库 MR 状态筛选、审阅页受控键盘事件、评论选区取消/改为普通评论时保留正文；创建预览未完成时取消、迟到预览不覆盖输入、同源目标分支禁止创建、已有请求复用。合并方式选择和关闭确认勾选后取消不发写请求；隔离 HTTPS 对端仍只接收一条行范围评论、一条普通评论和一个草稿，逐一核对指派人/审阅者 ID、标签、分支和正文。
- `node apps/desktop/scripts/smoke.mjs --focus conflicts|reviews` 仅用于定位指定组，明确记录未执行完整 write/restore；最终上述结果来自不带 focus 的完整运行。

[174 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-ui-local-receipts.json)关联 **583/888** 个原 UI 回调，305 个未关联；不是项目完成率或新四平台交集。初始自动分类为 577；[逐条人工范围复核](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-scope-review.json)发现六个实际触发且有对应断言的回调被粗粒度 UI 标签漏关联，明确列出场景哈希、原标签、原始 trace ID 与对应断言后补录。未修改原始源码 SHA、原始回执或测试结果，未泛化计入后台事件。ConflictOperationBar **5/5**、ConflictResolver **7/7**；原始字节与同包校验见[原始回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-ui-local-raw.json)。

### 两轮完整性能门槛通过，旧失败保留

先在干净 `5aed84c` 上预先固定两轮完整矩阵：[79/80 与 80/80](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/5aed84c-performance-two-rounds.json)，要求两轮均通过，因此未放行。首轮 LFS 热 status p95 为 223.94 ms，上限 216.34 ms。另以相同 Git 命令对只读/可写索引各做 41 个交替样本，[原始诊断](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-status-flags.json)未显示可解释先前明显超限的稳定影响，未放开只读索引写入。

随后实现上述普通目录快速定位，使用同一个干净 `4c2770f` 包接入完整界面后，停止本任务其他测试，再固定执行两轮原始四规模、各 20 冷/20 热样本。仍按原冻结规则计算每个配对旧版阈值，没有改变规则、丢弃样本或挑最好一轮。

| 当前完整测量 | 通过单元 | 原始数据 | 判定 |
| --- | --- | --- | --- |
| 第 1 轮 | **80/80** | [原始](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-performance-1.json) | [阈值逐项](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-performance-1-comparison.json) |
| 第 2 轮 | **80/80** | [原始](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-performance-2.json) | [阈值逐项](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-performance-2-comparison.json) |

[两轮汇总、实际时间和系统负载](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-performance-two-rounds.json)。范围是 macOS arm64、官方 Node 22.22.0 的 HTTP/Socket.IO 对照 UI-host IPC/Git/PTY，不含 Chromium、SSH 或 OS 冷缓存。测量期间系统后台负载仍变化，不能把所有差异归因于一次代码改动；本机结果不推广到其他 CPU。历史 `42faf90` 的 76/80 和本轮优化前的 79/80 均保留。

### 干净检出、独立包和当前缺口

[全新稀疏检出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-sparse-local.json)从未检出旧 server/shared/ssh-client 或旧 dist，源码保持干净；Agent 119 通过/3 条件跳过、协议 13、SDK 11、Web 342、网关 2、下载校验 4 均无失败。原生目录回退和冻结读取在主工作树另有上述实测。独立包[1,821 文件、SQLite/PTY、临时 Keychain、加密恢复](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-packaged.log)、[1.0–1.7 协商及 270 次隐藏方法拒绝](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-protocol.json)、[当前包真实隔离 SSH/代理/取消/重连/中断写入](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-ssh-isolated.log)通过；桌面使用的 manifest 与计时包完全相同。

[完整 2,758 ID 的部分门槛](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/4c2770f-gate-missing.json)仍实际非零退出：583 个 ID 关联、2,175 个未关联。当前已纳入本机 protocol/packaged-agent/clean-checkout/performance 证据；全量功能、其余完整链路的同提交对账、四平台实际安装/升级/更新/回退仍未齐。旧 HTTP/模型等保留实际原 SHA，不重标为本轮执行。本轮没有继续排查或手动重试 Actions 禁用原因。

默认入口、旧实现和兼容层保留；只有完整删旧前门槛全部通过才按既定顺序切换、退役，再进行删旧后的第二轮完整回归。没有执行合并、发布或删旧。


## b934122：现有 macOS 环境继续功能回归，旧架构保留（2026-11-07）

候选 [`b934122`](https://github.com/ShaoClean/Alune/commit/b934122fd54d104ab902de32dd5a956aca0b4686)。当前缺少可运行其他三平台验收的专用环境，四平台门槛保持开放。本轮只改验收、审计配置和测试资源清理，没有切换默认入口或删除旧实现。

[最终完整桌面日志](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-desktop-ui.log)：**177 个工作区场景、5 个独立 Web 场景**、进程重启恢复通过。[桌面单测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-desktop-unit.log) **58/58**，[前端单测](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-web-tests.log) **343/343**。新增或强化的断言：

- 目录选择器取消保留草稿、选中实际仓库路径后仍须检查；原生适配器在 Electron 边界受控，应用 IPC 和权限检查仍运行。
- 在隔离渲染窗口用 CDP 媒体仿真触发真实 matchMedia change 事件，核对系统深浅色与减少动态效果双向更新、不改保存的系统跟随偏好，以及显式深色覆盖系统浅色。没有修改系统设置。
- Python/JSON 示例渲染、字体失焦规范化；实际原生点击主题导入按钮并由受控浏览器选择器读取临时 JSON 文件，确认只选单文件、保留文件名、不自动启用；非法 JSON 不改偏好，重置保留自定义主题，卸载当前主题回退并在重载后仍删除。对隔离偏好注入缺失主题后，核对恢复提示及“知道了”动作。
- 将一次已完成的日志只读查询 IPC 回复替换为结构化错误，验证初始加载失败和明确重试恢复，真实 Agent 与后续回复保持原样。日志目录选择取消、未保存草稿不影响 Open Directory 所查询的实际 Agent 目录、日志等级/目录保存、目标为文件时保存失败并保留原设置、默认目录恢复及独立日志窗口复用均有断言。冒烟模式按原规则不启动 OS 文件管理器。
- 320px 下原生垂直滚轮使溢出的仓库导航横向到达两端，边缘指示与实际 scrollLeft 同步，Git 和保存的布局不变。终端 Ctrl+Shift+F6 将焦点移到新建按钮，Ctrl+Backquote 开关面板、保留输出，两个快捷键不进入实际 PTY 输入回调；真实 PTY 行数和粘贴内容继续核对。
- Web 使用真实独立 Vite/WS/Agent 服务和单独的临时数据目录，浏览器窗口不含桌面 preload 或 Node API。剪贴板在该窗口内捕获成功/拒绝，不改 OS 剪贴板；实际日志目录复制、日志命名标签页的同一 WindowProxy 复用、帮助链接地址/目标和关闭导航后的焦点、空工作区连接入口导航都已验证。外部目标由测试处理器拒绝，不启动系统浏览器；本地邀请不写入公开日志。

[193 条当前回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-ui-local-receipts.json)关联 **628/888** 个原始 UI 回调，260 个未关联；[新增 45 个、无丢失](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-ui-association-delta.json)。这是本机证据关联状态，不是完成率或四平台交集。原场景中有 20 处归属标签过窄，本轮按已有明确断言修正源码并重新完整回放；没有泛化计入无关后台事件。外观监听 **2/2**、代码外观 **10/10**、日志设置 **11/11**、本地打开 **6/6**、切换器 **10/10**、工具栏 **19/19**、终端底层监听 **6/6**。旧 LayoutSettings 弹窗未接线的静态观察不当作执行通过，相关条目保留。

Web 原先因没有 `window.aluneAgent` 而不计数；现在审计插件仅在显式 Agent Web 验收模式且会话标记格式正确时启用。实际连接仍使用原有邀请认证，未向 Web 伪造桌面 bridge。新增测试证明普通模式、缺失/非法标记不计数，注册不等于执行且移除仍有效。常规非审计构建不启用此插件；桌面验收输出的 23 个 Web 资产哈希也与原样本一致。

### 原生测试资源恢复和当前性能依据

保留[初轮单测失败](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d4b7f59-native-dmg-resource-failure.log)：57 通过、1 项真实 DMG attach 返回“资源暂时不可用”。只读检查发现两个明确属于升级测试、没有挂载卷的遗留连接设备，按精确镜像路径正常断开，未 force detach 或操作无关磁盘。[清理记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-test-image-cleanup.json)。测试 teardown 现先释放自身唯一镜像再删除 backing directory；真实原生测试额外连接一个只读 nomount 测试镜像，验证一次释放、第二次无设备，并确认最终遗留测试镜像为零。最终串行 58/58 无失败；这不是当前 Alune 安装器四平台升级的替代证明，也未据此宣称所有 hdiutil 故障的根因已确定。

[运行与源输入等价校验](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-runtime-equivalence.json)：Agent/SDK/protocol/domain、生产前端源码、依赖和精确计时代码与 `4c2770f` 一致，当前使用的同一 manifest 下 **1,821 个文件**及普通桌面验收的 **23 个 Web 资产**逐字节匹配。继续保留 `4c2770f` 的两轮 80/80 原始测量，**本轮没有重测，也没有把原性能、运行包或稀疏检出回执重标为新源码执行**。

[当前 UI 回执运行完整 P0 门槛](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b934122-gate-missing.json)仍非零退出：628/2,758 个 ID 关联，2,130 个未关联。该输入只含本轮 UI，不能与前轮含运行门槛的输入直接比较；原 runtime/protocol/sparse/performance 证据保留 `4c2770f` 的实际源码。全量功能、完整同提交对账和当前四平台安装/升级/更新/回退仍未齐。默认入口、旧工作区、兼容层、备份均保留；总门槛满足后才按已授权的顺序切换/退役，再进行删旧后的第二轮完整回归。
