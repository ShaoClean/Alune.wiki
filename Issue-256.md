# P7：通过 SSH 运行独立 Agent

[执行 Issue #256](https://github.com/ShaoClean/Alune/issues/256) · [总计划 #248](Issue-248) · [P6](Issue-255) · [PR #268](https://github.com/ShaoClean/Alune/pull/268)。2026-11-05（北京时间）。

**状态：P7 验收完成。** [最终代码 e9adc33](https://github.com/ShaoClean/Alune/commit/e9adc33ad87637ef0d9f4b19f7b4e4957ca163eb) 的四平台独立包及实际 SSH 场景全部通过；PR 保持未合并，未切换默认入口。

P7 新增显式远程执行器。基线为 P6 的 `4317c62`；独立分支 `codex/agent-p7-ssh-routing` 以 P6 为合并目标。桌面和 Web 的默认入口仍由 P8 切换，不发布安装包、不淘汰原有 SSH 入口。

## 路径、身份与数据归属

| 能力 | 实现和边界 |
| --- | --- |
| 主机管理、扫描 | ConnectionService 的连接合并/状态、SSHConnectionPool、通道队列、keepalive 与网络适配归 Agent 所有。原 HTTP 服务与 ssh-client 导出保留兼容。新连接用已保存的主机配置和独立确认的主机公钥指纹；通过 OS/架构选包。 |
| 安装与升级 | 在本机从可信独立包生成目标归档和 SHA-256；SSH 启动命令只拼固定脚本、散列、随机标识和整数。首次安装/升级显式选择；归档校验成功才解包/启动。正常重连重验归档、协商实现/协议/能力、核对持久 agentId；错误不会启动旧版代为执行。 |
| Git、文件、终端 | 协议 1.6 的 hosts.open/send/receive/disconnect 传递原 RPC，包括请求 ID、取消、事件和 ACK。目标只使用自己的数据库和原生 Git/文件/PTY，不为日常操作发 SSH Git 命令或 SFTP。每主机独立通道，断线清理与显式重连；不承诺离线继续运行。 |
| 代理与协作 | SSH 可走本地 HTTP/HTTPS/SOCKS5 代理，远端 Git 只接收回环端口；拒绝非回环来源。转发被禁止时保留 SSH 和离线 Git/文件，网络 Git 失败即停止。本机账户执行 AI/PR/MR 请求；远端只返回已登记仓库的 remotes、分支 SHA 或 96 KiB 以内的暂存快照，生成后重验 revision。可显式选择目标自己的 provider；不会复制密钥。 |
| 目录、旧登记、Worktree | 按 hostId 固定 SSH 指纹与 agentId；按 agentId + resourceId 区分资源。完整目录按单主机替换；离线保留陈旧快照。旧 SSH 登记显式绑定，路径复用不继承前一登记的凭据。跨主机评审中心独立分页、项目/编号去重；失败来源不删除其他来源。远端 Worktree 创建/移除复用 P4 原生保护。 |

## 验收记录

主体代码：[b386763](https://github.com/ShaoClean/Alune/commit/b3867635fed5a30cdad8b544d25c709fc98c2e16)。[实现和复验入口](https://github.com/ShaoClean/Alune/blob/b3867635fed5a30cdad8b544d25c709fc98c2e16/packages/agent/README.md)。所有写入限于临时 Git、数据目录及模拟服务账户；没有连接用户生产主机。

| 场景 | 实测 |
| --- | --- |
| macOS arm64 独立包 | 官方 Node 22.22.0；干净提交构建，1,784 个文件摘要验证，SQLite/PTY/临时 Keychain、身份恢复、分块读写和写回执均通过。 |
| 原生 SSH 通道 | 用 ssh2 回环服务执行原生 shell，客户端验证主机公钥；两个 SSH 身份登记同一路径，主机的目录、任务、事件互不替代。跨主机 discovery、收发和解析 ACK、并行 PTY、异步结束回收通过。它是实际 SSH 协议通道，不是对企业 OpenSSH 配置的部署测试。 |
| 写入保护与掉线 | 创建 linked Worktree；当前、锁定、已修改、未跟踪、忽略文件依次拒绝删除；清理后删除成功。阻塞 fetch 取消后仍可使用连接；另一 fetch 在平台已收到请求后断开，客户端返回 unknown。重连核对原回执，同 ID 拒绝重放，代理端请求计数不增加。 |
| 安装失败与代理 | 首次未安装、错误指纹、未知版本、未批准升级、本地与远端归档损坏均拒绝。代理收到测试认证，目标 Git HTTP 端未收到代理认证头；另一个禁止转发的目标可以读取文件，但外部 Git 请求没有改走直连。 |
| AI/PR 与账号 | 用受控 provider 验证只收到远端暂存内容而非工作区私有文本；本机命名令牌绑定到本机别名，远端令牌清单为空。模拟平台接受评论后响应丢失；仅本机持久回执为 unknown，同 ID 再发拒绝，平台实际收到一次。没有在真实外部平台发布评论。 |
| 既有功能回归 | 本机 Node 22.23.3：协议 13、SDK 10、Agent 104 通过（3 个平台条件跳过）；旧 SSH 267 通过（9 个条件跳过）、服务器 374 通过。另以临时 git-lfs 3.8.1 补测真实子模块和 LFS：11/11。浏览器 SDK 无原生依赖，包边界检查通过。首次完整回归一次订阅关闭进程退出码异常；同一专项 12 个生命周期及后续完整回归通过，原断言保留。 |

补充故障实测（macOS arm64）：真实目标进程被强制终止后，目录变为离线；重连为同一 agentId。远端 PATH 移除 Git 后，SSH/Agent 仍可用且 gitAvailable=false。无 FIN/RST 的双向网络黑洞 58.6 秒后由 SSH keepalive 识别并关闭路由。受控升级测试先拒绝普通连接选择新散列，再显式安装新构建，既有 agentId 和仓库登记一致。

补充 LFS/签名实测：经目标 Agent 暂存 LFS 图片、创建 SSH 签名提交并验证签名为 valid，再经 Agent 推送到临时 bare 仓库。全新克隆先得到标准指针，局部初始化 git-lfs 并拉取后，原图与新克隆及 Agent 图片预览逐字节一致。使用临时 ed25519 密钥和本地 allowedSigners，未使用用户密钥。

Windows 首轮通过独立包/DPAPI/ConPTY 和恢复测试后，SSH 部署归档失败：[作业日志](https://github.com/ShaoClean/Alune/actions/runs/41998947926/job/127149437348)。GNU tar 将 C: 识别为远端主机。修订 [a12bfc7](https://github.com/ShaoClean/Alune/commit/a12bfc7560b22457e5760d920fd68fae5757ed8e) 由 Node 负责打开目标文件，将 tar 的二进制 stdout 直接写入文件；保留原生 Windows 测试和断言。

还原执行路径：先确认在途写请求的持久回执与实际 Git/平台状态，再关闭远程客户端、显式选择既有 SSH 入口。回退代码不撤销 Git/平台写入，也不删除目标数据目录。文档与代码独立回退。


## 性能抽样（macOS arm64）

冻结旧业务基线为 P2 提交 `99b56d5`（沿用 P3 的旧版构建）。同机、同一个回环 SSH 服务、25 个提交，每页读取 20 个提交。冻结旧版使用生产 HTTP → SSH 路径，P7 使用本机 stdio → SSH → 自带 Node 的远端 Agent。交替建立各 20 个新会话；计时分为建立会话、首次读取、同一会话第二次读取。这里的首次不是操作系统冷缓存。毫秒值为 nearest-rank p50 / p95；[原始样本与库直调诊断](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/ssh-history-measurements.json)。

| 场景 | 原 HTTP/SSH | P7 |
| --- | --- | --- |
| 首次 Git 历史读取 | 41.1 / 48.2 | 37.7 / 53.0 |
| 热 Git 历史读取 | 39.2 / 52.7 | 29.9 / 39.6 |
| 准备连接（工作量不同） | 3.9 / 4.5（SSH 握手） | 2774 / 3190（SSH、校验归档、解包、启动、身份与全目录同步） |

两种业务读取的 p50/p95 均落在 P0 的回归容差内。新会话启动明显更慢；应复用已建立的主机路由。直接调用旧 SSH 库的附加诊断没有经过 HTTP/服务层，首次读取 p95 为 46.8 → 61.4 ms，不能用它替代生产入口对照。未据单一历史查询推断其它操作、广域网性能或内存峰值；完整 UI 和淘汰旧入口仍由后续阶段验收。

复验：在代码检出的根目录运行 Node 22；构建并通过 `scripts/agent/test-packaged.mjs` 后运行 `node scripts/agent/test-ssh-packaged.mjs PACKAGED_AGENT`。额外的 macOS 故障、双构建升级以及 LFS/签名复验脚本可下载： [faults.cjs](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/faults.cjs)、[upgrade.cjs](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/upgrade.cjs) 或 [lfs-remote.cjs](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/lfs-remote.cjs)，传入独立包目录（升级测试传入前后两个包）。LFS 测试将 git-lfs 加入 PATH，使用隔离的 Git 配置。性能复验用 [http-measure.cjs](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/http-measure.cjs)，设置 ALUNE_BASELINE_SOURCE_ROOT 指向已构建的冻结旧版，传入 P7 独立包。夹具只打开回环端口。

当前平台验收：见 [a12bfc7 四平台 CI](https://github.com/ShaoClean/Alune/actions/runs/42001006841)。该轮 Linux x64、macOS arm64 / x64 通过，Windows 成功生成归档，随后在非交互 PowerShell 上传校验处失败。

Windows 细分引导测试 [bd00052 作业](https://github.com/ShaoClean/Alune/actions/runs/42002689317/job/127161598674) 定位错误为 Get-FileHash 不可用。修复 [e9adc33](https://github.com/ShaoClean/Alune/commit/e9adc33ad87637ef0d9f4b19f7b4e4957ca163eb) 使用 .NET 流式 SHA-256 校验、原生 tar 解包，在端到端 SSH 之前执行独立的二进制上传与 stdio 往返测试。[复验矩阵](https://github.com/ShaoClean/Alune/actions/runs/42003114492)。

旧登记补验：通过真实 P2 导入器迁入旧 SSH 连接、已有 linked Worktree、收藏和命名令牌。经 P7 重新打开后读取文件成功，仍使用原仓库 ID、原收藏和原令牌绑定，无重复本机别名；目标机令牌清单为空。[复验脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/import-binding.cjs)。

## 最终四平台验收

[独立 Agent 工作流](https://github.com/ShaoClean/Alune/actions/runs/42003114492) 的四个原生 runner 均使用 Node 22.22.0 校验独立包，并实际通过 SSH 上传、校验、启动目标和运行业务；Windows 运行原生 cmd / PowerShell / ConPTY，无 POSIX 跳过替代。CI 检出 PR 测试合并提交，具体包来源见[逐平台作业证据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/standalone-ci.json)。

| 目标平台 | 包内文件摘要 | 原生引导、独立包、两个 SSH 目标与写入故障场景 |
| --- | ---: | --- |
| darwin-arm64 | 1,784 | [全部通过](https://github.com/ShaoClean/Alune/actions/runs/42003114492/job/127163676061) |
| linux-x64 | 1,789 | [全部通过](https://github.com/ShaoClean/Alune/actions/runs/42003114492/job/127163676490) |
| darwin-x64 | 1,783 | [全部通过](https://github.com/ShaoClean/Alune/actions/runs/42003114492/job/127163676547) |
| win32-x64 | 1,806 | [全部通过](https://github.com/ShaoClean/Alune/actions/runs/42003114492/job/127163676639) |

[PR 检查快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-256/pr-268-checks.json)：45 项通过，1 项网站部署按条件跳过。仓库终端和桌面回归通过。P8 可在此基线上处理 UI 默认切换；P7 本身没有合并、发布或替换默认入口。
