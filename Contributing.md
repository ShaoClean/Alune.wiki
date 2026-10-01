# 设计文档编写与维护

## 品牌表述

- 用户可见内容、导航、标题和截图替代文字统一使用 **Alune**。
- 仓库、Issue、PR、Wiki 和附件链接统一使用 `https://github.com/ShaoClean/Alune`。
- 本地 Git、图标和主题的进度必须区分已确认、已实现与待验收。统一口径见 [Alune 品牌说明](Alune-Brand)。
- 发布前搜索页面、附件说明和可下载原型，确保产品名称与链接一致。

## 存放范围

功能、优化、缺陷修复的背景、方案、取舍、验收记录及配套截图/附件统一保存在 Wiki。代码仓库保留 README、贡献与发布指南、现行配置说明、源代码、测试与测试必需的 fixtures。设计文档不再以完整副本回存代码仓库。

## UI 规范维护

应用与官网的 UI 设计、开发和审阅统一引用 [UI 规范](UI-Guidelines)；[弹窗系统](UI-Dialogs)是其中的专项。修改前先区分继承基线、全局规范扩展与官网适配，核对[实现差异](UI-Guidelines#implementation)，不能将规范目标写成已实现行为。

通用视觉规则在 UI-Guidelines 维护，弹窗结构和风险确认在 UI-Dialogs 维护，业务方案及实际验收仍关联对应 Issue。扩展现有规范时保留稳定页面地址和附件链接，记录来源修订、参数差异及日期；无需为单纯索引或文档整理制造空白业务设计。界面实现另行按下述流程关联 Issue／PR，并执行[规范验收清单](UI-Guidelines#maintenance)。

## 页面与附件命名

- 设计主页面使用 `Issue-<编号>`，例如 `Issue-25`；验收记录可拆为 `Issue-25-Validation`。URL 使用稳定的英文名称，页面正文标题写中文。
- 尚无 Issue 的新设计先创建 Issue；迁移的历史资料可用 `Archive-<主题>`，历史 PR 验收可用 `PR-<编号>-Validation`。
- 图片及附件放在 Wiki Git 仓库的 `assets/issue-<编号>/` 中，文件名简短且可辨认。只保留有助于理解或复验的脱敏资料，大型安装包和构建产物使用 Release。
- 页面之间使用 `[设计](Issue-25)`；代码引用使用包含提交 SHA 的 GitHub URL。图片和 JSON 等附件使用 Wiki 原始文件 URL，例如 `https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-21/providers-wide.png`。不得引用本机绝对路径或已删除的主仓库附件路径。

## 新建与更新流程

1. 复制[设计模板](Design-Template)，填写 Issue、状态、背景、目标、方案、验收标准和关联 PR。缺陷还需记录复现、根因和回归范围，未确认内容明确写“待确认”。
2. 将页面加入[功能与优化](Feature-Designs)或[缺陷修复](Bugfix-Designs)索引；必要时同时收录。
3. 在 Issue 正文的“设计文档（Wiki）”和 PR 模板的同名章节放入页面完整 URL；Wiki 页面反向链接到 Issue 和 PR。
4. 实现变更时同步更新设计和验收，记录代码提交、系统/架构、命令、实际结果、未验证项与日期。历史失败或未验证项不可直接改为通过；补充新记录说明验证依据。
5. 保存并检查索引、页面、图片和附件可访问。PR 审阅时提供 Wiki 页面的修订链接或 Wiki commit SHA，确保审阅者能定位当时版本。代码 PR 不会自动包含或回滚 Wiki 修改。

无维护权限的贡献者可先在 Issue / PR 中提供设计草案和附件，由维护者整理进入 Wiki，再补上双向链接。无需为小改动制造空白设计文档；没有独立设计时在 PR 中注明“不适用”及原因。

## 本地维护与回退

Wiki 与代码仓库是独立的 Git 仓库。可直接编辑页面；带附件的更新推荐在代码仓库之外克隆 Wiki：

```sh
git clone https://github.com/ShaoClean/Alune.wiki.git alune-wiki
cd alune-wiki
git pull --ff-only
# 编辑 Issue-<编号>.md、索引及 assets/issue-<编号>/ 下的文件
git add Issue-25.md Feature-Designs.md
git commit -m "docs: update issue 25 design"
git push origin HEAD
```

命令中的文件名仅为示例，按实际改动添加页面、验收记录和附件。推送前检查 `git diff --check` 及链接/图片。需要回退时在 Wiki 历史页恢复对应修订，或用 `git revert <commit>` 再推送；不要重写协作者的历史。

从代码仓库删除旧文件只减少当前检出和未来增长，不会缩小已有 Git 历史。历史清理另行评估，不属于 Issue #25。
