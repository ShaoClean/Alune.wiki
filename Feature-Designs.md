# 功能与优化设计

| Issue | 设计 | 实现与验收 | 关联 PR |
| --- | --- | --- | --- |
| [#189](https://github.com/ShaoClean/Alune/issues/189) | [后台仓库同步与协作动态](Issue-189) | 本地构建、46 项测试及设置截图通过；SSH、真实平台与后台资源占用待验收 | [#297](https://github.com/ShaoClean/Alune/pull/297) |
| [#259](https://github.com/ShaoClean/Alune/issues/259) | [Peach glow 产品图标重新设计](Issue-259) | 已选定小月兽；[配套场景与资产](Issue-259-Applications)已整理，待制作与接入 | 待创建 |
| [#245](https://github.com/ShaoClean/Alune/issues/245) | [Peach glow 主题与组件总方案](Issue-245) | 第一版预览与 14px 圆角选择已归档；待确认、实现与产品验收 | 待创建 |
| [#246](https://github.com/ShaoClean/Alune/issues/246) | [Peach glow 主题令牌与共享组件](Issue-246) | 待实现；方案与附件见 #245 | 待创建 |
| [#247](https://github.com/ShaoClean/Alune/issues/247) | [Peach glow 工作区与设置接入](Issue-247) | 待实现；依赖 #246，含产品回归验收 | 待创建 |
| [#248](https://github.com/ShaoClean/Alune/issues/248) | [统一 Agent 核心与本地/远程架构](Issue-248) · [阶段计划](Issue-248-Plan) · [模块目录](Issue-248-Modules) | P0～P7 阶段完成；P8/P9 已切换默认并删旧，Mac 重建回归通过，整体验收未放行 | [#269](https://github.com/ShaoClean/Alune/pull/269) |
| —（PR 验收） | [紧凑分支总览与共享表格](PR-244-Validation) | 已合并；16 仓库桌面布局、本地测试/构建、键盘与缓存状态验证通过；合并前 28 项 CI 通过 | [#244](https://github.com/ShaoClean/Alune/pull/244) |
| [#222](https://github.com/ShaoClean/Alune/issues/222) | [本地分级日志与终端风格实时日志窗口](Issue-222) | 已实现；server 367 项、web 294 项、desktop 45 项及桌面集成测试通过，浏览器验收通过；Windows/Linux 原生与真实 SSH/平台请求待验收 | [#229](https://github.com/ShaoClean/Alune/pull/229) |
| [#98](https://github.com/ShaoClean/Alune/issues/98)（后续扩展） | [全局 PR/MR 中心](Issue-98-PR-Center) | 已实现；280 项前端、147 项后端、5 项集成测试及浏览器验收通过；真实平台写入与跨平台桌面待验收 | [#212](https://github.com/ShaoClean/Alune/pull/212) |
| [#191](https://github.com/ShaoClean/Alune/issues/191) | [子模块管理与 Git LFS 文件展示](Issue-191) | 已实现；本地／回环 SSH、构建与浏览器交互通过；截图、跨平台原生现场待验收 | [#205](https://github.com/ShaoClean/Alune/pull/205) |
| [#190](https://github.com/ShaoClean/Alune/issues/190) | [GPG / SSH 提交签名与验证状态](Issue-190) | 已实现；PR 单元测试 11 项任务通过，含三平台本地真实 GPG；本地/隔离 SSH 与界面验证通过；桌面 pinentry、独立远端待验收 | [#202](https://github.com/ShaoClean/Alune/pull/202) |
| [#183](https://github.com/ShaoClean/Alune/issues/183) | [Diff 按块与按行暂存、取消暂存和放弃](Issue-183) | 已实现；本地/Worktree/实际 SSH 通道、HTTP、全屏/窄屏及外部修改拒绝验收通过；跨平台原生现场待验收；2026-11-02 整文件差异与图标入口扩展，77 项相关测试及浏览器验收通过 | [#201](https://github.com/ShaoClean/Alune/pull/201)（草稿）；[#241](https://github.com/ShaoClean/Alune/pull/241) |
| [#186](https://github.com/ShaoClean/Alune/issues/186) | [提交历史搜索筛选与文件历史](Issue-186) | 已实现；本地/Worktree/隔离 SSH、HTTP 与浏览器验收通过，待合并；大仓库性能与跨平台原生待验收 | [#199](https://github.com/ShaoClean/Alune/pull/199) |
| [#187](https://github.com/ShaoClean/Alune/issues/187) | [文件预览逐行追溯](Issue-187) | 已实现；66 项测试、本地/Worktree/隔离 SSH 与浏览器验收通过，待合并；跨平台原生待验收 | [#196](https://github.com/ShaoClean/Alune/pull/196) |
| [#193](https://github.com/ShaoClean/Alune/issues/193) | [应用内创建 PR/MR 与 AI 起草](Issue-193) | 已实现；376 项自动测试及浏览器验收通过，真实平台创建待验收 | [#195](https://github.com/ShaoClean/Alune/pull/195) |
| [#185](https://github.com/ShaoClean/Alune/issues/185) | [Git 标签创建、删除、推送与检出](Issue-185) | 已实现；10-06 同步 development 后构建及标签／冲突／变基回归通过；既有浏览器验收通过，Windows/Linux 原生现场待验收 | [#197](https://github.com/ShaoClean/Alune/pull/197) |
| [#192](https://github.com/ShaoClean/Alune/issues/192) | [可视化交互式变基](Issue-192) | 已实现；本地、Worktree、SSH/SFTP、HTTP 与浏览器验收通过，跨平台现场验证未完成，待合并 | [#198](https://github.com/ShaoClean/Alune/pull/198) |
| [#178](https://github.com/ShaoClean/Alune/issues/178) | [PR/MR 布局与审阅层级](Issue-178) | 已实现；构建、233 项前端测试、4 项集成测试、深浅主题与真实平台只读验收通过，待合并；2026-11-01 中心详情进一步重构，本地验证通过 | [#179](https://github.com/ShaoClean/Alune/pull/179)；[#240](https://github.com/ShaoClean/Alune/pull/240) |
| [#7](https://github.com/ShaoClean/Alune/issues/7) | [当前仓库终端：本机 / SSH / Worktree UI 与实现设计](Issue-7) | 已合并，尚未发布；[真实 PTY、三平台原生包 CI 与 UI 验收记录](Issue-7-Validation)，剩余现场项待完成 | [#180（已合并）](https://github.com/ShaoClean/Alune/pull/180) |
| [#171](https://github.com/ShaoClean/Alune/issues/171) | [Worktree 弹窗列表的信息层级与操作布局](Issue-171) | 已实现，本地构建与浏览器检查通过，待合并 | [#172](https://github.com/ShaoClean/Alune/pull/172) |
| [#170](https://github.com/ShaoClean/Alune/issues/170) | [重新设计整体 UI，统一工作区与共享组件的视觉体系](Issue-170) | 需求已记录，待设计、实现与验收 | 待创建 |
| [#169](https://github.com/ShaoClean/Alune/issues/169) | [增加分支下拉列表搜索框高度，协调输入区与列表的比例](Issue-169) | 已实现，本地构建、浏览器与 Electron 缩放验收通过，待合并 | [#173](https://github.com/ShaoClean/Alune/pull/173) |
| [#168](https://github.com/ShaoClean/Alune/issues/168) | [仓库列表与标签页工作区标识](Issue-168) · [方案 A 验收](Issue-168-Validation) | 初版已合并；紧凑列表与标签页方案 A 本地验证通过 | [#174](https://github.com/ShaoClean/Alune/pull/174)；[#177](https://github.com/ShaoClean/Alune/pull/177) |
| [#166](https://github.com/ShaoClean/Alune/issues/166) | [改动列表右侧图标尺寸、提示与“+”号 hover](Issue-166) | 已实现并完成本地验收，待合入 | [#175](https://github.com/ShaoClean/Alune/pull/175) |
| [#5](https://github.com/ShaoClean/Alune/issues/5) | [[优化] 优先展示已登记仓库，异步刷新远程状态并区分加载失败与空列表](Issue-5) | [验收记录](Issue-5-Validation) | [#11](https://github.com/ShaoClean/Alune/pull/11) · [#243 慢查询优化（待合并）](https://github.com/ShaoClean/Alune/pull/243) |
| [#6](https://github.com/ShaoClean/Alune/issues/6) | [[优化] 重构工作区布局，突出改动与检查器并提升侧栏灵活性](Issue-6) | [验收记录](Issue-6-Validation) | [#10](https://github.com/ShaoClean/Alune/pull/10) |
| [#12](https://github.com/ShaoClean/Alune/issues/12) | [[功能] 更新下载完成后支持一键重启安装，无需手动重新安装](Issue-12) | [验收记录](Issue-12-Validation) | [#14](https://github.com/ShaoClean/Alune/pull/14) / [#17](https://github.com/ShaoClean/Alune/pull/17) |
| [#13](https://github.com/ShaoClean/Alune/issues/13) | [[优化] 解析并渲染新版本更新说明中的 Markdown](Issue-13) | [验收记录](Issue-13-Validation) | [#16](https://github.com/ShaoClean/Alune/pull/16) |
| [#18](https://github.com/ShaoClean/Alune/issues/18) | [[功能] 支持新增文件的差异预览](Issue-18) | [验收记录](Issue-18-Validation) | [#23](https://github.com/ShaoClean/Alune/pull/23) |
| [#19](https://github.com/ShaoClean/Alune/issues/19) | [[功能] 为新增文件添加删除操作](Issue-19) | [验收记录](Issue-19-Validation) | [#22](https://github.com/ShaoClean/Alune/pull/22) |
| [#21](https://github.com/ShaoClean/Alune/issues/21) | [[功能] AI 生成提交信息并重构设置中心](Issue-21) | [验收记录](Issue-21-Validation) | [#26](https://github.com/ShaoClean/Alune/pull/26) |
| [#25](https://github.com/ShaoClean/Alune/issues/25) | [[优化] 启用 GitHub Wiki，集中维护功能与缺陷设计文档](Issue-25) | [迁移清单](Migration-25) | [#30](https://github.com/ShaoClean/Alune/pull/30) |
| [#28](https://github.com/ShaoClean/Alune/issues/28) | [产品 README 与文档入口重构](Issue-28) | 已实现；接口渲染、链接与隔离 SSH 上手验证通过 | [#44](https://github.com/ShaoClean/Alune/pull/44)（草稿） |
| [#29](https://github.com/ShaoClean/Alune/issues/29) | [关联 Worktree 与独立仓库标签](Issue-29) | [验证与前后截图](Issue-29-Validation)；已实现，待合并 | [#38](https://github.com/ShaoClean/Alune/pull/38) |
| [#31](https://github.com/ShaoClean/Alune/issues/31) | [[优化] 参考 Codex App 重构 UI：工作区、设置入口与 Diff 布局](Issue-31) | 应用重构已实现；[验收与截图](Issue-31-Validation)，真实 SSH / 跨平台待回归 | [#33](https://github.com/ShaoClean/Alune/pull/33)（草稿） |
| [#36](https://github.com/ShaoClean/Alune/issues/36) | [所有分支提交图与连续历史浏览](Issue-36) | [验收与前后截图](Issue-36-Validation)；已实现，待合并 | [#37](https://github.com/ShaoClean/Alune/pull/37) |
| [#40](https://github.com/ShaoClean/Alune/issues/40) | [网络代理与远端 Git 转发](Issue-40) · [验收](Issue-40-Validation) | 实现与三平台 CI 通过、PR 待审阅；实际部署验收待完成 | [#117](https://github.com/ShaoClean/Alune/pull/117) |
| [#50](https://github.com/ShaoClean/Alune/issues/50) | [[功能] 支持 Diff 中的图片预览](Issue-50) | 已实现；测试与构建通过，真机视觉验收待补充 | [#57](https://github.com/ShaoClean/Alune/pull/57) |
| [#59](https://github.com/ShaoClean/Alune/issues/59) | [按新版 UI 更新 README 与工作区说明](Issue-59) | [基线、截图与隔离验证](Issue-59-Validation)；文档待审阅 | [PR #91（草稿）](https://github.com/ShaoClean/Alune/pull/91) |
| [#66](https://github.com/ShaoClean/Alune/issues/66) | [仓库与连接的卡片 / 列表视图与 UI 设计稿](Issue-66) | [验收与前后截图](Issue-66-Validation)；已实现，待合并 | [#104](https://github.com/ShaoClean/Alune/pull/104)（草稿） |
| [#82](https://github.com/ShaoClean/Alune/issues/82) | [本地 Git 与 SSH 统一工作区 UI 设计](Issue-82) | 12 场景原型与功能已实现；三平台 CI 通过，[验收记录](Issue-82-Validation)；待合并 | [#106](https://github.com/ShaoClean/Alune/pull/106) |
| [#84](https://github.com/ShaoClean/Alune/issues/84) | [Alune 头像图标与素材](Issue-84) | 头像接入已合并，Wiki 素材已同步；[验证记录与发布前待核验项](Issue-84#验证记录) | [#87](https://github.com/ShaoClean/Alune/pull/87) |
| [#85](https://github.com/ShaoClean/Alune/issues/85) | [Alune 品牌说明](Alune-Brand) | 名称意象、产品定位、视觉方向与维护规则已记录 | 不适用（Wiki） |
| [#86](https://github.com/ShaoClean/Alune/issues/86) | [月光主题与交互动效](Issue-86) | 已实现；[macOS 验收及前后截图](Issue-86-Validation)，跨平台真机待验收 | [#89](https://github.com/ShaoClean/Alune/pull/89)（草稿） |
| [#98](https://github.com/ShaoClean/Alune/issues/98) | [仓库关联的 GitHub PR / GitLab MR](Issue-98) | 已实现；[验收与前后截图](Issue-98#验证记录)，待合并 | [#105](https://github.com/ShaoClean/Alune/pull/105)（草稿） |
| [#107](https://github.com/ShaoClean/Alune/issues/107) | [设置页管理命名令牌，仓库按名称选择](Issue-107) | 已实现；[验证与前后截图](Issue-107-Validation)，真实私有平台及 Windows/Linux 原生桌面待验收 | [#110](https://github.com/ShaoClean/Alune/pull/110) |
| [#109](https://github.com/ShaoClean/Alune/issues/109) | [放弃所有更改，保留暂存区并明确删除范围](Issue-109) | 已实现；[验收与前后截图](Issue-109-Validation)，原生跨平台桌面待验收 | [#115](https://github.com/ShaoClean/Alune/pull/115)（草稿） |
| [#114](https://github.com/ShaoClean/Alune/issues/114) | [代码主题、字体与自定义主题导入](Issue-114) | [macOS 本地/SSH 验证与前后截图](Issue-114-Validation)；已实现，Windows/Linux 原生桌面待验收 | [#116](https://github.com/ShaoClean/Alune/pull/116)（草稿） |
| [#118](https://github.com/ShaoClean/Alune/issues/118) | [页面反馈弹窗与通知入口](Issue-118) | [迁移清单、macOS 验收与前后截图](Issue-118#验收记录)；已实现，待合并；[弹窗系统 UI 规范与设计稿](UI-Dialogs)待确认 | [#123](https://github.com/ShaoClean/Alune/pull/123) |
| [#119](https://github.com/ShaoClean/Alune/issues/119) | [Markdown 文件 Preview 渲染预览](Issue-119) | [本地/SSH 验收与源码/预览对照](Issue-119#验证记录)；已实现，待审阅 | [#124](https://github.com/ShaoClean/Alune/pull/124) |
| [#122](https://github.com/ShaoClean/Alune/issues/122) | [应用内 PR/MR 详情、Diff 与评论讨论](Issue-122) | 已实现；[验收与截图](Issue-122#验证记录)，真实私有 GitLab 与跨平台桌面待验收 | [#125](https://github.com/ShaoClean/Alune/pull/125) |
| [#126](https://github.com/ShaoClean/Alune/issues/126) | [恢复上次打开的仓库标签](Issue-126) | 已实现；[macOS 进程重启、强杀及网页复验](Issue-126#验证记录)，Windows/Linux 原生待验收 | [#132](https://github.com/ShaoClean/Alune/pull/132) |
| [#127](https://github.com/ShaoClean/Alune/issues/127) | [设置页 UI 适配主界面布局](Issue-127) · [验收](Issue-127-Validation) | 已实现；必需验收通过，补充SSH测试存在基线失败 | [#134](https://github.com/ShaoClean/Alune/pull/134) |
| [#130](https://github.com/ShaoClean/Alune/issues/130) | [PR/MR Review 评论、合并与关闭](Issue-130) | 已实现；本地测试与浏览器验证通过，真实托管写入及跨平台原生待验收 | [#133](https://github.com/ShaoClean/Alune/pull/133)（草稿） |
| [#135](https://github.com/ShaoClean/Alune/issues/135) | [文件列表右键菜单](Issue-135) | 已实现；本地、Worktree、SSH/SFTP 自动测试、macOS 浏览器验收及三平台 CI 通过；Windows/Linux 原生 UI 待现场验收 | [#141](https://github.com/ShaoClean/Alune/pull/141)（草稿） |
| [#137](https://github.com/ShaoClean/Alune/issues/137) | [仓库数据总览：功能、图表与新版 UI](Issue-137) | 已实现；[macOS 本机/SSH、500 仓库与浏览器验收](Issue-137-Validation)，跨平台原生待验收 | [#150（草稿）](https://github.com/ShaoClean/Alune/pull/150) |
| [#139](https://github.com/ShaoClean/Alune/issues/139) | [弹窗系统 UI 落地](Issue-139) | 已实现；[差异清单与截图](Issue-139#验证记录)，桌面完整冒烟待在前台复跑 | [#144](https://github.com/ShaoClean/Alune/pull/144) |
| [#140](https://github.com/ShaoClean/Alune/issues/140) | [文件树按 Git 状态显示颜色](Issue-140) | 初始配色及 2026-10-07 [忽略状态补齐验收](Issue-140-Validation)通过；本地／SSH、深浅主题及显式刷新通过；后台定时刷新未确认，忽略状态补齐待审阅 | [#142](https://github.com/ShaoClean/Alune/pull/142) / [#207](https://github.com/ShaoClean/Alune/pull/207) |

| [#146](https://github.com/ShaoClean/Alune/issues/146) | [月光主题统一（仅主题替换）](Issue-146) | 已实现；前后截图、208 项前端测试、45 项桌面单元测试及完整烟雾测试通过，待合并 | [#147](https://github.com/ShaoClean/Alune/pull/147) |

| [#161](https://github.com/ShaoClean/Alune/issues/161) | [工作区按钮 hover 与提示、推送顶部白线](Issue-161) | 已实现；218 项测试、构建、Web 深浅主题与交互验收通过，原生桌面未运行 | [#162](https://github.com/ShaoClean/Alune/pull/162) |

无 Issue 的早期规划与 PR #1 验收见[历史规划](Archive)。新页面从[模板](Design-Template)开始，完成后在本表补充入口。
| [#153](https://github.com/ShaoClean/Alune/issues/153) | [Alune-UI 共享组件与官网文档](Issue-153) | [覆盖表](Issue-153-Coverage) / [验收](Issue-153-Validation)，初始交付已部署；官网排版后续修正待审阅 | [#163](https://github.com/ShaoClean/Alune/pull/163) / [#176](https://github.com/ShaoClean/Alune/pull/176) |

- [Issue #249：Agent P0 迁移台账、边界和基线验证](Issue-249)

- [Issue #249：界面行为与系统集成核对](Issue-249-UI)

- [Issue #250：P1 Agent 协议与独立进程实施](Issue-250)

- [Issue #251：P2 状态、凭据与网络基础实施](Issue-251)

- [Issue #252：P3 仓库、文件与 Git 只读迁移及验收](Issue-252)

- [Issue #253：P4 Git、文件与 Worktree 写入迁移及验收](Issue-253)

- [Issue #254：P5 终端会话与进程生命周期迁移及验收](Issue-254)
- [Issue #255：P6 AI、PR/MR、账户和工作区](Issue-255) · [PR #266](https://github.com/ShaoClean/Alune/pull/266)
- [Issue #256：P7 SSH 远程 Agent、主机路由与跨主机一致性](Issue-256) · [PR #268](https://github.com/ShaoClean/Alune/pull/268)。
- [Issue #257：P8 桌面与 Web 候选工作区](Issue-257) · [PR #269](https://github.com/ShaoClean/Alune/pull/269)。
- [Issue #258：P9 原生包、性能与退役放行](Issue-258) · [删旧后 Mac 干净构建与回归（未整体放行）](Issue-258-Post-Retirement-Mac) · [PR #269](https://github.com/ShaoClean/Alune/pull/269)。
