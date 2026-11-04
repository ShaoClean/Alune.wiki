# Issue #249：界面行为与系统集成逐项核对

- [总台账](Issue-249) · [验收基线](Issue-249-Validation) · [边界](Issue-249-Decisions)
- Issue：https://github.com/ShaoClean/Alune/issues/249；PR：https://github.com/ShaoClean/Alune/pull/260
- 业务基线：3c05f640；本页是迁移去向与验收场景审计，不是全部界面已逐项动态验收。

共 888 个 JSX/对象回调/监听入口，分布 74 个源文件。原 826 个 JSX 回调之外新增识别 32 个对象回调和 30 个监听器。每个条目在 [完整台账 JSON](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-249/ledger.json) 中保留源码行、回调表达式/调用、uiBehavior 和 acceptanceCaseId；uiBehaviors 定义明确行为、去向、旧测试引用与缺失用例。

源文件名在测试中出现只证明可追溯引用。部分测试是源码约束/SSR/纯函数检查，不能当成鼠标键盘动态通过。没有直接引用的控件明确列出缺口；每个控件已有验收场景，不以“以后决定归属”搁置。

| ID / 旧文件 | 业务去向 | 必须保持并对照的行为 |
| --- | --- | --- |
| UI-001 / [appearance.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/appearance.ts) | shell | 系统深浅色与减少动态效果变化触发重新应用主题，不重置用户偏好 |
| UI-002 / [AlunePopconfirm.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/AlunePopconfirm.tsx) | shell | 确认与开闭回调转交统一确认壳；取消不触发业务写入 |
| UI-003 / [AmendCommitDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/AmendCommitDialog.tsx) | changes, extensions | 加载上次提交信息、编辑、保存、失败重试和关闭；提交使用 HEAD 快照并保留签名 |
| UI-004 / [BlameView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/BlameView.tsx) | history | 提交详情重试、旧版本选择、上一版本追溯、忽略空白/ignore-revs、分页更多版本和跳转提交 |
| UI-005 / [BranchPicker.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/BranchPicker.tsx) | refs, shell | 加载/搜索分支、键盘移动/选择、Esc关闭、创建分支入口；切换失败保持当前分支 |
| UI-006 / [BranchesView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/BranchesView.tsx) | refs, conflicts | 分支列表刷新、新建、切换、重命名、删除、合并；确认取消和远程/本地分支区分 |
| UI-007 / [ChangesView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/ChangesView.tsx) | changes, diff, files, ai, extensions | 改动筛选/分组折叠、单项/批量暂存取消、放弃/新增删除预览、忽略目录、进入嵌套仓库、冲突已解决、提交/amend/AI生成取消撤销和草稿 |
| UI-008 / [CodeView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/CodeView.tsx) | shell, diff | 代码滚动位置缓存与淘汰，重新打开文件保留位置，不把视图缓存迁入 Agent |
| UI-009 / [CollectionViewSwitch.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/CollectionViewSwitch.tsx) | repositories, shell | 卡片/列表/总览选择持久化，切换视图保留仓库数据和筛选 |
| UI-010 / [ConflictOperationBar.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/ConflictOperationBar.tsx) | conflicts | 显示当前 Git 操作、继续/跳过/中止及确认，错误保留冲突现场 |
| UI-011 / [ConflictResolver.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/ConflictResolver.tsx) | conflicts, diff | 逐块/整文件选择、暂存标记解决、聚焦与关闭；快照变化拒绝写入 |
| UI-012 / [CreatePullRequestDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/CreatePullRequestDialog.tsx) | reviews, ai, refs | 创建预览、目标/草稿选择、先推送、既有PR跳转、标题正文编辑、AI生成/取消/撤销、创建单次执行 |
| UI-013 / [CreateTagDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/CreateTagDialog.tsx) | refs, extensions | 轻量/附注标签、目标提交/信息编辑、创建与取消；签名由 Git 配置决定 |
| UI-014 / [DeleteNewFileDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/DeleteNewFileDialog.tsx) | changes, files | 加载删除范围预览、失败重试、确认和取消；陈旧 revision 不删除变化后内容 |
| UI-015 / [DiffViewer.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/DiffViewer.tsx) | diff, shell | 统一/并排、整文件/片段、改动前后导航、专注/全屏/关闭与键盘/滚动焦点恢复 |
| UI-016 / [DiscardChangesDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/DiscardChangesDialog.tsx) | changes | 预览可放弃范围、是否含未跟踪、强确认、重试/取消；保留暂存内容和部分失败反馈 |
| UI-017 / [FilesView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/FilesView.tsx) | files, history, shell | 懒加载/展开折叠/键盘树、路径打开、预览重试、Markdown渲染源码切换/相对跳转、Blame版本/提交跳转、复制与面板宽度 |
| UI-018 / [FindWidget.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/FindWidget.tsx) | shell, diff, history, files | Cmd/Ctrl+F作用域、F3/Shift+F3、大小写/单词/正则、Esc关闭及回焦；输入框/终端不被抢快捷键 |
| UI-019 / [GitOperationNotice.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/GitOperationNotice.tsx) | refs, conflicts | 取消当前 Git 任务，取消失败可见，不能假定取消已撤销提交 |
| UI-020 / [HistoryFilterBar.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/HistoryFilterBar.tsx) | history | 提交信息/哈希、作者、日期、文件/目录、跟踪重命名、分支范围、应用和清除筛选 |
| UI-021 / [HistoryView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/HistoryView.tsx) | history, conflicts | 分页/滚动与键盘选择、提交签名重试、从选中提交交互式变基、过滤刷新保持选择 |
| UI-022 / [HistoryWorkspace.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/HistoryWorkspace.tsx) | history, diff, refs, shell | 选提交/文件、重命名跟踪文件、跳转/加载重试、分割拖动、Diff专注/关闭、提交标签创建与布局保存 |
| UI-023 / [ImageDiffView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/ImageDiffView.tsx) | diff, files | 图片加载尺寸、加载失败占位与前后版本展示；不向UI传任意不安全远程路径 |
| UI-024 / [InteractiveRebaseDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/InteractiveRebaseDialog.tsx) | conflicts | 预览/重试、移动顺序/拖放/键盘、pick等动作、确认执行与取消；执行前校验 todo 基线 |
| UI-025 / [Layout.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/Layout.tsx) | workspace, shell, repositories | 设置/工作区导航、标签保活/关闭/排序、移动侧栏、面板布局、快捷键、焦点/草稿/搜索保留和删除仓库协调 |
| UI-026 / [LayoutSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/LayoutSettings.tsx) | shell | 面板尺寸/可见性/紧凑模式调整与重置，关闭后应用偏好保持 |
| UI-027 / [MarkdownPreview.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/MarkdownPreview.tsx) | files, shell | 资源错误/回退、锚点滚动、仓库相对文件打开、外链策略和图片限制 |
| UI-028 / [OpenLocalRepository.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/OpenLocalRepository.tsx) | repositories, shell | 原生目录选择/取消、手输路径检查、Enter预检、确认打开与错误重试；选择器属于桌面 |
| UI-029 / [PanelResizeHandle.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/PanelResizeHandle.tsx) | shell | 指针捕获拖动/释放、键盘改变尺寸、最小最大边界和焦点可达 |
| UI-030 / [PullRequestActions.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/PullRequestActions.tsx) | reviews | 加载可用动作、审查/合并/关闭/重开等确认、方法/正文编辑、失败反馈，未知结果禁止自动重发 |
| UI-031 / [PullRequestDetails.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/PullRequestDetails.tsx) | reviews, diff, shell | 列表/详情重试、文件分页/选择、行评论选择、键盘页签、辅助详情折叠、返回/打开/刷新 |
| UI-032 / [PullRequestsView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/PullRequestsView.tsx) | reviews, accounts | 远端/服务商/命名令牌绑定、列表筛选分页、详情返回、创建与刷新、移除/替换凭据；不把密钥交给远端 |
| UI-033 / [RebaseOperationNotice.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RebaseOperationNotice.tsx) | conflicts | 管理中的变基状态/事件刷新、冲突文件/内容/快照选择、继续/跳过/中止确认与错误展示 |
| UI-034 / [RemotesView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RemotesView.tsx) | refs | 列出/刷新、复制URL、添加远端、输入和取消；远端配置由仓库主机 Agent 写入 |
| UI-035 / [RepositoryContextNotice.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryContextNotice.tsx) | repositories, changes, history | 缺作者/远端/浅克隆提示、作者姓名邮箱保存、加深历史/重试和跳转远端页 |
| UI-036 / [RepositoryDetailStrip.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryDetailStrip.tsx) | repositories | 仓库详情摘要、打开和刷新，离线/陈旧状态不能冒充实时成功 |
| UI-037 / [RepositoryExtensions.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryExtensions.tsx) | extensions | 子模块状态、初始化/更新/同步和打开、LFS状态与依赖反馈；动作完成刷新 |
| UI-038 / [RepositoryIdentity.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryIdentity.tsx) | repositories, shell | 仓库身份弹层、触发器传递、Esc/外部弹窗下关闭与焦点不冲突 |
| UI-039 / [RepositoryOverview.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryOverview.tsx) | repositories | 统计日期/页码、采集/取消/重试、趋势详情、待处理筛选、打开仓库；状态缓存区分陈旧/失败 |
| UI-040 / [RepositorySwitcher.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositorySwitcher.tsx) | workspace, shell | 已开仓库搜索/切换、其他页面入口、键盘/关闭/回焦与打开次序 |
| UI-041 / [RepositoryTabs.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryTabs.tsx) | workspace, shell | 选择/关闭/批量关闭命令、拖动/Alt方向移动、横向滚动、边缘自动滚动、Esc取消、Shift+F10菜单与回焦 |
| UI-042 / [RepositoryToolbar.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/RepositoryToolbar.tsx) | repositories, refs, extensions, terminals, shell | 视图页签、分支切换、签名设置、终端显示、刷新、pull/push/fetch/push tags/force-with-lease菜单、进度取消 |
| UI-043 / [SigningSettingsDialog.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/SigningSettingsDialog.tsx) | extensions | 签名格式/密钥/启用设置、读取失败重试、保存和关闭；不修改系统密钥 |
| UI-044 / [StashesView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/StashesView.tsx) | refs, diff | 列表刷新、查看差异、新建含未跟踪选项、apply/pop/drop、预览关闭与失败反馈 |
| UI-045 / [TagsView.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/TagsView.tsx) | refs, extensions | 本地/远端标签、搜索、创建、推送单项/全部、删除本地/远端、切换detached/新分支及强确认 |
| UI-046 / [TerminalWorkspace.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/TerminalWorkspace.tsx) | terminals, workspace, shell | 创建/选择/关闭/全部会话、仓库切换、输出保留、大小拖动/键盘、复制目录/选区/粘贴、Ctrl+Backquote和beforeunload/退出确认 |
| UI-047 / [UpdatePanel.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/UpdatePanel.tsx) | updates, shell | 检查/下载/取消/安装/打开/显示安装包和状态/错误；关闭面板不丢下载任务 |
| UI-048 / [WorkspaceFileMenu.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorkspaceFileMenu.tsx) | files, history, shell | 鼠标/Shift+F10上下文菜单、复制路径、文件历史、重命名/删除预览、名称编辑/确认/重试、Esc/失焦关闭回焦 |
| UI-049 / [WorkspaceRepositoryActions.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorkspaceRepositoryActions.tsx) | repositories, terminals, shell | 仓库操作菜单/复制路径/移除确认/失败重试；有终端需协调关闭，取消不删除注册 |
| UI-050 / [WorkspaceStatusBar.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorkspaceStatusBar.tsx) | workspace, terminals, hosts, shell, updates | 导航/设置/终端/连接状态/更新入口，计数和提示保持与当前资源一致 |
| UI-051 / [WorkspaceTree.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorkspaceTree.tsx) | workspace, repositories, hosts, shell | 连接/仓库折叠、打开/移除、键盘与拖动排序、边缘滚动、Esc取消和列表重试 |
| UI-052 / [WorktreesMenu.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorktreesMenu.tsx) | worktrees, shell | 打开/关闭关联Worktree面板、定位和边界测量、键盘事件不穿透 |
| UI-053 / [WorktreesPanel.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/WorktreesPanel.tsx) | worktrees | 列出/刷新/打开Worktree、本地创建/删除、名称路径输入、菜单/取消/失败；远端创建删除仍是P7增量 |
| UI-054 / [AccessTokenSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/AccessTokenSettings.tsx) | accounts, shell | 命名令牌搜索/使用关系、创建编辑/替换值/显隐、保存修订冲突、删除确认与返回焦点 |
| UI-055 / [AppearanceSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/AppearanceSettings.tsx) | shell | 应用主题/动态效果偏好更新并保持其他设置 |
| UI-056 / [CodeAppearanceSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/CodeAppearanceSettings.tsx) | shell | 代码主题选择/导入JSON/删除、字体大小、示例、恢复默认和缺字体提示 |
| UI-057 / [CommitSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/CommitSettings.tsx) | ai, shell | 默认服务商/模型、语言/格式/补充提示、修订保存/重载、无模型内联提示及管理入口 |
| UI-058 / [LoggingSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/LoggingSettings.tsx) | diagnostics, shell | 等级/保留/目录配置、保存重试、复制/选择/打开目录和日志窗；目录选择留桌面 |
| UI-059 / [ProviderSettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/ProviderSettings.tsx) | ai, accounts, shell | 服务商搜索/选择/草稿、密钥显隐/保存、测试/模型发现/取消、模型新增编辑删除、窄屏列表详情回焦 |
| UI-060 / [ProxySettings.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/ProxySettings.tsx) | proxy, shell | 代理协议/地址/作用域/认证编辑保存、HTTP/SSH/Git测试和取消、连接重连、陈旧revision与未保存离开保护 |
| UI-061 / [SettingsCenter.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/settings/SettingsCenter.tsx) | shell, ai | 分类导航、配置载入失败重试、窄屏分类与返回工作区，不卸载工作区业务输入 |
| UI-062 / [useDiffChangeNavigation.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/useDiffChangeNavigation.ts) | diff, shell | 滚动更新当前改动位置，前后跳转和同步导航状态 |
| UI-063 / [usePartialDiff.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/components/usePartialDiff.tsx) | diff, changes | 按行/块选择、键盘上下文菜单、暂存/取消/放弃确认、取消选择、陈旧快照失败与刷新 |
| UI-064 / [useToolbarTier.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/hooks/useToolbarTier.ts) | shell | 窗口变化更新工具栏密度，不改变业务可达性 |
| UI-065 / [useWorkspaceLayout.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/hooks/useWorkspaceLayout.ts) | shell | 窗口变化重新约束布局尺寸，保留保存偏好 |
| UI-066 / [clientErrors.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/logging/clientErrors.ts) | diagnostics | 浏览器error/unhandledrejection上报、去重与脱敏，不泄露provider凭据 |
| UI-067 / [ConnectionsPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/ConnectionsPage.tsx) | hosts, terminals | 连接鉴权方式、创建/表单校验、测试、列表刷新、删除和终端影响确认、进入主机仓库 |
| UI-068 / [LogViewerPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/LogViewerPage.tsx) | diagnostics, shell | 等级/来源/文本筛选、暂停/继续、清屏/复制、目录打开、展开详情、滚动跟随与Cmd/Ctrl+F |
| UI-069 / [PullRequestCenterPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/PullRequestCenterPage.tsx) | reviews, accounts, workspace, shell | 跨仓库聚合/来源授权/令牌选择、provider/account/state/project筛选、分页取消重试、详情深链接/来源重新确认、窄屏抽屉 |
| UI-070 / [RepositoriesPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/RepositoriesPage.tsx) | repositories, hosts, workspace, shell | 卡片/列表视图、来源/排序/搜索、打开/移除/刷新、选择本地、SSH扫描路径/结果添加及完成关闭 |
| UI-071 / [RepositoryBranchesPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/RepositoryBranchesPage.tsx) | repositories, refs, shell | 紧凑分支总览、搜索/来源过滤、行选择、批量/单项状态刷新和打开仓库 |
| UI-072 / [RepositoryDetailPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/RepositoryDetailPage.tsx) | repositories, diff, history, refs, conflicts, files, extensions, shell | 工作区协调：选文件/提交/视图、刷新/取消、同步远端/分支选择与确认、冲突/变基状态、Diff全文/按行/滚动和面板布局 |
| UI-073 / [RepositoryStartPage.tsx](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/pages/RepositoryStartPage.tsx) | repositories | 空/失败仓库入口重试列表加载，不把失败渲染成空列表 |
| UI-074 / [terminalStore.ts](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/src/stores/terminalStore.ts) | terminals, shell | 真实xterm输入/resize/ack背压、输出保留、粘贴/复制、Ctrl+Shift+F6退出终端焦点、快捷键隔离、资源销毁 |

