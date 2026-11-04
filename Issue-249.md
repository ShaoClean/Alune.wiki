# Issue #249：P0 逐入口迁移台账

- 基线：`3c05f640fcc1a04c864e47bfc2880483ad48c984` / 0.11.0；日期：2026-11-04（北京时间）
- 状态：P0 基线与迁移映射核对完成。新协议和逐能力迁移尚未实现，实际动态验收仍按 P1～P9 执行。
- 总计划：[Issue-248](Issue-248)；[边界决策](Issue-249-Decisions)；[实际验证](Issue-249-Validation)
- Issue：https://github.com/ShaoClean/Alune/issues/249
- PR：https://github.com/ShaoClean/Alune/pull/260

## 盘点范围与证据

从跟踪源码 AST 提取 HTTP/controller、类方法、前端 API、Socket/IPC、导出符号及 JSX 事件属性。源文件条目覆盖 hooks/stores、纯函数、桌面集成；动态 IPC 需按下表手工展开。JSX 回调并不等同产品功能，一次用户操作可能关联多个条目。

扫描计数：`{"channel": 52, "client-api": 125, "export": 731, "http": 127, "method": 544, "socket-handler": 6, "source": 285, "ui-handler": 826}`；测试文件 163 个，静态测试/describe 声明 808 个。它们不是运行测试数量或覆盖率。

[原始入口与测试声明](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/inventory.json) · [逐入口完整 JSON 台账](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/ledger.json)

JSON 每条保留旧文件/行/入口、目标 RPC、验收场景 ID、缺失新测试；assignment 引用同文件中 F编号、阶段、目标模块、数据归属、相关旧测试与证据，避免重复副本漂移。UI-only helper 不人为转换成 RPC。相关测试文件仅作为核对起点；尚未逐断言证明覆盖，不能将本次自动分类当成 100% 人工验收。

## 模块归属与可执行验收场景

