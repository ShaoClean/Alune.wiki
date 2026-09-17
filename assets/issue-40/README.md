# RemoteGit 网络代理交互设计稿

直接用现代浏览器打开 `proxy-settings.html`。文件包含样式、图标及模拟交互，不需要安装依赖或连接网络。

顶部“演示状态”可切换 15 个场景；“重置演示”恢复初始状态。保存只改变当前页面的模拟配置，刷新会重置。示例地址、账号和服务器均为虚构数据，测试不会产生真实请求。

原型覆盖代理配置、认证、保存与放弃、未保存离开提醒、HTTP / SSH / 远端 Git 独立测试、转发失败、重连、运行中任务和空服务器状态。远端 Git 复用本机代理。

`screenshots/` 包含 9 张设计截图及尺寸清单；`verification.json` 记录 39 项已通过的行为及布局检查。设计对应 1440、1024、390 像素宽度，窄屏使用设置分类下拉框。

参考：LobeHub Desktop 2.2.17 的本机安装包，以及 RemoteGit development 分支 `02fee0c3ce14d6814056634b182b0e5b3e2bd4b8` 的设置布局。原型不是已实现的业务功能，真实网络和跨平台行为尚待对应 Issue 验证。

功能待办：https://github.com/ShaoClean/remote-git/issues/40

设计文档：https://github.com/ShaoClean/remote-git/wiki/Issue-40
