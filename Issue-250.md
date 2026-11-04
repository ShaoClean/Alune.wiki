# Issue #250：P1 独立 Agent 与通信骨架

- 总计划：[Issue-248](Issue-248)；前置：[P0 基线](Issue-249)、[边界决策](Issue-249-Decisions)
- Issue：https://github.com/ShaoClean/Alune/issues/250
- PR：https://github.com/ShaoClean/Alune/pull/261（草稿，暂以 P0 PR #260 分支为 base）
- 状态：P1 已完成并通过阶段验收；P2～P9 未完成，旧默认入口仍保留。
- 日期：2026-11-04（北京时间）
- 首批代码：`3a64f1914645918c766570539ae3564687644eeb`；最终 P1 head：`c9f152f6bcb20aeb0570c09ad79bc62d138cae37`

## 首批提取记录（3a64f19，历史）

1. `packages/domain` 提供 `ResourceRef` 与从 shared 原样提取的 LFS 指针解析。编译不注入 Node/DOM 类型，不做 I/O。
2. `packages/protocol` 定义 JSON-RPC 2.0 信封、v1.0 初始化版本/能力、稳定错误与 outcome、Agent 会话/资源事件及运行时校验。
3. 运行时校验拒绝歧义信封、无效 ID、非有限数字、超过 64 层的 JSON、超过 8 MiB 的 UTF-8 帧、不同 major 和跨主机事件资源错配。
4. 旧 Socket.IO 类型移入 protocol 的 legacy-events。shared 保留既有导出；项目引用确保直接构建 shared 时先构建 domain/protocol。
5. 桌面暂存把新依赖作为本地包收集；原服务/Web/桌面调用路径保留。CI 增加 domain/protocol 工作区测试。

该首批提交只建立契约，当时没有新 Agent 进程、RPC dispatch、Client SDK、事件队列或独立包；当前实现见下方续记。协议中的队列/块常量不代表背压已经实现；parseMessage 接受完整帧，不负责拼接 stdio 半帧。P1 的完整目标和验收继续按 issue 原文执行。

## 验证

macOS 15.5 arm64 / Node 22.23.3 / Git 2.43.1；LFS 使用 P0 校验过的任务临时 Git LFS 3.8.1。

| 命令 / 场景 | 实际结果 |
| --- | --- |
| `npm test -w @alune/protocol` | 5 通过：信封/错误往返，歧义和非法输入，UTF-8 上限/深度/循环，握手版本，事件资源归属 |
| `npm test -w @alune/domain` | 1 通过：LFS 完整指针/CRLF、重复字段、片段、超限/不安全数字 |
| `npm run build -w @alune/shared` | 项目引用构建成功 |
| `npm test -w web` | 321 通过，0 跳过 |
| `npm test -w server -- --ci --runInBand` | 33 suite / 372 通过 |
| `node --test packages/ssh-client/tests/submodules-lfs.test.cjs` | 实际本地/SSH Git LFS 11 通过，0 跳过 |
| `npm run desktop:build` | 8 task 成功；新本地包暂存与 SQLite/PTY Electron 重建成功 |
| `node scripts/smoke.mjs`（apps/desktop） | 完整 write/restore 退出 0；UI、真实本地 Git、凭据、主题和工作区跨进程恢复通过 |
| `npm ci --dry-run --ignore-scripts --offline --no-audit --no-fund` | lockfile 离线 dry-run 成功；不等于全新安装验收 |
| Prettier / `git diff --check` | 通过 |

[Web](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/web-excerpt.txt) · [server](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/server-excerpt.txt) · [LFS](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/lfs-excerpt.txt) · [构建](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/desktop-build-excerpt.txt) · [桌面](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/desktop-smoke-excerpt.txt)

上述是首批契约/兼容回归，不支持“P1 已完成”结论。旧服务商和账户语义未迁移，未访问私人服务器或真实令牌。

## 首批提交时的未完成项（历史，见后续实现与最终放行）

- 独立 Agent CLI（serve/doctor/version）、初始化/health/version/capabilities dispatch、stdout/stderr 隔离、EOF 清理。
- agent-client browser/node 入口、请求关联、取消/断线 unknown、订阅序号、能力协商；真实进程乱序/重复/取消竞态/断线测试。
- 有界传输与事件队列、ack 背压、状态丢失后重同步，不能以无限 Buffer 或无条件重发代替。
- Windows x64、macOS arm64/x64、Linux x64 独立 Node 包；非 Electron ABI 的 SQLite/PTY 加载、真实最小 PTY 与数据库验证。
- 无 Electron 环境/全新检出/版本组合/浏览器无 Node 依赖及无依赖环证据。
- 以上完成前 P1 issue 和总计划保持未完成；旧架构默认入口不切换，P2～P9 不提前宣称完成。

## 回退

