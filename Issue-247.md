# Issue #247 · Peach glow 工作区与设置

实现分支 `codex/issue-247-peach-workspace` 基于 `9789c21`，实现提交为 [`8585842`](https://github.com/ShaoClean/Alune/commit/8585842b6b0514b63cbbfec0adf6933d349c77ab)。[Issue #247](https://github.com/ShaoClean/Alune/issues/247) · [PR #272](https://github.com/ShaoClean/Alune/pull/272) · [整体设计与原型](Issue-245) · [共享组件验收](Issue-246)

2026-11-04 的设计归档以 `3c05f64` 为代码基线。本次接入采用 #246 已交付的共享外观，沿用既有偏好字段；产品图标的母版和平台资源由 [#259](Issue-259) 跟踪。

## 应用接入

| 入口 | 产品中的实际变化与消费路径 |
| --- | --- |
| 导航、仓库标签、工具栏 | 侧栏使用共享浅深背景和局部高光，活动标签使用品牌渐变标线。推送主按钮与菜单按钮共用紧凑轮廓，键盘仍可分别进入两个按钮。 |
| 文件、改动、提交、状态栏 | 悬停与当前改动使用不同底色，窄边标识当前行。文件徽标和提交生成按钮取共享半径。实际提交沿用共享主按钮，状态栏仓库浮层使用弹层阴影和面板圆角。 |
| 仓库／连接、历史／分支 | 集合卡片和统计卡用同一强调色带，滚动表格用共享圆角。历史标签保留本地、远程、HEAD 和 tag 的语义色，分支浮层区分键盘活动项和当前分支。 |
| PR/MR、设置和弹窗 | PR/MR 数据来源抽屉采用共享表面、遮罩与阴影。外观设置以面板组织主题和动态效果，代码设置继续提供独立预览。继续通过 `AluneUIProvider` 消费菜单、输入框、确认和危险按钮。 |
| 启动、刷新与重启 | Web 的阻塞初始化从该标签页记录的 Agent 所属工作区读取显式主题，空配置或损坏配置按系统取色。Electron 在构建窗口、成功保存或清除工作区偏好以及系统外观事件时同步原生背景。主题入口仍为浅色、深色和跟随系统。 |
| 文件预览和 Diff | 文字选区前景和背景均取代码主题。代码字体、字号、行号以及增删色面保持独立。 |

## Electron 产品截图

同一套隔离 Git 仓库夹具分别运行基线和实现版，使用后台窗口的 `webContents.capturePage()` 采集。工作区打开已暂存的 `candidate.txt`，保留未暂存的另一项改动。连接页是零个 SSH 端点时的真实空状态。PR/MR 图打开了数据来源抽屉。两轮临时工作目录路径不同。

| 页面 | 接入前 `9789c21` | 接入后 `8585842` |
| --- | --- | --- |
| 浅色工作区 | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/workspace-light.png) | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/workspace-light.png) |
| 深色工作区 | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/workspace-dark.png) | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/workspace-dark.png) |
| 外观设置，浅／深 | [浅色](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/settings-light.png) · [深色](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/settings-dark.png) | [浅色](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/settings-light.png) · [深色](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/settings-dark.png) |
| 分支浮层 | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/branch-picker.png) | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/branch-picker.png) |
| 仓库／连接 | [仓库](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/repositories.png) · [连接](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/connections.png) | [仓库](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/repositories.png) · [连接](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/connections.png) |
| 历史／分支 | [历史](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/history.png) · [分支](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/branches.png) | [历史](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/history.png) · [分支](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/branches.png) |
| PR/MR 中心 | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/pr-center.png) | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/pr-center.png) |
| 工作区 200% 缩放 | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/before/workspace-zoom.png) | [原图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/workspace-zoom.png) |

![接入后的浅色工作区](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/workspace-light.png)

![导入自定义代码主题后的全屏分栏 Diff](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/after/custom-fullscreen.png)

