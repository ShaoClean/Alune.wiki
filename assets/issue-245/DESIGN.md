# Issue #245：Peach glow 主题与组件设计

- 类型：优化
- 状态：第一版设计预览已归档；待最终确认、实现与产品验收
- 总 Issue：https://github.com/ShaoClean/Alune/issues/245
- 共享组件：https://github.com/ShaoClean/Alune/issues/246
- 应用接入：https://github.com/ShaoClean/Alune/issues/247
- 图标设计：https://github.com/ShaoClean/Alune/issues/259
- PR：未创建；本轮只创建 Issues、整理设计与附件
- 最近更新：2026-11-04（北京时间）
- 代码参考基线：[`3c05f64`](https://github.com/ShaoClean/Alune/commit/3c05f640fcc1a04c864e47bfc2880483ad48c984)
- 规范参考修订：Wiki `3dfc2ad5d4a25b839b681d54d339f7379a9c7b3a` 的 [UI-Guidelines](https://github.com/ShaoClean/Alune/wiki/UI-Guidelines)、[UI-Dialogs](https://github.com/ShaoClean/Alune/wiki/UI-Dialogs)

## 背景与目标

用户希望将 Alune 的组件与主题调整为所提供“reg 图标”截图的风格：橙粉紫渐变、柔和高光、圆润轮廓。第一版方案命名为 **Peach glow**，将这些特征用于应用外层和操作控件，同时保留 Git 工作台的内容密度、三栏关系与代码可读性。

用户随后在预览中把“组件圆角”调为 **14px**，要求先创建相关 Issues 并放入资料。本页记录这一轮方案与选择，不把归档视为最终视觉定稿或正式功能交付。

## 2026-11-04 范围补充：产品图标

用户补充允许大胆重新设计产品图标。本轮已新增[图标设计与平台适配 #259](https://github.com/ShaoClean/Alune/wiki/Issue-259)，并生成“月牙 a”候选，详见该页原图与提示词。原“不包含正式产品图标更换”的限制已解除；当前工作区 HTML 和截图仍保留最初的示意月亮标识，不代表新图标已接入。

## 资料与预览

- [完整资料包 ZIP](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/peach-glow-design-kit.zip)：设计说明、独立 HTML、片段源码、参考图、截图与参数快照；新增图标资料单独见 #259。
- [独立交互预览 HTML](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/peach-glow-preview.html)：下载保存为 `.html` 后用现代浏览器打开；GitHub Raw 页面可能只显示源码。
- [预览片段源码](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/peach-glow-source.html)：供后续设计迭代使用，不是可直接接入产品的组件实现。
- [当前参数快照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/preview-settings.json)：跟随系统、柔光开启、组件圆角 14px。
- [附件说明](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/README.md)与[SHA-256 校验清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/SHA256SUMS.txt)。

预览里的文件、仓库、历史与 Git 操作均为示例。可切换外观、圆角与柔光，查看文件、完整文件效果，模拟暂存及提交反馈；不会访问真实仓库或执行 Git。片段中固定的代码示例不随外观控件更新，不作为最终 token 规范。正式产品中的外观入口、成功提示、导航与图标不以演示逻辑为准。

### 用户提供的风格参考

![用户提供的 reg 图标风格参考：橙粉紫渐变、圆润外框与柔和高光](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/reference-icon.png)

来源：本次对话附件。这里只提取配色、材质和轮廓，不据此推断具体产品身份，也不把参考图中的角色或标记作为 Alune 的品牌素材。

### 浅色工作区

![Alune Peach glow 浅色工作区设计预览，普通控件圆角 14px](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/workspace-light.png)

### 深色工作区

![Alune Peach glow 深色工作区设计预览，普通控件圆角 14px](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/workspace-dark.png)

### 外观设置组件

![Alune Peach glow 深色外观设置设计预览，圆角选择为 14px](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-245/appearance-dark.png)

以上均为独立设计预览截图，不是已发布应用截图。截图采集于 2026-11-04，浏览器视口约 1060 × 820 CSS px；系统原生桌面应用未运行。

## 视觉方案与取舍

### 色彩与阅读表面

浅色采用奶油白内容面和浅薰衣草导航，深色采用暮紫背景与暖灰紫面板。蜜桃橙、玫瑰粉和薰衣草紫组成品牌强调色，集中在主按钮、选中态和小面积标识。代码与 Diff 不铺装饰渐变。

下表为**预览候选值**，实现前应映射到已有语义变量、补齐状态并测量对比度，不直接替换整套生产 token。

| 语义 | 浅色候选 | 深色候选 |
| --- | --- | --- |
| 页面底色 | `#f8f5fb` | `#211b2b` |
| 导航底色 | `#f0e9f7` | `#2b2236` |
| 面板 | `#fffdfd` | `#2c2535` |
| 主要文字 | `#382c47` | `#f0e7f7` |
| 次级文字 | `#7c6d88` | `#b7a9c5` |
| 分隔线 | `#e9e0ee` | `#40364b` |
| 选中面 | `#ebdff9` | `#4a365d` |
| 输入底色 | `#faf7fc` | `#241d2e` |
| 强调文字／焦点 | `#8052b4` | `#d0a5f4` |
| 成功文字 | `#2c775a` | `#94d5b8` |
| 危险文字 | `#a05367` | `#f0a4b6` |

品牌样本：薰衣草 `#c6a5ed`、玫瑰 `#f2acd0`、蜜桃 `#ffc18d`。主按钮预览为 `#c7adf9 → #edacd5 → #ffc099`，右上角叠加蜜桃高光，文字为 `#492851`。

成功、警告、错误和危险动作继续采用各自语义；原型尚未完成全状态矩阵，尤其不能根据当前样本推断对比度已经达标。Diff 示例使用绿／红背景和 `+ / −` 标记；正式实现必须优先尊重既有代码阅读主题。

### 圆角、材质与字体

- 本轮选择：普通控件基准 **14px**。紧凑文件行、标签、分段控件仍用更紧的半径，面板／浮层使用与内边距协调的更大半径，不把 14px 套到所有元素。
- 材质以单层柔和内高光和低透明度紫色阴影为主；输入框轻微内凹，选中态保持清晰色面。高频列表不加厚阴影或多层外壳。
- 浮层可采用磨砂遮罩与圆润外壳；滚动代码区和长列表避免常驻大面积模糊。
- 正式应用继续使用已打包的 Geist／Geist Mono 与中文回退。独立预览允许系统字体回退，不把其小字号直接视为产品排版标准。
- 保留已有 hover、active、focus 和减少动态效果规则；预览的动效仅用于展示，不替代真实组件动效验收。

### 与既有规范的关系

这是月光主题之后的候选视觉方向。继承内容优先、统一令牌、键盘可达、代码设置独立、风险决定确认方式等原则；候选变化是品牌渐变、浅深中性色、普通控件圆角与材质。

当前 [UI-Guidelines](https://github.com/ShaoClean/Alune/wiki/UI-Guidelines) 的正式规则继续有效，本轮仅补充提案入口。待最终确认与实现时，再记录具体采纳值和差异；不将这份预览提前写成已经生效的全局规范。

## 范围与实施拆分

| Issue | 负责范围 | 交付与依赖 |
| --- | --- | --- |
| [#245](https://github.com/ShaoClean/Alune/issues/245) | 总方案与验收汇总 | 参考图、预览、候选参数、最终取舍与整体验收 |
| [#246](https://github.com/ShaoClean/Alune/issues/246) | 主题令牌与共享组件 | 浅深语义变量、Button／Input／Select／Switch／标签／菜单／弹窗等状态矩阵、组件文档 |
| [#247](https://github.com/ShaoClean/Alune/issues/247) | 工作区、设置及页面接入 | 依赖 #246；应用自定义控件、主题初始化与偏好兼容、真实工作流和平台回归 |
| [#259](https://github.com/ShaoClean/Alune/issues/259) | 产品图标设计与平台适配 | “月牙 a”概念、母版、小尺寸方案、派生资源与安装后验收 |

首批覆盖导航、仓库标签、工具栏、文件／改动列表、提交区、状态栏、分支浮层与设置；随后检查仓库／连接、历史／分支、PR/MR 与关键弹窗。

本轮现包含产品图标重新设计，独立由 #259 跟踪；不包含角色全身素材制作、官网整体改版、新导航信息架构、Git／SSH 行为调整或通知策略变更。最初工作区预览中的月亮标识、宣传性短句、外观独立弹窗和操作成功 Toast 只服务于设计展示，不自动进入正式产品。

## 代码线索

以下均基于本轮读取的代码基线；实施前需重新核对最新版本。

- [共享主题令牌](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ui/src/styles/tokens.css)：浅深语义色、材质、半径及动效。
- [共享控件样式](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ui/src/styles/controls.css)、[弹窗样式](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ui/src/styles/dialogs.css)。
- [AluneUIProvider](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/packages/ui/src/AluneUIProvider.tsx)：Ant Design token 与 Portal／反馈／确认的统一入口。
- [应用主题](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/theme.css)、[应用样式](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/index.css)。
- [外观设置](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/AppearanceSettings.tsx)、[外观初始化](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/appearance.ts)。
- [共享 UI 文档入口](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/website/src/pages/ui/index.astro)。

## 验收标准

- [ ] 确认最终视觉方向、主题替换／可选主题的发布方式，以及圆角／柔光是否作为设置。
- [ ] 共享组件覆盖默认、hover、按下、焦点、选中、禁用、加载、失败与危险状态。
- [ ] 普通文字至少 4.5:1；必要的控件边界／图标／焦点至少 3:1，按真实合成背景测量。
- [ ] 浅深、跟随系统、Web 首屏、Electron 原生背景、刷新／重启与旧配置恢复正确。
- [ ] 保留代码主题、字体、字号、行号、选区及 Diff 增删语义，覆盖统一／分栏／完整文件／全屏和图片 Diff。
- [ ] 可调面板、窄窗口、长路径、多标签、大列表和 200% 缩放无新增遮挡或裁切。
- [ ] 本地、Worktree、SSH 与 PR/MR 代表工作流回归通过；确认等级和反馈策略不变。
- [ ] 键盘导航、焦点恢复、减少动态效果与读取性能通过实际验证。
- [ ] #246、#247、#259 完成，并附实际产品前后截图、命令结果与各平台未验证项。

## 验证记录

| 日期 | 环境／对象 | 场景 | 结果与限制 |
| --- | --- | --- | --- |
| 2026-11-04 | 本机浏览器，独立原型首版 | 浅深、外观弹窗、暂存、文件切换、完整文件及约 390px 窄屏 | 已检查展示与示例交互；不是应用集成验证 |
| 2026-11-04 | 本机浏览器，归档版，普通控件圆角 14px | 浅深截图、外观设置、完整文件、全部暂存、模拟提交反馈 | 已检查并生成本页附件；模拟提交不写入仓库 |
| 待实现 | 真实 Web／Electron 应用 | 构建、组件状态矩阵、真实 Git／SSH、系统主题事件、性能、读屏／对比度、200% 缩放、跨平台 | 未运行；不能依据原型检查勾选产品验收 |

## 风险、未决事项与回退

- 当前预览是探索稿，14px 为本轮明确选择；是否默认替换月光、保留月光可选，以及暴露哪些偏好仍需设计确定。
- 低饱和度文字、淡彩边界和渐变按钮须补齐实际对比度测量。原型没有覆盖全部表单错误、危险操作和加载状态。
- 圆角变化应按控件高度映射，避免挤压紧凑按钮、行操作和点击区域；保留现有工作台密度。
- `light-dark()` 是原型实现手段；产品继续使用既有主题解析和共享 token，避免按原型另建一套运行时。
- 本次未修改产品代码和用户配置；资料回退可还原对应 Wiki 提交。未来产品回退策略应随实现 PR 记录。

## 关联资料

[月光主题统一 #146](https://github.com/ShaoClean/Alune/wiki/Issue-146)、[Alune-UI #153](https://github.com/ShaoClean/Alune/wiki/Issue-153)、[此前整体 UI 事项 #170](https://github.com/ShaoClean/Alune/wiki/Issue-170)、[代码主题 #114](https://github.com/ShaoClean/Alune/wiki/Issue-114)、[Diff 代码主题 #136](https://github.com/ShaoClean/Alune/wiki/Issue-136)。本轮新建事项独立跟踪，不重开或覆盖历史结论。