本次无用户数据迁移。回退提交即可恢复 shared 原有实现与桌面暂存列表；Wiki 为独立历史，回退时单独核对。本次保留的 legacy-events/shared 适配器直到 P9 完整验收后才退役。

## 运行时与 SDK 续记

实现提交：`51fd01b`（运行时/SDK/打包）、`bd68924`（长会话去重与输入预算）、`881fea2`（根版本来源）。后续 Windows 打包修复为 `a9da3d6` 和 `c9f152f`。仍没有默认切换 Web/桌面，也未迁移 P2～P9 的业务。

### 运行与协议

- CLI `serve / doctor / version`；serve stdout 只有协议帧，诊断走 stderr。应用版本来自根 package.json，workspace 内部版本不作为发行版本。
- Agent 数据目录保持 UUID 身份，连接每次新建 sessionId；身份损坏拒绝覆盖。EOF/信号取消运行中任务、调用资源回收；超时/回收失败明确非零退出。
- Client 默认/browser 入口无 Node/native 依赖；node 入口提供 stdio 与受控子进程启动/关闭。初始化、核心查询/订阅/任务结果共用 protocol 类型与运行时校验。
- requestId 为固定前缀与安全递增整数。同一会话拒绝前缀变化或历史序号，只保留高水位；不积累无限去重集合，也不以 4,096 请求上限迫使桌面长会话断线。
- 同时最多 64 个业务任务；在途请求字节也受总预算约束，并为健康/取消/任务查询等控制请求预留容量。业务形状校验必须同步，异步校验不能绕过执行前检查。
- 任务 ID / requestId 可在当前会话查询最近 1,024 条记录；缺失/淘汰/跨重启不授权重放。取消只发请求，完成后不再触发迟到 abort，写入后断线或取消仍可能 unknown。

### 流控与恢复

- UTF-8 按字节有界分帧，拒绝非法编码、过深/非有限数据、超限/EOF 半帧。
- 出站队列、客户端事件队列和 Agent 事件队列均有字节/条目上限。
- 可靠流 await 消费 ACK，ACK 超时终止会话；状态可合并，丢失时显式 events.resync-required。业务消费者重新读取快照，不能默默当成已消费。
- 重复响应/事件不会重复交付，未知请求/会话和不能解释的序号缺口关闭通道。Client 不自动重连、降级或重放写入。

### 本机实测

macOS 15.5 arm64 / 开发 Node 22.23.3：protocol 8、client 9、Agent 19 项通过（含 Windows CRLF 回归）。真实进程覆盖未初始化/非法参数/版本、乱序、重复写、崩溃未知结果、取消竞态、可靠流/状态重同步、EOF、任务查询、5 MiB 在途预算、满并发控制通道和 4,100+ 请求长会话。浏览器 SDK 实际打包成功；11 个 workspace 依赖无环，domain/protocol 无 I/O 进口。

[协议](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/protocol-runtime-excerpt.txt) · [Client](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/client-runtime-excerpt.txt) · [Agent](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/agent-runtime-excerpt.txt)

本机干净提交 `881fea20f13b66bcb13a70eea24887f519cccf0c` 在仓库外构建并验证：官方 Node 22.22.0（核对官方 SHA-256）、真实 SQLite/PTY、499 文件散列、initialize/health/version/capabilities/subscription/tasks、EOF 与重启身份保持，无法解析 Electron/server/web。归档解包后重复验证通过。Git 仍为外部明确依赖；这不是正式安装/升级验收。

[包信息](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/local-package.txt) · [验证](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/local-package-verification.txt) · [解包验证](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/local-archive-verification.txt) · [文件/依赖/运行时清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/local-manifest-881fea2.json)

### 四平台 CI 与失败保留

独立 Agent 工作流为 `.github/workflows/agent-tests.yml`，Windows x64、Linux x64、macOS 15 arm64、macOS 15 Intel 分别原生构建/验证；GitHub 官方 runner-images 已列出后两种标签。包使用官方 Node 22.22.0，不复制本机 Homebrew 的动态链接 Node。只收集运行依赖、许可证与 SHA-256 清单，拒绝在仓库内验证以免误用外层 node_modules；归档保留可执行权限。

