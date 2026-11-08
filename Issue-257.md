# Issue #257：P8 桌面与 Web 候选工作区

[Issue #257](https://github.com/ShaoClean/Alune/issues/257) · [PR #269](https://github.com/ShaoClean/Alune/pull/269) · [总计划](Issue-248) · [P7 前置验收](Issue-256) · [P9 放行](Issue-258)

状态（2026-11-08，`c81cbdf`）：桌面/Web 默认入口已切换到独立 Agent，旧执行工作区已退役并推送 PR #269；干净 Mac 构建和最终 DMG 的 184 场景/write–restore 通过。**P8/P9 整体验收仍未放行**，保持草稿和 Issue 开放；完整 P0、系统凭据升级/回退、线上更新及当前性能证据尚缺。详见[删旧后 Mac 回归](Issue-258-Post-Retirement-Mac)。下方旧记录保留原源码、日期和范围。

## 执行与数据边界

桌面主进程托管静态资源、受信窗口 IPC 和原生能力，独立 Node 子进程持有数据库及原生 Git/SSH/PTY。生产包内 Node 与 Electron 各用匹配 ABI 的原生库。Web 的 Vite 网关及 Electron 的 preload 使用同一 Agent Client；每个窗口有独立 request ID、订阅和终端 owner，共享单写者状态。日志窗口不能登记仓库、执行 Git 或操作终端。旧数据从快照事务导入；Electron 私有导入子进程只能申请解密原始凭据字段对应的密文，渲染层不接收已有密钥。

## 实测记录（2026-11-05）

| 场景 | 证据与范围 |
| --- | --- |
| Electron / macOS arm64 | 将脱敏旧数据库、已打开仓库与偏好放在隔离目录。真实窗口暂存改动，核对暂存区、HEAD 与旧源文件哈希，关闭并再次打开验证标签和暂存状态。独立日志窗口通过只读会话查看原生诊断记录。[写入截图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/write.png) · [重启截图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/restore.png)。 |
| 独立 Web | Vite 和独立 Agent 配合浏览器实际打开同类旧数据，查看真实 Git Diff、暂存、创建 PTY 并写入可在仓库外部核对的哨兵内容；确认关闭会话。[Diff](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/web-diff.png) · [终端确认](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/web-terminal.png)。 |
| 窗口隔离和掉线 | 实际子进程：两个工作区和一个日志窗口，跨窗登记变更通知、重复操作 ID 拒绝、按 ID 读取回执、终端输出不串窗、窗口掉线回收 PTY，其他窗口仍可读。测试入口：packages/agent/tests/ui-host.test.cjs。 |
| SSH 与关闭保护 | macOS 自带 OpenSSH，回环地址、一次性公私钥、临时目标 HOME。独立部署包经 SSH 安装，对真实仓库暂存并确认同操作 ID 不重放；远端运行中的终端出现在本机原生退出列表，不完整确认被拒绝。不是生产服务器上的部署。 |

首轮真实 UI 发现通配符订阅导致任务状态合并、反复触发 resync 并取消正常状态读取；改为只订阅 UI 所需主题后原场景通过。首轮 .app 暴露 electron-builder 默认过滤额外目录下 node_modules；改用签名前复制完整运行包并逐文件校验，在该 .app 上重新完成写入/重启。

恢复：退出候选并启动原版，保留原数据库/偏好/密钥和 Agent 数据目录；Git 或平台的副作用不因切换执行器撤销。遇到 unknown 结果须核对任务回执与真实 Git 状态。完整放行前不要删除兼容入口或源数据。

Windows 取消提交钩子的旧回归最初超出 12 秒；用 Toolhelp 进程快照结合 MSYS 逻辑父进程，兼容包先构建 Agent 原生辅助程序。原断言在 [Windows push 作业](https://github.com/ShaoClean/Alune/actions/runs/42011326173/job/127190815962) 和 [PR 作业](https://github.com/ShaoClean/Alune/actions/runs/42011330981/job/127190832552) 均通过。Linux 首轮已发布旧 AppImage -> 候选安装包的迁移、暂存和重启通过，但回退驱动硬编码的数目不含新测试仓库；此轮完整安装演练未通过。macOS 曾在未修改的原版内置焦点测试中失败。后续改由独立驱动对已安装原版实际创建数据并核对恢复，不把测试脚本的退出本身视为业务成功。


候选工作区另以无凭据方式[实读 GitHub 与 GitLab](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/public-review-reads.jsonl)：真实列表各 30 项、详情与变更文件均成功；没有向外部项目发布测试评论、创建 MR 或合并。P6 的受权平台写入证明仍单列在 [P6](Issue-255)，不冒充本次重新写入。

f479aba 的已打包候选在四个平台运行真实仓库列表/总览统计、Markdown 相对链接到源码、Blame、提交/文件历史、创建及切换分支、暂存 Diff 全文件切换，以及设置/布局/键盘和外观重启。[四平台桌面作业](https://github.com/ShaoClean/Alune/actions/runs/42020401956) 含 workbench.json 和实际 UI 截图。macOS 两种架构的另一项 stdio 订阅者退出断言曾间歇失败，不记为全 CI 通过。


## 最新候选（ecf4b27，2026-11-05）

[实现](https://github.com/ShaoClean/Alune/commit/ecf4b27d3cfd80f08054c4447009015445e57328) · [完整桌面与真实更新作业](https://github.com/ShaoClean/Alune/actions/runs/42032478744)。四平台安装、升级旧数据、应用内真实下载/重启与恢复旧版均通过，见 [P9](Issue-258)。macOS arm64 的一次原生 DMG 单元测试因 hdiutil 返回 Resource temporarily unavailable 失败；原提交单作业重跑通过，断言未改。此前另有订阅者退出和异步 UI 按钮动作时序问题，已增加管道排空、前台进程组就绪信号、同一渲染任务检查后单次点击及最终 Git 状态检查。[最新 PR 检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/pr-269-checks.json)：50 个成功，1 个网站部署按策略跳过。

CI 的界面追踪只用于验收构建，不进入独立候选的正式 Web 资源。四平台共导出 68 条带事实断言的[场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/ui-receipts.json)；回调触发后，须与该场景声明的 P0 行为组一致才纳入自动关联。四个平台合并后观察到 115 个不同回调 ID，其中 100 个匹配业务断言范围，覆盖 31 个界面行为组。这不是 888 个 UI 回调全部通过，图片或源码映射不补足缺少的回执。

## 工作区文件、日志与公开审阅（41ae1de，2026-11-05）

[候选提交](https://github.com/ShaoClean/Alune/commit/41ae1de8b71ea863a14be35e53cb8907fbdf7250) · [本次四平台 CI](https://github.com/ShaoClean/Alune/actions/runs/42040764819)。macOS arm64 在独立 Node 22.22.0 运行包、真实 Electron、临时 Git 仓库和独立用户目录中重放。下列 [11 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/41ae1de-local-ui.json) 中只有 37 个 P0 回调同时满足“实际触发”和“属于断言行为组”；36 个不在上轮四平台的 100 个中。不同提交、平台的数量不合并为同一版本的通过数。

- 文件右键：名称为 `.git` 时不能提交；预览后的外部改写使重命名被拒，盘上新字节和旧暂存对象保持不变。重新读取并确认后只移动工作区文件。Shift+F10 打开删除菜单，取消保留文件；勾选确认后删除工作区文件，旧索引仍可提交。
- 部分 Diff：相邻的两个新增行中只暂存一行，取消放弃后字节不变，明确确认仅放弃另一行；分别核对 HEAD、索引和工作区。分支选择器用 Escape 关闭不切换，用筛选及 Enter 切换两次，实际 Git 分支与界面一致。
- 独立日志窗口：暂停时新记录进入队列，恢复后只显示一次。关键字与等级过滤可叠加，清屏后重载能重新读取原记录。
- 公开 PR/MR：从仓库列表打开 [GitHub #269](https://github.com/ShaoClean/Alune/pull/269) 与 [GitLab !268402](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/268402)，核对标题、选择另一个文件并核对实际 Diff，按 End/Home 切换概览与文件，返回列表，再从跨仓库中心按编号打开相同请求；未登录或提交任何评论/合并。[重现驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/public-review-runner.mjs)和[断言](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/public-review-ui.cjs)置于同目录，在已构建、启用 UI 追踪的候选检出中以 Node 22 运行驱动，设置 ALUNE_PUBLIC_PROVIDER=github 或 gitlab，ALUNE_CANDIDATE_EVIDENCE 指向临时目录。GitLab 的实时列表可能包含没有可展示文件的 MR，驱动先用匿名 GET 选择有公开 Diff 的条目。早先对无文件的 MR 未通过文件断言，未计入。
- 修复了“过期文件仍可能已执行”的错误提示。独立 Agent 返回 conflict / not-started，持久回执为 failed / not-started；旧 HTTP 保留 409。在 f3bc3fb 上 Agent 回执已修复，但旧 HTTP 用例实际得到 400；41ae1de 保留了旧入口的冲突语义。6 项 Agent 写入测试及 3 项原版 HTTP 文件操作测试在本机通过。只有操作之前的预览检查可以报告未开始，不将写入中断或真正失联也改成此结论。
- 同一提交的[打包 SSH 测试](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/ssh-stale-preview.mjs)通过固定主机密钥的回环 SSH 夹具连接真实独立 Agent，远程读取预览、模拟外部修改、确认删除：协议结果和远端持久回执同为未开始，工作区和暂存区的不同字节均保留。原 SSH 回归其余断言也执行完毕，见[运行输出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/41ae1de-ssh-stale.log)。此轮使用受控 SSH peer；系统 OpenSSH 的前轮实测另列。

## 查找、Blame、历史与多终端（c441252，2026-11-05）

[提交](https://github.com/ShaoClean/Alune/commit/c4412526391058a152ae5fb5425295ef90c531cb) · [四平台桌面作业](https://github.com/ShaoClean/Alune/actions/runs/42050131683)。本机在隔离仓库内创建两个版本、两处相隔较远的改动。真实 Electron renderer 经 Agent 读取磁盘与 Git，验证查找的高亮字符范围、大小写/全字/正则、无效正则与清理；Blame 跳到实际父提交再打开提交文件；全屏 Diff 可跳两个变更块，按哈希和文件组合筛选提交图后可以恢复。终端使用两个真实 PTY；从磁盘读出未出现在命令中的随机标记，另一终端不能看到，收起/还原和 Home/End 切换后输出仍归原会话。取消关闭会保留两者，逐一确认后才移除。[六条本机断言与匹配的 33 个 P0 回调](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/c441252-local-interactions.json)。

终端现在区分本机、独立 Web 所在服务主机以及 SSH 的连接名/用户名/主机。SSH 回环测试通过真实加密连接启动两个打包 Agent 的 PTY，拒绝无确认的移除，并核对两个会话 ID 和关闭影响清单中准确的 SSH 身份；其他路由不接收它们的输出。[打包 SSH 原始输出](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/c441252-ssh-terminal.log)。关闭后到达的解析确认不再给已关闭的终端弹错误，也不会恢复会话；仍在运行的会话保留确认错误。

中间提交的实际失败单列：Linux SSH 夹具在主动关闭后仍等待旧输出确认；Intel macOS 历史筛选首次未得到预期空列表；Windows 原版反馈夹具在模态框打开后才激活窗口，返回焦点有一次不是拉取按钮。当前驱动先实际聚焦再提交输入/打开反馈框，仍断言同一空列表、恢复焦点和关闭结果，不能把这几次失败计入通过。macOS 更新附件也遇到过 HTTP 504；仅 GET/HEAD 在尚未收到有效响应内容时对 502/503/504 最多重试两次，保留取消、重定向限制、字节数与 SHA-256 校验。

eee0857 修复了 Intel macOS 复现的组合筛选问题：Git 2.55.0 的 `--no-walk` 会把并未改动所选路径的提交当作哈希匹配返回。用同版 Git 在本机重现原始失败；候选在有路径条件时用只包含该提交的 revision range。Git 2.43.1/2.55.0 的工作区集成都验证了“存在路径显示、不相关路径隐藏”，Git 2.55.0 的真实 Electron 工作区回放也已通过。Windows 终端启动目录由执行 Agent 按其本机文件系统规范化，保留原版可复制的反斜杠路径。其他修复与对照范围见 [P9](Issue-258)。

eee0857 的[全部四平台候选界面作业](https://github.com/ShaoClean/Alune/actions/runs/42053436455)已通过，包括此前可复现失败的 Intel macOS 历史筛选以及 Windows 终端路径。四份产物共 [112 条有业务断言的场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/eee0857-ui-receipts.json)，严格匹配 158 个 P0 界面回调、39 个行为组；888 个回调中还有 730 个未与本提交的四平台断言关联。回执内为 GitHub 的 PR 验证提交 1690701，和源提交 eee0857 的 Git tree 均为 ef9c52300a23459bb4dbf8a86aa454026d88dd4b。

## 查找未记账的回调与真实表单写入（acd7380，2026-11-06）

[候选提交](https://github.com/ShaoClean/Alune/commit/acd7380ca7edacef8e72d29ff09af69b48aa9a1a) · [当前四平台作业](https://github.com/ShaoClean/Alune/actions/runs/42066430062)。

- 旧验收构建静态上最多能识别 794 个原回调。相同回调文本、相同名称的监听器或移除监听器时的身份约束，都会让实操无法记录到对应条目。新工具以文件、成员、源码 token、相邻语法和完整声明位置作唯一匹配；保留两个已逐段核对的回调替代关系。普通调用不计为 DOM 事件，共享或逃逸的监听器没有可证实的配对时不包装。测试覆盖注册后尚未执行、按实际事件区分两个共用函数的监听器、正常销毁和重复源码不能冒领。[静态定位清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-static-ui-map.json)是 **888/888 可追踪**，不代表 888 个都执行或通过。
- 候选界面在隔离工作区创建和编辑自定义模型、保存配置、筛选并重载；通过真实回环 AI HTTP 服务验证模型发现、主动取消请求、再次测试、选择提交模型及格式/语言、仅发送暂存内容、生成后撤销并恢复原来的两项手稿。删除默认模型后偏好正确保留，日志目录和保留限制在重载后仍可用。未设置 API Key 原来可能发出非法的 undefined；现在省略表示保留，null 仍表示清除。仓库状态尚未载入时不触发错误的“没有已暂存改动”判断。
- 独立的桌面 UI 与仅绑定 127.0.0.1 的 HTTPS GitLab 测试端点通过真实打包 Agent 通信。连接只信任该测试子进程临时增加的回环证书，未向真实项目写入。验证临时令牌、列表→Diff→讨论、普通评论、创建草稿 MR，以及跨仓库中心来源抽屉/平台和关键字筛选/打开同一请求并返回。普通评论原先会发送未定义的行位置而被协议拒绝；现在仅在验证受支持字段后省略未定义键，仍拒绝额外字段。还故意阻塞创建预览直到手动输入完成，断言迟到的模板不会覆盖编辑；测试端点只收到一条评论和一个草稿，核对标题、描述、源/目标及 Git 状态。[本机行为及服务端收到的两次写入](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/acd7380-controlled-review.json)。该组为 macOS arm64 补验，不计作四平台回执。
- 复现：将[HTTPS 夹具](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/controlled-review.mjs)、[界面断言](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/controlled-review-ui.cjs)与[原生驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-257/public-review-runner.mjs)放在同目录。从已构建验收 Web 和独立 Agent 的候选检出，以 Node 22 执行 `node <HTTPS夹具> <已构建的冻结P0检出> <新输出目录>`。夹具利用冻结版已存在的服务商响应，仅在临时目录生成 Git 仓库、密钥与应用数据，用完后关闭与回收。

acd7380 的四平台[桌面写入与重启恢复作业](https://github.com/ShaoClean/Alune/actions/runs/42066430062)全部通过。四份原始产物产生 [136 条业务场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-ui-receipts.json)，按冻结回调匹配：**200/888** 在至少一个平台有断言，**186/888** 在四个平台上都有断言。分平台为 macOS arm64 195、macOS x64 199、Linux x64 196、Windows x64 190；41 个行为组有至少一条回执。[逐行为组、未关联 ID 与部分平台明细](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/acd7380-ui-matrix.json)。尚有 688 个回调在本提交的四平台矩阵中没有匹配断言，不能计为通过；另外 14 个仅有部分平台回执。本机独立的受控 HTTPS MR 补验不混入这些数字。源与 CI 验证提交的 Git tree 均为 a4d97d2ba6fa1eeb505855e3167155941abd3013。

## 94c38ca：四平台的变基、审阅、令牌和仓库统计

[代码](https://github.com/ShaoClean/Alune/commit/94c38ca8d35a92a033dc25eaefc2996d9f695a2b) · [四个平台的真实桌面与安装作业](https://github.com/ShaoClean/Alune/actions/runs/42082970564)。本次不再仅在本机补验自建 GitLab 界面。测试为每次运行生成仅限回环地址的短期证书，以 HTTPS 接入正常发布包中的 Agent；证书只交给测试子进程，不改系统信任。验收脚本独立核对平台收到的写入、代理实际收到的 CONNECT/HEAD、Git 状态和凭据更新后的请求。没有向真实托管项目发评论或创建 MR。

- **审阅**：自建 GitLab 选择、临时令牌、列表和文件导航、详情侧栏、取消合并和关闭、跨两行的评论、普通评论、迟到预览下的手工草稿、跨仓库中心的来源与筛选，以及宽/窄布局下打开/返回。模拟 GitLab 只收到预期的三次写入，核对评论内容、变更文件、起止行、提交哈希、草稿标题/描述及源/目标分支。
- **代理与令牌**：以两种无已存密码的 SSH 配置实际保存并查看连接；丢弃未存代理修改，在保存并重新加载后用代理访问专用探测端点，再移除配置。重启阶段只在原本没有凭据的合成目录中初始化隔离的文件密钥库。令牌表单覆盖遮罩、筛选、关联详情、改名保持原值、换值生效、取消删除及确认删除；前后两个值由测试服务真实收到，临时库及日志中检查不到测试令牌明文。系统密钥库本身的验证仍属于真实升级作业。
- **交互式变基**：从提交图选择真实基准，拖放/键盘/按钮调整计划，改写信息，预览、返回及执行。两次冲突分别编辑结果和采用传入版本，核对暂存对象和最终父提交；取消/确认跳过与中止，未确认不能重写已发布到隔离 bare 远端的提交。中止后原始 HEAD、索引、工作区字节和远端引用均保持。仓库变更废弃已发出的历史/签名读取时只重读该查询；真实验证错误、调用方取消及分页历史变更仍可区分，不重放写操作。
- **数据总览**：用真实 UTC Git 时间戳比较 7/30/90 天提交数，核对总数与活跃、日期、状态、来源、语言、排行的明细与打开的仓库。统计和筛选不改变仓库字节或提交历史。

[228 条完整四平台界面回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-ui-receipts.json)：344 个原回调被观察，**309/888** 在至少一个平台与业务断言匹配，**290/888** 在四个平台全部匹配。分平台：macOS arm64 305、macOS x64 308、Linux x64 306、Windows x64 293，50 个行为组有至少一条回执。仍有 **579 个没有匹配断言**，另有 19 个仅部分平台有回执。[各组和每个缺口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/94c38ca-ui-matrix.json)。源提交与 CI 提交 b2fa6e1 的 Git tree 均为 ea81f895096030ecf46b3483d6d04679de6211b7。

## 3b3a1c2：标签页和工具栏同步的真实回放

在 Windows x64、Linux x64、macOS arm64 和 x64 的实际 Electron 窗口中，重排仓库、重启、关闭当前/左侧/右侧/其余标签，核对当前路由、原生会话顺序和链接工作树；在临时裸 Git 远端核对获取、拉取、推送、标签及带租约强推，并中止正在等待 HTTP 的拉取。修复了拖动后误吞菜单命令、选中后快速关闭会重新打开标签、工具栏获取远端传入多余分支参数三个可复现问题。

[四平台原始回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-ui-receipts.json)共 264 条，对应 346/888 个原回调，324 个在四个平台均有回执；[逐项缺口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/3b3a1c2-ui-summary.json)仍有 542 个没有通过场景关联。重启验证等不产生 P0 回调的场景不为分子增加条目。

**1498fe2 复核：**[264 条四平台桌面回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1498fe2-ui-receipts.json)关联 346 个不同的原回调，325 个在四个平台均执行，542 个未关联。[逐回调结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1498fe2-ui-summary.json)。后续 83ed72c 的本机真实窗口另测布局尺寸、面板显隐、Diff 模式、重开和恢复默认；这些本机操作不计入 1498fe2 的四平台覆盖数。

**源码与优化构建的区别。**分别从冻结 P0 与候选 83ed72c 的清洁检出使用各自的 Vite 配置构建，注入同一回调标记。解析全部输出 JS 块（含异步块）的字符串字面量：[两个优化包都含相同的 873/888 个标记](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-ui-bundle-parity.json)。剩余 15 个来自未挂载的旧弹窗（LayoutSettings 8、UpdatePanel 7）；两个版本的设置中心使用对应的 Content 组件，不能借其操作为旧弹窗补报执行。1498fe2 实际执行的 346 个都包含在这 873 个中。故其 542 个未关联回调中，527 个进入两个包但缺实际场景证据，15 个在两个包中均未出现。保留全部 888 行，不因静态检查而变绿。[复现工具](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/audit-ui-bundle.mjs)。

## 8bb46a0：侧栏仓库操作、已暂存文件与选中状态

从侧栏切换实际 Git 仓库、折叠并重新打开分组、搜索与清除、键盘和拖动排序、取消拖动、按 Escape 关闭菜单并返回触发按钮；分别验证登记、原生会话和工作树。新增的临时仓库有不同的 HEAD、暂存区和工作文件内容。取消移除后仍为活动登记；确认移除后登记与标签消失，Git 三份内容均保留。[本机五个场景的实际回调](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/8bb46a0-sidebar-local.json)，仅 macOS arm64，不计作四平台通过。

旧版在确认移除当前仓库后立即选中其他仓库时，删除完成会把界面切回旧的相邻标签。改为只在当前 URL 的登记被删除时才跳转，并从删除后保留下来的真实会话取目标；同组原生窗口操作在修改前失败，修改后通过。另补了 Git 状态读和写入正好重叠的取消回归：读已被仓库变更事件取消时重新查询相同执行端，不重放写操作；用户主动取消和后端错误仍正常返回。[当前桌面作业](https://github.com/ShaoClean/Alune/actions/runs/42104177919)。

## d446773：三平台新增场景与 Intel macOS 待补齐

[Windows、Linux、macOS arm64 的 222 条通过回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d446773-ui-three-platforms.json)关联 375 个不同的原回调；[逐项汇总](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d446773-ui-three-platform-summary.json)分别为 355、373、371 个。Intel macOS 在先行的普通桌面弹窗测试退出，未到达候选工作区回放。这份三平台记录不能写为四平台通过，也不覆盖之前 1498fe2 的四平台快照。

侧栏主机排序另验证：本机仓库不能被拖进离线 SSH 主机而改变归属；主机分组可排序、保存并重开。候选只创建回环地址的测试配置，没有对用户服务器建立连接。

83c5106 修正普通/候选共用的弹窗回放等待条件。旧脚本把提交按钮的 aria-busy 当成 Git 预览已完成，取消按钮聚焦时预览仍可能在读。以临时 Git fsmonitor 延迟真实状态读取，旧脚本稳定在找不到确认框处失败；修正版等待实际确认框、仍验证勾选前危险按钮禁用，完成 Enter、Escape、焦点恢复、动画及 390px 布局。没有跳过预览断言或对真实仓库执行放弃操作。[最新四平台回归](https://github.com/ShaoClean/Alune/actions/runs/42140642784)。

## 6943d44：标签与 Worktree 的实际 Git 保护

[本机逐场景回调](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6943d44-tags-worktrees-local.json)：macOS arm64 的真实候选窗口，创建标签 5/5、标签列表 21/21、Worktree 入口 4/4、Worktree 面板 13/14 个原回调得到相应业务断言；剩余是 Worktree 列表读取失败后的重试。本机合并回放共 76 个工作区场景，不能据此填写四个平台均通过。

标签场景核对实际附注对象、HEAD、分支、选中裸远端与另一个未选中远端。取消创建/检出/推送/删除不改引用；从标签创建分支、进入游离 HEAD 后可返回原分支。远端不可用时显示未知状态而保留本地标签，恢复后的显式重试读回同一对象。确认框打开后另行推进远端标签，删除被 force-with-lease 拒绝，原本地标签与新远端对象都保留；重新读取差异并再次确认才删除。临时损坏一个本地 ref 的缺失对象使标签列表明确报错，修复该 ref 后显式重试恢复原列表；有效标签和 HEAD 不变。

Worktree 场景通过面板取消创建、实际创建新分支与磁盘目录、打开已有登记、键盘打开和 Escape 返回。Git 锁定目录没有删除入口；取消删除保留目录；有未跟踪文件时，勾选确认也被后端拒绝。仅删除测试生成的未跟踪文件后，再次确认才移除干净目录和对应登记/标签，保留分支、其他 Worktree 和原活动仓库。下拉菜单回放显式将焦点放入已展开菜单再验证 Escape；不将此结果作为自动聚焦时序的证明。

**f841f2a 四平台结论已返回：**[Windows、Linux、macOS arm64/x64 共 324 条真实回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/f841f2a-ui-receipts.json)关联 395/888 个不同原回调，372 个在四个平台都执行；仍有 493 个未关联。[逐项汇总](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/f841f2a-ui-summary.json)。此前 Intel 的普通桌面预览/视口等待问题已经在这轮完整桌面作业通过，未跳过旧回归。此记录不包含后续 6943d44 新加的 Worktree 删除保护与本地标签损坏重试。

## 6410cb5：分支保护与元数据失效读取

[本机分支回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-branches-local.json)对应 17/18 个原分支回调；分支列表初次读取失败后的重试仍未动态入账。重复名称不可提交，取消创建不生成引用；重命名保留提交、上游和文件。对未合并分支确认删除时，Git 拒绝并保留两个分支；取消合并保留 HEAD，确认合并得到预期提交与文件后可删除已合并源分支，同时保留 main 和提交。分支行打开 PR/MR 创建时验证 sourceBranch 为所选分支，不向公共托管平台提交。本机完整候选工作区回放 80 个场景通过。

较慢的标签操作会显示“创建标签进行中”“从标签检出进行中”等具体标题，测试原先只识别“Git 操作进行中”。现在通过 info 类型、进行中标题和“取消操作”动作识别进度，只关闭提示、不取消任务；成功提示也按 success 类型及本轮已验证操作识别，其他错误仍失败。临时 Git post-checkout hook 延迟实际检出完成，核对恰好三次真实检出；必须等标签操作结束后再切分支，不能用 refs 已移动替代请求已结束。

Linux 的配置读取在变更期间报告 Task cancelled，已做固定时序前后对照。适配层只对列出的当前元数据视图处理本地失效；使用原主机/资源和冻结参数重读。还发现“真正的读取失败与失效通知同到”会被旧逻辑重试，以及调用者修改参数对象会改变后续读取；新增拒绝重试未知结果/真实错误、固定原参数的回归后通过。[12 项适配器测试与 337 项 Web 单测记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-live-read-regressions.json)。这些是受控协议单测；文件/Diff 快照、取消、写入不据此重放，不能将它们计为四平台 UI 通过。

## 6410cb5 四平台结果；1642bbb 作者与配置补验

6410cb5 的四平台桌面/安装回归已全部通过：[360 条场景回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-ui-receipts.json)对应 422/888 个不同原回调，399 个在四个平台都有记录；[466 个尚未关联的条目](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/6410cb5-ui-summary.json)继续保留。来源代码与 CI 合成提交的 Git tree 已核对相同。不能把静态可识别的 888 个都记成已操作通过。

1642bbb 在真实候选窗口另使用独立的 file:// 浅克隆，保留不同的已暂存与未暂存文本。[作者与仓库提示的本机 9/9 个回调](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1642bbb-context-local.json)有以下证据：取消不写 user.name/user.email；保存后只改变该仓库本地配置，隔离的全局配置逐字节未变；重新打开配置生效。临时损坏本地配置后出现真实读取错误，恢复原字节并点击重试才恢复。暂时移走裸上游使补齐历史失败，检查 HEAD/index/工作区未变后，恢复上游并显式重试，浅克隆标记消失且历史从 1 条增长。移除远端后通过提示进入远端表单并恢复地址。最后只移除应用登记，保留所有 Git 数据。合并本机回放共 84 个场景；这部分尚不计为四平台通过。

## 1642bbb 四平台结果；44746bb 列表错误与远端/储藏补验

1642bbb 的全部候选检查完成：[50 成功、1 官网部署跳过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1642bbb-pr-checks.json)。[376 条四平台回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1642bbb-ui-receipts.json)关联 433/888 个不同原回调，410 个在四个平台都有记录，[455 个未关联条目](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/1642bbb-ui-summary.json)仍保留。代码和 CI 合成提交的 tree 已核对一致。

44746bb 的真实损坏引用回放发现：分支、储藏、远端共用一个 error/errorPanel，标签视图并发请求远端时会覆盖分支读取错误，让“读取失败”变成“未找到分支”。改为工作区内按列表分别记录错误，只有该列表的成功重试清除自身错误；历史和 Diff 的独立错误不变。单测覆盖三个同时失败、只重试其中一个、旧请求失败晚到不得覆盖新结果，以及标签页隔离；全套 Web 338 项通过。实际窗口在原错误丢失场景下能看到正确错误，恢复原字节后通过对应列表的重试入口恢复。附近条件变化使一个储藏按钮的旧 token 锚点失配，已逐段核对其与空列表按钮的区别并固定新锚点，仍保留原 888 条且只作为静态可追踪说明。

[本机 94 个工作区场景及列表回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/44746bb-list-recovery-local.json)：分支 18/18、储藏 14/14 个原回调实际触发；远端表单/列表/复制回调 10/10，但本机复制仅记录调用的文本值，不写用户系统剪贴板。托管的四个平台会真实写入/读回系统剪贴板并要求与 Git 配置相同；未取得那些结果前不计为原生剪贴板通过。

远端案例包含地址前缀保留仓库路径、取消、重复名称拒绝、独立获取/推送地址、外部移除后的刷新，以及真实配置读取失败和修复后的重试；没有新增 UI 删除远端功能。储藏包含取消创建、包含未跟踪文件、只读预览的焦点/Escape、应用保留原 stash 对象、取消/确认删除只删除快照而保留文件、损坏 stash 引用后的显式重试。直接核对 HEAD、索引对象、工作文件和实际 refs；测试只修复自己写入的损坏字节。

## e6c721f：真实历史分页与明确的读取失效

[本机历史场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/e6c721f-history-local.json)使用 Git fast-import 创建两个分支、130 个主线提交、真实文件重命名和另一分支的两个提交。在初始 50 条之后推进主线，旧分页停止；显式刷新后跨虚拟列表滚动收集全部 133 个哈希，按序与 Git 对照且无重复。作者、无效日期范围、包含式起止日期、当前分支和跟踪重命名的结果均与 Git 对照。清除筛选恢复之前选中的提交与文件，重命名前的旧路径读取原提交内容；键盘 Home/Enter 选中正确提交，详情分隔条到达可访问的上下界。UI-020 的 11/11 个原筛选回调在本机都有对应断言；其他历史控制仍按记录保留缺口。重新打包 Agent 后合并回放 99 个工作区场景通过。

此前 Intel macOS 在变基时收到“签名验证未完成 / Repository changed during read”。服务端现对合并状态读取被撤销、以及实际 Git 读取完成后资源代次已改变的情况返回 conflict + READ_INVALIDATED 与确切资源 ID。客户端只刷新允许的当前只读视图；明确标识来自同一资源且结果不为 unknown 时，不依赖通知先于错误到达。没有标识的普通取消仍需本地失效证据。历史快照的 HISTORY_CHANGED、错误资源 ID、未知结果和固定 Diff 不会因此重试。[真实 Git 交付屏障与客户端边界检查](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/e6c721f-read-invalidation-tests.json)：Agent 108 通过、3 项条件跳过；Web 340 通过；客户端边界 14 通过，跳过项不计为平台通过。

## d03bc22：历史详情、真实指针拖动与保存完成边界

[本机详情回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d03bc22-history-details-local.json)使用当前测试源码和未改变的 e6c721f 运行实现；记录两者及仅测试文件的差异。选中提交的文件内容与 HEAD 不同：完整文件/局部差异、专注阅读/返回、600px 窄屏详情/列表往返均保留同一旧提交及其内容。取消创建标签不新增 ref，确认后 ref 指向选中的历史提交而非 HEAD。离开 Blame 定位的历史范围也保留原提交和 Diff。

分隔条验证既检查键盘上下界，也通过 Electron 原生鼠标事件完成指针捕获、移动、释放。实际图区域由 180px 变为 240px，详情区域由 567px 变为 507px，所选提交未变。测试窗口保持可见直到后续场景结束，避免隐藏 Chromium 后把暂停绘制误判为终端或分页错误；焦点/鼠标只作用于测试窗口。最终本机完整回放 104 场景通过，UI-020 为 11/11，UI-022 为 16/20；未关联的异常恢复控制仍保留。

一次完整恢复回放未观察到替换后的测试令牌。检查发现原等待条件是“保存令牌”按钮消失，按钮切换为“正在保存”就会满足，可能在提交结束前重载页面。现在必须等编辑器真正关闭，失败反馈直接报错，再要求测试服务收到一次新的替换凭据请求。完整前后进程回放及独立服务验证通过，不自动重放保存写入。

## b40ab2c：Windows 最新回放与四平台安装证据（2026-11-06）

[实际四平台作业](https://github.com/ShaoClean/Alune/actions/runs/42188119007)全部结束。四份原生安装、升级/回退成功，[安装器与哈希记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-native-release-cycle.json)已归档；最新独立 Agent 作业亦四平台通过。桌面回放仅 Windows 完成，Linux 的 Worktree Escape 焦点、arm64 历史滚动恢复、Intel 标签并发保护场景失败，均保留失败结论。

[Windows 122 条通过回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-ui-receipts.json)关联 462/888 个原回调；此轮只含一个成功平台，四平台交集为 0，不能替换上一份完整四平台的 433/888、410 交集。[本轮逐项缺口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/b40ab2c-ui-summary.json)与源/CI tree 已核对，不是项目完成率。后续修复待独立复验。

维护者已决定保留仓库外文件访问，采用[明确目录授权](Issue-258-File-Scope)，区分读取/读写、可撤销并绑定连接。真实托管平台写入复用 P6，结合本轮隔离回归。此决策尚不代表三条接口或退役门槛通过。

## 2d28c0f：显式目录授权、全 HTTP 对照与三平台 UI

[162 个成对场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-http-receipts.json)覆盖 127/127 个旧 HTTP 操作。三个文件入口在明确目录授权后得到相同普通文件内容/写入结果，并保持 Git 索引；授权前、只读写入、撤销后和 symlink 逃逸均拒绝。[可复现对照与边界](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-authorized-files.json)。授权要求是已接受的策略调整；不宣称无条件、所有 SFTP 元数据或任意大小文件完全等价。

[四个平台实际打包 SSH 的目录授权](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-file-access-native.json)全部通过，含只读、写入、撤销、越界与跨主机拒绝。[包内协议 1.0–1.7 矩阵](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-protocol-matrix.json)全部通过：1.6 保持 79 个方法，1.7 新增六个，低版本直接调用被隐藏方法在执行前拒绝。

[四份安装器、实际升级/回退](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-native-release-cycle.json)均通过；[检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-pr-checks.json)为 49 成功、1 Windows 桌面失败、1 官网部署跳过。Linux、macOS arm64/x64 的[366 条 UI 回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-ui-receipts.json)关联 483/888 个原回调；该轮 Windows 缺失，不能算四平台通过。Windows 在注入缺失提交树后并发出现签名读取错误，回放未处理该已知来源而停止；177949d 只识别包含该测试树完整哈希的签名通知，仍拒绝其它错误，并显式选择提交文件通知执行重试。

177949d 还加入实际 SSH 目录授权窗口的默认读取、明确读写、逐项撤销和真实 renderer 重载/重连后失效回放，并保留 UTF-8 BOM 与 CRLF 字节。当前新一轮结果待返回，默认入口与删旧后第二轮仍未执行。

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

## 后续本机逐项补验

[d5d10da 的本机 117 个工作区场景](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/d5d10da-workbench-local.json)包含：通用面板缩放 5/5、工具栏及布局窗口监听各 1/1、子模块 4/4、新文件删除 3/3、图片加载/解码错误 2/2、分支总览 8/9 及详情栏 2/2 个原回调。指针捕获是真实 Electron 鼠标事件；两侧宽度以实际几何和持久偏好核对，引用、索引及已跟踪工作区差异保持。它是本机逐场景证据，不标为完整桌面套件或四平台通过。


## 42faf90 的本机补验（2026-11-07）

当前 JSON IPC 已在真实 Electron 与包内 Node 22.22.0 下完成 write/restore，128 个工作区场景通过。[139 条本机回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/42faf90-ui-local-receipts.json)关联 513/888 个原回调，375 个仍未关联；不作为新的四平台交集。全新稀疏检出、Web 340 项与独立网关 2 项无失败。[完整结果与未放行门槛](Issue-258#42faf90继续-p9保留性能与-ci-阻塞2026-11-07)见 P9；默认入口未切换。


## 1ca6c59 的后续补验（2026-11-07）

文件预览不再把旧路径的结果套到新选择；同路径刷新仍保留内容，特殊文件静态提示不等待读取。原生工作区 134 场景和 write/restore 通过，Web 342 项无失败；145 条本机回执关联 529/888 个原回调，359 个仍未关联。[完整记录与账号 Actions 禁用的 HTTP 422 证据](Issue-258#1ca6c59补齐文件终端交互并确认账号级-ci-阻塞2026-11-07)。不将本机结果替代四平台验收，P8 继续开放。
