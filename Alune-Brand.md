# Alune 品牌与命名背景

> 状态（2026-09-21）：**Alune** 已确定为产品名称。应用、代码与发布物的品牌迁移由 [Issue #83](https://github.com/ShaoClean/Alune/issues/83) 跟踪；本地 Git 能力、最终图标和视觉主题仍分别由 [Issue #82](https://github.com/ShaoClean/Alune/issues/82)、[#84](https://github.com/ShaoClean/Alune/issues/84) 和 [#86](https://github.com/ShaoClean/Alune/issues/86) 推进。本文区分已经确认的品牌结论与尚未完成的设计或实现，避免把规划写成现有能力。

## 名称来源

名称选择的原始说明见 [Issue #82 的命名背景评论](https://github.com/ShaoClean/Alune/issues/82#issuecomment-5757812135)。维护者喜欢厄斐琉斯与妹妹 Alune（阿璐恩）的设定：一方在本地战场执行，另一方从远方观察全局并提供武器。这与产品希望连接的两类工作区形成了直观的架构隐喻：

| 品牌意象 | 产品对应关系 |
| --- | --- |
| 远方观察与供给 | 通过 SSH 查看和管理远程服务器上的 Git 工作区 |
| 本地执行 | 桌面端交互，以及规划中的传统本地 Git 工作区 |
| 两端协同 | 本地与远程仓库复用工作区、Diff、暂存、提交、历史和同步体验 |

评论还提到 `Aphelios` 与天文学词汇 `aphelion`（远日点）的联想，进一步强化“远方、轨道和空间”的双关。这里记录的是名称的个人灵感和产品隐喻，不把游戏角色设定或美术素材作为 Alune 的自有知识产权；后续图标与宣传素材需使用原创视觉并继续评估版权、授权和商标风险。

## 产品定位：本地 Git 与远程 Git 工作区

Alune 的目标定位是一个统一的桌面 Git 工作区，同时覆盖：

- **SSH 远程 Git 工作区**：连接远程开发机或服务器，查看差异、暂存、提交、浏览分支与历史并执行同步；这是当前产品已有的核心能力。
- **传统本地 Git 工作区**：直接打开本机仓库，并与远程工作区复用核心交互；这是 [Issue #82](https://github.com/ShaoClean/Alune/issues/82) 中定义的目标能力，完成验收前不得写成已发布功能。

名称不再只强调“Remote”，使产品可以在保留远程优势的同时扩展到本地仓库。用户文档应明确标注能力的实际状态，避免由品牌定位推断出尚未交付的功能。

## 视觉方向：头像与月亮方案

名称带来的视觉关键词包括月亮、月相、月光、夜空、轨道和安静专注的工作氛围。目前确认的是探索方向，而非最终成品：

| 项目 | 当前结论 | 跟踪入口 |
| --- | --- | --- |
| 产品名称 | 已确定使用 **Alune** | [#82](https://github.com/ShaoClean/Alune/issues/82) |
| 应用图标 | Alune 头像方案与月亮图标方案均需产出概念稿并比较，最终方向尚未确定 | [#84](https://github.com/ShaoClean/Alune/issues/84) |
| 主题与动效 | 探索月光、夜空、月相渐变、轨道和微光；需支持浅色/深色、无障碍对比度与减少动态效果 | [#86](https://github.com/ShaoClean/Alune/issues/86) |
| 当前图标 | 在替代方案完成跨平台验收前，继续视为 RemoteGit 时期的 Git 工作区图标，不将其描述为最终 Alune 图标 | [#83](https://github.com/ShaoClean/Alune/issues/83) / [#84](https://github.com/ShaoClean/Alune/issues/84) |

视觉设计应在小尺寸 Dock、任务栏、标题栏和安装包场景保持清晰，不依赖文字；月亮意象可以与 Git 工作区、连接或同步产生适度联想，但装饰不能替代加载、同步、失败等状态反馈。最终方案以 #84、#86 的验收结论为准。

## RemoteGit → Alune 迁移说明

| 场景 | 使用方式 |
| --- | --- |
| 新增的用户可见内容 | 优先使用 **Alune** |
| 需要帮助老用户识别的过渡内容 | 首次出现时可写“Alune（原 RemoteGit）”，后文使用 Alune |
| 历史 Issue、PR、提交、Release、安装包和验收记录 | 保留当时的 RemoteGit 名称和事实；必要时增加品牌上下文，不重写历史 |
| 旧截图 | 保留截图内原界面文案，说明它来自 RemoteGit 时期及对应日期/版本，不伪造为新品牌截图 |
| 包名、Bundle ID、可执行文件、数据目录、数据库键和兼容字段 | 在 #83 给出迁移与回退方案前不得仅为统一文字而批量改名 |
| 当前仓库与文档链接 | 新增链接使用 `ShaoClean/Alune`；已有 `ShaoClean/remote-git` 链接可作为历史入口保留 |

GitHub 仓库更名后，旧的代码仓库和 Wiki 页面链接会重定向到 `ShaoClean/Alune`。2026-09-21 验证时，旧 Wiki 页面链接以及新旧两种 `raw.githubusercontent.com/wiki/...` 附件路径均可访问。历史资料仍应提供清晰的新入口，不能只依赖重定向作为长期导航。

## 历史资料与兼容链接

- 历史页面中的版本号、测试环境、命令、包名、分支名、文件路径、失败项和未验证项按当时记录保留。
- 旧截图中的 RemoteGit 标识不代表当前品牌，也不应通过修改说明文字伪装成 Alune 界面；新截图应记录实际版本和采集日期。
- 固定提交 SHA 的代码链接和旧 Issue / PR 链接继续承担历史证据作用；当前导航、首页和维护说明使用新的 Alune 仓库路径。
- 旧配置目录和技术标识的兼容读取、迁移与回退属于 [Issue #83](https://github.com/ShaoClean/Alune/issues/83) 的验收范围。Wiki 只记录规则，不提前宣称兼容迁移已经完成。

## 贡献者维护约定

1. 新增标题、导航、说明、截图替代文字和其他用户可见内容时，优先使用 **Alune**。
2. 引用 RemoteGit 时说明它是历史名称或当时界面中的实际文案；不要无上下文地混用两个名称。
3. 对本地 Git、图标、主题和迁移状态的描述必须链接对应 Issue，并区分“已确认”“已实现”“待验收”。
4. 更新含旧界面的验收记录时，只增加品牌上下文，不修改原始测试结论和截图事实。
5. 新增仓库链接使用 `https://github.com/ShaoClean/Alune`；保留旧路径时说明其历史或兼容用途。

更完整的页面、附件和回退流程见[设计文档编写与维护](Contributing)。

## 关联

- Parent：[Issue #82：产品名称评估与本地 Git 定位](https://github.com/ShaoClean/Alune/issues/82)
- 品牌迁移：[Issue #83](https://github.com/ShaoClean/Alune/issues/83)
- 图标设计：[Issue #84](https://github.com/ShaoClean/Alune/issues/84)
- 本页任务：[Issue #85](https://github.com/ShaoClean/Alune/issues/85)
- 主题与动效：[Issue #86](https://github.com/ShaoClean/Alune/issues/86)

