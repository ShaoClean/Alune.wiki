# Issue #248：Agent 模块与目录划分

- 类型：架构优化
- 状态：规划草案；统一 Agent 方向已确认，P0～P9 实施与功能验收未开始
- Issue：https://github.com/ShaoClean/Alune/issues/248
- PR：待创建
- 最近更新：2026-11-04（北京时间）
- 代码基线：development / 3c05f640fcc1a04c864e47bfc2880483ad48c984

[返回总设计](Issue-248) · [分阶段计划](Issue-248-Plan)

## 目标目录

```text
alune/
├── apps/
│   ├── desktop/                     Electron 外壳，只做桌面与进程集成
│   │   └── src/
│   │       ├── main/                窗口、菜单、托盘、系统通知、应用更新
│   │       ├── preload/             受限 IPC 桥，隔离渲染层与 Node 权限
│   │       ├── agent-launcher/      启动本机 Agent、连接通信通道、退出协调
│   │       └── preferences/         主题、布局、窗口等客户端偏好
│   ├── web/                         共用界面；桌面渲染层与开发入口
│   │   └── src/
│   │       ├── features/            repositories / changes / history / files
│   │       │                        worktrees / reviews / terminals / settings
│   │       ├── agent/               绑定 Agent Client，选择当前资源与订阅
│   │       ├── components/          业务展示组件、编辑器、Diff 视图
│   │       ├── stores/              界面状态与可重建的结果投影
│   │       └── shell/               路由、布局、主题、桌面能力适配
│   └── website/                     现有官网，保持独立
│
├── packages/
│   ├── agent/                       @alune/agent：独立发布、完整业务核心
│   │   ├── bin/                     alune-agent 命令入口
│   │   ├── src/
│   │   │   ├── cli/                 serve / doctor / version；后续业务 CLI 入口
│   │   │   ├── bootstrap/           依赖装配、启动配置、能力探测、关闭协调
│   │   │   ├── server/              协议接入层，不承载业务规则
│   │   │   │   ├── handlers/        请求与领域用例映射、领域错误转协议错误
│   │   │   │   ├── sessions/        初始化、身份、订阅和连接生命周期
│   │   │   │   └── transports/      stdio / 本机 socket 或管道 / WebSocket
│   │   │   ├── modules/             业务模块，不依赖 Electron 或 HTTP 控制器
│   │   │   │   ├── hosts/           主机档案、目标选择、Agent 连接与版本协调
│   │   │   │   ├── workspace/       仓库分组、工作区业务状态、持久化草稿
│   │   │   │   ├── catalog/         跨主机仓库与 PR/MR 聚合，标注离线与陈旧数据
│   │   │   │   ├── repositories/    打开/发现仓库、身份、上下文、统计分析
│   │   │   │   ├── git/             status / history / diff / stage / commit
│   │   │   │   │                    branches / tags / remotes / stash
│   │   │   │   │                    merge / rebase / conflicts / partial-changes
│   │   │   │   │                    signing / LFS / submodules
│   │   │   │   ├── worktrees/       工作树创建、列举、锁定、移除与归属
│   │   │   │   ├── files/           目录树、预览、写入、移动、删除与路径校验
│   │   │   │   ├── terminals/       PTY 会话、输入、输出、尺寸、退出及恢复策略
│   │   │   │   ├── ai/              模型配置、提交/PR 描述生成、取消与流式输出
│   │   │   │   ├── reviews/         GitHub/GitLab PR/MR、讨论、审查和创建操作
│   │   │   │   ├── accounts/        平台账户、凭据引用与授权状态
│   │   │   │   ├── settings/        当前 Agent 配置、代理、日志和 Git 偏好
│   │   │   │   └── diagnostics/     健康、运行环境、诊断和日志查询
│   │   │   ├── runtime/             各业务模块共享的执行机制
│   │   │   │   ├── tasks/           任务编号、状态、超时、取消和幂等记录
│   │   │   │   ├── concurrency/     仓库/工作树写入串行、共享 Git 数据锁、读限流
│   │   │   │   ├── events/          事件订阅、序号、补发窗口与重新同步
│   │   │   │   ├── cache/           有版本的快照、失效合并、过期标记
│   │   │   │   ├── watchers/        文件/refs 变化监听、去抖与失效通知
│   │   │   │   └── lifecycle/       会话模式/常驻模式、优雅退出、资源回收
│   │   │   ├── ports/               核心需要的能力接口
│   │   │   │                        GitExecutor / FileSystem / Pty / Store
│   │   │   │                        SecretStore / Network / AgentConnector
│   │   │   └── adapters/            ports 的具体实现与系统差异
│   │   │       ├── git-process/     本机 Git 子进程、参数、安全取消与输出限制
│   │   │       ├── filesystem/      当前主机文件、目录与监听 API
│   │   │       ├── pty/             node-pty、Windows/Unix 终端差异
│   │   │       ├── sqlite/          元数据、任务、迁移；不保存明文密钥
│   │   │       ├── secrets/         系统凭据存储及无图形环境实现
│   │   │       ├── network/         HTTP、代理、服务商请求、显式会话隧道
│   │   │       ├── ssh/             SSH 认证、Agent 启动/部署、RPC 通道
│   │   │       ├── providers/       GitHub / GitLab / AI 服务商适配
│   │   │       └── platform/        路径、进程树、权限、OS/架构检测
│   │   └── tests/                   核心用例、适配器、协议接入与迁移测试
│   │
│   ├── agent-client/                @alune/agent-client：可复用的通信 SDK
│   │   └── src/
│   │       ├── client/              类型化方法、请求关联、错误处理、取消
│   │       ├── subscriptions/       事件流、序号、重连和快照重新同步
│   │       ├── transports/          desktop-bridge / stdio / local / websocket
│   │       ├── browser.ts           浏览器安全入口，不导入 Node 或 SSH
│   │       └── node.ts              Node 入口；Agent 间调用亦可复用
│   ├── protocol/                    @alune/protocol：唯一通信契约
│   │   └── src/
│   │       ├── rpc/                 请求、响应、通知、错误与取消消息
│   │       ├── methods/             业务方法与参数/结果 DTO
│   │       ├── events/              状态、进度、终端输出与资源变化事件
│   │       ├── schemas/             对消息进行运行时校验
│   │       └── versioning/          协议版本、能力协商与兼容规则
│   ├── domain/                      @alune/domain：跨端共享的纯模型和算法
│   │   └── src/                     Git 值类型、Diff 行模型、纯转换与展示计算
│   └── ui/                          @alune/ui：现有通用 UI 组件库
│
├── scripts/
│   ├── agent/                       构建、依赖收集、平台包、签名、版本清单
│   └── ...                          保留已有仓库与发布脚本，按职责逐步整理
└── tests/
    ├── protocol-compat/             不同客户端/Agent 版本的契约兼容
    ├── local-remote-parity/          同一用例在本机与 SSH Agent 下行为一致
    ├── reconnect-and-tasks/         断线、恢复、取消、并发和重复请求
    └── packaged-agent/              Windows/macOS/Linux 安装包独立运行验证
```

