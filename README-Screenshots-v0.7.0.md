# README 与官网界面截图：v0.7.0

本轮按 [v0.7.0](https://github.com/ShaoClean/Alune/releases/tag/v0.7.0) 更新 README、工作区使用说明与官网素材。界面代码基线为 [`c322bbb`](https://github.com/ShaoClean/Alune/commit/c322bbb)，包含仓库身份优化 [#177](https://github.com/ShaoClean/Alune/pull/177)、PR/MR 布局 [#179](https://github.com/ShaoClean/Alune/pull/179) 与仓库终端 [#180](https://github.com/ShaoClean/Alune/pull/180)。采集时根版本已改为 0.7.0；本轮未修改应用业务代码。

## 环境与数据边界

- macOS arm64；真实生产构建的 web、server、shared、ssh-client，Ego Lite 浏览器，1440 × 900 CSS px，像素比例 1。
- 本地 Git 仓库、分支、提交、关联 Worktree、应用数据库均为临时演示数据。SSH 仅连接仓库自带的回环测试服务，不访问私人服务器。
- 终端接入启用 Bearer 认证的隔离服务。浏览器采集使用仅监听回环地址的临时网关，HTTP 和 WebSocket 均要求随机会话 Cookie，再转发至已认证服务。截图中的 demo-host 是演示元数据；shell 与 Git 命令真实执行。
- PR/MR 页面使用当前代码库的 `apps/web/tests/pull-requests-fixture.cjs`，Nest、SQLite、SSH 与 Git 为真实实现，仅 GitHub/GitLab 托管平台 HTTP 响应模拟。没有向真实平台发表评论、合并或关闭请求。
- 只通过应用提供的主题、视图、面板尺寸及表单操作调整展示，不替换 DOM 文案或界面样式。先退出浮层与焦点提示，再保存原始截图。
- 这是网页界面截图，不包含桌面原生窗口框架、目录选择器或安装更新流程；不替代各平台安装包验收。

## 素材清单

图片原址统一为 `https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/readme-v0.7.0/<文件名>`。

| 文件 | 展示内容 | 使用位置 |
| --- | --- | --- |
| workspace-light.png | 浅色代码主题 Diff、多仓库标签、暂存与提交 | README、官网首屏与改动区 |
| workspace-dark.png | 深色工作区与文本 Diff | README、官网主题切换 |
| files.png | Git 状态目录树、TSX 预览与 Catppuccin Mocha | README、官网文件与外观区 |
| history.png | 真实演示分支图、合并提交与第一父提交 Diff | README、官网协作区 |
| repositories.png | 本机与 SSH 仓库列表 | README、官网工作区介绍 |
| terminal.png | 演示仓库中运行 git status --short | README、官网仓库终端页签 |
| pull-requests.png | PR/MR 概览、描述、评论及审阅入口 | README、官网协作区 |
| overview.png | 仓库状态分布、统计覆盖与活动区 | README |
| code-appearance.png | 代码主题、字体、字号、预览和导入 | README |
| network-proxy.png | 代理配置、范围与测试入口 | README |

官网只保存实际使用的七张 PNG，通过 Astro 生成响应式 WebP。分享图由新浅色工作区截图重新生成。完整采集说明与复现附件保留在 Wiki。

## 复现

在 v0.7.0 检出目录中安装依赖并构建：

```sh
npm ci
npm run desktop:build
TMPDIR=/tmp node /path/to/Alune.wiki/assets/readme-v0.7.0/readme-fixture.cjs "$PWD"
```

脚本输出临时目录与 `fixture-state.json` 路径。保持脚本运行，在另一终端执行：

```sh
node /path/to/Alune.wiki/assets/readme-v0.7.0/browser-gateway.cjs /path/from/output/fixture-state.json
```

打开网关输出的随机会话链接，形成浏览器 Cookie。此链接和状态文件含临时凭据，不应上传或复用；两个服务均仅用于本机演示，采集后结束进程。主脚本退出后会关闭应用与 SSH 并清理临时仓库。

依次打开 alune、design-system、api-service，再返回 alune。选择 Workspace.tsx 的未暂存差异，切换分栏，填写示例提交草稿但不提交。终端“新建”后执行只读的 `git status --short`。在设置中选择浅／深外观，再进入文件、历史、仓库列表、数据总览、代码阅读和网络代理；总览点击“采集统计”。PR/MR 截图单独启动上述测试 fixture，进入 PR/MR 并打开 #98 的演示详情。

旧版本基线保留在 [README-Screenshots-v0.5.0](README-Screenshots-v0.5.0)。当前使用说明见 [README](https://github.com/ShaoClean/Alune#readme)、[工作区说明](https://github.com/ShaoClean/Alune/blob/development/docs/workspace.md)与[官网](https://shaoclean.github.io/Alune/)。

## 发布前验证

最终发布提交为 [`adfded0`](https://github.com/ShaoClean/Alune/commit/adfded0)。采集后的发布检查发现：弹窗焦点循环可能短暂触及后台仓库标签，使身份提示进入 Escape 浮层栈。本轮在 [`c593e2c`](https://github.com/ShaoClean/Alune/commit/c593e2c) 限制有可见模态框时打开后台仓库提示，未改变截图布局或 Git 行为。

- hooks 22 项、发布说明 10 项、桌面单元测试 45 项、前端测试 240 项通过。
- 官网类型检查、静态构建及 5 项产物测试通过；1440px 桌面与 390px 手机页面检查无横向溢出，仓库终端截图页签可切换。
- macOS arm64 桌面真实冒烟通过：Git、Diff、历史、通知、L2 确认框、键盘焦点、390px 弹窗、设置、更新测试适配器、关闭后端及重启恢复。
- 首轮桌面检查因后台提示抢占 Escape 失败；修复后使用原测试通过，没有删除断言或跳过检查。
- 四个平台安装包与公开部署结果以 v0.7.0 的 GitHub Actions / Release 为准。

### 正式发布结果（2026-10-03，Asia/Shanghai）

[v0.7.0](https://github.com/ShaoClean/Alune/releases/tag/v0.7.0) 已公开并确认为最新稳定版。[四平台发布流程](https://github.com/ShaoClean/Alune/actions/runs/37030691482)、单元测试、仓库终端、提交规范、官网部署和公开更新日志全部成功。14 个附件完整；13 条 SHA256SUMS 记录与 GitHub 返回的附件 SHA-256 摘要逐一匹配，Windows/Linux 更新元数据版本均为 0.7.0。官网线上仓库终端与 PR/MR 新截图已核对，README 的 10 张图片原址均返回有效 PNG。
