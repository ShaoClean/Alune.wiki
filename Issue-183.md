# Issue #183：Diff 按块与按行暂存、取消暂存和放弃

- 类型：功能
- 状态：已实现并完成本机验收，PR 待审阅、未合并、未发布
- Issue：https://github.com/ShaoClean/Alune/issues/183
- PR：https://github.com/ShaoClean/Alune/pull/201
- 最近更新：2026-10-06（北京时间）
- 代码基线：`development` / `ce9e813ad76147b53c7e85b77964bc053bc0f0c9`
- 实现提交：[`df9f1317a055e84e8fddc82eb077eb91ad8c7a0f`](https://github.com/ShaoClean/Alune/commit/df9f1317a055e84e8fddc82eb077eb91ad8c7a0f)

## 背景与范围

原先暂存、取消暂存和放弃以整个文件为单位，无法在应用内拆分同一文件中的不同改动。现在未暂存 Diff 的每个块提供暂存／放弃，已暂存 Diff 提供取消暂存；可勾选若干新增或删除行执行同样操作。本地、关联 Worktree 和 SSH 共用实现，历史 Diff 保持只读。

普通 UTF-8 文本限 2 MiB，Diff 限 10,000 行。二进制／图片、未跟踪文件、符号链接、子模块、自定义内容过滤器、ident 或工作区编码转换不支持部分操作，继续使用原预览与整文件操作。重命名文件按当前路径处理文本；路径和权限变更仍通过整文件操作完成。

## 交互

- 统一、分栏、全屏共用控件。`Shift` 点击连选，`空格`切换，`↑` / `↓` 移动焦点，`Shift+空格` 连选。切换视图保留选择，快照变化时清空。
- 替换由删除行与新增行组成，只选一侧仅处理该侧；两侧都选择才会处理完整替换。
- 放弃前展示文件与范围，默认聚焦取消；`Esc` 取消确认并保留全屏。操作过程中禁用重复操作。
- 完成后刷新 Diff 与状态，同一路径允许同时出现在未暂存与已暂存列表；同一比较保留滚动位置。
- 失败沿用统一通知，通知与 Diff 都提供刷新入口。旧快照、无效范围、未确认的放弃均不能写入。
- 本次视觉验证同时修复三位数行号折行、窄屏块按钮移出可视区，以及全屏切换到窄窗口后被父面板隐藏的问题。

## 接口与实现

`GET /api/repositories/:id/diff?file=...&staged=...&editable=true` 返回 `{ diff, revision?, unavailableReason? }`；无 editable 参数的原文本 Diff 接口保持兼容。`POST /api/repositories/:id/partial-diff` 接收文件、操作、快照版本与 `{ hunks: [...] }` 或 `{ lines: [...] }`，放弃还需 `confirmed: true`。

服务端解析自己生成的规范 Diff，并重新读取 HEAD、文件索引项、工作区内容和属性。客户端只提供范围编号，不提供任意补丁。快照 SHA-256 绑定仓库、路径、比较方向及内容；预览前后重复读取确保一致，应用前核验版本，Git 可应用性检查后再次核验状态。

选择后的目标文本由基准文件与原始 Diff 重建。为正确保留上下文、混合行尾、BOM 和无末尾换行，服务端将结果编成包含完整基准文本的单文件补丁；暂存和取消暂存用 `git apply --cached`，放弃用工作区 `git apply`。补丁通过标准输入传递，本地与 SSH 不把内容拼入 shell 命令。取消暂存重建反向目标文本，不依赖客户端翻转补丁。

同仓库写操作沿用现有互斥与取消机制；部分暂存／取消暂存与原整文件操作一样允许用于管理中的变基。应用失败会显示 Git 原因。快照校验是乐观并发检查，未对编辑器或其他外部 Git 程序建立跨进程事务；断线或外部程序持续写入时需刷新核对状态。

## 验收标准

- [x] 单块暂存、取消暂存和放弃，工作区与两侧 Git Diff 结果正确。
- [x] 逐行选择覆盖新增、删除、替换、无末尾换行和 CRLF。
- [x] 外部修改、索引更新和应用检查期间的修改会使旧快照失效，不写入错误内容。
- [x] 统一、分栏、全屏中的操作与键盘选择一致；390px 窄屏控件可用。
- [x] 放弃需确认，默认取消，失败显示原因并可刷新。
- [x] 本地、关联 Worktree 和实际 SSH 协议验证通过，含中文路径及 15,000 行文本的小范围改动。

## 验证记录

日期：2026-10-06；macOS arm64，Node.js 25.5.0。全部文件、SQLite 和 SSH 服务使用本机临时 fixture；没有访问用户仓库或真实远端凭据。

| 检查 | 命令或场景 | 结果 |
| --- | --- | --- |
| 前端全量 | `npm test -w web` | 259 项通过；最终相关 4 项再次通过 |
| Git 执行层全量 | `npm test -w @alune/ssh-client` | 213 项通过、2 项既有跳过；最终另补过滤器／ident 1 项通过 |
| API 与本地集成 | `npm run test -w server -- --runInBand partial-diff.spec.ts git.controller.spec.ts git.service.spec.ts` 和 `local-git.spec.ts` | 合计 34 项通过；最终相关 6 项再次通过 |
| 部分操作回归 | `node --test packages/ssh-client/tests/partial-changes.test.cjs` | 本地／Worktree／SSH 等 10 项通过；之后新增过滤器测试单独通过 |
| 构建 | `npm run desktop:build` | 6 个任务通过，包括 shared、ssh-client、server、web、UI 和 desktop；保留原 Vite 大包提示 |
| 规范 | `git diff --check`、相关文件 Prettier、commitlint | 通过 |
| 真实界面 + Git | 生产 HTTP 和浏览器操作后读取 `git diff`、`git diff --cached` 和实际文件 | 逐行暂存、块取消暂存、全屏分栏放弃符合预期，同文件两侧列表同步 |
| 安全反馈 | 编辑文件后使用旧选择 | 拒绝操作，工作区和索引逐字未变；通知中可直接刷新 |
| 键盘及确认 | 空格、Shift+空格、Esc | 行范围正确；默认取消；取消确认不退出全屏 |
| 滚动与响应式 | 同比较操作前后、390px 全屏 | scrollTop 100 → 100；页面无横向溢出，块按钮位于可视区 |

未执行 Windows/Linux 原生现场验收、远端真实主机现场测试、安装包发布。SSH 验证使用真实本机 SSH/SFTP 服务及生产客户端，不代表不同远端系统配置的完整覆盖。

## 截图

生产前端与后端、隔离真实 Git 仓库。截图对应上述实现提交，仅包含测试数据。

### 统一视图与部分暂存后的两侧列表

![统一视图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/unified.png)

### 分栏与全屏

![全屏分栏](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/fullscreen.png)

### 外部修改后的拒绝与刷新

![旧快照拒绝](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/stale.png)

### 窄屏

![390px 全屏](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/narrow.png)

## 复验与回退

构建后运行 `node apps/web/tests/partial-diff-fixture.cjs`，打开输出的 URL。独立本机控制接口可 POST `{ "reset": true }` 恢复测试状态、`{ "edit": true }` 模拟外部修改，并返回工作区／索引内容和两侧 Diff。退出进程清理临时数据。

无数据库迁移，回退实现提交恢复整文件操作；回退代码不会撤回已经执行的 Git 改动，Wiki 需单独回退。使用说明见主仓库 `docs/workspace.md`，源码与自动测试随上述提交维护。

## CI 补充记录（2026-10-06）

实现提交 `df9f1317a055e84e8fddc82eb077eb91ad8c7a0f` 的 PR／分支检查共 27 项全部成功，包括 server、web、UI、desktop、ssh-client 单元测试，macOS／Ubuntu／Windows 本地 Git 与网络代理，以及三平台 PTY 和原生包检查。结果见 [CI](https://github.com/ShaoClean/Alune/actions/runs/37448555184) 与 [PTY／原生包](https://github.com/ShaoClean/Alune/actions/runs/37448555254)。CI 通过不替代前文尚未执行的跨平台人工现场及真实远端主机验收。


## 2026-11-02：整文件差异与工具栏图标（PR #241）

- 关联 PR：[支持整文件差异切换并优化工具栏图标](https://github.com/ShaoClean/Alune/pull/241)，目标分支 `development`，待审阅。
- 本次需求来自用户直接提出的差异查看改进，作为现有 Diff 能力的扩展记录于此；不关闭原 Issue。
- 实现提交：[`60c18b837c4c361d6a1ef0283d75d730b9885fb6`](https://github.com/ShaoClean/Alune/commit/60c18b837c4c361d6a1ef0283d75d730b9885fb6)。改动前界面基线：`63e52c8f81962b68ed36b7bfae33ba39ca22c209`。

### 行为与实现

默认仅显示改动及附近上下文；点击“在整个文件中查看差异”后，显示文件首尾和中间未改动的内容，再次点击恢复仅查看改动。新开关与“开启按行操作”相邻，均使用图标并在悬停时显示提示；统一、分栏及全屏视图均支持。工作区、暂存区与提交历史共用该能力，刷新保留当前范围，工作区与历史分别保存状态。

可选 `fullFile` 参数贯穿普通 Diff、可操作快照及部分改动请求。切换范围时旧快照失效，重新生成对应范围的 Git Diff；应用时服务端重新读取相同范围并验证快照。整文件上下文会合并 Git 改动块，按块操作作用于当前显示的块；按行操作仍只应用所选行。仍保留现有大小与行数限制，整文件超限时可切回仅查看改动。没有持久化数据迁移。

### 本次验证

环境：macOS、本机临时 Git 仓库、关联 Worktree、本机 SSH/SFTP 服务及 ego-browser。测试数据与应用数据目录均为临时目录。

| 检查 | 命令或场景 | 结果 |
| --- | --- | --- |
| 构建 | `npm run build -w @alune/shared`、`npm run build -w @alune/ssh-client`、`npm run build -w web`、`npm run build -w server` | 通过 |
| 前端 | 在 `apps/web` 使用 Node 22 执行 `node --import ./tests/resolve-ts.mjs --test tests/diff-loading.test.mjs tests/diff-preview.test.mjs tests/partial-diff.test.mjs tests/diff-change-navigation.test.mjs` | 43 项通过 |
| Git | `node --test packages/ssh-client/tests/diff.test.cjs packages/ssh-client/tests/partial-changes.test.cjs` | 24 项通过，含本地、Worktree、SSH |
| API | `npm test -w server -- --runInBand repository.controller.spec.ts` | 10 项通过 |
| 浏览器 | 相邻图标、两个悬停提示、整文件首尾及中间上下文、分栏/全屏切换、返回仅查看改动 | 通过 |
| 浏览器与真实 Git | 选中第 3 行的删除与新增，暂存后读取索引与工作区；第 70、125 行保持未暂存 | 通过 |
| 并发与刷新 | 切换范围取消旧请求；刷新保留范围并重新准备快照；历史与工作区状态隔离 | 自动测试通过 |
| 规范 | `git diff --check`、提交 hook、推送 hook | 通过 |

首次前端测试在 Node 26 下遇到既有测试加载器递归解析错误，改用已安装的 Node 22 后通过。首次 SSH 测试受执行沙箱禁止监听端口影响，允许临时回环服务后重跑通过。构建保留已有 CSS highlight 与大包提示。Windows/Linux 原生 UI、独立远端主机以及桌面安装包未在本次现场验收；CI 以 PR 最新检查为准。

### 前后截图

改动前：文字“开启按行操作”，没有整文件开关。使用基线提交构建的前端与临时 fixture 采集。

![Alune 改动前差异工具栏](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/pr241-before.png)

改动后：相邻图标按钮及“开启按行操作”悬停提示，当前为默认仅改动视图。

![Alune 差异工具栏图标及提示](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/pr241-icons.png)

改动后：整文件分栏全屏视图；截图采集于第 3 行已暂存后，因此第 3 行两侧相同，第 70、125 行仍为待处理改动。“仅查看改动”提示表示再次点击可恢复默认范围。

![Alune 整文件分栏全屏视图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-183/pr241-full-file-split.png)

回退可撤销上述代码提交；Wiki 记录与附件属于独立仓库，需要单独回退，不会自动随代码 PR 撤回。
