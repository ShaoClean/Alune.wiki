# Agent P4：Git、文件与 Worktree 写入

[阶段 Issue #253](https://github.com/ShaoClean/Alune/issues/253) · [总计划 #248](https://github.com/ShaoClean/Alune/issues/248) · [前置 P3 #263](https://github.com/ShaoClean/Alune/pull/263) · [P4 PR #264](https://github.com/ShaoClean/Alune/pull/264)

2026-11-05，北京时间。分支 `codex/agent-p4-writes`，本地冻结提交 `18a7e6072c1f8880c14402a7f1f7c1e24e2f13dd`，P3 基线 `f171a798953dc61a8f6d367658630aa777ecb828`。本机实现、回归及性能数据来自该提交。跨平台结果在下方单独记录。

## 交付与入口

[逐入口映射](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/migration-map.json) 对照 P0 台账中的 58 个相关 HTTP 路由，覆盖 45 种写操作、预览/控制及已有读取。旧服务端与 Agent 共用操作算法；显式选择 Agent 的本机仓库只在 Agent 执行一次。没有将旧版 SSH 兼容调用当作远程 Agent 实现，生产默认未切换。

协议 1.3：`repositories.prepareWrite` 生成与资源、操作、参数、仓库和相关目标内容绑定的修订。调用者持有 UUID operationId，`repositories.write` 在同一事务预留 ID 与任务回执，再获取仓库和共享 Git 目录互斥，重新核验修订。文件/标签/交互式变基等另行核对业务预览令牌。忙时明确拒绝，取消必须同时匹配资源与操作 ID。断线后 `tasks.get({taskId: operationId})` 可查询持久结果，不自动重放。写入前后通知已登记的相关 Worktree 使其重新读取。锁的范围是同一 Agent；Git/文件系统不是跨外部进程的整体事务。

## 已验证

| 检查 | 实际结果 |
|---|---|
| Node 22.23.3，macOS arm64：协议 / SDK / Agent | 13 / 10 / 100 项通过。Agent 全套另有 3 项条件跳过：DPAPI、无桌面 Linux 凭据、需指定冻结路径的只读对照。后者指定旧检出后单独通过。 |
| 旧入口回归 | 服务端 372/372，Web 326/326；SSH 与本机兼容 269 通过、7 条件跳过。最终文件、部分操作、Worktree、变基、子模块/LFS 专项 60/60。 |
| 真实 stdio Agent 写入 | 包含已暂存保护、按块暂存、CRLF/Unicode、目标文件/索引/refs 被外部改动、标签/远端、merge/cherry-pick 冲突、交互式 reword、关联 Worktree，并发和针对单个任务的取消。提交钩子阻塞时关闭客户端，重启见 unknown，同一 ID 不再触发钩子。见仓库 packages/agent/tests/repository-writes.test.cjs。 |
| 冻结 P3 对照 | [双版本脚本](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/compare-frozen.cjs) 使用独立构建及临时仓库；15 个连续写步骤逐步对比 HEAD、refs、索引项、porcelain 和文件字节，均一致。P3 SDK → P4 Agent、P4 SDK → P3 Agent 均协商 1.2，可读，不能调用写 RPC。 |
| 本机 Electron 默认入口 | desktop:build 10/10，桌面单元 47/47。真实桌面暂存/撤销、历史与弹窗通过；完整 write/restore 在设置页第 79 行无法获取原生窗口焦点，独立重跑同样失败，restore 未执行。独立构建的未修改 P3 在同一行复现相同错误。本阶段不把桌面完整冒烟列为通过。 |
| 真实 Web | 隔离仓库在浏览器显式接入 Agent，单文件暂存、填写摘要、提交并切换历史。页面显示 P4 browser acceptance，底层 Git 历史确认只新增一条。[历史截图](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/browser-history.png)。 |
| macOS arm64 独立包 | 冻结提交打包；自带官方 Node 22.22.0，1,181 个包内文件散列通过，SQLite、PTY、临时 Keychain、恢复链与读写检查通过。包内提交后重启可查回执，重复请求被拒；无 Electron 或旧 ssh-client 依赖。 |
| 读取性能 | 相同 macOS arm64 / Node 版本、四组夹具各 20 冷/20 热，比较 P3 使用的冻结旧 HTTP 基线。首个 P4 提交 55/56，5,000 文件冷 status p95 58.93 ms，阈值 56.57 ms。延迟加载写模块后最终冻结提交 [56/56 项延迟与内存检查通过](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/read-performance.json)，采样未观察到遗留子进程；不是对写操作速度的结论。 |

## 未验证与回退

本机没有 GPG 程序；真实 SSH 签名、Git LFS 本机与 SSH 夹具已运行，GPG 签名和部分依赖外部程序的代理场景未在本机验收。P7 验收真实远端 Agent，P8 切换默认入口；切换架构不会撤销已经执行的 Git 变更。


## 跨平台放行（2026-11-05）

[PR #264](https://github.com/ShaoClean/Alune/pull/264) 的 HEAD 为 `18a7e60`，目标为 P3 的 `f171a79`。PR 事件在两者的 GitHub 临时合并提交上验证。PR 与同一 HEAD 的 push 合计 **43 个检查全部成功**；见[逐项记录](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-253/ci-final.json)。

| 工作流 | 验证结果 |
|---|---|
| [独立 Agent](https://github.com/ShaoClean/Alune/actions/runs/41971674826) | Windows x64、Linux x64、macOS arm64/x64 原生打包、包内写入与重启去重、产物上传均通过。Windows 日志确认文件边界、Worktree 互斥、提交中断后禁止重放均实际执行。 |
| [桌面回归](https://github.com/ShaoClean/Alune/actions/runs/41971674874) | 四平台 write/restore 全部通过。前述本机焦点失败保留为本机观察。 |
| [仓库终端](https://github.com/ShaoClean/Alune/actions/runs/41971674773) | Windows、macOS、Ubuntu 的 PTY 与原生包回归通过。 |
| [单元、Git 与代理](https://github.com/ShaoClean/Alune/actions/runs/41971674896) | 全部 15 项通过，含三系统本地 Git 与代理。Linux 真实本地和 SSH 的 GPG 签名、amend、标签均通过。 |
| [提交规范](https://github.com/ShaoClean/Alune/actions/runs/41971674888) | 通过。官网不在变更路径，不触发部署。 |

本阶段验收通过，PR 待审阅，未合并或发布。
