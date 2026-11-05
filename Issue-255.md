# Agent P6：AI 草稿、PR/MR 协作与工作区资源

[执行 Issue #255](https://github.com/ShaoClean/Alune/issues/255) · [总计划 #248](Issue-248) · [P5](Issue-254)。状态：P6 阶段验收完成。GitHub 与自建 HTTPS GitLab 的授权读写均已验证，默认入口保持原状。2026-11-05（北京时间）。

代码：基于 `cad0347` 的 `codex/agent-p6-collaboration`，提交 `a0be5e7b99f5ea733b93d04aa0dc1d3e0b6aea0e`。[代码 PR #266](https://github.com/ShaoClean/Alune/pull/266) 目标为 P5；[最终提交 4317c62](https://github.com/ShaoClean/Alune/commit/4317c62093b182f51430f844f737483674604d57) 的四平台 CI 已通过。

## 行为与边界

协议 1.5 引入 AI 测试/模型获取、提交与 PR 起草、PR/MR 查询/动作/创建/账户绑定、中心分页及工作区资源分组。P2 的设置与凭据 RPC 继续使用；HTTP 和 Agent 共享实现。对照 [P0 逐入口映射](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-255/migration-map.json) 包含 543 个分类条目，其中 25 个 HTTP 路由逐项映射；客户端输入不会因此持久化。

- 本机持有服务商凭据并发起外部请求；AI 可用配置的代理，PR/MR 延续原有网络路径。可信本机宿主可注入旧 SSH 读取桥，仅开放已登记仓库的远端列表、分支与暂存快照。连接或路径变化后拒绝旧引用。没有桥的 stdio Agent 显式呈现离线。
- 项目和 PR 编号用于结果去重；资源引用用于区分同 ID 的不同主机。账户筛选约束可选来源，单来源失败不隐藏其它来源。临时令牌读取的账号身份不复用命名令牌的缓存。
- AI 草稿保留 96 KiB 暂存限制、配置与索引版本检查、60 秒超时和取消。生成不提交或推送。PR 创建/评论/合并/关闭在调度前登记稳定操作 ID，回执只存元数据，未知结果查询 tasks.get 并核对平台，不自动重发或改走 HTTP。
- 默认桌面和 HTTP 入口保留；关闭显式适配器可恢复默认入口。应用数据恢复不撤销 Git 或平台上已经发生的动作。真实远程 Agent 的路由属 P7。

## 验收记录

本地 macOS arm64、Node 22.23.3，均在临时仓库和数据目录运行。首轮真实平台只做公开匿名读取；后续 GitHub 授权读写见文末。

| 场景 | 实际结果 |
| --- | --- |
| 原有接口 | 服务端完整 Jest 373 通过；之后新增同 ID 跨主机与账户筛选用例，中心专项 12 通过。Web 326 通过，生产构建成功。含原有 GitHub/GitLab/自建 GitLab、提交起草、模型协议、配置与未确认写入夹具。 |
| 协议、SDK 和独立 Agent | 协议 13、SDK 10 通过；完整 Agent 104 通过、3 个环境条件跳过。最终变更后写回执与协作专项 4 通过。包边界、浏览器无 Node 依赖检查通过。 |
| 实际 stdio + Git | 独立进程识别外主机资源，暂存与未暂存同文件时仅允许暂存文本；过期配置、生成中索引变化、超过 96 KiB 均拒绝；Git HEAD 未变。模拟平台收到评论后丢失响应，重启仍能查询 unknown 回执，同 ID 未重发。 |
| 受控 SSH | 回环 ssh2 + Git 读取远端、分支 SHA、暂存快照，登记改绑后来源标记 offline。主机、SSH 会话和凭据均为测试专用。 |
| 浏览器 | 真实 Alune 页面经 WebSocket 转 stdio 接入 Agent，临时模型只接受暂存数据。输入两项原稿后生成“feat: P6 草稿验收”，点击撤销，两项均恢复。未提交或推送。 |
| 匿名 GitHub | ShaoClean/Alune 列表 30 项，PR #265 详情、文件第一页 30 项、讨论接口成功（0 条）。 |
| 匿名 GitLab.com 与自建实例 | gitlab-org/gitlab !268222、KDE frameworks/kio !2460、freedesktop mesa/mesa !45650 的列表均 30 项，详情和文件分别返回 2/3/1 项。讨论均拒绝匿名访问（认证失败）。GNOME 实例此次返回上游不可用，未算通过。 |
| 独立包 | macOS arm64 自带 Node 22.22.0，`node scripts/agent/test-packaged.mjs <package> --require-clean` 校验 1,317 个文件，通过包内资源分组、远端发现、仓库读写、终端、重启和恢复回归。 |

![隔离页面通过 Agent 生成的可撤销草稿](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-255/generated-draft.png)

首轮未验证（GitHub 补验见下）：当时没有获准的真实测试账户/仓库，因此没有在托管平台执行创建、评论/审阅、合并或关闭，也未完成 GitLab 登录后讨论读取。夹具通过不代替这些项目。四平台自动化验证的实际范围见下文。P0 性能场景没有 AI 模型或协作平台耗时，不据此声明提速。

### 远端发现的性能对照

同一 macOS arm64/Node 22.23.3、同一临时 Git 仓库（两个远端），分别通过冻结旧 HTTP 服务与 HTTP→独立 stdio Agent 获取远端/令牌选择。旧构建的 PR 服务源文件与 P5 基线 `cad0347` 的 Git blob 一致。各 20 个全新进程首请求，交替顺序；另预热一次后各 20 个同进程请求。计时包含请求、Git 读取、序列化和解码，不包含服务启动、登记、模型或托管平台的网络延迟；并非清空系统缓存。每 25 ms 采样 worker 及可见后代 RSS，退出后 100 ms 核对已观察 PID。

| 场景 | 旧 HTTP p50/p95 | P6 p50/p95 | 旧/P6 采样峰值 RSS |
| --- | --- | --- | --- |
| 首请求 | 21.0 / 29.2 ms | 15.7 / 17.1 ms | 98,672 / 98,096 KiB |
| 热请求 | 12.0 / 13.8 ms | 7.1 / 11.4 ms | 98,752 / 103,888 KiB |

此场景的 p50/p95、内存和进程清理满足 P0 阈值，未观察到残留 PID；采样可能漏掉短命进程。不外推为外网平台或模型生成速度。[原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-255/remotes-performance.json)。

### 本机桌面原入口

桌面构建 10/10、桌面单元 47/47。两次全新临时数据的 Electron 冒烟均通过 AI API/系统凭据、390px 设置页、仓库、Diff 与反馈场景，随后在 L2 弹窗再次打开时失败：预期安全的取消按钮，实际焦点为关闭按钮；restore 阶段未执行。[P0 记录](Issue-249-Validation)已有相同断言失败。该首轮实现未修改 desktop 或共享 UI；同期运行已打包 P5 对照时在更早的 feedback 弹窗消失等待处停止，没有到达同一 L2 断言，因此不能据此判定根因，也未将桌面完整冒烟计为通过。

**补充复验（4317c62）**：同一构建的临时对照只在每次打开确认框前调用已有的原生窗口激活函数，未直接聚焦任何按钮、未改变断言，完整 write/restore 通过。将该前置条件移到正式测试驱动的每次打开动作后，重新运行 `npm run desktop:build` 与 `npm run desktop:test`：构建 10/10、单元 47/47、Electron write/restore 均通过。实际核对了系统保护的命名令牌、仓库选择和 AI 配置/密钥在重启后恢复，以及侧栏跨端口恢复。首轮的两次失败仍保留；此补丁只涉及测试驱动。分支最新提交 `4317c62093b182f51430f844f737483674604d57`，Agent 的实现与独立包验收版本 `a0be5e7` 相同。

### GitHub 四平台验收（4317c62）

- [独立 Agent 运行包](https://github.com/ShaoClean/Alune/actions/runs/41986933737)：macOS arm64/x64、Linux x64、Windows x64 全部通过。每个平台在本机 runner 打包，并运行包内协议、资源分组、远端发现、Git、PTY、重启与恢复检查。
- [桌面 write/restore](https://github.com/ShaoClean/Alune/actions/runs/41986933717) · [终端与原生包](https://github.com/ShaoClean/Alune/actions/runs/41986933815) · [单元与本地 Git](https://github.com/ShaoClean/Alune/actions/runs/41986933683)。
- [Windows 本地 Git 首轮](https://github.com/ShaoClean/Alune/actions/runs/41986933683/job/127109769398) 在目录忽略用例中调用 Git status 返回非零，stderr 为空。P6 未修改该实现或断言；[同提交的 push 检查](https://github.com/ShaoClean/Alune/actions/runs/41986900527/job/127109661393)通过。[原任务复验](https://github.com/ShaoClean/Alune/actions/runs/41986933683/job/127113745497)未更改代码、未跳过断言。
- [Intel Mac 桌面首轮](https://github.com/ShaoClean/Alune/actions/runs/41986933717/job/127109769381) 已通过实际 AI 连接、OS 凭据、390px 设置与仓库界面，后续反馈复制场景从系统剪贴板读到空串，未到达 restore。[复验](https://github.com/ShaoClean/Alune/actions/runs/41986933717/job/127115096290)保留相同的系统剪贴板断言。

最终 [PR #266 的 44 项检查](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-255/pr-266-checks.json) 全部通过，包括四平台独立 Agent、终端原生包与桌面 write/restore。两项复验均使用原提交并通过。该结果不替代登录后真实托管平台读写验收；#255 保持开放。

### GitHub 登录后实测：Alune 测试 PR #267

使用已校验的 macOS arm64 独立包（Node 22.22.0，Agent 业务提交 `a0be5e7`）和隔离状态目录，调用生产 stdio RPC。在获准的 Alune 仓库中创建临时 head/base，两行测试文件是唯一差异。目标不是 development 或 P6 分支。

- [测试 PR #267](https://github.com/ShaoClean/Alune/pull/267)：Agent 预览、创建草稿、读取详情/Diff、查询账号和权限。草稿禁止合并；PR 关闭后，为测试合并而通过 gh 重新打开、标记 ready。最终合并由 Agent 执行，独立查询 GitHub 确认 merged。两条临时分支已按预期 SHA 删除。
- [普通评论](https://github.com/ShaoClean/Alune/pull/267#issuecomment-6652753062)：真实评论成功后，测试传输层丢弃返回给客户端的成功响应并断开。重启后按原操作 ID 查到 succeeded，同 ID 再提交被拒绝；GitHub 讨论中该评论恰好一条。这是客户端丢回执的实测，不是伪造 GitHub 返回未知状态。
- [行内审阅评论](https://github.com/ShaoClean/Alune/pull/267#discussion_r4477897890)：Agent 在新增文件右侧第 2 行发出，走讨论接口读回并验证路径、行号。没有执行审批他人 PR。创建、普通评论、行内评论、关闭、合并五笔持久回执均在后续独立进程中查到。
- 起草：真实 GitHub 分支比较、提交 SHA、文件和补丁进入本机确定性模型夹具，未向外部 AI 发送请求。模型请求里没有 GitHub 凭据，返回的草稿版本与真实比较快照一致。
- [脱敏验收数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-255/github-live.json)。GitLab.com / HTTPS 自建 GitLab 的匿名列表、详情和文件已测；当时尚缺 GitLab 带账号的讨论与真实 MR 写入证据，后续补验见下。

### 自建 HTTPS GitLab 登录后实测与收尾

在获准的测试项目中，用同一 macOS arm64 独立 Agent 包和隔离状态目录建立了两条临时分支。只有合成测试文本，不涉及业务分支。以下结果来自生产 stdio RPC 和 GitLab 状态回读：

- 预览真实分支比较、创建草稿 MR，核对详情、文件、账号和草稿权限；起草使用真实提交和补丁、本机确定性模型，模型没有收到 GitLab 凭据。
- 普通评论成功后丢弃客户端回执，重启查到成功记录；用原操作 ID 重发被拒绝。登录后的讨论列表中该评论只有一条。另通过行内讨论接口发布评论，从讨论页读回并核对文件路径及新增第 2 行。
- Agent 关闭 MR；独立 GitLab API 确认 closed 且未合并。创建、普通评论、行内评论、关闭四份持久回执均在新进程中查到。按预期 SHA 删除测试分支，再查询确认两条远端引用均不存在。随后复核已关闭 MR 的列表与讨论分页，以及关闭后不可再次关闭或合并。
- 此次按授权关闭 MR，未执行 GitLab 真实合并；GitHub 的真实合并与 GitLab 合并夹具分别见上文。GitLab.com 实测范围为匿名读取，登录后实测范围为自建 GitLab。四平台 CI 及上述验收满足 P6 的阶段交接要求，不切换生产默认入口。
