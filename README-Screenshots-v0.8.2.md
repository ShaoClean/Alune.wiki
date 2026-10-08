# README 与官网界面截图：v0.8.2

按 [v0.8.2](https://github.com/ShaoClean/Alune/releases/tag/v0.8.2) 更新 README、官网文案与截图。应用代码基线为 [`63d3759`](https://github.com/ShaoClean/Alune/commit/63d3759965bf5e6245ef75ba4e19ae0d3fc1420e)，根版本设为 0.8.2。发布前复测在 [`37616ae`](https://github.com/ShaoClean/Alune/commit/37616ae) 修复共享弹窗重新打开时的默认焦点重试与入场结束后的焦点校正；截图布局和 Git 操作未改变。

## 环境与边界

- 2026-10-08（Asia/Shanghai），macOS arm64，Ego Lite，1440 × 900 CSS px，像素比例 1。
- 按根 package-lock.json 执行 npm ci，再强制重建桌面依赖图。截图来自当前生产构建的网页界面，未替换 DOM、文案或 CSS。
- 本地 Git 仓库、历史、Worktree、数据库及 SSH 服务均为临时演示环境，不连接私人服务器。demo-host 仅为演示主机名。
- 终端使用启用 Bearer 认证的隔离服务；回环网关以随机 Cookie 保护 HTTP 与 WebSocket。截图中的 git status --short 在演示仓库真实执行。
- PR/MR 中心和详情采用仓库的 pull-requests-fixture.cjs，Nest、SQLite、SSH、Git 使用真实实现，仅托管平台 HTTP 响应为测试数据。三个示例来源分别关联演示令牌；未向真实平台发送评论或合并请求。
- 本轮截图不包含桌面原生窗口边框、系统文件选择器或安装更新流程，各平台安装包以 Release 工作流验收为准。

## 素材

原址：`https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/readme-v0.8.2/<文件名>.png`。

| 文件 | 内容 | 使用位置 |
| --- | --- | --- |
| workspace-light.png / workspace-dark.png | 当前 Diff、按块按行暂存、签名入口、PR/MR 中心导航 | README、官网 |
| files.png | 文件树与代码预览、逐行追溯入口 | README、官网 |
| history.png | 提交图、筛选、签名状态及提交 Diff | README、官网 |
| repositories.png | 本机和 SSH 仓库列表 | README、官网 |
| terminal.png | 演示仓库实际 Git 命令输出 | README、官网 |
| pull-request-center.png | 跨仓库请求聚合、账号和状态筛选 | README、官网 |
| pull-requests.png | 在中心内阅读请求详情与评论 | README、官网 |
| overview.png | 仓库总览与采集的统计 | README |
| code-appearance.png | 主题、字体、字号与预览 | README |
| network-proxy.png | 网络代理配置与生效范围 | README |

官网保存实际使用的八张 PNG，由 Astro 输出响应式 WebP；分享图使用新版浅色截图重新生成。

## 复现

```sh
npm ci
npm run desktop:build -- --force
TMPDIR=/tmp node /path/to/wiki/assets/readme-v0.8.2/readme-fixture.cjs "$PWD"
node /path/to/wiki/assets/readme-v0.8.2/browser-gateway.cjs /path/from/output/fixture-state.json
```

使用网关生成的临时会话链接打开浏览器，依次打开 alune、design-system、api-service。选择 Workspace.tsx 的未暂存差异，在设置中切换浅深主题，填写演示提交草稿但不提交。终端新建后执行 `git status --short`。文件视图展开 src/components，历史选择代理合并提交，仓库总览点击“采集统计”。网关会话 URL 和 fixture-state.json 含临时凭据，不上传；退出时关闭服务并清理演示仓库。

PR/MR 截图运行 `node apps/web/tests/pull-requests-fixture.cjs`，参照同目录 pull-request-center.integration.cjs 为 origin、gitlab、upstream 关联演示令牌。进入 /pull-requests，展示全部请求并打开 GitHub #98 详情。不在真实仓库中执行写操作。

上一基线：[v0.7.0](README-Screenshots-v0.7.0)。当前使用说明见 [README](https://github.com/ShaoClean/Alune#readme) 与[官网](https://shaoclean.github.io/Alune/)。

## 文档和官网验证

- 根版本及锁文件两处版本均为 0.8.2，发布 tag 校验通过。
- hooks 22 项、发布说明 10 项、前端 280 项、共享 UI 20 项测试通过。
- UI 类型与文档覆盖检查通过：131 个导出、46 篇文档、31 个真实 TSX 示例。
- 官网类型检查、静态构建及 5 项产物测试通过。
- 最终桌面 45 项单元测试通过；完整桌面冒烟及进程重启恢复通过，包含 L2 取消焦点、焦点循环、Enter 禁用、Escape 与 390px 弹窗。
- 发布提交为 [`d5983e0`](https://github.com/ShaoClean/Alune/commit/d5983e0)，包含焦点修复 `37616ae`。
- 浏览器核对 1440px 与 390px 布局均无横向溢出，深浅主题、移动导航与 Escape、终端截图页签均可用。
- 原始产品截图共 11 张，校验值见 assets/readme-v0.8.2/SHA256SUMS。

正式发布与四平台安装包的最终结果以 [v0.8.2 Release](https://github.com/ShaoClean/Alune/releases/tag/v0.8.2) 和 GitHub Actions 为准。

## 正式发布结果

2026-10-08 18:18（Asia/Shanghai），[v0.8.2](https://github.com/ShaoClean/Alune/releases/tag/v0.8.2) 已公开并设为最新稳定版。[发布流程](https://github.com/ShaoClean/Alune/actions/runs/37758855503) 四个平台构建、桌面冒烟与打包后测试全部通过。Intel runner 前两次分别出现系统剪贴板读取为空和界面脚本执行失败，第三次保留全部断言通过。

- 14 个附件完整，SHA256SUMS 的 13 条记录与 GitHub 附件 SHA-256 摘要逐项一致。
- Windows / Linux 更新元数据版本为 0.8.2，文件名、大小与附件一致。
- 官网部署、单元测试、仓库终端、提交规范与发布后的公开更新日志工作流全部成功。
- 线上官网已核对新文案和 PR/MR 中心截图；README 的 11 张 PNG 均与本地原图哈希一致。
- 主仓库本地与远端仅保留 development；仅保留该分支的主 worktree，工作区干净。
