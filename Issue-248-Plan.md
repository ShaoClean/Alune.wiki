# Issue #248：分阶段重构计划与验收标准

- 类型：架构优化
- 状态：规划草案；统一 Agent 方向已确认，P0～P9 实施与功能验收未开始
- Issue：https://github.com/ShaoClean/Alune/issues/248
- PR：待创建
- 最近更新：2026-11-04（北京时间）
- 代码基线：development / 3c05f640fcc1a04c864e47bfc2880483ad48c984

[返回总设计](Issue-248) · [模块与目录](Issue-248-Modules)

本页的全部清单为待实施目标，没有任何功能验收已完成。阶段号不等于强制串行；依赖关系及可分别推进的阶段以总计划为准。

## P0：建立现有功能基线、迁移台账与架构边界

执行 Issue：[249](https://github.com/ShaoClean/Alune/issues/249)

> 总计划：#248。前置任务：无。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

把所有当前可用功能映射到目标模块和可执行验收，冻结迁移边界，作为后续阶段的放行依据。

### 迁移模块与范围

- 盘点 apps/server 的全部 controller/gateway/service、packages/ssh-client/shared、apps/web 的 API/hooks/stores 与 apps/desktop 的 IPC、数据库和系统能力调用。
- 建立功能台账：功能 ID、旧入口、目标模块/RPC、数据归属、既有用例、缺失用例、本地/SSH/平台支持、负责阶段及验收证据；每一项都必须有去向。
- 确认本机 Agent 统一入口、同款远程 Agent、agentId/资源 ID、协议版本、错误模型、写操作幂等与单写者切换规则；记录 stdio 会话生命周期。
- 冻结数据和网络兼容规则：保留本机 AI/PR/MR 配置与凭据、远端 Git 复用本机代理；新增远程 Worktree 写入单独验收，草稿持久化与后台常驻不混入必需迁移。
- 记录当前应用版本、代码 SHA、四个平台包、CI/手动验证基线；实施开始前重新同步 development，把期间新合入功能追加到台账。

### 验收标准

- [ ] 当前所有 UI 功能、API、事件与桌面能力 100% 映射至目标模块、执行阶段和验收用例；没有“后续再补”的未归属条目。
- [ ] 区分已实现、已知缺陷、平台限制与未实现需求；已存在 amend 接口等能力以代码核对为准，不能单凭 issue 开闭状态判断。
- [ ] 完成现有自动化检查与代表性 Web/桌面冒烟的基线记录；失败和跳过单列，不将其记录为已通过。
- [ ] 对小仓库、多文件仓库、大文件/LFS 仓库分别记录冷/热状态、Diff、历史、终端输出的 p50/p95、内存与进程数；明确可接受回归阈值后再评估新实现。
- [ ] 在 Wiki 固定阶段依赖、数据迁移/恢复策略、账户与代理归属、原生模块打包策略及验收矩阵。

覆盖总计划功能矩阵：F16；共同放行规则与完整基线见 #248。

### 验证方案

复用现有 web/server/ssh-client/desktop/ui 测试，运行 docs/development.md 中适用检查；选用隔离仓库与测试 SSH/代理夹具。人工逐项核对界面和文档，不使用私人服务器或真实密钥作为公开证据。

### 交接与回退

输出基线 SHA、功能台账、差异/缺陷清单、协议与数据决策；交接 P1。此阶段不切换任何运行路径。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

文档和 issue 状态可能落后于代码。Windows SSH fixture 的跳过不代表 Windows SSH 功能已验收。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [README.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/README.md)
- [docs/workspace.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/workspace.md)
- [.github/workflows/unit-tests.yml](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/.github/workflows/unit-tests.yml)
- [.github/workflows/terminal-tests.yml](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/.github/workflows/terminal-tests.yml)
- [apps/server/src/app.module.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/app.module.ts)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P1：建立独立 Agent、协议与通信 SDK 骨架

执行 Issue：[250](https://github.com/ShaoClean/Alune/issues/250)

> 总计划：#248。前置任务：P0 #249。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

建立可脱离 Electron 启动的统一 Agent 和类型化协议，先跑通真实进程通信与跨平台原生依赖验证。

### 迁移模块与范围

- 新增 packages/agent 的 bin/cli/bootstrap/server/runtime/ports/adapters 骨架；提供版本、健康、能力查询与 stdio serve 入口。
- 从 shared 拆出 packages/protocol 与 packages/domain：前者包含请求/响应/事件及运行时校验，后者只放无 I/O 的纯类型和算法。
- 建立 packages/agent-client 的 browser/node 入口、请求关联、取消、订阅、断线状态、初始化与能力协商；Agent 间调用复用同一客户端。
- 定义任务 ID、事件序号、流量背压、结构化领域错误、未知执行结果及不自动重放写请求的基础机制；持久化和具体锁粒度由后续阶段实现。
- 在现有支持的 Windows x64、macOS arm64/x64、Linux x64 构建最小独立包；验证 Node 运行时能加载 SQLite/PTY 原生依赖，避免沿用 Electron ABI 产物。
- 保持现有桌面/HTTP 路径作为默认入口，仅为后续阶段提供内部可切换的适配接缝。

### 验收标准

- [ ] 未安装 Electron 的环境可独立启动 Agent 并完成 initialize、health、version、capabilities 请求；结束会话后无残留进程。
- [ ] 客户端与 Agent 使用同一协议定义；浏览器构建不包含 Node、SSH、数据库或凭据模块，依赖关系无环。
- [ ] 测试未知方法、非法参数、版本不兼容、乱序响应、取消竞态、重复消息及断线；stdout 只输出协议消息，日志不污染通道。
- [ ] 高频事件有有界队列及背压/丢失后重同步语义，不能无限占用内存。
- [ ] 四个目标平台的独立包原生依赖加载和最小 PTY/SQLite smoke 有证据；无法验证的目标不能标记完成。
- [ ] 旧入口的功能与回归检查仍通过，安装和启动流程未被提前替换。

覆盖总计划功能矩阵：协议与基础设施，支撑全部功能；共同放行规则与完整基线见 #248。

### 验证方案

使用真实子进程和协议测试客户端验证消息流；按旧版/新版协议组合验证握手与拒绝行为；对独立运行包执行依赖加载、临时数据库和最小 PTY smoke。

### 交接与回退

交付协议初版、Client API、模块依赖规则、运行包原型与平台证据；P2/P3/P5 以此为入口。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

不要先承诺单文件 EXE、所有传输协议或后台服务。首期以 stdio 为基线，socket/WebSocket 按实际需要扩展。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [packages/shared/src/index.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/shared/src/index.ts)
- [packages/ssh-client/src/repository-transport.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/repository-transport.ts)
- [apps/server/src/bootstrap.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/bootstrap.ts)
- [apps/desktop/scripts/stage.mjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/scripts/stage.mjs)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P2：迁移存储、配置、凭据、网络代理与诊断基础

执行 Issue：[251](https://github.com/ShaoClean/Alune/issues/251)

> 总计划：#248。前置任务：P1 #250。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

让 Agent 独立拥有运行所需的状态与系统适配，同时保留现有配置、凭据和网络行为。

### 迁移模块与范围

- 迁移 database、secrets、access-tokens、proxy、logging 的底层能力到 adapters/sqlite、secrets、network、platform 和 modules/accounts、settings、diagnostics。
- 定义稳定 Agent 身份、资源 ID 映射、主机档案存储、事务与版本化迁移；准备旧数据库/JSON 配置/布局引用的兼容导入。
- 为 Electron safeStorage 的既有密文设计一次性受保护迁移：旧宿主解密后通过受限本机通道导入 Agent 存储；不把密文直接换路径或把明文写入日志。
- 保留独立 Node 服务已有加密文件迁移与损坏恢复行为；Windows ACL、macOS Keychain 与 Linux 无桌面环境适配分别验证。
- 保留 HTTP/HTTPS/SOCKS5 的适用范围、配置版本和失败关闭语义；为桌面更新器提供受控网络适配，为 P7 的远端 Git 回环转发保留接口。
- 建立仓库任务的持久化/去重基础、缓存版本和日志事件查询；原生文件/Git/进程取消通过 ports 暴露。

### 验收标准

- [ ] 用脱敏旧版本数据验证连接、仓库、命名令牌、AI 模型/偏好、代理、日志配置可导入；损坏数据不被覆盖。
- [ ] 迁移有校验、备份、失败恢复和重复运行保护；旧/新服务不同时写同一份状态文件或数据库。
- [ ] 原有密钥可继续使用；API、IPC、日志及导出不泄露明文或密文，清除密钥后不回退到环境变量。
- [ ] 代理开关、认证、重连生效时机、部分克隆补取对象和失败不直连的行为与基线一致。
- [ ] 桌面更新下载仍使用原有代理语义；PR/MR API 是否走代理保持现有约定，不因重构扩大或缩小覆盖范围。
- [ ] 配置冲突、文件权限、密钥损坏、取消清理在 Windows/macOS/Linux 均有验证；旧数据恢复演练通过。

覆盖总计划功能矩阵：F01、F12、F13、F15、F16；共同放行规则与完整基线见 #248。

### 验证方案

使用临时数据目录和加密夹具运行现有 secret-storage、access-token、proxy、logging、desktop-storage 用例；做进程中断、写入失败、重复导入与备份恢复演练。真实凭据不进入测试记录。

### 交接与回退

交付稳定 ports、存储/凭据适配器、迁移清单和恢复工具；保留旧服务，P8 才进行默认入口切换与正式数据导入。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

Electron 密文与 Node 密钥存储不能直接互换。统一 Agent 不等于自动把本机密钥复制到远程主机。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/database](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/database)
- [apps/server/src/secrets](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/secrets)
- [apps/server/src/access-tokens](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/access-tokens)
- [apps/server/src/proxy](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy)
- [apps/server/src/logging](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/logging)
- [apps/desktop/src/ai-secret-storage.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/src/ai-secret-storage.cjs)
- [docs/network-proxy.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/network-proxy.md)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P3：迁移仓库、文件及 Git 只读能力

执行 Issue：[252](https://github.com/ShaoClean/Alune/issues/252)

> 总计划：#248。前置任务：P2 #251。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

通过 Agent 完整读取仓库状态与内容，并与现有实现进行可重复的结果对照。

### 迁移模块与范围

- 迁移 repository 的发现/打开/登记/上下文、只读 Worktree、分支/标签/远端/储藏查询、总览及统计到 repositories、worktrees、git、catalog 的相应模块。
- 迁移 status、log、history filters、diff、diff-images、blame、repository-files、analytics 等读取能力；文件访问使用当前主机 FileSystem port。
- 保留整文件/仅变更 Diff、行号、二进制/图片、LFS 指针、重命名历史、浅克隆、签名状态及子模块指针语义。
- 迁移慢状态读取的前后台时限、取消、请求合并、缓存失效与陈旧结果保护；为后续写操作定义仓库/索引快照。
- 建立 UI 查询适配器，允许在隔离测试仓库对旧/新读取结果做归一化对比；明确会刷新索引或触发补取对象的读取并隔离副作用。

### 验收标准

- [ ] 同一仓库在旧实现与 Agent 下的状态、引用、文件、Diff、历史分页/筛选、Blame 与统计结果一致；不存在漏文件、重复历史或错误归属。
- [ ] 本地与已有 SSH 基线用例均保留；Agent 执行器的结果可作为 P7 远程验证的同一测试集。
- [ ] 中文/空格/特殊字符路径、CRLF、符号链接、大小写、编码、二进制、大文件及读取边界符合现有规则。
- [ ] 整文件 Diff 切换、滚动/选择保持、图片 Diff、Markdown 和内容查找等 UI 行为不回退。
- [ ] 慢仓库能显示有效加载/超时状态，取消只终止对应任务，过期响应不会覆盖当前仓库或较新快照。
- [ ] 只读阶段不开放未迁移写入口；当前已支持的界面仍可通过旧写路径使用，并有明确缓存失效协调。
- [ ] 性能对照满足 P0 冻结阈值，原有读取测试和新协议集成用例全部通过。

覆盖总计划功能矩阵：F02、F03、F04、F08、F09、F10；共同放行规则与完整基线见 #248。

### 验证方案

用现有 status/diff/log/blame/repository-files/analytics 和 web 查询夹具，分别在复制的隔离仓库运行旧/新实现，归一化时间与无关顺序后比较；记录冷/热性能。

### 交接与回退

交付仓库身份、读取 RPC、快照及事件约定；交接 P4 写操作、P5 终端和 P6 服务集成。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

不能把 Git 的可选索引刷新、LFS/部分克隆补取等读取副作用当作绝对无副作用；对照测试须使用隔离副本。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/repository/repository.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.service.ts)
- [apps/server/src/repository/repository-analytics.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository-analytics.service.ts)
- [packages/ssh-client/src/git-commands.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/git-commands.ts)
- [packages/ssh-client/src/repository-files.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/repository-files.ts)
- [packages/ssh-client/src/git-log.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/git-log.ts)
- [packages/ssh-client/src/git-blame.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/git-blame.ts)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P4：迁移全部 Git 写操作、文件操作与 Worktree 管理

执行 Issue：[253](https://github.com/ShaoClean/Alune/issues/253)

> 总计划：#248。前置任务：P3 #252。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

由 Agent 作为唯一业务执行者完成所有现有写操作，保留确认、快照校验、取消和异常恢复语义。

### 迁移模块与范围

- 迁移暂存/取消暂存、按行/块操作、提交与 amend/作者配置、放弃/删除预览及工作区文件操作。
- 迁移分支/远端/标签/储藏管理，fetch/pull/push、首次上游、force-with-lease、历史加深、reset/cherry-pick/revert。
- 迁移合并、普通/交互式 rebase、冲突文件/块处理、continue/skip/abort 以及状态恢复。
- 迁移签名、子模块、LFS 和本地 Worktree 创建/移除；保留主仓库/工作树的共享数据约束。
- 实现仓库写入串行、共享 Git 资源锁、operationId 去重、执行状态查询、事件与进度；预览到执行之间再次校验快照。
- 每组写能力迁移后通过适配器切换到一个执行者；禁止旧新双写、影子执行以及结果未知时自动重试。

### 验收标准

- [ ] 总台账中所有 Git/文件写操作均可从 Agent 协议调用，行为与基线一致，结果用真实 Git 工作区、索引、refs 和远端验证。
- [ ] 部分暂存/放弃、已暂存内容保护、未跟踪删除确认、路径边界和内容变化检测无回退。
- [ ] 提交、推送、评论以外的 Git 变更在重复请求或断线后不会重复执行；未知结果可查询并明确展示。
- [ ] 写入并发与多个 Worktree 共享 refs/config 的冲突被正确协调；外部 Git 修改会使过期快照失效。
- [ ] merge/rebase/cherry-pick/revert 的冲突、继续、跳过和中止均能恢复，取消不损坏仓库且不杀死无关任务。
- [ ] GPG/SSH 签名、子模块、LFS、代理同步、Windows 特殊路径及 CRLF 全部保留。
- [ ] 本地 Worktree 写入与 SSH 现有发现/打开仍可用；远程新增写能力由 P7 单独验收。

覆盖总计划功能矩阵：F03、F04、F05、F06、F07、F08、F09、F10；共同放行规则与完整基线见 #248。

### 验证方案

使用现有 partial-changes、discard、new-file-deletion、workspace-file-actions、interactive-rebase、conflict、tags、remotes、signing、submodules-lfs、worktrees 夹具；在独立仓库对比最终 Git 状态并注入中断/重复/并发。

### 交接与回退

交付完整写 RPC、锁/快照规则、操作状态机与回归证据；P7 在相同用例上验证远程执行。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

测试必须在隔离仓库执行。回退应用架构不能撤销用户已完成的 Git 操作；恢复方案只能切换兼容入口和应用状态。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/git/git.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.service.ts)
- [apps/server/src/git/git.controller.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts)
- [packages/ssh-client/src/partial-changes.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/partial-changes.ts)
- [packages/ssh-client/src/interactive-rebase.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/interactive-rebase.ts)
- [packages/ssh-client/src/conflict-resolution.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/conflict-resolution.ts)
- [packages/ssh-client/src/worktrees.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/worktrees.ts)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P5：迁移终端、任务流与进程生命周期

执行 Issue：[254](https://github.com/ShaoClean/Alune/issues/254)

> 总计划：#248。前置任务：P3 #252。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

让 Agent 统一持有 PTY 会话与后台任务，桌面界面只订阅输出、发送输入并呈现确认。

### 迁移模块与范围

- 迁移 terminal-registry/service/transport/gateway 到 modules/terminals、adapters/pty 与 runtime/tasks/events/lifecycle。
- 通过协议提供终端创建、输入、resize、输出、关闭与退出事件；区分窗口/仓库/会话身份，保持现有会话数量和归属。
- 保留切换页面/关闭仓库标签时会话仍存活、输出缓冲、关闭确认和应用退出协调。
- 实现慢客户端背压、有界缓冲、取消、Agent 崩溃/通道丢失/子进程退出时的资源释放。
- 明确 stdio 会话模式下断开/退出的行为；跨 Agent 重启保留终端和常驻守护进程不作为本次无损迁移的默认承诺。

### 验收标准

- [ ] 现有每窗口最多 8 个终端、仓库工作目录、shell 选择、键盘输入、粘贴、resize 和输出顺序与基线一致。
- [ ] 切换视图、关闭仓库标签、隐藏终端面板不会误结束会话；关闭会话与退出应用的确认仍有效。
- [ ] 高频输出和慢界面下缓冲有上限，不丢失控制消息、不拖死其他仓库；历史输出处理符合基线。
- [ ] 取消、正常退出、Agent 崩溃和断线后，PTY、管道、进程树与 SSH 通道均按定义清理，无僵尸或越界终止。
- [ ] Windows ConPTY、macOS 与 Linux 真实 PTY 在独立 Agent 和桌面安装包中均通过验证。
- [ ] 会话模式不显示虚假的“后台继续运行/重启可恢复”；恢复能力以实际模式及证据为准。

覆盖总计划功能矩阵：F11；共同放行规则与完整基线见 #248。

### 验证方案

迁移 apps/server/test/terminal.integration.cjs 与桌面 packaged terminal smoke，新增协议背压、窗口隔离、Agent 崩溃及退出中断场景；使用真实 PTY，不以 mock 代替平台验收。

### 交接与回退

交付终端协议、退出协调接口、资源清理与平台证据；与 P4 可在 P3 后分别推进，最终交接 P7/P8。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

桌面确认交互与 Agent 资源所有权要分离。直接搬用 Electron ABI 的 node-pty 不能作为独立 Agent 包。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/terminal](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/terminal)
- [apps/server/test/terminal.integration.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/test/terminal.integration.cjs)
- [apps/web/src/stores/terminalStore.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/stores/terminalStore.ts)
- [apps/desktop/scripts/test-terminals.mjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/scripts/test-terminals.mjs)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P6：迁移 AI、PR/MR、账户与工作区业务

执行 Issue：[255](https://github.com/ShaoClean/Alune/issues/255)

> 总计划：#248。前置任务：P4 #253。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

把 AI 与协作能力纳入 Agent，同时让既有账户、配置、草稿及远程仓库使用方式继续可用。

### 迁移模块与范围

- 迁移 AI 服务商/模型/提交设置、生成、测试、模型获取与 PR 标题/描述起草到 modules/ai、accounts、settings 和 providers 适配器。
- 迁移 PR/MR 列表、详情、Diff、讨论、权限动作、评论/审阅/合并/关闭、创建与 PR/MR 中心到 reviews/catalog。
- 保留当前本机凭据模型：默认由本机 Agent 发起 AI/PR/MR 服务商请求，远程 Agent 只按授权提供所需仓库数据；独立远程 Agent 可显式配置自己的服务商。
- 迁移工作区的业务分组/关联和资源引用；保留当前会话草稿、编辑/撤销与取消语义。持久化草稿另行决定，不能借迁移改变用户输入生命周期。
- 为跨主机聚合定义 agentId + repositoryId、离线/陈旧状态和分页去重；在 P7 接入真实远程 Agent 前保留受控旧通道适配。

### 验收标准

- [ ] 已有本机 AI、命名令牌与仓库绑定无需在每台远程主机重新配置；密钥不自动复制到远程或进入渲染层。
- [ ] AI 仍只使用允许的暂存差异，保留 96 KiB 上限、配置/暂存快照校验、取消与超时、编辑/撤销；不会自动提交或推送。
- [ ] 所有现有服务商与自定义兼容地址的配置、模型测试/获取/启停及错误行为通过原有测试。
- [ ] GitHub、GitLab 和 HTTPS 自建 GitLab 的 PR/MR 读取、权限动作、创建与 AI 起草均保留，分页/讨论/文件定位正确。
- [ ] PR/MR 中心跨仓库聚合、账户筛选与远程仓库关联不串数据；离线与部分失败可见。
- [ ] 重复/断线后的评论、审阅、合并或创建请求不被盲目重放；结果未知时先查询或要求人工确认。
- [ ] 草稿、取消票据、模型切换和过期结果行为与基线一致；新增持久化能力不作为本阶段默认行为。

覆盖总计划功能矩阵：F12、F13；共同放行规则与完整基线见 #248。

### 验证方案

复用 ai-settings、commit-generation、access-tokens、pull-requests、pull-request-creation、pull-request-center 的服务与 UI 集成夹具；在授权测试账户/测试仓库做真实平台 smoke，避免对真实业务 PR 执行写操作。

### 交接与回退

交付完整 AI/协作 RPC、凭据与执行归属说明、跨主机聚合接口和兼容测试；交接 P7。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

把 AI/PR 请求默认移到远端会改变网络可达性与凭据使用方式，属于不兼容变化，不能作为“模块搬迁”直接实施。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/ai](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai)
- [apps/server/src/repository/pull-requests.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.service.ts)
- [apps/server/src/repository/pull-request-creation.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-request-creation.service.ts)
- [apps/server/src/repository/pull-request-center.service.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-request-center.service.ts)
- [apps/web/src/stores/commitDraftStore.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/stores/commitDraftStore.ts)
- [docs/ai-settings.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/ai-settings.md)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P7：接入 SSH 远程 Agent、主机路由与跨主机一致性

执行 Issue：[256](https://github.com/ShaoClean/Alune/issues/256)

> 总计划：#248。前置任务：P4 #253、P5 #254、P6 #255。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

通过 SSH 连接远程同款 Agent，使远程 Git、文件和终端业务复用已经完成的本机实现。

### 迁移模块与范围

- 将 ConnectionService、SSHConnectionPool、通道队列/keepalive 与代理连接迁到 modules/hosts 和 adapters/ssh/network。
- 实现远程 OS/架构/版本探测、独立包校验、部署/启动、能力协商及受控升级；远程启动命令安全处理路径和参数。
- 本机 Agent 统一路由；目标 Agent 只执行自己的资源请求。持久 agentId + repositoryId 隔离同名路径、仓库、终端、事件和缓存。
- 用 Agent RPC 替代逐条 SSH Git/SFTP 仓库操作；SFTP 若保留，仅用于安装/升级等引导流程。
- 保留远端 Git 通过回环转发复用本机代理，保留 SSH 已连接与 Git 可用状态区分、取消与独立通道隔离。
- 将本地/远程同能力作为目标：新增远程 Worktree 创建/移除需单独列为功能增量，通过相同保护规则后才开放。
- 接入 catalog 跨主机聚合、离线/重连重新同步；保留明确可选的旧 SSH 入口用于迁移期恢复，不在写操作失败时自动切换执行者。

### 验收标准

- [ ] Windows x64、macOS arm64/x64、Linux x64 目标主机的独立 Agent 启动、版本校验和实际 SSH 通道均有证据。
- [ ] P3/P4/P5/P6 的适用用例通过同一客户端在本机与远程重复运行，业务结果一致；不能以 POSIX fixture 在 Windows 跳过代替验收。
- [ ] 日常仓库操作走远程 Agent 的本机 Git/文件/PTY，不需要安装完整桌面端或额外公开服务端口。
- [ ] 断线、keepalive 超时、重连、远端崩溃、升级失败与未知版本有明确状态；写请求结果未知时不自动重试或回退旧实现。
- [ ] 多主机同路径/同名仓库和多个 Worktree 不串事件、缓存、任务或凭据，聚合列表无重复或误删。
- [ ] 现有远端 Git 代理、主机密钥验证、LFS/子模块同步和取消不退化；远端不获得本机代理明文凭据。
- [ ] 已有 SSH 仓库/Worktree 可继续打开；新增远程 Worktree 写入在脏目录、锁定、当前工作树和忽略文件保护测试通过后才启用。

覆盖总计划功能矩阵：F01、F06、F08、F09、F11、F13、F15；共同放行规则与完整基线见 #248。

### 验证方案

建立 Linux/macOS/Windows 真实 SSH Agent 矩阵，重跑统一 Git/文件/PTY/协作测试集；模拟包损坏、版本不符、网络丢失、远端无 Git、代理中断和主机重启；记录平台跳过与遗留限制。

### 交接与回退

交付远程部署/连接流程、主机 ID 映射、平台证据与兼容恢复入口；交接 P8 默认切换。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

跨主机统一的是业务协议和实现，不是凭据或数据库共享。常驻模式的离线继续任务不由 stdio 自动提供。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/server/src/connection](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection)
- [packages/ssh-client/src/connection-manager.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/connection-manager.ts)
- [packages/ssh-client/src/channel-queue.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/channel-queue.ts)
- [packages/ssh-client/src/proxy-transport.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/proxy-transport.ts)
- [packages/ssh-client/src/proxy-git.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ssh-client/src/proxy-git.ts)
- [apps/web/src/stores/connectionStatus.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/stores/connectionStatus.ts)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P8：切换桌面与 Web 到统一客户端，完成 UI 解耦

执行 Issue：[257](https://github.com/ShaoClean/Alune/issues/257)

> 总计划：#248。前置任务：P7 #256。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

让桌面与 Web 使用同一 Agent Client，清除前端和 Electron 主进程中的业务执行路径，完整保留当前交互。

### 迁移模块与范围

- 将 apps/web/src/api、useSocket、终端/仓库 stores 改为 Agent Client 调用和事件投影；按 features 组织展示，保持通用组件在 packages/ui。
- 桌面主进程从进程内 startServer/backend.get 改为独立 Agent launcher + 受限 preload/IPC 桥，保留窗口、菜单、通知、文件选择和更新器。
- 完成既有仓库/连接/标签顺序/收藏/布局/设置引用到 agentId 资源模型的实际导入，执行 P2 准备的凭据迁移。
- 保留安装包更新、代理下载、退出确认、日志独立窗口、快捷键、主题/代码主题导入、减少动态效果和未保存输入。
- 默认切换前逐功能通过验收；迁移开关/旧入口恢复仅作为内部诊断机制，不向普通用户暴露实现细节。
- 保留独立 Web 开发启动与官网/UI 组件文档构建，避免浏览器因 Node/SSH 依赖而失效。

### 验收标准

- [ ] 桌面主进程不再导入业务 service/数据库，渲染层不执行 Git、持有密钥或直接连接服务商；业务均经 Agent。
- [ ] 当前所有视图、设置、右键菜单、键盘操作、通知、查找/Blame/Diff、标签恢复和面板布局按 P0 清单逐项通过。
- [ ] 重启后既有仓库与标签顺序、主题布局、账户与设置保持；迁移失败不清空数据，恢复旧版本的数据副本流程可操作。
- [ ] 本机/远程任务、终端、取消、错误提示和加载状态一致；快速切换仓库时旧响应/事件不会覆盖当前状态。
- [ ] 更新检查/下载/重启安装、退出中的任务与终端确认、剪贴板与外链、日志窗口均在原生安装包中验证。
- [ ] Web 开发模式、官网与 packages/ui 检查仍通过；自动化及手动截图记录完整，不能以 mock 接口截图代替真实业务验收。
- [ ] 默认入口切换后所有台账条目均有执行记录；功能缺失或未验证的平台阻止进入最终退役阶段。

覆盖总计划功能矩阵：F02、F03、F10、F11、F14、F15、F16；共同放行规则与完整基线见 #248。

### 验证方案

复用 desktop smoke、原生终端/代理/Worktree/会话/外观测试以及 web 回归；从脱敏旧版数据执行升级、异常中止、重试与恢复演练；逐平台验证实际安装包。

### 交接与回退

提供可交付候选版本、完整 UI/迁移验收与已知问题清单；旧包暂不删除，交接 P9 放行。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

不能用页面可打开或编译通过替代功能验收；UI 内部重排与业务迁移应分批提交，避免难以定位回归。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [apps/desktop/src/main.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/src/main.cjs)
- [apps/desktop/src/preload.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/src/preload.cjs)
- [apps/desktop/src/workspace-preferences.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/src/workspace-preferences.cjs)
- [apps/web/src/api](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/api)
- [apps/web/src/hooks/useSocket.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/hooks/useSocket.ts)
- [apps/web/src/stores](https://github.com/ShaoClean/Alune/tree/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/stores)
- [apps/desktop/src/update-service.cjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/src/update-service.cjs)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P9：完成跨平台打包、全量回归与旧架构退役

执行 Issue：[258](https://github.com/ShaoClean/Alune/issues/258)

> 总计划：#248。前置任务：P8 #257。
> 状态：待实施。本次只登记规划，所有实现与验收项均未完成。

### 目标

通过功能、数据、平台与发布四类放行检查后，完成默认架构交付和旧实现退役。

### 迁移模块与范围

- 完善 scripts/agent、工作流、Turbo/workspace 依赖与独立发布包，桌面绑定匹配版本的 Agent；给远程部署提供 OS/架构、协议版本和校验清单。
- 交付 Windows x64、macOS arm64/x64、Linux x64 的独立运行包，自带选定 Node 与原生依赖；Git 依赖明确检测并说明。
- 建立持续的 protocol-compat、local-remote-parity、reconnect-and-tasks、packaged-agent 测试与既有回归集的映射。
- 执行全量功能对照、平台安装/升级、旧数据迁移/恢复、代理与真实 SSH 验收；满足 P0 性能阈值。
- 在所有功能归属与验收完成后分批删除 apps/server、packages/ssh-client/shared 的已迁移实现和临时兼容层；更新锁文件、脚本、导入与文档。
- 按仓库发布流程准备候选版本和放行记录；本 issue 的创建不代表已授权发布、合并或删除任何代码。

### 验收标准

- [ ] P0 功能台账所有现有能力均有通过证据；无未归属、未迁移或被静默删除的条目，无未经确认的功能/平台缩减。
- [ ] 四个现有平台包在无开发 Node、无 Electron 开发依赖的干净环境运行；SQLite、PTY、Git 检测及 Agent 启停正常。
- [ ] 本机与 SSH、多个 Worktree、代理、签名、LFS/子模块、AI/PR/MR、桌面更新与 Web 模式回归均通过；平台跳过不计为通过。
- [ ] 旧版用户数据和凭据升级可用，迁移故障可恢复，未提交文件/暂存区/refs 不因应用状态恢复而被改写。
- [ ] 断线/崩溃/重复请求/多客户端并发不会重复写入、串资源、泄露凭据或遗留进程；事件缺口可检测并重新同步。
- [ ] 冷/热性能和资源占用达到已确认阈值，回归原因、未验证条件与限制如实记录，不以“换 Agent”替代测量。
- [ ] 全新 checkout 的构建和测试不依赖旧 dist/包；删除兼容层后再次通过关键全链路回归。
- [ ] Wiki、现行使用/开发/部署文档、版本兼容表和阶段 issues 全部更新；只有证据齐全才关闭总计划。

覆盖总计划功能矩阵：F15、F16；共同放行规则与完整基线见 #248。

### 验证方案

分为删旧实现前与删除后的两次放行，复用同一矩阵；保存代码 SHA、包 SHA256、CI 链接、真实平台/SSH记录、迁移备份恢复记录与性能对照。

### 交接与回退

完成总计划的最终验收，明确实际发布状态与遗留扩展事项。后台常驻、草稿持久化、额外 CPU 架构、插件系统等不冒充已完成。

验收未通过时保留既有入口；不以删除、跳过测试或隐藏功能完成迁移。未知执行结果先查询核对，写操作不自动重放。

### 风险与待确认

旧架构退役必须最后进行。兼容包/备份保留策略与发布窗口在放行前确认，不能先删旧路再补验收。

### 方案建议与代码线索

调研基线：`development@3c05f640fcc1a04c864e47bfc2880483ad48c984`；实施时重新确认并补录新合入功能。

- [package.json](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/package.json)
- [turbo.json](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/turbo.json)
- [apps/desktop/scripts/stage.mjs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/scripts/stage.mjs)
- [.github/workflows/unit-tests.yml](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/.github/workflows/unit-tests.yml)
- [.github/workflows/terminal-tests.yml](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/.github/workflows/terminal-tests.yml)
- [.github/workflows/release.yml](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/.github/workflows/release.yml)
- [docs/development.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/development.md)
- [docs/desktop.md](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/docs/desktop.md)

### 设计文档（Wiki）

[统一 Agent 架构、分阶段计划与验收矩阵](https://github.com/ShaoClean/Alune/wiki/Issue-248)。

实施后的证据需记录代码 SHA、平台/架构、命令/场景、结果、未验证项和关联 PR。

## P0 实施记录（2026-11-04）

P0 已开始，尚未放行；P1～P9 未实施。[逐入口台账](Issue-249)、[边界决策](Issue-249-Decisions)、[测试/性能与未验证项](Issue-249-Validation)，工具 [PR #260](https://github.com/ShaoClean/Alune/pull/260)。原规划段落保留为登记时历史状态，当前实际进度以本节和验收记录为准。

### P0 映射交接补充

[UI/系统能力核对](Issue-249-UI) 已补齐，P0 的逐入口去向、验收场景与基线记录完成；原有失败/跳过仍保留。P1～P9 尚未实施，新架构没有任何默认入口切换。


## P8/P9 实施记录

P0～P7 对应 #249～#256 已关闭。当前 [PR #269](https://github.com/ShaoClean/Alune/pull/269) 是候选工作区和独立打包入口；[桌面/Web 实测](Issue-257)、[原生安装/更新/性能与退役门槛](Issue-258)。旧代码与发布版本仍可恢复。此处不勾选尚无完整验收回执的项目。
