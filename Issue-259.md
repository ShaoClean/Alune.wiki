# Issue #259：Alune 产品图标重新设计

- 类型：设计／优化
- 状态：卡通角色方向探索中；已生成小月兽候选，待定稿与接入
- Issue：https://github.com/ShaoClean/Alune/issues/259
- 总方案：[Peach glow #245](Issue-245)
- 关联：[共享组件 #246](Issue-246)、[应用接入 #247](Issue-247)
- PR：未创建
- 最近更新：2026-11-04（北京时间）
- 代码参考基线：`3c05f640fcc1a04c864e47bfc2880483ad48c984`

## 背景与范围更新

用户在 Peach glow 主题与组件方案之后补充：“产品的图标也可以大胆的重新设计一个。”产品图标现纳入本轮整体视觉设计，不再受 #245 初版“图标不在范围”的限制。

设计可重新探索符号与轮廓，不要求延续当前角色头像；保留 Alune 名称与月亮意象，并与橙粉紫主题形成一致视觉。旧图标资源暂未替换，产品名称、应用身份和升级方式不因设计探索改变。

## 当前方向：Rex 式卡通角色（2026-11-04 补充）

用户进一步明确希望“类似于 Rex 的卡通人物风格”。当前优先探索原创卡通角色，不再以抽象字母图标作为主要方向；此前的“月牙 a”保留为历史备选。

### 小月兽候选

![Alune 小月兽图标概念：奶油白圆脸、月牙小角、紫色笑眼与橙粉紫底座](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/alune-moon-creature-concept.png)

- 以原创小月兽／幼年小龙为主体，采用圆脸、月牙小角、紫色椭圆眼睛、微笑与少量腮红。
- 角色大头近景，辅以小爪和月牙尾巴；奶油色柔软材质与橙粉紫底座延续 Peach glow。
- 参考 Rex 的卡通角色表达、简洁剪影和圆润高光，不复制其具体角色、字样或 BETA 标记。
- 这是一版探索稿。正式定稿需检查小角、侧鳍和尾巴是否过多，缩小后的眼睛／表情是否清楚，以及边缘清理、留白和真实平台显示。

[原始透明 PNG](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/alune-moon-creature-concept.png) · [完整提示词](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/mascot-generation-prompt.txt) · [来源与元数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/mascot-asset-metadata.json)

2026-11-04 使用内置 `image_gen` 全新生成，1254 × 1254 RGBA。已目视检查角色、表情和整体配色；尚未进行多尺寸、边缘清理、真实安装或平台资源验证。正式应用未替换图标。

## 历史备选：月牙 a


![Alune 新图标概念：象牙白的月牙 a 符号与橙粉紫柔光底座](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/alune-moon-a-concept.png)

一个厚实的象牙白符号，将月牙与小写 a 的轮廓融合。底座上方为蜜桃橙，中央为玫瑰粉，左下过渡到薰衣草紫；圆润树脂／瓷感、边缘高光与轻微投影呼应 Peach glow 的控件材质。

希望它在大尺寸下有质感、缩小后仍有明确剪影。**这属于设计目标，目前尚未完成小尺寸及真实 Dock／任务栏验证。** 目前开口形态也可能被读作带尾部的 C，需在后续比较小尺寸识别效果；不能把首稿当作最终字母识别结论。

### 附件与来源

- [原始透明 PNG](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/alune-moon-a-concept.png)：1254 × 1254，RGBA，alpha 范围 0–255。
- [完整生成提示词](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/generation-prompt.txt)。
- [来源与文件元数据](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/asset-metadata.json)。
- [附件说明](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/README.md)与[校验清单](https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-259/SHA256SUMS.txt)。

生成方式：2026-11-04 使用内置 `image_gen`，全新生成，未编辑现有角色图标。用户提供的“reg 图标”只作为前文风格方向，生成提示以文字描述橙粉紫、圆润高光材质；没有复制其角色或 BETA 标记。未指定具体底层模型版本。

原始生成文件完整保留，无裁切、缩放、抠图或格式派生。它不是矢量母版，也不是可直接发版的 `.icns`／`.ico` 资源；边缘及阴影还需检查零散像素、半透明色边与平台留白。

## 后续制作与接入

1. 优先评估小月兽的脸型、眼睛、表情和月牙小角，删减小尺寸不可辨识的细节；形成稳定角色设定与可编辑母版。月牙 a 留作备选。
2. 确认彩色立体应用图标，以及用于小尺寸、favicon、单色入口的简化版本。
3. 完成透明边缘清理与各平台留白方案。生成稿已自带圆角底座、透明外边距和阴影，不可直接叠加既有脚本的留白而不检查视觉尺寸。
4. 从同一确认母版生成桌面、应用内品牌、Web favicon 和官网现有品牌入口；官网整体布局仍不在本项范围。
5. 保留原图与回退路径，验证安装、升级后的图标缓存和实际显示。

### 已核对的代码线索

- [图标生成脚本](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/scripts/generate-icons.mjs)：当前读取 `apps/desktop/assets/alune.png`，校验方形且至少 1024px；macOS 输出额外留白。实现时核对生成稿自身留白，避免重复留白。
- [根命令](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/package.json)：`icons:generate` 与 `icons:check`。
- [桌面打包配置](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/desktop/electron-builder.cjs)：各平台图标资源消费。
- [Web 入口](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/web/index.html)：引用 `src/assets/favicon.png`。
- [官网入口](https://github.com/ShaoClean/Alune/blob/3c05f640fcc1a04c864e47bfc2880483ad48c984/apps/website/src/layouts/SiteLayout.astro)：引用站点 favicon。

## 验收标准

- [ ] 确认最终符号、比例、材质和配色，保存可编辑母版与来源。
- [ ] 16／24／32／64／128／256／512／1024px 尺寸矩阵通过，按需要提供简化版。
- [ ] 在浅色、深色和复杂桌面背景上检查透明边缘，无杂点、明显色边、裁切或过强投影。
- [ ] Dock／任务栏／快捷方式与同尺寸常见图标视觉大小协调，避免双重圆角或重复留白。
- [ ] 图标生成检查与受影响构建通过，应用内与 favicon 入口一致，安装／升级缓存得到验证。
- [ ] 分别记录 macOS、Windows、Linux 的真实显示结果；未验证的平台保留待办。
- [ ] Wiki 与品牌说明记录定稿、导出与回退；#245 汇总交付。

## 验证记录

| 日期 | 对象／场景 | 结果 |
| --- | --- | --- |
| 2026-11-04 | 内置工具生成与目视检查 | 首个概念稿已生成，原图和提示词归档 |
| 2026-11-04 | 文件元数据只读检查 | 1254 × 1254，RGBA，alpha 0–255；该检查不能证明边缘已清理或小尺寸达标 |
| 待制作 | 小尺寸矩阵、单色版、矢量母版、透明边缘 | 未运行／未交付 |
| 待接入 | 图标生成、平台打包、安装后 Dock／任务栏、缓存与升级 | 未运行；现有产品资源未替换 |

## 未决事项

两稿均为候选，当前方向为卡通小月兽。最终角色轮廓、表情、材质、明暗对比、投影强度、小尺寸简化方案和品牌接入范围随评审完善。