## 运行架构的建议选择

1. 桌面端启动本机 Agent，UI 统一调用它；CLI 的业务入口复用同一核心/协议。
2. 本机 Agent 负责本地主机档案、路由和跨主机聚合。它通过 SSH 连接远程同款 Agent。
3. 仓库操作由仓库所属主机的 Agent 执行。Agent 直接调用当前主机 Git、文件系统和 PTY。
4. 远程调用使用已经解析的目标资源引用，目标端执行本机用例；不自动递归转发到第三台主机。
5. 返回结果与事件包含 agentId 和资源 ID；界面不能用绝对路径或 repositoryId 单独作为全局标识。
6. SSH 仅承担认证、部署/启动和通道传输。日常仓库读写通过 Agent API，不经逐文件 SFTP。
7. 所有 Agent 均包含完整模块。功能可用性由 Git/系统依赖、授权配置和运行能力决定。
8. 本机与远程协议一致。默认建议 stdio 会话模式；后台常驻作为同一程序的可选运行模式。
9. stdio 会话结束时不能宣称任务仍运行；持久任务/终端必须配合常驻模式和明确的退出策略。
10. 2026-11-04 分阶段计划按现有行为细化：AI 和 PR/MR 默认由本机 Agent 使用现有本机配置与凭据访问服务商，远程 Agent 提供授权的仓库数据；不自动复制密钥。
    独立远程 Agent 仍具备完整模块，可显式配置自己的服务商。迁移保留现有网络和账户用法，具体作用域在 P0 冻结。

## 职责与依赖约束

- apps/web：布局、交互、尚未提交的输入缓冲、选择状态和结果展示；不执行 Git 或访问密钥。
- apps/desktop：Electron 外壳与本机 Agent 启动器；不再直接导入业务服务或数据库。
- packages/agent-client：只有通信与连接状态，不维护仓库业务真相，不自动重放写操作。
- packages/protocol：契约层；可引用 domain 纯类型，不依赖 UI、Node、Electron 或具体服务框架。
- packages/domain：纯计算库，不包含 I/O、凭据、任务调度、网络或平台判断。
- agent/modules：完整业务规则、结果校验与授权检查均在 Agent 生效。
- agent/modules 通过 ports 访问外部能力；bootstrap 装配 adapters；避免业务依赖 HTTP/Nest 异常。
- adapters/ssh 可使用 agent-client 调用对端；agent-client 只依赖 protocol/domain，不反向依赖 agent。
- 数据按主机独立：本机 Agent 保存主机档案及聚合索引，各 Agent 保存自己的仓库和任务状态。
- 外观和窗口布局属于客户端；业务草稿可按 agentId/repositoryId 持久化，输入缓冲仍由 UI 管理。
- 监听器负责提示缓存失效；结果仍以 Git 为准。写操作前须校验快照，外部 Git 修改也要被发现。
- 对写请求使用操作 ID、状态查询和去重策略；断线后未知结果不能直接当失败重新提交。
- Git Worktree 共享部分 Git 数据，锁不能只按工作树路径划分，须按操作涉及的共享资源协调。
- 原生模块按 Agent 的 Node 运行时与目标系统构建，不能直接复用 Electron ABI 构建产物。