| 分组 | F编号 / 阶段 | 目标 | 数据归属 | 对照场景 |
| --- | --- | --- | --- | --- |
| hosts | F01 / P2/P7 | agent/modules/hosts + adapters/ssh | 本机主机档案；目标端仅执行已授权请求 | 创建/列出/测试/删除隔离 SSH 主机，掉线/keepalive/取消只影响该连接；删除前核对终端影响 |
| repositories | F02 / P3/P8 | agent/modules/repositories + catalog | 目标主机仓库身份；本机聚合索引 | 本地/SSH/别名/子目录/Worktree 打开得到稳定身份；登记、收藏、扫描、排序与统计结果相同 |
| diff | F03 / P3/P4/P8 | agent/modules/git/diff + domain；UI 保留渲染 | 目标主机 Git 快照；客户端选择/滚动 | 同一 Git 快照比较工作区/暂存区/提交、全文/片段、图片/LFS；按行操作拒绝陈旧快照，保持滚动和选择 |
| history | F04 / P3/P4/P8 | agent/modules/git/history + domain；UI 保留图布局 | 目标主机 Git 对象；客户端筛选 | 61+ 提交分页无重漏；过滤、重命名 --follow、Blame 父版本、浅克隆补深与旧实现/原生 Git 一致 |
| changes | F05 / P4/P8 | agent/modules/git/changes | 目标主机 index/工作树；客户端输入缓冲 | 比较暂存/取消/提交/amend/作者/放弃/删除；校验 HEAD/index/文件前后，冲突/过期/取消后不得自动重放 |
| refs | F06 / P3/P4/P7/P8 | agent/modules/git/branches,tags,remotes,stash | 目标主机 refs；本机代理策略 | 在临时 bare 远端验证分支/上游/标签/储藏和 fetch/pull/push；拒绝 stale force-with-lease；取消和进度不串仓库 |
| conflicts | F07 / P4/P8 | agent/modules/git/conflicts,rebase | 共享 Git 目录锁 + 工作树状态 | 制造 merge/rebase/cherry-pick 冲突；逐块选择、继续/跳过/中止核对 HEAD/index；两个 Worktree 共享锁不并发破坏 refs |
| extensions | F08 / P3/P4/P7/P8 | agent/modules/git/signing,lfs,submodules | 目标 Git 配置/对象/本机或远端签名代理 | 真实 SSH/GPG 签名、篡改/缺失信任、子模块、LFS push/clone/pull；失败不改变 HEAD/index；依赖缺失有明确反馈 |
| worktrees | F09 / P3/P4/P7/P8 | agent/modules/worktrees | 主机 + common Git dir + worktree ID | 本地创建/移除，SSH 发现/打开；脏目录/主工作区/占用分支拒绝，跨标签隔离；远程写入是 P7 新增单列 |
| files | F10 / P3/P4/P8 | agent/modules/files + adapters/filesystem | 目标主机文件；客户端预览状态 | 文本/图片/Markdown、忽略/状态、编码/大小、字面特殊路径；拒绝越界/符号链接逃逸，移动/删除预览快照生效 |
| terminals | F11 / P5/P7/P8 | agent/modules/terminals + runtime/tasks,lifecycle | 当前 Agent 会话；无跨重启恢复 | 真实 PTY 输入/resize/64KiB 输出/ack/8会话上限/owner隔离；断线杀进程，关闭确认取消后保留会话 |
| ai | F12 / P2/P6/P8 | agent/modules/ai + adapters/providers | 默认本机配置和凭据；远端仅授权仓库快照 | 以 fixture provider 验证模型/生成/取消/错误；暂存快照变更拒绝提交，编辑撤销与页面草稿生命周期保持；不向远端复制密钥 |
| reviews | F13 / P6/P7/P8 | agent/modules/reviews + catalog + adapters/providers | 默认本机服务商请求；目标主机仓库数据 | fixture GitHub/GitLab/自建 GitLab 对比列表/详情/Diff/讨论/权限/写动作/创建/中心；未知写结果查询核对，不重发 |
| accounts | F13 / P2/P6 | agent/modules/accounts + adapters/secrets | 本机凭据引用；独立远端显式配置 | 命名令牌新增/修改/删除/修订冲突；迁移解密/校验/备份，响应/日志不泄露；远端不要求重复配置 |
| proxy | F15 / P2/P7 | agent/modules/settings + adapters/network,ssh | 本机代理策略；远端回环隧道随会话 | HTTP/HTTPS/SOCKS5、作用域、认证/超时失败保持；远端 Git 通过同一本机回环路线；隧道随连接关闭 |
| diagnostics | F14 / P2/P8 | agent/modules/diagnostics + runtime/events；桌面日志窗 | Agent 日志与脱敏；客户端日志视图 | 查询/订阅/批量日志、等级/路径设置；敏感字段脱敏；多窗口权限与退出回收 |
| workspace | F02/F14 / P6/P8 | agent/modules/workspace；UI 偏好/输入缓冲留客户端 | 业务身份映射归本机；外观/布局归客户端 | 标签顺序/来源/收藏/删除/断线/跨端口恢复；只恢复 UI/注册信息，不回滚用户 Git 或持久化新增草稿 |
| shell | F14 / P8 | apps/web/shell + stores；apps/desktop/main/preload | 客户端主题/布局/焦点/快捷键 | 主题、390px、快捷键、菜单、焦点、通知、剪贴板、外链保持；控件调用 Agent Client，无 Node/密钥进入渲染包 |
| updates | F15/F16 / P8/P9 | apps/desktop 更新/平台适配；Agent 仅网络接口 | 桌面更新状态与安装器 | 四平台安装、更新取消/校验/重启失败恢复；保留连接/仓库数据；独立 Agent Node ABI 与 Electron 分开 |
| storage | F16 / P2 | agent/adapters/sqlite,secrets + bootstrap | 本机 SQLite/JSON/秘密的单写者 | 停止旧写者、备份SQLite WAL一致快照/JSON/凭据，影子库迁移/校验后原子切换；中断重跑、损坏恢复，不更改仓库 |
| protocol | F01–F16 / P1/P8 | protocol + agent-client + agent/server/runtime | Agent/session/resource/request/task 标识 | 初始化、版本/能力、非法帧、乱序/重复/取消竞态、断线未知结果、事件缺口重同步和有界背压；浏览器无 Node 依赖 |
| domain | F03/F07/F13 / P1/P3/P4 | packages/domain（纯算法） | 无 I/O 无持久化 | 旧/新纯函数相同输入输出；边界/二进制/Unicode保留；运行时导入无 Node/Electron/SSH/网络副作用 |
| bootstrap | F16 / P1/P8/P9 | agent/bootstrap,cli + desktop/agent-launcher | 进程配置与会话生命周期 | 独立 Node 无 Electron 可启动；stdout仅协议；EOF/退出清理；旧入口保留至平台验收；Web开发路径继续可用 |

