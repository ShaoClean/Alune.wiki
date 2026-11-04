# Issue #251：P2 存储、配置、凭据与网络基础

- 总计划：[Issue-248](Issue-248)；前置：[P1 验收](Issue-250)
- Issue：https://github.com/ShaoClean/Alune/issues/251
- 草稿 PR：https://github.com/ShaoClean/Alune/pull/262，base 为 P1 分支
- 状态：实施中，P2 未放行；没有导入真实用户配置或凭据，没有切换旧桌面默认入口。
- 日期：2026-11-04（北京时间）

## 当前实现

### Agent 状态与恢复基础

`e2bac98` 建立 Agent 自己的状态目录与版本化 SQLite；`754a55a` 补充真实 Git 恢复保护用例。

- 独立 SQLite 写事务作为进程写锁，另一个写者拒绝启动，进程崩溃由 OS 释放锁。
- 数据库按版本、结构、校验和与 agentId 验证；文档更新用修订 CAS，资源 ID 持久化。未知/未来 schema、损坏数据库和丢失身份均不以空数据替换。
- 数据保存在独立 generation 目录，原子发布 current.json。备份有 SHA-256；显式恢复先验证并复制到新目录，再切换指针，保留旧目录和损坏指针，不混用旧 WAL/SHM。
- CLI 新增 state-backup/state-restore，RPC 1.1 新增 storage.status/storage.backupDatabase，SDK 提供类型化结果校验。
- 这些备份当前明确为 database-only。它们尚不是旧应用与完整凭据恢复工具；imports 表仍为迁移基础；4cb459f 已接入 RPC 写入持久记录，详见下方增量。
- POSIX 权限检查、链接/硬链接拒绝、Windows DACL 适配和带取消/超时的权限子进程均有实现；Windows 的实际 CI 修复仍在验证。

### 版本兼容

初始化协商双方较低的 minor；1.0 会话不暴露 1.1 方法。新增领域错误在旧会话降为旧解析器认识的信封，保留 outcome。除线级测试外，本机使用 P1 已构建的 1.0 二进制实际验证了旧 Client → 新 Agent、新 Client → 旧 Agent：[结果](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/binary-compat.json)。

### 网络实现归属

`a8a6a7e` 将 proxy-transport 的唯一实现移入 Agent adapters/network，ssh-client 保留兼容导出。除契约 import 外与旧实现逐字一致；HTTP/HTTPS/SOCKS5、回环桥接、凭据仅在本机、取消与失败关闭语义不变。旧 server/desktop 暂存补齐 Agent/Client 依赖，但仍运行原业务入口。

### 日志与旧密钥文件适配

`4682189` 将日志存储/脱敏及旧 AES 文件实现移到 Agent，旧服务通过兼容导出使用同一实现。

- 新增 ciphertext/encryptedKey/encryptedCredentials/masterKey 及已知密文前缀脱敏，覆盖消息、来源、错误字段和重新读取的历史日志；不把旧磁盘记录未经校验直接回传。
- 日志上下文保持可序列化并防止特殊属性改变输出对象原型。
- 旧独立服务继续使用 ai-master-key；只读迁移入口不创建/替换来源密钥，也不修复来源文件权限。损坏、缺失或不安全的来源保持原样并报告不可用。
- 新 Agent 文件密钥使用不同文件名，创建必须显式决定。该旧适配器仍供兼容入口使用；5cb16e3 / 4cb459f 新增独立 Agent 后端与配置接入，平台验证边界见下方增量。

## 已执行验证

本机 macOS arm64 / Node 22.23.3：