## 现有目录如何迁移

现有位置                                  目标位置/处理
apps/server/src/repository                 repositories / worktrees / catalog；PR/MR 拆到 reviews
apps/server/src/git                       agent/modules/git
apps/server/src/file                      agent/modules/files
apps/server/src/terminal                  modules/terminals + adapters/pty + runtime/lifecycle
apps/server/src/ai                        modules/ai + adapters/providers
apps/server/src/connection                modules/hosts + adapters/ssh
apps/server/src/access-tokens、secrets     modules/accounts + adapters/secrets
apps/server/src/proxy、logging、database   settings / diagnostics + network / sqlite / runtime
apps/server/src/events                    protocol/events + runtime/events + server 接入层
apps/server 各 controller/gateway         server/handlers + server/transports；过渡期可保留兼容层
packages/ssh-client 中 Git/文件业务        agent/modules/git、worktrees、files 及纯 domain 算法
packages/ssh-client 中 LocalConnection     adapters/git-process + filesystem，去除 SFTP 接口伪装
packages/ssh-client 中 SSH/队列/代理       adapters/ssh + network；仅保留连接与传输职责
packages/shared 中 DTO/事件                packages/protocol
packages/shared 中纯 Diff/冲突模型        packages/domain；影响写入的业务校验由 Agent 保留
apps/web/src/api、useSocket、terminalStore agent-client 调用与事件投影；终端会话归 Agent
apps/desktop/src/main.cjs 中后端启动       agent-launcher；移除直接 backend.get(...) 业务调用
apps/desktop 中平台能力                    留在 main/preload；凭据服务不再依赖 Electron safeStorage
apps/web/src/stores/commitDraftStore       UI 输入缓冲 + Agent 业务草稿持久化（提案中的行为扩展）

apps/server、packages/ssh-client、packages/shared 在迁移完成且验证通过后才退役。
迁移不是整体改名：每项逻辑先确定新归属，再通过协议替换旧调用路径。

## 部署与验证边界

- 一个独立 Agent 发布单元，内部模块化；无需把每个模块发布成独立 npm 包。
- 桌面端附带对应平台的 Agent；远程部署使用相同版本的独立运行包。
- 正式包可自带 Node 与原生依赖；Git 是否随包提供需要另行决定。
- 图中不承诺第一版已有跨版本兼容、断线恢复或性能提升；这些是目标设计与验收项。
- 建议先实现协议与单机完整闭环，再让 SSH 对接相同 Agent，最后迁移跨主机聚合和旧数据。
- 验收应覆盖现有所有 Git/文件/终端/AI/PR/MR 能力、旧数据迁移，以及三种 OS 的独立包。

## 当前代码依据（只读检查）

apps/server/src/app.module.ts：现有后端模块装配。
apps/desktop/src/main.cjs：进程内启动 startServer、注入 Electron 密钥存储、直接访问后端服务。
packages/ssh-client/src/index.ts：Git、Worktree、文件与连接能力集中在同一包。
packages/ssh-client/src/repository-transport.ts：现有执行/文件访问抽象仍含 SSH/SFTP 类型。
apps/server/src/terminal/terminal-transport.ts：当前本机 PTY 与 SSH 终端两条执行路径。
apps/server/src/database/database.module.ts：当前 SQLite 与数据目录初始化。
apps/server/src/repository/pull-requests.service.ts：PR/MR 能力与 repository 目录混合。
apps/server/src/ai/ai.service.ts：AI 服务同时依赖仓库、连接和代理。
apps/web/src/stores/workspaceStorage.ts：客户端持久化与桌面桥。
apps/web/src/stores/commitDraftStore.ts：当前提交草稿只保存在页面会话中。

## P0 实施记录（2026-11-04）

P0 已开始，尚未放行；P1～P9 未实施。[逐入口台账](Issue-249)、[边界决策](Issue-249-Decisions)、[测试/性能与未验证项](Issue-249-Validation)，工具 [PR #260](https://github.com/ShaoClean/Alune/pull/260)。原规划段落保留为登记时历史状态，当前实际进度以本节和验收记录为准。

### P0 映射交接补充

[UI/系统能力核对](Issue-249-UI) 已补齐，P0 的逐入口去向、验收场景与基线记录完成；原有失败/跳过仍保留。P1～P9 尚未实施，新架构没有任何默认入口切换。