## 桌面系统能力（P8/P9）

| 原入口 | 目标/数据归属 | 验收场景 |
| --- | --- | --- |
| main.cjs BrowserWindow、nativeTheme、日志窗 | 留 desktop main/preload；仅展示偏好归客户端 | sandbox/contextIsolation、主题背景、日志独立窗、关闭/重开保持安全边界 |
| main.cjs backend.start / get(ProxyService) / closeBackend | agent-launcher + client；不再直接获取业务service | 独立Agent就绪/启动失败/EOF/退出回收，旧入口保留至P9 |
| ai-secret-storage.cjs safeStorage | 受控迁移桥 → Agent SecretStore | 解密/备份/校验/单写者切换；不写明文临时文件；原生存储不可用明确报错 |
| workspace-preferences.cjs + workspace load/save/save-sync/clear | workspace业务状态与客户端偏好分离 | 退出同步保存、进程/端口变化恢复、关闭确认取消后不丢草稿/终端 |
| workspace:choose-directory / logs:choose-directory | 留桌面受信任IPC | 原生选择/取消/错误，拒绝非主frame或不可信origin；Agent只接收已确认路径 |
| setWindowOpenHandler / will-navigate / external-links.cjs | 留桌面URL策略 | 允许HTTP(S)外链系统打开，拒绝文件/脚本协议和窗口导航逃逸 |
| clipboard-permissions.cjs | 留桌面权限适配 | 仅应用页面允许写剪贴板，不将系统权限绕到Agent协议 |
| update-service / mac-updater / electron-updater-adapter / mac-installer / update-ipc | 留桌面更新状态/安装器；网络代理用Agent端口 | 检查/取消/校验/重启/失败恢复、平台包/安装升级及数据保留 |
| terminal:shutdown-request/response + native fallback dialog | 桌面确认 + Agent终端任务退出协调 | 有会话退出需确认；取消保留会话，确认杀进程；无响应超时不能直接丢失用户决定 |
| 日志路径打开/复制/日志订阅 | Agent diagnostics + 桌面路径/窗口能力 | 脱敏、目录限制、多窗口同源、批量事件与关闭回收 |

## 纯模块、状态与样式

未直接渲染控件的 hooks/stores、共享纯函数、DTO、CSS/主题/图标由原始 source/export/method 条目及上述使用方共同覆盖。客户端布局、滚动、选择、反馈与未提交输入保留客户端；持久业务身份/配置归 Agent。`packages/ui` 保持纯 UI 包，官网独立；迁移不得将其与 Electron、SSH 或凭据模块耦合。样式无协议入口，按既有 UI/官网检查和桌面/浏览器场景保持。

## 放行解释

P0 证明的是现状可追溯、每个入口有目标及可执行验收场景，并记录已有/缺失测试和代表性基线。P0 不证明新协议行为，不能把 888 个回调计数写成 888 个功能测试通过。新旧逐能力对照、真实跨平台安装/升级与所有 UI 回归仍是 P1～P9 的放行条件。