| 场景 | 结果 |
| --- | --- |
| 初批 Agent 完整测试 | 31 通过，0 跳过；包含 9 个存储/恢复用例 |
| protocol / client | 8 / 9 通过 |
| 实际 P1/P2 双向协议组合 | 协商 1.0，核心查询通过，新增能力不误暴露 |
| 真实进程强杀 | 写锁释放，已提交文档保留，底层未完成记录转 unknown |
| 状态备份/恢复 + 真实 Git | 新提交 HEAD、index、已暂存/未暂存/未跟踪内容均保持；旧 generation 保留 |
| 代理 HTTP/HTTPS/SOCKS5/SSH/Git | 21 通过，3 个缺少可选代理程序的场景跳过 |
| 旧日志/旧 AES 用例 | 15 通过 |
| 新日志/只读旧密钥适配用例 | 5 通过 |
| Web | 321 通过 |
| desktop:build | 10 个任务通过，暂存原生模块重建成功 |

[Agent](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-agent-tests.txt) · [状态](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-state-tests.txt) · [代理](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-proxy-tests.txt) · [旧基础](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-legacy-foundation-tests.txt) · [新适配](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-adapter-tests.txt)

### 保留的失败与待确认项

1. Windows 初次 ACL 辅助程序没有可用的 Get-Acl 自动加载环境。改用系统 Windows PowerShell 与 .NET ACL API；之后 read-path 阶段失败，已将 JSON 路径明确转换为 string[] 并保留安全的内部异常类型诊断。没有放宽当前用户/SYSTEM DACL 或跳过 Windows 检查。
2. 本机完整桌面冒烟在设置焦点断言处失败，document.hasFocus 为 false；补齐原生窗口激活前置条件后，本机仍不能取得窗口焦点。原断言保留。
3. 新增四平台隔离桌面 write/restore CI；在 a8a6a7e 对应运行中 Linux、Windows、macOS arm64 通过，macOS Intel 在弹窗脚本处失败，已补充具体脚本/焦点诊断继续定位。
4. 不将上述失败或跳过记为通过。四平台最新状态须以 PR 当前检查与后续记录为准。

## P2 尚未完成

- 命名令牌与主机档案迁入 Agent 模块并接入配置 RPC；AI/代理配置已接入，旧 SSH 表中的密码和口令仍须完整迁移保护。
- 受限本机通道中的 Electron safeStorage 解密导入、macOS Keychain / Windows 平台保护 / Linux 无桌面适配，以及密钥损坏/取消清理的真实平台证据。
- 旧 SQLite/JSON/工作区引用的脱敏夹具导入、验证/备份/重复执行、跨步骤故障恢复；完整身份/凭据恢复与当前 database-only 基础不同。
- 补齐业务缓存版本和 Agent 日志查询/事件接入；持久 RPC 元数据记录与跨重启拒绝重复请求已实现，不保存操作结果正文，也不自动重放。
- 新 Agent 上的代理设置、重连快照、更新器适配与原有覆盖范围的逐项对照。
- 四平台全部放行与文档/台账交接，之后才进入 P3。P2 当前不能关闭。

## 迁移约束

保持 P0 单执行者、未知结果不自动重放、本机账户与远端 Git 回环代理规则。正式旧数据导入和 UI 默认切换仍由 P8 控制。恢复应用状态不撤销 Git，不覆盖未提交内容。损坏来源及历史失败保留，凭据不进入公开记录。


## 2026-11-05 增量：系统密钥、配置 RPC 与写操作记录

代码：`5cb16e3`（OS 密钥与保护存储）、`4cb459f168a5eb7c990adc261cdf3a853ecd2f17`（配置 RPC / 任务记录）、`5ae69d5`（独立包原生密钥验收）。仍为草稿 PR #262，未切换原入口。

