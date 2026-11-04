# Issue #250：P1 独立 Agent 与通信骨架

- 总计划：[Issue-248](Issue-248)；前置：[P0 基线](Issue-249)、[边界决策](Issue-249-Decisions)
- Issue：https://github.com/ShaoClean/Alune/issues/250
- PR：https://github.com/ShaoClean/Alune/pull/261（草稿，暂以 P0 PR #260 分支为 base）
- 状态：实施中，未放行；仅契约与首批纯代码提取完成。
- 日期：2026-11-04（北京时间）
- 本次代码：`3a64f1914645918c766570539ae3564687644eeb`

## 已实现

1. `packages/domain` 提供 `ResourceRef` 与从 shared 原样提取的 LFS 指针解析。编译不注入 Node/DOM 类型，不做 I/O。
2. `packages/protocol` 定义 JSON-RPC 2.0 信封、v1.0 初始化版本/能力、稳定错误与 outcome、Agent 会话/资源事件及运行时校验。
3. 运行时校验拒绝歧义信封、无效 ID、非有限数字、超过 64 层的 JSON、超过 8 MiB 的 UTF-8 帧、不同 major 和跨主机事件资源错配。
4. 旧 Socket.IO 类型移入 protocol 的 legacy-events。shared 保留既有导出；项目引用确保直接构建 shared 时先构建 domain/protocol。
5. 桌面暂存把新依赖作为本地包收集；原服务/Web/桌面调用路径保留。CI 增加 domain/protocol 工作区测试。

本次只建立契约：没有新 Agent 进程、RPC dispatch、Client SDK、事件队列或独立包。协议中的队列/块常量不代表背压已经实现；parseMessage 接受完整帧，不负责拼接 stdio 半帧。P1 的完整目标和验收继续按 issue 原文执行。

## 验证

macOS 15.5 arm64 / Node 22.23.3 / Git 2.43.1；LFS 使用 P0 校验过的任务临时 Git LFS 3.8.1。

| 命令 / 场景 | 实际结果 |
| --- | --- |
| `npm test -w @alune/protocol` | 5 通过：信封/错误往返，歧义和非法输入，UTF-8 上限/深度/循环，握手版本，事件资源归属 |
| `npm test -w @alune/domain` | 1 通过：LFS 完整指针/CRLF、重复字段、片段、超限/不安全数字 |
| `npm run build -w @alune/shared` | 项目引用构建成功 |
| `npm test -w web` | 321 通过，0 跳过 |
| `npm test -w server -- --ci --runInBand` | 33 suite / 372 通过 |
| `node --test packages/ssh-client/tests/submodules-lfs.test.cjs` | 实际本地/SSH Git LFS 11 通过，0 跳过 |
| `npm run desktop:build` | 8 task 成功；新本地包暂存与 SQLite/PTY Electron 重建成功 |
| `node scripts/smoke.mjs`（apps/desktop） | 完整 write/restore 退出 0；UI、真实本地 Git、凭据、主题和工作区跨进程恢复通过 |
| `npm ci --dry-run --ignore-scripts --offline --no-audit --no-fund` | lockfile 离线 dry-run 成功；不等于全新安装验收 |
| Prettier / `git diff --check` | 通过 |

[Web](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/web-excerpt.txt) · [server](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/server-excerpt.txt) · [LFS](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/lfs-excerpt.txt) · [构建](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/desktop-build-excerpt.txt) · [桌面](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-250/desktop-smoke-excerpt.txt)

上述是首批契约/兼容回归，不支持“P1 已完成”结论。旧服务商和账户语义未迁移，未访问私人服务器或真实令牌。

## 待完成与放行条件

- 独立 Agent CLI（serve/doctor/version）、初始化/health/version/capabilities dispatch、stdout/stderr 隔离、EOF 清理。
- agent-client browser/node 入口、请求关联、取消/断线 unknown、订阅序号、能力协商；真实进程乱序/重复/取消竞态/断线测试。
- 有界传输与事件队列、ack 背压、状态丢失后重同步，不能以无限 Buffer 或无条件重发代替。
- Windows x64、macOS arm64/x64、Linux x64 独立 Node 包；非 Electron ABI 的 SQLite/PTY 加载、真实最小 PTY 与数据库验证。
- 无 Electron 环境/全新检出/版本组合/浏览器无 Node 依赖及无依赖环证据。
- 以上完成前 P1 issue 和总计划保持未完成；旧架构默认入口不切换，P2～P9 不提前宣称完成。

## 回退

本次无用户数据迁移。回退提交即可恢复 shared 原有实现与桌面暂存列表；Wiki 为独立历史，回退时单独核对。本次保留的 legacy-events/shared 适配器直到 P9 完整验收后才退役。
