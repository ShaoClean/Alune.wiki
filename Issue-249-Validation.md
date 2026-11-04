# Issue #249：P0 基线验证记录

- 日期：2026-11-04（北京时间）
- 状态：基线记录已建立；P0 逐控件/断言覆盖审核仍未完成，P1～P9 未实施。
- 总计划：[Issue-248](Issue-248)；[迁移台账](Issue-249)；[边界与阈值](Issue-249-Decisions)
- Issue：https://github.com/ShaoClean/Alune/issues/249
- PR：https://github.com/ShaoClean/Alune/pull/260
- 业务源码基线：`3c05f640fcc1a04c864e47bfc2880483ad48c984`，开始实施时远端 development 一致。
- 工具提交：`3272a81872b6f829d92086b0a203041eed3aacdc`；仅新增工具/开发说明，业务源码未变。
- 本机：macOS 15.5 (24F74) arm64；Node 22.23.3；Git 2.43.1。CI 使用仓库固定的 Node 22.22.0。

## 本机自动化结果

下列命令在仓库根运行（desktop smoke 在 apps/desktop）；Node 使用上述 22.23.3。测试均使用临时仓库/数据库和回环 SSH/provider fixture，没有访问私人服务器或真实服务商密钥。

| 命令 | 实际结果 | 证据摘录 |
| --- | --- | --- |
| `npm test -w web` | 321 通过，0 跳过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/web-excerpt.txt) |
| `npm test -w server -- --ci --runInBand` | 33 suite / 372 通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/server-unrestricted-excerpt.txt) |
| `npm run desktop:test:unit` | 45 通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/desktop-unit-unrestricted-excerpt.txt) |
| `npm run ui:check` | 类型/导出覆盖通过；26 测试通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/ui-excerpt.txt) |
| `npm test -w @alune/ssh-client` | 267 通过，9 跳过；共 276 测试 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/ssh-client-excerpt.txt) |
| `node --test apps/server/test/terminal.integration.cjs apps/server/test/proxy.integration.cjs apps/web/tests/{pull-requests,pull-request-creation,blame,history-filter,signing}.integration.cjs` | 11 通过，2 Windows 专属跳过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/integration-excerpt.txt) |
| `node --test packages/ssh-client/tests/submodules-lfs.test.cjs（PATH 加入任务临时 Git LFS）` | 11 通过，0 跳过，含实际本地/SSH LFS | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/submodules-lfs-excerpt.txt) |
| `npm run website:check` | 类型/构建通过；6 测试通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/website-excerpt.txt) |
| `npm run test:hooks` | 22 通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/hooks-excerpt.txt) |
| `npm run test:release-notes` | 10 通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/release-notes-excerpt.txt) |
| `npm run desktop:build` | 6 task 成功；5 缓存；Electron SQLite/PTY 暂存重建通过 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/desktop-build-unrestricted-excerpt.txt) |
| `node scripts/smoke.mjs` | 失败：L2 弹窗默认焦点断言；后续场景和 restore 阶段未完成 | [日志末尾摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/desktop-smoke-excerpt.txt) |

历史尝试保留：首次 server 在沙箱内因 listen EPERM 失败；放开隔离回环监听后 372 测试通过。首次 desktop unit 的原生 hdiutil fixture 失败，允许系统 fixture 操作后 45 测试通过。首次 desktop stage 出现 npm tar/缓存权限错误，允许依赖暂存/重建后构建通过。这些不是新架构的功能通过。

SSH/Git 首轮 9 跳过项：2 个 Windows 专属、ncat/connect/socat 不可用 3 个、真实 GPG 2 个、Git LFS 不可用 2 个。后用官方 Git LFS 3.8.1 独立程序临时补齐 LFS，子模块/LFS 文件全部 11 测试通过；不把其余 7 个未执行项改为通过。LFS 下载 ZIP 的 SHA-256 与官方 sha256sums.asc 中记录一致：`0ba10e897e0496412cd86eacaed4ed554c97ddc29bc5c709d28faa5eaaa2222c`，只校验散列，未额外验证发布者 GPG 签名；没有运行全局安装脚本或更改用户 Git 配置。