| 检查点 | 实际结果 |
| --- | --- |
| [run 41810798793](https://github.com/ShaoClean/Alune/actions/runs/41810798793)，PR head 881fea2 / checkout merge 298d5228b5323983e5ff1087e409791793a43532 | Linux、两种 macOS 包/验证/归档通过；Windows 单元/原生模块/打包通过，干净源码检查失败 |
| a9da3d6 的 LF 修复 | 在 core.autocrlf=true + npm shebang 首行规范化的隔离 Git 夹具复现 dirty（即使 diff 为空）；对 bin 固定 LF，加入跨平台回归，未移除干净检出断言 |
| [run 41812255968](https://github.com/ShaoClean/Alune/actions/runs/41812255968)，checkout merge b30f13d62511cafed088a0757fc3ab4fe07348cc | 四平台包内原生/协议/生命周期验证通过；Windows 503 个文件散列通过，但 GNU tar 将 D: 当远程主机导致归档失败，Windows 产物未上传 |
| c9f152f 归档修复 | 使用 runner.temp 工作目录与相对归档文件名，保留 tar 格式与验证步骤；最终四平台任务待复核，不提前标记成功 |

CI 的 sourceSha 是 actions/checkout 的 PR 合并预览提交，和 PR head 分别列明，不混称同一个 SHA。历史失败不被后续成功覆盖。

## 最终 CI 完成前的放行审计（历史）

- 已有实现/证据：独立进程、无 Electron 包内运行、同源契约、浏览器无 Node 依赖、版本/错误/取消/乱序/重复/断线、流控与重同步、旧入口保留。
- 待最终确认：修复后的四平台完整归档上传及最后代码对应的全部旧架构回归 CI。P1 issue 暂不关闭。
- P2～P9 尚未完成；真实配置/凭据迁移、Git/文件/PTY 业务迁移、SSH 路由、默认 UI 切换、正式安装/升级/恢复仍各自阻止最终目标完成。

## P1 最终放行（2026-11-04）

代码 head：`c9f152f6bcb20aeb0570c09ad79bc62d138cae37`；四平台原生 CI 实际 checkout merge：`9035d775843424a9868b658c4b65834aaf0bfbd4`。

[独立 Agent run 41813426837](https://github.com/ShaoClean/Alune/actions/runs/41813426837) 四个 job 全部 success，包括干净 checkout、protocol 8 / client 9 / Agent 19 测试（各 0 跳过）、浏览器边界/依赖图、官方 Node 原生包、包内协议/SQLite/PTY/EOF/身份恢复、tar.gz 归档和上传。

| 平台 | 原生 job | 验证文件数 | 归档 artifact |
| --- | --- | --- | --- |
| Linux x64 | [126518091218](https://github.com/ShaoClean/Alune/actions/runs/41813426837/job/126518091218) | 503 | [alune-agent-linux-x64](https://github.com/ShaoClean/Alune/actions/runs/41813426837/artifacts/13313381933) |
| Windows x64 | [126518091362](https://github.com/ShaoClean/Alune/actions/runs/41813426837/job/126518091362) | 503 | [alune-agent-win32-x64](https://github.com/ShaoClean/Alune/actions/runs/41813426837/artifacts/13312929897) |
| macOS arm64 | [126518091649](https://github.com/ShaoClean/Alune/actions/runs/41813426837/job/126518091649) | 499 | [alune-agent-darwin-arm64](https://github.com/ShaoClean/Alune/actions/runs/41813426837/artifacts/13313327966) |
| macOS x64 | [126518091919](https://github.com/ShaoClean/Alune/actions/runs/41813426837/job/126518091919) | 500 | [alune-agent-darwin-x64](https://github.com/ShaoClean/Alune/actions/runs/41813426837/artifacts/13313637816) |

[逐步骤状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/native-jobs-final.json) · [artifact ID/大小/散列/到期时间](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/native-artifacts-final.json)。这些是有保留期的 CI 原型包，不是正式 Release，也不代表安装升级已验收。

P1 PR 当前共 40 个检查 success，官网 deploy 按 PR 策略跳过 1 个；没有失败/排队/运行项。[全部检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/pr-checks-final.json)。包括旧 Web/server/SSH/UI/desktop、本地 Git/网络代理和旧终端原生包回归。

### 逐要求审计

1. 无 Electron 独立启动与 initialize/health/version/capabilities：四平台包内验证器在仓库外运行，Electron/server/web 无法解析；退出/重启身份和进程终止有断言。
2. 同源协议、browser/node SDK、无 Node 浏览器构建、无环：源码依赖约束及实际浏览器 bundle 在四平台检查通过。
3. 未知方法、非法参数、不同 major/协商 minor、乱序、取消竞态、重复、断线、stdout 隔离：协议/SDK 单测及真实子进程测试通过；写后崩溃不会被重放，已完成写不会被迟到取消再次中断。
4. 高频事件：有界队列、可靠流消费后 ACK、超时/取消清理、状态合并与重同步、恶意快事件客户端上限有测试；长会话用序号上界去重，不靠无限集合或强制周期断线。
5. 四平台独立包原生依赖：均用官方 Node 22.22.0 / ABI 127 完成真实内存 SQLite 查询和真实 PTY Node 子进程，文件清单校验、归档和上传完成。
6. 旧入口回归：当前 PR 对应旧工作流全部成功；业务/数据默认路径未切换，P0 已知偶发焦点失败保留在历史记录，没有删改断言掩盖回归。

P1 可交接 P2。总目标 #248 仍未完成：存储/凭据迁移、业务模块、SSH 路由、UI 默认切换、安装/升级/恢复和旧架构退役均按后续阶段执行。PR #261 未合并，不宣称已发布。