- macOS 使用 Security.framework N-API 模块，在拥有生命周期的 Node 子进程中调用 Keychain；默认不弹出系统交互，超时/取消关闭子进程。Windows 使用系统 PowerShell 调用 CurrentUser DPAPI，密钥经私有 stdin/stdout 传输，不放进参数或环境变量。Linux 无桌面使用当前用户私有文件密钥。后端固定后不自动降级。
- SQLite 保存 pending/ready 描述、Agent/Key ID 和 SHA-256 指纹。创建意图先于密钥，ready 之后不重新生成丢失或损坏的密钥；未完成初始化只能在没有历史凭据时继续。AES-GCM 加密绑定 Agent/Key ID。文件目录同步后才发布 ready，关闭时清零内存密钥。原文件或描述损坏时保留原样。
- `settings.ai.get/saveProvider/saveModels/saveCommit`、`settings.proxy.get/save` 和显式 `settings.credentials.prepare` 已注册为 minor 1 方法；SDK 有结果白名单和形状校验。读取配置不创建 OS 密钥，首次保存凭据可初始化；密钥不可用时仍可读配置并明确不可用。读取/事件不返回明文或密文，不暴露内部 key/snapshot 方法。
- 配置模块通过文档端口和 CAS 存储，同一 Agent 串行处理配置写入，旧修订冲突后需重新读取；旧服务复用同一核心并保留 Nest 错误语义。
- Agent mutation 在执行前写入持久任务元数据，完成后记录最终状态；重启时未完成记录转 unknown。同一 requestId 在新会话仍拒绝再次执行。`tasks.get` 可返回 `scope: agent` 的历史记录，minor 0 会话维持 session 范围。日志不保存参数、凭据或结果正文，因此 completed 后仍通过业务读取核对当前状态。当前按 requestId 主键查询；按 taskId 的历史查询尚为扫描，后续性能验收必须计入。

### 本机与独立包证据

macOS arm64，源码测试 Node 22.23.3；独立包内官方 Node 22.22.0。

| 场景 | 结果 |
| --- | --- |
| Agent 完整测试 | 52 通过，1 个 Windows DPAPI 专用用例跳过 |
| protocol / agent-client | 9 / 9 通过 |
| 旧 AI / 代理配置 | 25 通过；跨上下文 structuredClone 校验问题已修正 |
| 最后目录 fsync / 任务返回白名单定向复核 | 8 通过 |
| 真实临时 macOS Keychain | 创建/重读、锁定拒绝、解锁恢复通过；未使用用户真实凭据 |
| 进程中断与错误重放 | 已写入副作用后进程退出；重启查询 unknown，相同 requestId 不重复写入 |
| 独立包 4cb459f | 889 个文件校验通过；真实 SQLite/PTY、临时 Keychain、配置/任务重启、EOF 退出通过；Electron 不可解析 |
| 浏览器边界 | Client 打包未引入 Node/native，11 个 workspace 依赖无环 |

[Agent 完整](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-settings-journal-agent-tests.txt) · [协议/SDK](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-settings-journal-protocol-client.txt) · [旧配置](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-settings-legacy-tests.txt) · [定向复核](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-journal-final-check.txt) · [独立包](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-251/p2-packaged-native-4cb459f.json)

### 平台状态与剩余工作

- 已复核 [桌面回归 41850246825](https://github.com/ShaoClean/Alune/actions/runs/41850246825)：在历史头 `4682189` 上 Windows、Linux、macOS arm64 / Intel 均通过。这不能代替新系统密钥代码的四平台验收。
- 历史独立 Agent Windows 任务因临时目录清理早于第二个进程退出，出现 SQLite 文件 EBUSY 并超时。`e69337f` 已修正先等待全部拥有的进程退出再删除目录，本机进程用例通过；原失败保留。
- 最新已观察 [Agent 41865623625](https://github.com/ShaoClean/Alune/actions/runs/41865623625)（4cb459f）仍 queued；Windows DPAPI 与新 ACL/退出行为尚无最终放行结果。排队不视为通过。
- 新秘密存储不等于 safeStorage 导入已完成。受限本机迁移、命名令牌/SSH 密码、旧数据库与 JSON/布局导入、完整身份/密钥恢复、日志 RPC、更新器网络适配和所有性能/原生门禁仍未完成；当前备份仍 database-only。P2 保持开放。