### 桌面冒烟失败

`apps/desktop/src/dialogs-smoke.cjs` 的 L2 安全取消焦点断言失败：期望 `.a-dlg-actions .ant-btn:not(.ant-btn-dangerous)`，实际为 `button.ant-modal-close`。本次没有修改断言、跳过测试或将失败归因成确定的产品缺陷。未完成重复性/根因核查前作为基线已知失败。

首次失败前，日志确认 AI API/OS-protected storage、390px provider 设置、仓库冷加载/重试、Diff 全屏及新文件操作、155 提交历史、反馈与窄屏场景通过。失败后的弹窗/其他后续场景及 restore 阶段不能据此标记通过。2026-11-04 独立重跑完整 write/restore 两阶段退出码 0；L2 Cancel 焦点、焦点陷阱、Esc/回焦、动效/390px、后续设置、本地提交、侧栏、外观及跨进程凭据/工作区恢复均通过。[重跑摘录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/desktop-smoke-recheck-excerpt.txt)。首次失败保留为偶发基线失败，尚无证据确定根因。

## Web 代表性冒烟

使用 ego-browser 技能与 `node apps/server/test/local-ui-fixture.cjs` 的隔离页面：仓库列表、工作区深链接、工作区/暂存区文件列表、未暂存 Diff、整文件切换、提交历史、搜索无匹配再清除恢复、提交生成设置未配置模型内联提示均观察到。

Amend 按钮在真实页面存在，结合 `ChangesView.tsx` 和 `AmendCommitDialog.tsx` 确认应保留完整 UI。此次 Web 没有执行提交、amend 或外部 PR/MR 写入；生产接口写入由上述隔离集成测试覆盖。

自动化操作中两次误用等待名称/过期 ref 已修正并重新观察页面；不是产品失败。此组只代表这些场景，不代表全部 826 个 JSX 回调逐一验收。

![Web 未暂存 Diff](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/web-diff.png)

![Web 提交历史](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/web-history.png)

## 性能基线

命令：`node scripts/agent-baseline.cjs 20`；PATH 含 Node 22.23.3 与临时 Git LFS 3.8.1。代码/工具 SHA 见上；[原始 20 样本 JSON](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/performance.json)。

每夹具 61 个提交，Diff 读取已修改的 tracked.txt，历史请求 50 条；多文件夹具 5,001 文件，大文件夹具含 64 MiB blob，LFS 夹具含真实 LFS filter/64 MiB 对象。PTY 测量输入到收到 64 KiB 输出及结束标记，包含 Node 输出命令的启动成本；连接保持本机回环。新进程不等于操作系统冷缓存。

20 次 fresh-process 和同进程 warm（额外一次预热排除）分别统计 nearest-rank p50/p95。单位 ms：

| 夹具 | 模式 | status p50/p95 | Diff p50/p95 | 历史 p50/p95 | 终端输出 p50/p95 |
| --- | --- | --- | --- | --- | --- |
| small | cold | 37.59 / 44.28 | 27.78 / 31.64 | 62.29 / 80.16 | 80.97 / 86.99 |
| small | warm | 20.09 / 25.43 | 24.89 / 28.60 | 52.35 / 65.56 | 78.05 / 83.92 |
| many-files | cold | 43.57 / 57.27 | 28.94 / 34.65 | 70.84 / 96.10 | 80.42 / 89.10 |
| many-files | warm | 26.26 / 32.17 | 25.88 / 37.90 | 54.70 / 73.07 | 79.26 / 92.55 |
| large-file | cold | 181.28 / 243.28 | 28.61 / 32.56 | 68.84 / 147.07 | 83.13 / 106.57 |
| large-file | warm | 164.89 / 176.58 | 24.67 / 27.41 | 51.24 / 66.63 | 79.50 / 95.63 |
| lfs | cold | 216.24 / 322.39 | 30.91 / 34.49 | 66.56 / 104.99 | 82.70 / 102.48 |
| lfs | warm | 199.29 / 265.42 | 26.32 / 42.96 | 60.97 / 104.30 | 80.49 / 93.29 |

