# Issue #258：P9 原生包、性能与退役放行

[Issue #258](https://github.com/ShaoClean/Alune/issues/258) · [PR #269](https://github.com/ShaoClean/Alune/pull/269) · [P8 候选验收](Issue-257) · [P0 阈值](Issue-249-Validation)

状态：执行删旧前验收。没有发布正式版本，未删除 apps/server、ssh-client、shared；删旧后的第二轮矩阵尚不适用。

独立包带官方 Node 22.22.0、对应平台 SQLite/PTY、源码版本与文件哈希。桌面候选同版本同平台捆绑，打包后复制并校验完整文件树，远程部署单独提供平台归档和 release.json。四个平台均需要源代码构建、独立包、实际桌面包启动及升级/恢复证据，跳过不计通过。

性能：macOS arm64，在同机 small、many-files、large-file、LFS 仓库上比较冻结旧版 HTTP/Socket.IO 和 UI 宿主 IPC 到 Agent 的 Git status、diff、50 条历史与 64 KiB 终端输出；冷为新进程，不清操作系统缓存。20 个冷样本、预热后 20 个热样本，25 ms 采样 worker 及观察到的子进程 RSS。该计时不包括实际 Chromium 绘制。
首轮[旧版](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/frozen-legacy.json)和[候选](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/first-ui.json)：延迟达标，6 个 RSS 单元超限。POSIX PTY 改用原生守护程序取代额外 Node worker；正常退出与强制中止 Agent 后的前台进程清理均实测。第一轮[打包程序交替对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/paired-first.json)：80 个延迟、RSS 与残留进程单元中仍有 5 项超过冻结阈值，此轮不能作为退役放行。

保留原始失败记录；后续复验注明 SHA、平台、实际安装版本和测量边界。P0 所有能力逐项通过、四平台升级和回退、签名/LFS/SSH/代理/协作/更新回归前，不切换默认入口。