## 验证记录

| 实际命令／环境 | 结果 |
| --- | --- |
| `TURBO_FORCE=true npm run desktop:build`，macOS 15.5 arm64 | 7/7 构建任务通过，包含 Web 与已验证的 Node 22.22.0 Agent runtime。基线首次运行复用了旧版 Agent 构建缓存并被版本检查拒绝。校正基线产物后采图，最终实现完整强制重建。 |
| `npm test -w web`，`npm run desktop:test:unit`，`npm run ui:check` | Web 375、桌面 82、共享 UI 29 项通过。UI 文档检查覆盖 157 个导出、54 篇文档和 35 个真实 TSX 示例。`npm run website:check` 类型检查、静态构建和 6 项官网测试通过。 |
| `npm test -w @alune/agent` | 374 项通过，9 项按环境跳过，包括 Windows 专用、GPG 和部分代理工具。覆盖实际 Git、本地裸远端、linked worktree 和回环 SSH 服务，包括暂存、提交、推拉与历史。 |
| `cd apps/desktop && node scripts/smoke.mjs`，macOS 后台 Electron 44.2.0 | write 和 restore 均通过，工作区回放记录 184 个场景。覆盖侧栏／面板调整、320px 工具栏、标签重排与重启、键盘和焦点、失败重试、危险确认、实际 Git 读写、Worktree、受控审阅平台、图片解码和 Web 入口。进程关闭时有 `agent:close` handler 已注销日志，两阶段均生成成功标记。 |
| Web 生产构建首屏 | 在无 preload 的隔离 Chromium 渲染器阻止 React 入口加载，以空 `#root` 断言计算背景。系统深色空偏好、系统浅色显式深色、系统深色显式浅色、跟随系统浅／深共五种组合均与共享 `--content` 一致。另在后台原生窗口提供启动背景并阻止 React 入口，以 `capturePage` 采样空页面，五种组合的浅深像素分别为 `#f7f5fb` 和 `#221a2b`，与原生设置每个通道最多相差 1。 |
| Electron 外观与代码 | 通过 `nativeTheme.themeSource` 切换系统浅深，断言原生 `getBackgroundColor()` 与页面一致。显式主题、减少动画、工作区布局和代码主题跨刷新、重启恢复。实测自定义主题统一／分栏 `18px`、背景 `#112233`、选区文字 `rgb(205, 214, 244)`，分栏 `+` 和 `-` 标记、完整文件、进出全屏均通过。200% 时根元素宽度未超出视口。另在隔离仓库新增 500 个长路径文件，1440px 窗口实际渲染 502 行。200% 后有效宽度 720px，按文件名筛到 1 行并完成暂存与取消暂存，文档宽度仍为 720px。 |
| Linux 原生包 | Ubuntu 22.04 的打包应用在 Xvfb 下通过 write/restore，核对了 CI 合并修订 `353cff3` 的两份完成标记和 185 条工作区记录。[运行记录](https://github.com/ShaoClean/Alune/actions/runs/44504995610/job/135494163933) |
| Windows 原生包 | 首轮在向临时裸仓库推送时报告无法读取 Worktree，远端引用未变。同一修订第二轮完整通过，核对了 `353cff3` 的 write/restore 成功标记和 185 条工作区记录。首轮失败原因尚未定位。[首轮日志](https://github.com/ShaoClean/Alune/actions/runs/44504995610/job/135494163396) · [通过的重跑](https://github.com/ShaoClean/Alune/actions/runs/44504995610/job/135499650472) |

截图采集临时调用与仓库自带 smoke 一致的真实产品控件。采集脚本见[页面截图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/capture.cjs)和[自定义 Diff 检查](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-247/code-diff.cjs)。PR/MR 写入使用受控平台端点，SSH 使用隔离端点。公网账号、物理显示器首帧逐帧观测和安装／在线升级未现场验证。