| 夹具 | cold 最大采样 RSS MiB | warm 最大采样 RSS MiB | 最大观察进程数 | 退出后观察到的遗留进程 |
| --- | --- | --- | --- | --- |
| small | 154.97 | 177.75 | 6 | 0 |
| many-files | 153.70 | 175.11 | 7 | 0 |
| large-file | 165.39 | 199.47 | 6 | 0 |
| lfs | 153.09 | 163.66 | 8 | 0 |

RSS 是应用 worker 与观察到的子进程之和，25ms 采样且包含启动；100ms 退出后核对观察到的 PID。可能漏短命峰值/重新托管孤儿，不能据此证明绝无泄漏。未测 SSH/Windows/UI 渲染和操作系统冷缓存性能。阈值已确认：≥50ms 的 p50/p95 允许 20%，<50ms 允许增加 10ms；峰值内存 20%；结束后无遗留进程。必须同机同规模同方法对照，不预设提速。

## 原有 CI 与安装包

在开始实施时只读核实，`3c05f640` 的单元测试、仓库终端、Desktop release、commitlint 工作流结论为 success。详情见 [CI 快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/ci.json)。这些是历史原架构 CI，不是新 Agent 验收。

`v0.11.0` 已于北京时间 2026-11-04 11:48:05 公开，非 draft/预发布：[Release](https://github.com/ShaoClean/Alune/releases/tag/v0.11.0)。资产包括 Windows x64 EXE、macOS arm64/x64 DMG+ZIP、Linux x64 AppImage、更新元数据和 SHA256SUMS；[资产名称/大小/URL 快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/release.json)。本轮没有下载四平台安装包进行实际安装/升级，不得标记为完成。

## 放行状态与后续缺口

- 已建立：原始入口盘点、127 HTTP 静态/运行时精确比对、迁移去向初版、基线测试/跳过/失败、四组冷热性能、账户/代理/会话/迁移决策与确认阈值。
- 尚未完成：逐控件和逐入口到实际测试断言的人工覆盖审核；桌面首次偶发焦点失败的根因（独立重跑完整通过）；真实 GPG、额外代理程序和本次非 macOS 平台手动验证。
- P0 未勾选完成，不作为 P1 全面开工的放行证明。P1～P9 未实施，旧桌面/HTTP 路径仍为唯一默认执行者。
- 工具回退删除新增脚本和开发文档段落即可；不涉及业务数据迁移。Wiki 是独立历史，需单独回退。

## PR #260 CI 复核

2026-11-04 北京时间约 16:02 再次检查，PR #260 当前 27 个检查全部 success，包含 Windows/macOS/Linux 本地 Git/网络代理、三平台 PTY 与原生包，以及各 workspace 单元测试和 commitlint。[检查名称与 job 链接快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/pr-260-checks.json)。development 仍为 `3c05f640`，本次没有新合入功能需要补录。这里只证明现有架构与 P0 工具分支的 CI，不是新 Agent 四平台验收。

## P0 映射放行复核

补查完成 [74 个文件 / 888 个界面入口与桌面系统能力](Issue-249-UI)。与扩展 AST 清单逐 ID 比较，2,758 条全部有 module/phase/scenario 归属，UI 全部有 behavior/case ID；127 个 HTTP 路由保持与运行时精确一致，新增的推送菜单、部分差异菜单、终端键盘、离开保护均已在实际源码输出中确认。格式与 diff 检查通过，未修改业务代码，无需重跑先前全部产品测试来证明静态文档变更。

P0 五项验收现在都有对应证据，可交接 P1。这里的 100% 是所有已盘点现有入口有目标与可执行验收场景；缺少动态断言的条目已经列出补测要求，不把映射率称作测试覆盖率。新 Agent、四平台新包、全量 UI 迁移对照、真实升级/恢复均尚未完成，仍阻止 P8 默认切换/P9 退役。首次桌面偶发焦点失败和其他平台/工具限制继续保留。
