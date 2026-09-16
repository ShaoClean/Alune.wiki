# RemoteGit UI 重构设计稿 v1

2026-09-16 · Issue #31

## 打开原型

解压后双击 `remote-git-ui.html`，使用桌面 Chromium 浏览器打开。HTML 内含全部 CSS、JavaScript 和 SVG 图标，无需安装依赖或启动服务。

本稿保留 RemoteGit 原有蓝色主题（#2563eb）与浅蓝灰侧栏（#eef3f9），参考 Codex App 重构布局与交互。

## 可以体验的交互

- 顶栏按钮分别显示／隐藏左右面板；Diff 放大按钮同时隐藏两侧。
- 选择、筛选文件并切换统一／分栏 Diff；模拟暂存和取消暂存。
- 编辑提交摘要和说明，体验演示 AI 生成。面板切换保留这些输入。
- 左下角打开设置与帮助；隐藏左栏后该入口移至顶栏。
- 在设置中调整布局宽度、面板显隐及默认差异视图。

快捷键：⌘ / Ctrl B 切换左侧，⌘ / Ctrl ⇧ B 切换右侧，⌘ / Ctrl , 打开设置，Esc 关闭菜单或弹窗。

## 原型范围

仓库、代码与状态均为演示数据。提交、拉取、推送等按钮不会执行 Git 操作；AI 生成使用固定示例，不调用模型。刷新页面恢复初始状态。

默认画布为 1440 × 900，同时检查了 1280 × 900。主界面代码区允许独立滚动，分栏长行自动折行。

`screens/` 包含 7 张关键状态图。HTML 支持 `?scene=workspace`、`left-hidden`、`right-hidden`、`focus`、`menu`、`settings`、`split` 场景参数。

设计说明：https://github.com/ShaoClean/remote-git/wiki/Issue-31
Issue：https://github.com/ShaoClean/remote-git/issues/31
