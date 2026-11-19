# Issue #246：Peach glow 主题令牌与共享组件

- 类型：优化
- 状态：共享组件与官网示例已通过本阶段验收
- Issue：https://github.com/ShaoClean/Alune/issues/246
- 总方案：[Issue #245](Issue-245)
- 后续应用接入：[Issue #247](Issue-247)
- 实现提交：[8fb7ecd](https://github.com/ShaoClean/Alune/commit/8fb7ecdd5aba60a82064cc9d8269740ba0b7a529)
- 官网入口：[Alune 组件库](https://shaoclean.github.io/Alune/ui/)
- 最近更新：2026-11-19
- 代码参考基线：`3c05f640fcc1a04c864e47bfc2880483ad48c984`

## 目标与边界

将 Peach glow 的候选配色、材质与本轮 14px 普通控件圆角选择映射到 `@alune/ui`，统一浅深、Portal 与组件状态。详细视觉方案和所有附件统一维护于[总方案](Issue-245)，避免重复素材和参数漂移。

负责共享 token、基础控件、菜单／浮层／确认／反馈外观与组件文档；保留 API、风险确认语义和代码阅读边界。应用业务样式及工作流回归由 #247 承接。圆角／柔光是否作为用户配置，以 #245 最终决策为准。

## 实施与验收

- [x] 完成候选值到现有语义变量的映射，按控件语义区分半径。
- [x] 补齐默认、hover、按下、焦点、选中、禁用、加载、失败和危险状态矩阵。
- [x] Ant Design 与自定义组件、Portal 在初始化及主题切换时一致。
- [x] 真实背景下完成文字／边界／焦点对比度测量，验证长文案、缩放与键盘操作。
- [x] 保持减少动态效果、确认焦点管理和代码阅读边界。
- [x] 相关测试、类型检查、构建及组件文档示例通过，记录浅深截图。

## 验证记录

2026-11-04：仅创建实施事项并关联已有设计预览；没有共享包实现、构建或产品验收结果。后续在此记录实现提交、检查命令、结果与未验证项。

### 2026-11-19 实现与验证

`ViewSwitch` 提取自仓库和连接界面，也用于统计周期与关注仓库筛选。两套主题共用现有 Provider。普通控件为 14px，紧凑操作 8px，文件行 6px，标签 7px，弹窗内外层分别为 16px 和 22px。主渐变文字使用 `#492851`，危险操作使用独立红色。本阶段采用值已同步到 [UI 规范](UI-Guidelines) 与 [弹窗规范](UI-Dialogs)。

| 已执行检查 | 结果 |
| --- | --- |
| `npm run ui:check` | 29 项共享测试通过，157 个公开导出、55 篇文档、35 个 TSX 示例通过覆盖检查。 |
| `npm run website:check`、`npm run build -w web` | 官网类型、构建和 6 项静态站检查通过，应用类型检查和构建通过。 |
| 应用外观、集合视图和仓库集合测试；桌面外观与偏好测试 | 11 项 Web 测试与 6 项桌面测试通过。 |
| macOS 后台 Electron，浅色与深色真实官网示例 | L0/L1/L2 初始焦点及恢复、Esc/Enter、错误后保留输入、重复提交锁定、确认门槛通过。打开的 Popover 从浅色即时切到深色。 |
| 200% 缩放，780px 窗口 | 浅深按钮示例视口为 390 CSS px，长文案可见，按钮内容和页面无横向溢出。减少动效模式下按钮过渡为 0s。 |

渐变取样位于下方 1520 × 880 PNG 的 `(130,335)`、`(204,335)`、`(269,335)`。对取样色和文字色按 WCAG sRGB 相对亮度计算。输入框使用浏览器计算后的边界、底色和文字色。

| 位置 | 浅色对比度 | 深色对比度 |
| --- | --- | --- |
| 保存按钮左／中／右 | 6.30／6.56／7.18∶1 | 5.21／5.65／6.28∶1 |
| 输入文字／输入底色 | 12.21∶1 | 13.55∶1 |
| 输入边界／输入底色 | 3.99∶1 | 4.57∶1 |
| 焦点色／页面底色 | 6.00∶1 | 8.25∶1 |

![浅色按钮、危险、加载、禁用与长文案](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-246/buttons-light.png)

![深色按钮、危险、加载、禁用与长文案](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-246/buttons-dark.png)

本轮实测环境为 macOS。真实远程 Git／SSH 工作流与各平台完整工作区接入由 [#247](Issue-247) 跟踪。

### 按钮与进度条视觉复验

[修订 fe18f10](https://github.com/ShaoClean/Alune/commit/fe18f1043ca2939c2ed2d909c9cb9855b8c649e7) 修正了按钮图标偏高和填充顶部的白线。后台 Electron 实测浅深主题下，保存图标和加载图标与文字的中心偏差均小于 0.01 CSS px。上方两张按钮截图已更新，同坐标的三个渐变取样色与前次一致。

普通线形 Progress 与 DialogProgress 共用薰衣草到蜜桃的渐变。内嵌百分比使用深色文字，完成与失败分别用绿色与红色。共享包、官网检查和 Web 构建通过。[官网 Button](https://shaoclean.github.io/Alune/ui/button/#examples) · [官网 Progress](https://shaoclean.github.io/Alune/ui/progress/#examples)

[修订 5590136](https://github.com/ShaoClean/Alune/commit/55901367b8ef810814e1b6cfa0f984696d6d4793) 将浅深主题的进度填充统一为原深色模式的实测值。线形与弹窗进度使用 `#b99be3` 至 `#efb38e`，环形进度使用 `#d0a5f4`，完成为 `#81b89f`，失败为 `#cf8e9e`。已在真实官网示例逐项比对两套主题的渲染颜色。

![浅色进度条](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-246/progress-light.png)

![深色进度条](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-246/progress-dark.png)

### 阶段结论

最终代码修订 `5590136` 通过共享包检查（29 项测试）、官网检查（6 项测试）、Web 构建、11 项 Web 外观与集合测试及 6 项桌面偏好测试。官网包含 54 篇文档和 35 个可运行示例；本轮检查的 27 个组件或设计页面及其锚点均可访问。

在 macOS 后台 Electron 复验了浅深模式下的按钮对齐、进度填充、字段错误、动态 Portal、减少动效、200% 缩放与 L0/L1/L2 的键盘确认及焦点恢复。共享组件阶段通过，完整工作区和跨平台业务流程由 [#247](Issue-247) 验证。[官网部署](https://github.com/ShaoClean/Alune/actions/runs/44496456995) · [单元测试 CI](https://github.com/ShaoClean/Alune/actions/runs/44496456716)
