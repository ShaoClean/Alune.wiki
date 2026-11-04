# Issue #251：P2 存储、配置、凭据与网络基础

- 总计划：[Issue-248](Issue-248)；前置：[P1 验收](Issue-250)
- Issue：[ShaoClean/Alune #251](https://github.com/ShaoClean/Alune/issues/251)
- PR：[#262](https://github.com/ShaoClean/Alune/pull/262)，base `codex/agent-p1-runtime`
- 放行代码：`99b56d5bb44f1f037ac35591f4f9f796deacc2e5`；P2 阶段验收完成；44 个检查成功，1 个官网部署按 PR 策略跳过。
- 更新：2026-11-05（北京时间）。仅使用隔离夹具，没有导入真实用户数据或切换默认桌面入口。

## 实现与归属

| 范围 | 当前实现与保持的行为 |
| --- | --- |
| 状态 | 独立 SQLite 写事务租约；schema/结构/身份校验；文档 CAS；稳定资源 ID；generation 目录与原子指针。损坏/未来版本、身份丢失和不安全路径不创建空替代状态。 |
| 配置 | AI、代理、命名令牌、主机档案和日志配置由 Agent 提供，修订冲突要求重新读取。旧 Nest 外壳复用核心，默认业务入口保留。 |
| 凭据 | macOS Keychain、Windows CurrentUser DPAPI、Linux 私有文件；后端/keyId/指纹固定，缺失或损坏不自动替代、不回退环境变量。主机凭据绑定身份和目标，令牌绑定稳定 ID。 |
| 任务 | 业务 mutation 执行前写入元数据，结束后持久记录；重启后的未完成项为 unknown；重复 requestId 不再次执行。没有参数、凭据和结果正文。诊断日志上报只保留会话回执，避免限流消息扩大状态库。 |
| 网络 | HTTP/HTTPS/SOCKS5 与 Git/SSH 传输保持一份实现；不可变修订快照，失败不直连。更新器由共享 ProxyRuntime 提供本机回环，生命周期由拥有者清理，返回值没有代理认证。PR/MR 和内部流量覆盖范围保持原约定。 |
| 诊断 | 日志设置持久化；字段、已知密文格式及历史记录重新脱敏。SDK 以 32 KiB 数据块重组不可变快照，状态事件只通知失效。客户端日志沿用 1 MiB / 每分钟 60 条限制。 |
| 原生端口 | 文档/SQL/SecretCipher/FileReadPort/GitProcessPort 均在 Agent；文件取消先关闭句柄再返回，既有 Git 进程取消与输出限制通过共享契约继续执行。 |

公开方法、命令与具体限额见代码库的 [Agent README](https://github.com/ShaoClean/Alune/blob/codex/agent-p2-foundation/packages/agent/README.md)。Agent/domain/protocol/client 的依赖边界仍无环；browser Client 不引入 Node/native。

## 导入与恢复

### 旧数据

`legacy-import --source DIRECTORY --data-dir DIRECTORY` 只读捕获 `alune.db`、AI/代理/日志 JSON 和 workspace.json，保存私有来源快照与目标数据库备份。捕获/解密期间来源变化、未知数据库版本/列、损坏 JSON、缺失密钥或目标已有业务数据都会拒绝覆盖。

主机、仓库、令牌 ID 与布局引用保留；SSH 密码/口令、AI Key、代理认证、命名令牌重新保护。完整业务数据和导入回执在一个事务提交。相同来源/指纹再次执行返回原回执；来源变化后不自动增量覆盖。真实进程在第一条业务写入后退出的夹具验证事务回滚与显式重试。

独立 Node 来源读取原 ai-master-key；不生成缺失来源密钥、不修复其权限。旧桌面的首次独立服务令牌导入也改用此只读策略，原有兼容重加密逻辑移入 Agent；退出会取消权限辅助进程。

Electron 来源由原宿主通过专用 Node 子进程的继承 IPC 解密。宿主给出精确密文白名单，每项一次，未注册 renderer IPC 或 TCP 解密接口。子进程断开时取消导入；标准输出只包含回执或安全错误。真实 Electron safeStorage 到 Agent 的验证在四平台桌面 CI 的独立步骤执行，避免将合成密文测试视为系统存储验收。

### 完整恢复封装

原 `state-backup/state-restore` 明确仍为 database-only。新增 `recovery-backup/recovery-restore` 从 stdin 接收口令，用随机 salt/nonce、scrypt 和 AES-256-GCM 加密身份、数据库及库内凭据恢复材料，元数据也加密。

恢复先验证认证标签、数据库散列/结构/身份，再取得写锁，创建新的本机保护记录、重新加密库内凭据并原子发布新 generation。旧身份、指针、数据库目录与保护记录保留；错误口令、篡改、取消、外来身份和活动写者不发布恢复结果。实际丢失身份/密钥后，SSH 密码、命名令牌、AI Key、代理认证和布局均恢复。

范围是应用身份、数据库和库内凭据；Git 工作区、日志历史、旧来源归档、privateKeyPath 指向的外部 SSH 私钥文件不打包。恢复不撤销 Git；旧快照缺少操作回执不授权重放外部写操作。

## 验收证据

### 本机

平台 macOS arm64，源码 Node 22.23.3，独立包官方 Node 22.22.0。

| 验证 | 已观察结果 / 源码范围 |
| --- | --- |
| Agent 总回归 | 冻结头 `99b56d5` / 官方 Node 22.22.0：89 项，87 通过、2 个其他平台专用用例跳过 |
| 旧服务 | 372 / 372 通过；迁移兼容器和来源只读检查追加定向回归通过 |
| Web | 321 / 321 通过 |
| 桌面单元 / 原生 DMG | 47 / 47 通过，含隔离测试应用升级 |
| 桌面构建 | 10 / 10 任务通过，隔离原生依赖重建成功 |
| SSH/Git/SFTP/LFS | 269 通过，7 跳过：2 个 Windows 专用、3 个缺少可选代理程序、2 个本机未安装 GPG；真实 LFS 已执行 |
| 网络与更新器 | 22 通过、3 个可选代理程序缺失跳过；桌面更新器单元 20 / 20 |
| 文件/Git 原生端口 | 6 / 6，通过实际取消与 Git Hook 清理 |
| 恢复 | 文件保护和真实临时 Keychain 恢复通过；原密钥/身份丢失、错误口令、篡改、活动写者、取消均有断言 |
| 私有宿主断线 | Node IPC 断开取消导入，进程退出与两条输出流分别等待；未留下业务部分写入 |
| 独立包 | 冻结头 `99b56d5`：973 个文件验证，SQLite/PTY、临时 Keychain、配置/任务重启、加密恢复 CLI 通过；Electron 不可解析 |

[Agent 总回归](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-frozen-node22-agent-tests.txt) · [旧服务](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-final-server-tests.txt) · [SSH/LFS](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-final-ssh-tests.txt) · [桌面单元](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-desktop-unit-native.txt) · [独立包](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-frozen-packaged.json)

### 已确认性能阈值

同机、同规模，20 次冷/热样本；小仓库、5000 文件、64 MiB 大文件和真实 LFS。基线 `3272a818`，P2 首次复测 `e6dce48` 与冻结提交 `99b56d5` 的 72 项检查均通过：p50/p95 在基线 ≥50 ms 时不超过 1.2 倍，较小测量允许 +10 ms，采样聚合峰值 RSS ≤1.2 倍，没有观察到遗留进程。

[原始数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/performance-p2-final.json) · [阈值逐项比较](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/performance-p2-final-comparison.json)。该测量覆盖保留的生产 HTTP/Socket.IO 路径，OS 页缓存未清空；25 ms RSS/进程采样可能漏掉短峰值，不宣称已覆盖后续 Agent Git/SSH/UI 渲染性能。

### 原生平台记录

`9afd95c` 的 [独立 Agent run 41891528157](https://github.com/ShaoClean/Alune/actions/runs/41891528157) 四平台全部通过；同提交的 [桌面 write/restore run 41891528228](https://github.com/ShaoClean/Alune/actions/runs/41891528228) 四平台全部通过。Windows 包真实执行 DPAPI、严格 ACL、完整恢复及默认无桌面凭据；macOS 包真实执行 Keychain；Linux 无桌面文件后端已验证。

| 最终运行产物（99b56d5） | Artifact ID |
| --- | --- |
| Windows x64 | 13356382456 |
| Linux x64 | 13356381699 |
| macOS arm64 | 13359265508 |
| macOS x64 | 13357046677 |

以上为可过期 CI 原型产物，不是正式 Release/安装发布。最终 `99b56d5` 的 [桌面/真实宿主迁移 run 41896431056](https://github.com/ShaoClean/Alune/actions/runs/41896431056) 四平台全部通过：Windows、两种 macOS 架构使用真实系统 safeStorage 完成私有 IPC 迁移及重复保护；Linux 在系统后端不可用时真实拒绝而不降级。[结构化结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-native-safe-storage-evidence.json)。

[独立 Agent run 41896431165](https://github.com/ShaoClean/Alune/actions/runs/41896431165) 四个平台全部通过；macOS ARM 首次未分配运行器（steps 为空）而取消，单独重跑后通过。CI checkout 为 PR merge `a3a9b471af4ae2310e79a68997e5198c6e32a745`，PR head 为 `99b56d5`，base 为 `c9f152f`。

[最终检查状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-final-checks.json) · [最终产物清单/摘要](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-final-artifacts.json) · [P1/P2 双向二进制兼容](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-frozen-binary-compat.json)。旧 Client → 新 Agent、新 Client → 旧 Agent 均协商 1.0、核心调用与退出通过，未暴露新能力。

## 阶段标准逐项核对

| #251 标准 | 已核实证据 |
| --- | --- |
| 脱敏旧数据导入全部配置、凭据和引用 | legacy-import / legacy-cli / host / token / settings 用例通过；真实 safeStorage 宿主链路四平台通过 |
| 校验、备份、失败恢复、重复保护、单写者 | 状态与恢复、导入中断/来源变化/重复运行测试通过；来源只读，目标使用独立目录和写锁 |
| 密钥可用、无公开凭据、清除后无环境回退 | API/事件/日志/错误/封装断言通过，原生 Keychain/DPAPI 恢复与损坏路径已在原生机器执行 |
| 代理开关/认证/快照/补取对象/失败不直连 | 真实 HTTP/HTTPS/SOCKS5、部分克隆、取消与回环生命周期测试通过 |
| 更新器与 PR/MR 覆盖范围不变 | 共享 ProxyRuntime、Electron 更新网络栈及旧服务回归；最终分支相关 CI 通过 |
| Windows/macOS/Linux 冲突/权限/损坏/取消/恢复 | `9afd95c` 四平台通过；最终头独立 Agent、真实宿主迁移及桌面回归四平台全部通过 |

## 保留的失败与修正

- Windows ACL 最初依赖 Get-Acl 模块自动加载，后改为系统 PowerShell/.NET 并修复数组路径展开；严格 DACL 未放宽。
- Windows 临时目录清理曾早于第二个 Agent 退出，导致 SQLite EBUSY；现先等待全部拥有的进程退出。
- 旧 SecretStorage.available 可写契约曾被 getter-only 改动破坏；恢复 setter 后 372 项旧服务回归通过。
- 本机 DMG 测试在受限执行中失败，授权原生工具后完整 47 项通过；原失败保留。
- Linux 独立包曾把对端 EPIPE 当成协议失败退出 1；现在将 EPIPE/ECONNRESET 视为 EOF 类断线，真实包及严格退出断言通过，其他 I/O 错误仍保留为错误。
- Intel macOS 的一次剪贴板读取为空导致 UI 回归失败；相同断言在后续四平台当前候选中通过，未删除/跳过复制验证。
- macOS ARM 曾在未分配运行器时被取消，不视为代码测试结果；后续真实运行已通过。
- Node 22 的父端主动 IPC disconnect 可缺少 child.close 事件；断线用例改为分别等待 exit 和输出流结束，仍断言取消及无部分写入。

阶段完成后保留旧入口、状态副本和恢复工具；不在 P2 切换默认执行路径或退役旧架构。后续业务迁移、路由和正式发布仍由各自阶段验收。

## P2 放行与停止点

#251 的阶段标准已有上述实现、真实平台和恢复证据，P2 可以交接。PR #262 转为可审阅，代码尚未合并，也未发布正式 Agent Release。保留 P0/P1 前置分支和旧执行入口。当前工作停在 P2；P3～P9 不在本次完成范围，#248 总体目标保持未完成。
