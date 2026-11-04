# Alune Peach glow 设计资料

日期：2026-11-04。总 Issue：https://github.com/ShaoClean/Alune/issues/245 。

设计与实施计划：https://github.com/ShaoClean/Alune/wiki/Issue-245 。

这是设计预览，尚未接入正式应用。

## 文件

- `DESIGN.md`：本次归档的设计说明快照；最新内容以 Wiki 页面为准。
- `peach-glow-preview.html`：独立交互预览，保存后用现代浏览器打开。
- `peach-glow-source.html`：原型 HTML 片段，用于设计迭代；不作为产品实现直接复制。
- `preview-settings.json`：用户本次预览选择；跟随系统、柔光开启、普通控件圆角 14px。
- `reference-icon.png`：用户提供的“reg 图标”参考截图，仅作配色与材质参考。
- `workspace-light.png`、`workspace-dark.png`、`appearance-dark.png`：14px 归档版本的设计截图，非真实应用截图。
- `SHA256SUMS.txt`：独立文件的 SHA-256 校验值。
- `peach-glow-design-kit.zip`：上述资料打包，不包含自身或校验清单；ZIP 校验值在外部清单中。

## 使用与限制

在预览右上角打开“外观”，可切换浅深模式、圆角和柔光。可模拟文件切换、完整文件、暂存与提交反馈。所有仓库数据和 Git 操作均为演示，不访问真实仓库。

14px 是本轮普通控件选择，不是所有组件的统一半径；嵌套面板、紧凑文件行、标签等保持各自半径。代码示例是固定演示内容，不随外观控件变化，也不是最终 token 定义。

预览保留可选的宿主状态接口；在独立浏览器中由导出包装提供回退。首次打开默认为跟随系统。页面使用现代浏览器的 `light-dark()`；产品正式接入仍应复用现有主题实现。

产品图标已单独纳入 #259，候选见 https://github.com/ShaoClean/Alune/wiki/Issue-259 。本附件中的月亮标识仍是原型占位，未替换为新候选。导航、成功通知、危险确认与外观设置入口继续遵循已有约定。此处的模拟交互、文案和示意标识不构成对应产品需求。
