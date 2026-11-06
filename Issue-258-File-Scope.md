# P9：SSH 仓库外文件目录授权

[总放行记录](Issue-258) · [冻结版边界对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/83ed72c-ssh-scope.json)

2026-11-06，维护者已决定保留 SSH 仓库外文件访问能力，要求明确授权目录、区分读取/读写并可撤销。本轮真实 GitHub/GitLab 写入验收复用 [P6 原始平台证据](Issue-255)，结合本轮隔离服务回归，不向真实平台新增写入。

候选实现通过当前 SSH 连接上的远端 Agent 授权规范目录，返回随机 ID、Agent 身份及权限。授权限定当前协议会话；断线、窗口通道关闭或 Agent 退出后失效，重新连接不自动恢复，也不跨主机或窗口复用。连接页的“目录授权”提供绝对目录输入、默认读取权限、明确读写选择和逐项撤销入口。不会自动授权父目录或主目录。

三条旧接口在候选 fileApi 中继续保留：已登记仓库沿用仓库读写；仓库外路径匹配已明确授权目录后使用 files.list/read/write。禁止上级路径、绝对相对混用、符号链接/junction 逃逸和 .git；写入校验最近读取的版本，并按规范目标串行，旧版本冲突拒绝。UTF-8 文本上限 4 MiB、单目录最多 10,000 项；超过限制明确报错，不截断后冒充完整内容。已开始而结果不明的写入不自动重放。

[2d28c0f 四平台原生授权](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-file-access-native.json)与[本机冻结版授权后对照](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/2d28c0f-authorized-files.json)已通过。授权前拒绝是已决定的权限策略调整，不声明与冻结版无条件访问等价；本轮 162 个成对场景覆盖 127/127 个旧 HTTP 操作；该计数包含已接受的授权策略调整，不抹去先前 124/127 的历史记录。授权窗口本身的完整四平台回放继续单独收集。默认入口和旧实现仍保留。
