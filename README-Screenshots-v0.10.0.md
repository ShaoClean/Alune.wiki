# README 与官网界面截图：v0.10.0

按 v0.10.0 更新 README（中文与新增英文版）、官网文案与截图。应用代码基线为 [`a0bd6fd`](https://github.com/ShaoClean/Alune/commit/a0bd6fd177649e6c7513147aaa13d09b2aaff835)，根版本设为 0.10.0。自 v0.8.2 基线以来，[#236](https://github.com/ShaoClean/Alune/pull/236) 将 Diff 标题栏改为单行并加入改动导航、按行操作改为显式开启，[#237](https://github.com/ShaoClean/Alune/pull/237) 新增 `Cmd/Ctrl+F` 内容查找，网络代理说明也已改为远端转发不依赖 Python，旧截图不再与界面一致，因此全部 11 张重新采集。

## 环境与边界

- 2026-10-27（Asia/Shanghai），macOS arm64，Ego Lite，1440 × 900 CSS px，像素比例 1。
- `npm run desktop:build -- --force` 后使用当前生产构建的网页界面，未替换 DOM、文案或 CSS。
- 本地 Git 仓库、历史、Worktree、数据库及 SSH 服务均为临时演示环境，不连接私人服务器。demo-host 仅为演示主机名。
- 终端使用启用 Bearer 认证的隔离服务；回环网关以随机 Cookie 保护 HTTP 与 WebSocket。截图中的 `git status --short` 在演示仓库真实执行。
- PR/MR 中心和详情采用仓库的 `apps/web/tests/pull-requests-fixture.cjs`，Nest、SQLite、SSH、Git 使用真实实现，仅托管平台 HTTP 响应为测试数据。三个示例来源分别关联演示令牌；未向真实平台发送评论或合并请求。
- 本轮截图不包含桌面原生窗口边框、系统文件选择器或安装更新流程，各平台安装包以 Release 工作流验收为准。

## 素材

原址：`https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/readme-v0.10.0/<文件名>.png`。

| 文件 | 内容 | 使用位置 |
| --- | --- | --- |
| workspace-light.png / workspace-dark.png | 当前 Diff、单行标题栏与改动导航（3 处）、提交草稿、签名入口 | README、官网 |
| files.png | 文件树与代码预览、`Cmd/Ctrl+F` 查找栏（第 1 项，共 7 项） | README、官网 |
| history.png | 提交图、筛选、签名状态及提交 Diff 改动导航 | README、官网 |
| repositories.png | 本机和 SSH 仓库列表 | README、官网 |
| terminal.png | 演示仓库实际 Git 命令输出 | README、官网 |
| pull-request-center.png | 跨仓库请求聚合、账号和状态筛选 | README、官网 |
| pull-requests.png | 在中心内阅读请求详情与评论 | README、官网 |
| overview.png | 仓库总览与采集的统计 | README |
| code-appearance.png | 主题、字体、字号与预览 | README |
| network-proxy.png | 网络代理配置与生效范围 | README |

官网保存实际使用的八张 PNG，由 Astro 输出响应式 WebP；分享图 `og-image.png` 由 `generate-brand.mjs` 使用新版浅色截图重新生成。

## 复现

```sh
npm ci
npm run desktop:build -- --force
TMPDIR=/tmp node /path/to/wiki/assets/readme-v0.10.0/readme-fixture.cjs "$PWD"
node /path/to/wiki/assets/readme-v0.10.0/browser-gateway.cjs /path/from/output/fixture-state.json
```

使用网关生成的临时会话链接打开浏览器，依次打开 alune、design-system、api-service。选择 Workspace.tsx 的未暂存差异，填写演示提交草稿但不提交，在“设置 → 外观”切换浅深主题。文件视图展开 src/components 并选择 Workspace.tsx，按 `Cmd/Ctrl+F` 查找 `appearance`。历史选择代理合并提交。终端新建后执行 `git status --short`。仓库页切换“列表”，总览点击“采集统计”。

截图前依次切换三个仓库标签刷新状态，避免侧栏出现“已过期”提示；鼠标移出工具条以免截入悬停提示。网关会话 URL 和 fixture-state.json 含临时凭据，不上传；退出时关闭服务并清理演示仓库。

PR/MR 截图运行 `TMPDIR=/tmp node /path/to/wiki/assets/readme-v0.10.0/pr-fixture.cjs "$PWD"`，脚本为 origin、gitlab、upstream 关联演示令牌并输出地址。进入 /pull-requests，截图全部请求后打开 GitHub #98 详情。不在真实仓库中执行写操作。

上一基线：[v0.8.2](README-Screenshots-v0.8.2)。当前使用说明见 [README](https://github.com/ShaoClean/Alune#readme)、[English README](https://github.com/ShaoClean/Alune/blob/development/README.en.md) 与[官网](https://shaoclean.github.io/Alune/)。

## 文档和官网验证

- 根版本及锁文件两处版本均为 0.10.0，`release.mjs tag v0.10.0` 校验通过。
- README 中文版补充改动导航、内容查找、同名本地分支切换及对应快捷键；新增 README.en.md，并在中文版顶部互相链接。
- 工作区说明新增“内容查找”小节与快捷键表条目，更正“文件浏览不做全文搜索”的表述。
- hooks 22 项、发布说明 10 项、桌面 45 项单元测试通过。
- 官网类型检查（0 错误）、静态构建及 5 项产物测试通过。
- 原始产品截图共 11 张，校验值见 assets/readme-v0.10.0/SHA256SUMS。

正式发布与四平台安装包的最终结果以 [v0.10.0 Release](https://github.com/ShaoClean/Alune/releases/tag/v0.10.0) 和 GitHub Actions 为准。
