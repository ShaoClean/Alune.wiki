# Issue #248：统一 Agent 核心与本地/远程架构重构

- 类型：架构优化
- 状态：P0～P7 已完成阶段验收；P8/P9 的默认切换与旧实现退役已在 PR #269（`c81cbdf`）推送，删旧后 Mac 干净构建与现有完整原生回归通过。[整体验收仍未放行](Issue-258-Post-Retirement-Mac)，总计划保持开放，未合并、未发布。
- Issue：https://github.com/ShaoClean/Alune/issues/248
- PR：分阶段交付；当前候选 [#269](https://github.com/ShaoClean/Alune/pull/269)，基于 [P7 #268](https://github.com/ShaoClean/Alune/pull/268)。
- 最近更新：2026-11-08（北京时间）
- 代码基线：development / 3c05f640fcc1a04c864e47bfc2880483ad48c984

本页是总设计与功能保留矩阵；[逐阶段迁移与验收](Issue-248-Plan)、[完整模块/目录划分](Issue-248-Modules)。

## 目标与当前状态

将 Alune 重构为独立运行的统一 Agent 核心：Git、仓库、文件、Worktree、终端、AI、PR/MR、配置、任务与状态管理均由 Agent 提供；桌面端负责界面和系统集成，本机和远程使用相同业务实现与协议。

登记日期：2026-11-04（北京时间）。**登记时只完成规划；当前 P0～P7 已放行；P8、P9 候选验收见 [P8](Issue-257) 和 [P9](Issue-258)。**

代码调研基线：[`development@3c05f640`](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984)，登记时本地与远端一致。实施开始前重新确认基线，期间新合入功能须追加到迁移台账。

## 已确认方向与兼容边界

- 本机 Agent 是桌面统一入口，执行本地任务，并管理 SSH 连接、目标路由和跨主机聚合；远程运行同款 Agent，仓库操作在仓库所在主机执行。
- `packages/agent` 对外作为一个完整运行包，内部按 `modules / runtime / ports / adapters` 分层；`agent-client` 是通信 SDK，`protocol` 是唯一消息契约，`domain` 只放无 I/O 的纯模型/算法。
- Windows x64、macOS arm64/x64、Linux x64 保持现有支持；正式独立包可自带 Node 与原生依赖，Git 依赖明确检测。无需安装完整桌面端。
- 默认保留当前账户语义：AI/PR/MR 请求由本机 Agent 使用本机配置与凭据执行，远程 Agent 提供授权的仓库数据；独立远程 Agent 可显式配置自己的服务商。**不要求现有用户在每台远程主机重新配置令牌，不自动复制密钥。**
- 保留远端 Git 通过回环转发复用本机代理、代理适用范围与失败处理；不因模块移动改变网络路线。
- 当前 Worktree 基线为本地可创建/删除、SSH 可发现/打开。远程创建/删除作为 P7 的架构一致性增量单独验收。
- 草稿持久化、后台常驻及跨重启终端恢复是后续可选能力；本次先保持现有草稿/会话生命周期。stdio 断开不等于后台任务仍在运行。
- 沿用当前功能和 UI 行为作为迁移基线；UI 改版、插件生态和新增产品功能保持独立范围。

## 目标运行关系

```mermaid
flowchart LR
    U["桌面 / CLI"] --> C["Agent Client"]
    C -->|"本机通信"| L["本机 Agent：完整核心与路由"]
    L --> H["本机 Git / 文件 / PTY / 存储"]
    L -->|"SSH 内同协议"| R["远程 Agent：同一核心"]
    R --> RH["远程 Git / 文件 / PTY / 存储"]
    L -->|"沿用本机账户"| API["AI / GitHub / GitLab"]
```

响应、进度和资源事件沿原通道返回。Agent 间调用同样复用 Client/Protocol。界面按 `agentId + resourceId` 区分资源。

## 阶段安排

| 阶段 | 迁移模块与交付 | 前置 | 执行 issue |
| --- | --- | --- | --- |
| P0 | 建立现有功能基线、迁移台账与架构边界 | 无 | #249 |
| P1 | 建立独立 Agent、协议与通信 SDK 骨架 | P0 #249 | #250 |
| P2 | 迁移存储、配置、凭据、网络代理与诊断基础 | P1 #250 | #251 |
| P3 | 迁移仓库、文件及 Git 只读能力 | P2 #251 | #252 |
| P4 | 迁移全部 Git 写操作、文件操作与 Worktree 管理 | P3 #252 | #253 |
| P5 | 迁移终端、任务流与进程生命周期 | P3 #252 | #254 |
| P6 | 迁移 AI、PR/MR、账户与工作区业务 | P4 #253 | #255 |
| P7 | 接入 SSH 远程 Agent、主机路由与跨主机一致性 | P4 #253、P5 #254、P6 #255 | #256 |
| P8 | 切换桌面与 Web 到统一客户端，完成 UI 解耦 | P7 #256 | #257 |
| P9 | 完成跨平台打包、全量回归与旧架构退役 | P8 #257 | #258 |

### 阶段进度

- [x] #249
- [x] #250
- [x] #251
- [x] #252
- [ ] #253
- [x] #254
- [ ] #255
- [ ] #256
- [ ] #257
- [ ] #258

依赖关系：`P0 → P1 → P2 → P3 → P4 → P6`；P3 后 P5 可与 P4 分别推进；`P4 + P5 + P6 → P7 → P8 → P9`。打包/CI 验证从 P1 开始，P9 负责最终放行。UI 接缝随模块迁移建立，P8 才切换默认入口。

## 现有功能保留矩阵

以下是当前静态盘点的顶层分组，P0 必须继续展开到每个 UI/API/事件与测试用例；不能用本表代替逐项验收。

| ID | 必须保留的现有能力 | 执行阶段 |
| --- | --- | --- |
| F01 | SSH 主机、连接测试、仓库扫描、keepalive、取消与连接状态 | P2 / P7 |
| F02 | 仓库登记、标签/顺序恢复、收藏、卡片/列表/总览、紧凑分支总览与统计 | P3 / P8 |
| F03 | 工作区/暂存区/提交 Diff、整文件切换、行号、图片、LFS、查找与滚动定位 | P3 / P4 / P8 |
| F04 | 提交图、分页、筛选、重命名文件历史、Blame、浅克隆加深 | P3 / P4 |
| F05 | 整文件/按行/块暂存与取消、提交、amend 接口、作者设置、放弃与删除预览 | P4 |
| F06 | 分支/远端/标签/储藏管理、上游、fetch/pull/push、force-with-lease、进度取消 | P4 / P7 |
| F07 | merge/rebase/交互式 rebase、reset/cherry-pick/revert、冲突解决及继续/跳过/中止 | P4 |
| F08 | GPG/SSH 签名、签名验证、子模块、Git LFS、部分克隆补取对象 | P3 / P4 / P7 |
| F09 | 本地 Worktree 创建/删除、SSH 现有 Worktree 发现/打开及资源隔离 | P3 / P4 / P7 |
| F10 | 文件树状态/忽略、文本/图片/Markdown 预览、重命名/删除/写入、路径与编码边界 | P3 / P4 / P8 |
| F11 | PTY 输入/输出/resize、8 会话上限、切换保留、输出背压与关闭/退出确认 | P5 / P7 / P8 |
| F12 | AI 服务商/模型/密钥设置、暂存差异生成、快照保护、取消、编辑与撤销 | P2 / P6 |
| F13 | 命名令牌、GitHub/GitLab/自建 GitLab、PR/MR 详情/Diff/讨论/写动作/创建/中心 | P2 / P6 / P7 |
| F14 | 主题/代码主题导入、布局、快捷键、右键菜单、反馈通知、剪贴板、外链与日志窗口 | P8 |
| F15 | HTTP/HTTPS/SOCKS5、SSH/远端 Git 回环代理、更新检查/下载/重启安装 | P2 / P7 / P8 / P9 |
| F16 | SQLite/JSON/凭据迁移、Web 开发模式、官网/UI 文档与现有四个平台安装包 | P0 / P2 / P8 / P9 |

## 各阶段共同放行要求

1. 每阶段都记录迁移模块、旧入口、目标 RPC、数据归属、既有行为、测试与未验证项。新增需求和已知缺陷单列，不把功能缺失当作重构取舍。
2. 旧/新实现逐能力接入，写操作始终只有一个执行者；禁止双写/影子写，执行结果未知时不得自动重放或切回旧执行器。
3. 仓库/Worktree 锁、快照校验、取消、错误、代理和凭据边界必须在 Agent 生效，不能仅靠 UI 防护。
4. 状态迁移有备份、校验、单写者、可重复执行及故障恢复；恢复应用状态不撤销用户 Git 操作，也不改写未提交内容。
5. 验证覆盖旧实现对照、真实 Git/PTY、实际 SSH、协议集成、Web/桌面 UI、独立包及安装升级。跳过和 mock 通过不能替代真实平台验收。
6. 每个阶段附代码 SHA、命令/场景、平台、实际结果和证据。性能以 P0 记录的冷/热基线与确认阈值为准，不预设提速倍数。
7. 未验收功能/平台阻止默认切换与旧架构退役；P9 完成前保留可操作的恢复入口和数据副本。
8. P0 台账随 实施期间新合入功能更新；旧测试迁移后须有等价或更强断言，不通过删除/跳过测试掩盖回归。

## 总体验收

- [ ] P0～P9 每项验收有证据，功能台账没有未归属、未迁移或未验证的现有能力。
- [ ] 本机/SSH 使用同一 Agent 核心，桌面/渲染层不再执行仓库业务或持有服务商密钥。
- [ ] 四个现有目标平台的独立 Agent、原生桌面包、实际 SSH 与升级/恢复验证通过。
- [ ] AI/PR/MR 本机账户、远端 Git 代理、终端退出与所有 UI 行为保持兼容。
- [ ] 全新检出构建、协议兼容、Git/文件/PTY/服务集成与全量 UI 回归通过。
- [ ] 旧数据/凭据迁移与故障恢复演练通过；无业务数据丢失或自动重复写入。
- [ ] 达到确认的性能/资源阈值，已知限制和真实发布状态如实记录。
- [ ] 验收完成后才退役旧 server/ssh-client/shared 和临时适配器；Wiki、使用文档及相关 issues 更新。

## 关联需求与资料

- [#41 插件系统探索](https://github.com/ShaoClean/Alune/issues/41)：本次提供清晰模块边界，插件加载器/生态仍独立规划。
- [#8 远端 AI 工具探索](https://github.com/ShaoClean/Alune/issues/8)、[#95 AI Review](https://github.com/ShaoClean/Alune/issues/95)、[#188 命令面板](https://github.com/ShaoClean/Alune/issues/188)、[#189 后台同步](https://github.com/ShaoClean/Alune/issues/189) 保持原需求范围，本次不顺带宣称实现。
- [现有功能说明](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/README.md)、[工作区行为](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/workspace.md)、[AI 配置](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/ai-settings.md)、[代理边界](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/network-proxy.md)。
- 设计与验收维护在 Wiki，业务代码仓库只保存实施后的现行使用/开发文档。

## 设计文档（Wiki）

[统一 Agent 架构、模块划分与分阶段验收计划](https://github.com/ShaoClean/Alune/wiki/Issue-248)。


## 架构与模块图

两张图均为目标提案，不代表新架构已实现。图中的运行环境由对应主机 Agent 管理；AI/PR/MR 的默认本机账户路径以本页兼容规则为准。

![Alune 统一 Agent 运行架构提案](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-248/architecture.png)

![Alune Agent 模块与目录关系提案](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-248/modules.png)

[架构图源 JSON](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-248/architecture.json) · [模块图源 JSON](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-248/modules.json) · [完整目录与迁移说明](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-248/directory.txt)

## 验证记录

| 日期 | 基线 / 环境 | 检查 | 结果 |
| --- | --- | --- | --- |
| 2026-11-04 | development@3c05f640，本地与远端一致 | 只读检查代码、文档、API/测试入口和现有 issues | 完成静态盘点与计划登记；未修改业务代码 |
| 待实施 | P0～P9 对应代码与平台 | 功能、协议、迁移、真实 SSH、PTY、安装包与性能验收 | 均未运行，不标记为通过 |

## 风险、未决事项与回退

- 具体协议版本、能力兼容窗口、运行时版本和数据迁移策略由 P0/P1 固定。
- 本机账户与网络行为必须保持兼容；新增远程独立配置为显式选项。
- 默认采用会话模式；常驻服务、跨重启终端和持久化草稿属于独立扩展。
- 迁移按功能接入、单写者执行；未知结果不自动重试。旧架构在 P9 全量放行前保留。
- 运行包、数据恢复和删除旧实现的最终验收详见各阶段，任何未验证平台都不能写作通过。

## P0 实施记录（2026-11-04）

P0 已开始，尚未放行；P1～P9 未实施。[逐入口台账](Issue-249)、[边界决策](Issue-249-Decisions)、[测试/性能与未验证项](Issue-249-Validation)，工具 [PR #260](https://github.com/ShaoClean/Alune/pull/260)。原规划段落保留为登记时历史状态，当前实际进度以本节和验收记录为准。

### P0 映射交接补充

[UI/系统能力核对](Issue-249-UI) 已补齐，P0 的逐入口去向、验收场景与基线记录完成；原有失败/跳过仍保留。P1～P9 尚未实施，新架构没有任何默认入口切换。

### P1 当前实施

[P1 实施记录](Issue-250)：首批 domain/protocol 契约和兼容提取见 [PR #261](https://github.com/ShaoClean/Alune/pull/261)。P1 未放行，独立进程、SDK、背压和跨平台包待完成。

### P1 放行补充

[P1](Issue-250) 的独立进程/SDK/协议流控及四平台原型包已通过阶段验收，PR #261 可审阅。P2～P9 未完成，默认业务入口未切换，未发布正式 Agent Release。

### P2 实施进展

[P2 实施记录](Issue-251)：状态、配置/账户、OS 凭据、代理/日志、旧数据导入、加密恢复和持久任务记录已提交至 PR #262。最终 `99b56d5` 的四平台 Agent、桌面与真实 safeStorage 宿主迁移均通过；44 个检查成功、1 个官网部署按策略跳过，P2 已放行。本次工作停在 P2，P3～P9 仍未完成。

### P3 放行与交接（2026-11-05）

[P3 实施与验收](Issue-252)：[PR #263](https://github.com/ShaoClean/Alune/pull/263)，冻结代码 `f171a79`。仓库/文件/Git 读取 RPC、SDK、主机范围身份、索引快照、取消/失效和 UI 查询接缝已交付。冻结旧版对照、四平台独立包/桌面、真实 SSH 基线及 56/56 项性能比较通过。默认业务入口未切换，P4～P9 未实施，总计划保持开放。


### P4 放行与交接（2026-11-05）

[P4 实施与验收](Issue-253)：[PR #264](https://github.com/ShaoClean/Alune/pull/264) 基于 P3，提交 `18a7e60`。45 种写操作、仓库与共享 Worktree 互斥、修订校验、持久去重和取消已交付。真实 Git 对照、四平台独立 Agent 与桌面回归通过。生产入口保持原状；PR 未合并，总计划保持开放。

## P5 实施与验收（2026-11-05）

[P5 终端会话与生命周期](Issue-254) · [PR #265](https://github.com/ShaoClean/Alune/pull/265)，基于 P4 #264。协议 1.4、窗口隔离、背压、Worktree 保护、EOF/崩溃清理及四平台独立 Agent 与桌面原生包已验收。最终代码 `cad0347`，默认入口保持原状，PR 未合并。总计划继续开放。

### P6 验收与交接（2026-11-05）

[P6 记录](Issue-255)：协议 1.5 的 AI、PR/MR 与工作区业务已实现，凭据仍在本机使用。已验证隔离写入、真实 SSH 读取、浏览器草稿和匿名平台读取；[PR #266](https://github.com/ShaoClean/Alune/pull/266) 的 44 项 CI 检查已通过，包含四平台独立包及桌面 write/restore。[真实 GitHub PR #267](https://github.com/ShaoClean/Alune/pull/267) 的创建、评论、断线去重、关闭与合并补验通过。自建 HTTPS GitLab 已补验真实 MR 创建、讨论及行内定位、断线去重、关闭与分支清理。P6 阶段验收完成，默认入口保持原状。

### P7 实施与验收（2026-11-05）

[P7 实施与证据](Issue-256) · [PR #268](https://github.com/ShaoClean/Alune/pull/268)。协议 1.6 新增 SSH 远程同款 Agent、跨主机目录、本机账户的远端仓库快照与受控升级。实际结果、平台差异与复验入口见阶段页。默认入口尚未切换，总计划保持开放。

P7 已以 [e9adc33](https://github.com/ShaoClean/Alune/commit/e9adc33ad87637ef0d9f4b19f7b4e4957ca163eb) 通过[四平台独立包及真实 SSH 验收](https://github.com/ShaoClean/Alune/actions/runs/42003114492)。细节、修正过程与回退见 [Issue-256](Issue-256)。
