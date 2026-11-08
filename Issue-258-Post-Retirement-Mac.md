# 删旧后 Mac 干净构建与回归（2026-11-08）

[Issue #258](https://github.com/ShaoClean/Alune/issues/258) · [P8 #257](https://github.com/ShaoClean/Alune/issues/257) · [总计划 #248](https://github.com/ShaoClean/Alune/issues/248) · [PR #269](https://github.com/ShaoClean/Alune/pull/269) · [P9 主记录](Issue-258)

> **后续验收范围再次确认**：仅要求用户当前本地 macOS arm64 通过。GitHub Actions 不可正常运行，不再等待其恢复，也不要求 CI 成功记录；Windows x64、Linux x64、macOS x64 不在本次验收范围内，不补测、不阻塞、不冒充通过。下文“延期”及历史四平台要求不再作为本次放行条件。剩余 Mac 功能、安装升级、凭据迁移恢复、更新回退和性能证据仍需在本地隔离环境完成，不能因范围调整自动判通过；hosted-only 脚本不得伪造标志绕过日常账户保护。

## 结论与来源

**默认入口切换和旧实现退役已在源码完成；删旧后的干净 Mac 构建及现有完整原生回归通过，但整体验收仍未放行。PR 保持草稿，三个阶段 Issue 保持开放，未合并、未发布。**

源码：[c81cbdf84cfebf49b33e60deefe2236c265712e1](https://github.com/ShaoClean/Alune/commit/c81cbdf84cfebf49b33e60deefe2236c265712e1)，父提交 `8d34417`。本提交冻结的是既有 P8/P9 工作树中尚未推送的删旧、默认切换、回归修复与测试迁移；验证后正常快进推送到 PR。未覆盖或清理原工作树、索引、日常应用、数据或既有备份。不能把此前文档中的“尚未删旧”当作本次现状；历史证据保留原日期和边界。

环境：macOS 15.5（24F74）arm64，构建 Node 22.23.3 / npm 10.9.9 / Git 2.43.1，安装包内 Node 22.22.0 / Electron 44.2.0。Windows x64、Linux x64、macOS x64 按既定策略延期，不算通过。

## 干净构建与交付物

1. 使用临时 Git 索引冻结实际源码（包括待提交新文件和删除），不复制 `.env`、私有归档、旧 dist、node_modules 或 Turbo 缓存。
2. 第一个全新检出用于 UI 回调审计；`npm ci`、`ALUNE_UI_AUDIT=1 TURBO_FORCE=true npm run desktop:build`、DMG/ZIP 构建通过，审计包真实安装后完成 write/restore。
3. 交付边界检查正确拒绝审计插桩资产。该包只作为审计证据，不作为交付物；[原失败保留](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/default-package-boundary.log)。
4. 第二个全新检出重新 `npm ci`，取消 `ALUNE_UI_AUDIT`，执行 `TURBO_FORCE=true npm run desktop:build`。**7 个任务实际执行，0 个缓存命中**。`check-candidate.mjs --default` 通过后，以 `electron-builder --projectDir dist/app --config ../../electron-builder.cjs --publish never` 生成最终 DMG/ZIP。
5. 最终 DMG 经 `hdiutil verify`，只读挂载并以 `ditto` 安装到隔离目录；从该安装副本再次完整运行原生 write/restore。不是仅启动 unpacked 构建目录。

| 文件 | SHA-256 |
| --- | --- |
| 最终无插桩 `Alune-0.11.0-mac-arm64.dmg` | `7ea5de57d3d1f86d315a4bc622db9f3a686b8ae171eba65301245dde04a3b1c8` |
| 最终无插桩 `Alune-0.11.0-mac-arm64.zip` | `70d8c482e8a52f1b226f0fcfbd14101d16af02c7a6ce317b347ad1f90f639141` |
| 公开旧版 v0.11.0 DMG（本轮重新下载并核对 Release SHA256SUMS） | `c12e18d92c1b901645f274ef7e73dd052249a0f1f64f26faf5f59cf98761a554` |

新旧包均为 **0.11.0**，必须用摘要区分；这不是版本递增升级或新的 Release。未签名、未公证，仅本机候选验收交付，未覆盖 `/Applications`。大型安装器只在本地交付目录保留，本轮没有上传或创建 Release。

## 实际执行结果

| 检查 | 结果及边界 |
| --- | --- |
| Agent 完整测试（含迁入 Git/SSH 测试） | **386 通过、0 失败、12 跳过**；398 个测试，不把跳过算通过。 |
| Web / 桌面 | **355/355、64/64**；桌面含真实 hdiutil 的合成原生应用安装器测试。 |
| Domain / Protocol / SDK / 验收工具 | **1/1、13/13、11/11、22/22**；包含退役守卫及证据防伪测试。 |
| 默认 Web 开发集成 | `agent-dev.integration.mjs` **1/1**；真实 Vite/WS/Agent。 |
| 组件 / 官网 | `ui:check` 通过（26 个测试、155 导出、53 文档、34 TSX 示例）；`website:check` 类型检查、构建和 6 个测试通过。 |
| 审计包原生回放 | **184 工作区场景、write/restore 完整通过，focus=null**；203 条阶段/场景回执，关联原始 P0 的 646 个 ID。关联不等于每项完整功能验收。 |
| 最终交付包原生回放 | 无插桩包从最终 DMG 安装后，**184 工作区场景、write/restore 再次完整通过**。覆盖真实 Git/SSH/PTY、隔离协作服务、目录授权、文件错误恢复、主题/布局/焦点/窗口、旧源哈希与重启恢复；更新 UI 使用 smoke adapter，不是线上更新。 |
| 安装后的独立包 | **1,817 文件**符合最终 manifest；`sourceSha=c81cbdf…`、`dirty=false`。包内 Node/SQLite/PTY、真实暂存/提交、任务回执跨重启、临时 Keychain 和加密 CLI 恢复通过；清空外部 Node/Electron 路径仍可运行。 |
| 隔离 SSH | 两个真实打包 Agent、随包 Node/SDK、SSH pin、安装/升级校验、Worktree 保护、代理 fetch、子模块、PTY ACK、取消、断线 unknown 不重放、显式重连与回执通过。对端为本机隔离 SSH，不是任意生产服务器。 |
| 协议 | 安装包实际 stdio 协商 1.0–1.7、未来 minor 降级、不兼容 major 拒绝及后续方法隐藏检查通过。 |
| 实际 asar/运行边界 | 最终 asar 950 个目录/文件条目中无旧 server/shared/ssh-client、Nest 或 Electron 宿主 SQLite/PTY，Web 无验收插桩。只读旧数据导入/解密桥保留，不是旧执行器回退。 |

### 真实 DMG 替换与失败恢复

另以本轮新 DMG 和重新下载校验的公开旧 DMG 执行生产 `createMacInstaller` API。全部应用副本、缓存、测试 profile 在隔离目录中：

- 错误版本拒绝，旧包字节、权限和符号链接不变。
- 父进程未退出时超时取消，不替换旧包。
- 实际替换为新包后注入 launcher 失败，恢复旧包全部 **523 个文件/链接/权限**，错误仅消费一次；没有正常启动旧包访问日常数据。
- 实际新 DMG 经生产 helper 安装成功；受控 launcher 启动精确的新可执行文件，以一次性 smoke profile 完成更新 UI 断言，安装结果全部 **2,089 个文件/链接/权限**与最终已验收应用一致。

[真实 DMG 回执](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/real-dmg-drill.json) · [可复验驱动](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/mac-real-dmg.mjs)。这是实际包的替换/故障恢复，不冒充 `/usr/bin/open` 正常重启、版本递增、线上下载或旧版系统凭据迁移。

### 跳过与非确定性

12 个 Agent 跳过项包含 Windows 特定行为、当前 Mac 不适用的 headless 保护、缺少 GPG、Git LFS、ncat/connect/socat，以及未提供冻结 pre-P3 对照。**真实 GPG/LFS 与这些代理工具场景本轮未通过，不能用其它 Git/子模块测试替代。**

两个全新检出的 Agent manifest 均为相同源码且 `dirty=false`，但文件哈希表有 26 个原生二进制/对象/构建元数据不同；[差异清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/audit-production-package-comparison.json)。不声称字节可复现，不用历史性能样本冒充当前包的性能门槛。最终包已单独重跑独立包、协议与 SSH 验证。

## 放行状态：仍阻塞

对原始完整 P0 台账实际执行 `check-release-evidence.mjs`，策略 `mac-arm64-local-2026-11-08`，阶段 `after-retirement`，退出码 **1**：

- 原始 **2,758 个 ID**，本轮 UI 关联 **646**，**2,112** 个未被此输入关联。不是项目完成率；未删台账或自动把源码映射当断言。
- 工程通过回执：protocol-compat、local-remote-parity、reconnect-and-tasks、darwin-arm64 clean-checkout、packaged-agent。
- **完整 installed-upgrade-rollback、migration-and-recovery、当前 performance、darwin-arm64 native-update 未齐**。已通过的隔离夹具迁移/加密恢复和 helper 回退不替代完整放行。
- 旧版真实系统保护凭据导入及正常旧应用回退需要一次性隔离账户；现有 hosted-only 脚本明确拒绝日常账户。本轮没有设置伪造 CI 标志绕过保护，没有触碰日常 Keychain 凭据。普通 smoke 仍可能查询系统存储是否可用，不宣称零 Keychain API 调用。
- 线上更新的实际下载、版本提升、正常重启和恢复未执行；不把 smoke 更新状态机当真实更新。GitHub Actions 按已确认范围不是本轮前置要求，但这不消除测试环境隔离要求。
- 本轮没有完整性能重新取样，也未对旧性能记录改 SHA。

下一步应补齐逐 ID 功能审查与缺失工具场景，在一次性 Mac 账户完成实际旧版凭据升级/高版本更新/回退，并验证当前性能门槛，再重新生成整体放行回执。此前保持 **PR Draft、Issue Open、未发布**。

## 证据索引

- [结果摘要](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/result.json)
- [完整附件哈希索引](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/archive.json)
- [无插桩构建日志](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/production-build.log)
- [最终安装包完整原生日志](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/production-native-full.log)
- [真实包独立运行](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/production-packaged.log) · [隔离 SSH](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/production-ssh-isolated.log)
- [实际包边界](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/production-boundary.json)
- [放行缺口](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/gate-missing.json) · [本轮放行输入](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/post-retirement-c81cbdf/ui-receipts/after-retirement.json)

公开日志仅将本机 home/session 路径替换为占位符；公开回执哈希按公开文件重新计算并重新校验。原始日志与最终包保留本地。没有上传用户数据库、密钥、真实凭据或备份。

### 发布通道核对

推送后重新 fetch，已核实远端 Wiki Git 修订 `8b4d64adb6fe1ade3fc4741055be1ea9d1badda0` 中的证据与本地一致。但本轮随后匿名 HTTP 请求本页和 raw `result.json` 均返回 404；原因未确定，不能宣称公开网页/附件已可访问。PR 已记录该限制，本地交付保留完整报告、安装器与 93 份已校验原始证据。