## HTTP 入口逐项映射

路径相对服务根；桌面/Web 静态托管时带 `/api` 前缀。方法名为迁移目标初版，P1/P3 起以 protocol 中运行时 schema 为唯一契约；变动须同步此台账。

| 旧 API | 代码 | 目标 RPC | F / 阶段 |
| --- | --- | --- | --- |
| `GET /access-tokens` | [AccessTokensController.list](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/access-tokens/access-tokens.controller.ts#L18) | `accounts.tokens.list` | F13 / P2/P6 |
| `POST /access-tokens` | [AccessTokensController.create](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/access-tokens/access-tokens.controller.ts#L24) | `accounts.tokens.create` | F13 / P2/P6 |
| `PUT /access-tokens/:id` | [AccessTokensController.update](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/access-tokens/access-tokens.controller.ts#L30) | `accounts.tokens.update` | F13 / P2/P6 |
| `DELETE /access-tokens/:id` | [AccessTokensController.delete](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/access-tokens/access-tokens.controller.ts#L36) | `accounts.tokens.delete` | F13 / P2/P6 |
| `GET /ai/settings` | [AiController.settings](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L26) | `ai.settings` | F12 / P2/P6/P8 |
| `POST /ai/providers` | [AiController.create](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L31) | `ai.create` | F12 / P2/P6/P8 |
| `PUT /ai/providers/:id` | [AiController.save](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L40) | `ai.save` | F12 / P2/P6/P8 |
| `PUT /ai/commit-settings` | [AiController.saveCommit](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L48) | `ai.saveCommit` | F12 / P2/P6/P8 |
| `POST /ai/providers/:id/test` | [AiController.test](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L72) | `ai.test` | F12 / P2/P6/P8 |
| `POST /ai/providers/:id/models` | [AiController.models](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L84) | `ai.models` | F12 / P2/P6/P8 |
| `POST /ai/repositories/:id/pull-request` | [AiController.generatePullRequest](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L96) | `ai.generatePullRequest` | F12 / P2/P6/P8 |
| `POST /ai/repositories/:id/generate` | [AiController.generate](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/ai/ai.controller.ts#L113) | `ai.generate` | F12 / P2/P6/P8 |
| `GET /` | [AppController.getHello](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/app.controller.ts#L8) | `agent.health` | F16 / P1/P8/P9 |
| `POST /connections` | [ConnectionController.create](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection/connection.controller.ts#L17) | `hosts.create` | F01 / P2/P7 |
| `GET /connections` | [ConnectionController.list](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection/connection.controller.ts#L22) | `hosts.list` | F01 / P2/P7 |
| `GET /connections/:id` | [ConnectionController.get](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection/connection.controller.ts#L32) | `hosts.get` | F01 / P2/P7 |
| `DELETE /connections/:id` | [ConnectionController.delete](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection/connection.controller.ts#L43) | `hosts.delete` | F01 / P2/P7 |
| `POST /connections/:id/test` | [ConnectionController.test](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/connection/connection.controller.ts#L51) | `hosts.test` | F01 / P2/P7 |
| `GET /files/list` | [FileController.listDirectory](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/file/file.controller.ts#L8) | `files.listDirectory` | F10 / P3/P4/P8 |
| `GET /files/read` | [FileController.readFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/file/file.controller.ts#L13) | `files.readFile` | F10 / P3/P4/P8 |
| `POST /files/write` | [FileController.writeFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/file/file.controller.ts#L19) | `files.writeFile` | F10 / P3/P4/P8 |
| `POST /repositories/:id/submodules` | [GitController.updateSubmodules](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L29) | `git.updateSubmodules` | F08 / P3/P4/P7/P8 |
| `POST /repositories/:id/interactive-rebase/preview` | [GitController.previewRebase](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L37) | `git.previewRebase` | F07 / P4/P8 |
| `GET /repositories/:id/interactive-rebase` | [GitController.rebaseState](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L45) | `git.rebaseState` | F07 / P4/P8 |
| `POST /repositories/:id/interactive-rebase` | [GitController.startRebase](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L50) | `git.startRebase` | F07 / P4/P8 |
| `POST /repositories/:id/interactive-rebase/control` | [GitController.controlRebase](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L58) | `git.controlRebase` | F07 / P4/P8 |
| `POST /repositories/:id/interactive-rebase/conflict` | [GitController.rebaseConflict](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L66) | `git.rebaseConflict` | F07 / P4/P8 |
| `POST /repositories/:id/interactive-rebase/resolve` | [GitController.resolveRebaseConflict](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L74) | `git.resolveRebaseConflict` | F07 / P4/P8 |
| `POST /repositories/:id/ignore-directory` | [GitController.ignoreDirectory](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L82) | `files.ignoreDirectory` | F10 / P3/P4/P8 |
| `POST /repositories/:id/partial-diff` | [GitController.partialDiff](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L90) | `git.partialDiff` | F03 / P3/P4/P8 |
| `POST /repositories/:id/stage` | [GitController.stage](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L98) | `git.stage` | F05 / P4/P8 |
| `POST /repositories/:id/unstage` | [GitController.unstage](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L106) | `git.unstage` | F05 / P4/P8 |
| `POST /repositories/:id/commit` | [GitController.commit](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L114) | `git.commit` | F05 / P4/P8 |
| `POST /repositories/:id/push` | [GitController.push](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L127) | `git.push` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/pull` | [GitController.pull](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L151) | `git.pull` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/fetch` | [GitController.fetch](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L159) | `git.fetch` | F06 / P3/P4/P7/P8 |
| `GET /repositories/:id/tags` | [GitController.tags](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L167) | `git.tags` | F06 / P3/P4/P7/P8 |
| `GET /repositories/:id/tags/remote` | [GitController.remoteTags](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L172) | `git.remoteTags` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/tags` | [GitController.createTag](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L180) | `git.createTag` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/tags/delete` | [GitController.deleteTag](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L188) | `git.deleteTag` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/tags/push` | [GitController.pushTag](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L196) | `git.pushTag` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/tags/checkout` | [GitController.checkoutTag](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L204) | `git.checkoutTag` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/branch` | [GitController.createBranch](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L212) | `git.createBranch` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/switch` | [GitController.switchBranch](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L220) | `git.switchBranch` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/branch/delete` | [GitController.deleteBranch](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L233) | `git.deleteBranch` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/merge` | [GitController.merge](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L241) | `git.merge` | F07 / P4/P8 |
| `POST /repositories/:id/rebase` | [GitController.rebase](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L249) | `git.rebase` | F07 / P4/P8 |
| `POST /repositories/:id/stash` | [GitController.stash](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L257) | `git.stash` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/stash/pop` | [GitController.stashPop](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L267) | `git.stashPop` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/stash/apply` | [GitController.stashApply](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L275) | `git.stashApply` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/stash/drop` | [GitController.stashDrop](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L283) | `git.stashDrop` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/checkout` | [GitController.checkout](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L291) | `git.checkout` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/workspace-file/preview` | [GitController.previewWorkspaceFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L299) | `files.previewWorkspaceFile` | F10 / P3/P4/P8 |
| `POST /repositories/:id/workspace-file` | [GitController.mutateWorkspaceFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L307) | `files.mutateWorkspaceFile` | F10 / P3/P4/P8 |
| `POST /repositories/:id/delete-new-file/preview` | [GitController.previewNewFileDeletion](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L327) | `git.previewNewFileDeletion` | F05 / P4/P8 |
| `POST /repositories/:id/discard-changes/preview` | [GitController.previewDiscardChanges](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L335) | `git.previewDiscardChanges` | F05 / P4/P8 |
| `POST /repositories/:id/discard-changes` | [GitController.discardChanges](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L340) | `git.discardChanges` | F05 / P4/P8 |
| `POST /repositories/:id/delete-new-file` | [GitController.deleteNewFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L348) | `git.deleteNewFile` | F05 / P4/P8 |
| `POST /repositories/:id/reset` | [GitController.reset](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L356) | `git.reset` | F07 / P4/P8 |
| `POST /repositories/:id/cherry-pick` | [GitController.cherryPick](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L364) | `git.cherryPick` | F07 / P4/P8 |
| `POST /repositories/:id/revert` | [GitController.revert](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L372) | `git.revert` | F07 / P4/P8 |
| `POST /repositories/:id/conflicts/continue` | [GitController.continueOperation](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L380) | `git.conflicts.continue` | F07 / P4/P8 |
| `POST /repositories/:id/conflicts/skip` | [GitController.skipOperation](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L385) | `git.conflicts.skip` | F07 / P4/P8 |
| `POST /repositories/:id/conflicts/abort` | [GitController.abortOperation](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L390) | `git.conflicts.abort` | F07 / P4/P8 |
| `POST /repositories/:id/conflicts/resolve-file` | [GitController.resolveConflictFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L395) | `git.resolveConflictFile` | F07 / P4/P8 |
| `POST /repositories/:id/conflicts/resolve-block` | [GitController.resolveConflictBlock](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L403) | `git.resolveConflictBlock` | F07 / P4/P8 |
| `GET /repositories/:id/operation` | [GitController.operation](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L423) | `git.operation` | F07 / P4/P8 |
| `POST /repositories/:id/operation/cancel` | [GitController.cancel](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L428) | `tasks.cancel` | F07 / P4/P8 |
| `POST /repositories/:id/history/deepen` | [GitController.deepen](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L433) | `git.deepen` | F04 / P3/P4/P8 |
| `POST /repositories/:id/branch/rename` | [GitController.renameBranch](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L441) | `git.renameBranch` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/stash/show` | [GitController.stashShow](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L449) | `git.stashShow` | F06 / P3/P4/P7/P8 |
| `POST /repositories/:id/remotes` | [GitController.addRemote](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L457) | `git.addRemote` | F06 / P3/P4/P7/P8 |
| `GET /repositories/:id/signing` | [GitController.signingConfig](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L465) | `git.signingConfig` | F08 / P3/P4/P7/P8 |
| `POST /repositories/:id/signing` | [GitController.saveSigningConfig](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L469) | `git.saveSigningConfig` | F08 / P3/P4/P7/P8 |
| `POST /repositories/:id/signatures` | [GitController.commitSignatures](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L476) | `git.commitSignatures` | F08 / P3/P4/P7/P8 |
| `POST /repositories/:id/author` | [GitController.saveAuthor](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L484) | `git.saveAuthor` | F05 / P4/P8 |
| `POST /repositories/:id/worktrees/create` | [GitController.createWorktree](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L492) | `worktrees.createWorktree` | F09 / P3/P4/P7/P8 |
| `POST /repositories/:id/worktrees/remove` | [GitController.removeWorktree](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/git/git.controller.ts#L500) | `worktrees.removeWorktree` | F09 / P3/P4/P7/P8 |
| `GET /logs/settings` | [LoggingController.settings](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/logging/logging.controller.ts#L23) | `diagnostics.settings` | F14 / P2/P8 |
| `PUT /logs/settings` | [LoggingController.save](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/logging/logging.controller.ts#L28) | `diagnostics.save` | F14 / P2/P8 |
| `GET /logs/recent` | [LoggingController.recent](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/logging/logging.controller.ts#L39) | `diagnostics.recent` | F14 / P2/P8 |
| `POST /logs/client` | [LoggingController.client](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/logging/logging.controller.ts#L48) | `diagnostics.client` | F14 / P2/P8 |
| `GET /network-proxy` | [ProxyController.settings](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy/proxy.controller.ts#L32) | `settings.proxy.settings` | F15 / P2/P7 |
| `PUT /network-proxy` | [ProxyController.save](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy/proxy.controller.ts#L37) | `settings.proxy.save` | F15 / P2/P7 |
| `GET /network-proxy/connections` | [ProxyController.statuses](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy/proxy.controller.ts#L42) | `settings.proxy.statuses` | F15 / P2/P7 |
| `POST /network-proxy/connections/:id/reconnect` | [ProxyController.reconnect](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy/proxy.controller.ts#L47) | `settings.proxy.reconnect` | F15 / P2/P7 |
| `POST /network-proxy/test` | [ProxyController.test](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/proxy/proxy.controller.ts#L55) | `settings.proxy.test` | F15 / P2/P7 |
| `POST /pull-request-center/sources` | [PullRequestCenterController.sources](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-request-center.controller.ts#L15) | `catalog.reviews.sources` | F13 / P6/P7/P8 |
| `POST /pull-request-center/context` | [PullRequestCenterController.context](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-request-center.controller.ts#L22) | `catalog.reviews.context` | F13 / P6/P7/P8 |
| `POST /pull-request-center/list` | [PullRequestCenterController.list](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-request-center.controller.ts#L35) | `catalog.reviews.list` | F13 / P6/P7/P8 |
| `GET /repositories/:id/pull-requests/remotes` | [PullRequestsController.remotes](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L21) | `reviews.remotes` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/list` | [PullRequestsController.list](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L28) | `reviews.list` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/detail` | [PullRequestsController.detail](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L35) | `reviews.detail` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/files` | [PullRequestsController.files](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L42) | `reviews.files` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/discussions` | [PullRequestsController.discussions](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L49) | `reviews.discussions` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/actions` | [PullRequestsController.actions](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L56) | `reviews.actions` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/mutate` | [PullRequestsController.mutate](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L63) | `reviews.mutate` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/preview` | [PullRequestsController.preview](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L70) | `reviews.preview` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/create` | [PullRequestsController.create](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L77) | `reviews.create` | F13 / P6/P7/P8 |
| `POST /repositories/:id/pull-requests/token` | [PullRequestsController.applyToken](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/pull-requests.controller.ts#L84) | `accounts.tokens.applyToRepository` | F13 / P2/P6 |
| `POST /repositories/analytics/summary` | [RepositoryAnalyticsController.summary](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository-analytics.controller.ts#L8) | `repositories.analytics.summary` | F02 / P3/P8 |
| `GET /repositories/:id/submodules` | [RepositoryController.submodules](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L32) | `git.submodules.list` | F08 / P3/P4/P7/P8 |
| `GET /repositories/:id/lfs` | [RepositoryController.lfs](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L37) | `git.lfs.status` | F08 / P3/P4/P7/P8 |
| `POST /repositories/:id/submodules/open` | [RepositoryController.openSubmodule](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L42) | `repositories.openSubmodule` | F08 / P3/P4/P7/P8 |
| `GET /repositories/scan` | [RepositoryController.scan](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L57) | `repositories.scan` | F02 / P3/P8 |
| `POST /repositories` | [RepositoryController.add](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L65) | `repositories.add` | F02 / P3/P8 |
| `POST /repositories/local/inspect` | [RepositoryController.inspectLocal](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L96) | `repositories.inspectLocal` | F02 / P3/P8 |
| `GET /repositories/:id/context` | [RepositoryController.context](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L108) | `repositories.context` | F02 / P3/P8 |
| `GET /repositories` | [RepositoryController.list](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L120) | `repositories.list` | F02 / P3/P8 |
| `GET /repositories/:id` | [RepositoryController.get](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L125) | `repositories.get` | F02 / P3/P8 |
| `DELETE /repositories/:id` | [RepositoryController.delete](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L130) | `repositories.delete` | F02 / P3/P8 |
| `POST /repositories/:id/pin` | [RepositoryController.pin](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L138) | `repositories.pin` | F02 / P3/P8 |
| `GET /repositories/:id/status` | [RepositoryController.getStatus](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L146) | `git.status` | F02 / P3/P8 |
| `GET /repositories/:id/worktrees` | [RepositoryController.getWorktrees](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L171) | `worktrees.getWorktrees` | F09 / P3/P4/P7/P8 |
| `POST /repositories/:id/worktrees/open` | [RepositoryController.openWorktree](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L183) | `worktrees.openWorktree` | F09 / P3/P4/P7/P8 |
| `GET /repositories/:id/log` | [RepositoryController.getLog](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L205) | `git.history.list` | F04 / P3/P4/P8 |
| `GET /repositories/:id/commit-files` | [RepositoryController.getCommitFiles](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L224) | `git.history.files` | F04 / P3/P4/P8 |
| `GET /repositories/:id/diff` | [RepositoryController.getDiff](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L234) | `git.diff` | F03 / P3/P4/P8 |
| `GET /repositories/:id/diff-image` | [RepositoryController.getDiffImage](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L282) | `git.diffImage` | F03 / P3/P4/P8 |
| `GET /repositories/:id/tree` | [RepositoryController.getTree](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L317) | `files.getTree` | F10 / P3/P4/P8 |
| `GET /repositories/:id/file` | [RepositoryController.getFile](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L330) | `files.getFile` | F10 / P3/P4/P8 |
| `GET /repositories/:id/blame` | [RepositoryController.getBlame](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L343) | `git.blame` | F04 / P3/P4/P8 |
| `GET /repositories/:id/blame-commit` | [RepositoryController.getBlameCommit](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L391) | `git.blameCommit` | F04 / P3/P4/P8 |
| `GET /repositories/:id/branches` | [RepositoryController.getBranches](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L425) | `git.branches.list` | F06 / P3/P4/P7/P8 |
| `GET /repositories/:id/stashes` | [RepositoryController.getStashes](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L430) | `git.stashes.list` | F06 / P3/P4/P7/P8 |
| `GET /repositories/:id/remotes` | [RepositoryController.getRemotes](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/repository/repository.controller.ts#L435) | `git.remotes.list` | F06 / P3/P4/P7/P8 |
| `GET /terminals/impact` | [TerminalController.impact](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/server/src/terminal/terminal.module.ts#L11) | `terminals.impact` | F11 / P5/P7/P8 |

## 动态 IPC 与事件补充

- `workspace:${operation}` 展开 load/save/clear；另有 save-sync 与 choose-directory。业务工作区状态归 workspace，系统目录选择留桌面，关闭时同步落盘语义在 P8 专项验证。
- `updates:${channel}` 展开 state/check/download/cancel/install/open-file/reveal-file，及 updates:changed；全部保留受信任主窗口/同源/主 frame 校验。
- 终端请求 create/input/resize/ack/close 与 state/output/removed 事件、impact 查询及 desktop shutdown-request/response 组成完整生命周期；不能只迁移输入输出。
- 一般事件 connection:status、repo:status、command:output、command:exit 与 logs:subscribe、log:entries 都要映射 agentId/sessionId/sequence。日志订阅房间和批量策略保留。

## 已核对的范围差异

- Amend 不只是后端接口：ChangesView 已有“修改上一次提交”入口与 AmendCommitDialog，本次 Web 页面也观察到按钮。迁移必须保留 UI、HEAD 快照保护和签名行为。
- 远程 Worktree 创建/移除为 P7 新增；已有 SSH 发现/打开必须保留。
- commitDraftStore 是 UI 页面生命周期输入缓冲；持久化草稿和后台常驻不属于本次必需增量。
- 9 个 SSH/Git 跳过项及桌面弹窗焦点失败见 Validation，不算新架构通过。

## 更新与放行

每次 development 新增提交后重新执行 `node scripts/agent-inventory.mjs`，对照稳定来源/入口而非仅总数；新增/消失条目逐项审阅，补充目标、平台和场景。写操作仅单执行者。

后续补查已完成 [界面行为与桌面能力核对](Issue-249-UI)：888 个界面回调/监听入口、74 个源文件均有明确目标、验收场景、旧测试引用与缺失用例。P0 放行的是映射和基线，不宣称现有/新架构的每个控件已有动态测试。P1 仍保留旧默认入口。

### HTTP / IPC 二次核对

127 个 HTTP 入口已补充逐接口的副作用类别与可执行新旧对照场景，写操作只在两个独立夹具副本对照；52 个 Socket/IPC 注册按通道重新核对归属。修正了 merge/继续/跳过/中止归 conflicts，令牌绑定归 accounts，Git status/history/diff/blame/refs 查询归 Git RPC，以及桌面 workspace/update/log/terminal IPC 的单独边界。HTTP 使用 POST 不等于写操作（preview/list 等），partial-diff 是带 revision 的按行/块写操作，添加 remote 也是写操作；查询可能涉及缓存或补取对象，不能未经审核影子执行。后续 UI 逐控件映射核对见 [专页](Issue-249-UI)，不以静态计数冒充运行结果。

## P0 最终映射核对

工具修订 `dbdb03e931e2b56f429aba934e3d92bcf251331a`；[扩展入口清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/inventory-expanded.json)。共 2,758 条 source/export/method/API/事件/界面入口，无重复 ID，无未归属条目；其中 888 条 UI 入口引用 74 个已核对行为定义。两个动态 IPC 模板已手动展开。原始清单保留为历史快照。
