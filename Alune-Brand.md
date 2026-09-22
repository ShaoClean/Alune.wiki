# Alune 品牌说明

> 状态（2026-09-22）：**Alune** 是产品的唯一名称。Alune 头像已由 [PR #87](https://github.com/ShaoClean/Alune/pull/87) 合并到 `development`，桌面图标、README、favicon 与应用内品牌标识使用同一 PNG 源图；Wiki 素材已同步，见[图标实现与素材](Issue-84)。本地 Git 能力和视觉主题仍由 [Issue #82](https://github.com/ShaoClean/Alune/issues/82) 与 [#86](https://github.com/ShaoClean/Alune/issues/86) 推进。

## 名称来源

Alune（阿璐恩）的名称意象来自远方观察、协助本地执行的角色关系。这与产品希望连接的两类工作区形成了直观的架构隐喻：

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

Alune 以统一工作区承载本地与远程仓库能力，并保留对 SSH 远程工作区的深度支持。用户文档应明确标注能力的实际状态，避免由品牌定位推断出尚未交付的功能。

## 视觉方向：头像与月亮方案

名称带来的视觉关键词包括月亮、月相、月光、夜空、轨道和安静专注的工作氛围。应用图标已采用 Alune 头像；月亮意象继续用于主题与动效的探索：

| 项目 | 当前结论 | 跟踪入口 |
| --- | --- | --- |
| 产品名称 | 已确定使用 **Alune** | [#82](https://github.com/ShaoClean/Alune/issues/82) |
| 应用图标 | 已采用 Alune 头像并完成产品接入；原两套概念稿的完整比较记录未随 PR 交付 | [#84](https://github.com/ShaoClean/Alune/issues/84) |
| 主题与动效 | 探索月光、夜空、月相渐变、轨道和微光；需支持浅色/深色、无障碍对比度与减少动态效果 | [#86](https://github.com/ShaoClean/Alune/issues/86) |
| 当前图标 | 原 Git 工作区图标已替换为 Alune 头像；源图、1024px 桌面图标与 64px favicon 见[素材页](Issue-84) | [#84](https://github.com/ShaoClean/Alune/issues/84) |

视觉设计应在小尺寸 Dock、任务栏、标题栏和安装包场景保持清晰，不依赖文字；月亮意象可以与 Git 工作区、连接或同步产生适度联想，但装饰不能替代加载、同步、失败等状态反馈。图标实现、验证依据及发布前待核验项见 [Issue #84 记录](Issue-84)；主题与动效继续由 #86 跟踪。

<p align="center">
  <img src="https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-84/icon.png" width="128" height="128" alt="Alune 当前头像图标（PR #87）" />
</p>

图标由 `apps/desktop/assets/alune.png` 生成，Wiki 保存 PR #87 合并版本的素材快照。修改源图后需重新生成产品资源，并同步本页和[素材页](Issue-84)。

## 使用规范

1. 标题、导航、说明、截图替代文字、应用界面和其他用户可见内容统一使用 **Alune**。
2. 仓库、Issue、PR、Wiki 与附件链接统一使用 `ShaoClean/Alune`。
3. 对本地 Git、图标和主题状态的描述必须链接对应 Issue，并区分“已确认”“已实现”“待验收”。
4. 截图和原型中的产品名称应与 Alune 保持一致，并记录实际版本和采集日期。
5. 新增页面发布前搜索名称、链接、下载文件和附件内容，避免同一页面出现不一致的品牌标识。

更完整的页面、附件和回退流程见[设计文档编写与维护](Contributing)。

## 关联

- Parent：[Issue #82：产品名称评估与本地 Git 定位](https://github.com/ShaoClean/Alune/issues/82)
- 图标设计：[Issue #84](https://github.com/ShaoClean/Alune/issues/84)
- 本页任务：[Issue #85](https://github.com/ShaoClean/Alune/issues/85)
- 主题与动效：[Issue #86](https://github.com/ShaoClean/Alune/issues/86)
