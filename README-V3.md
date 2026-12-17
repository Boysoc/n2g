# Xio’s · 江风与唱片 Ⅲ

这是 [Boysoc/n2g](https://github.com/Boysoc/n2g) 的 Astro 7 升级包，按 main 的 748cdbb 制作。这是源码升级包，需要合并到原仓库，可直接从该版本升级或覆盖前两版主题。保留你的文章、图片、草稿、CNAME 和 GitHub Pages 工作流。发布前如自行改过主题或依赖，请先比较同名文件。

## 先来一场夜游

1. 点击首页的唱片。点右下角照片，或在手机空白处左右滑动。点击曲名可打开曲目单，按文章名或曲名搜索，再点「阅读此篇」。随机按钮可以在文章之间漫游。
2. 点右上角「只看风景」，长按天空，或在电脑上按 F。再次点右上角，或按 Esc 退出。系统启用减少动态效果时会关闭动画。
3. 打开一篇文章，点「沉浸阅读」。点「宋」依次切换思源宋体、霞鹜文楷、系统黑体。也可调整字号与滚动速度。字体与字号在本机保存。手动滚动或触屏会暂停自动滚动。
4. 在「时光车站」选年份，点票根换一张，点票面阅读。年份轨道可横滑。书房里有五个故事，窗雨和灯光可以单独开关。友链星图可以切换，详细名单可按名字搜索。

初次进入、刷新或新开标签页需点击播放。同一标签页内的站内导航保留播放器。可以在曲目单关闭「随文章切换配乐」。沉浸阅读入口会播放本篇配乐，随时可用唱片面板暂停。

## 安装和预览

在原仓库另建分支。把压缩包解压到仓库根目录，合并目录并替换同名文件，保留其他文件。必须一起更新 package.json 和 package-lock.json。下方命令假设压缩包放在仓库的上一级，使用 Node.js 22.12 以上、npm 9.6.5 以上。

```sh
git switch -c preview/xio-immersive
unzip -o ../n2g-astro-immersive-v3.zip
npm ci
npm run check
npm run build
npm run preview
```

Windows 也可用解压软件合并，再执行上述四条 npm 命令。首次构建会在本机合成每篇文章的配乐，所需时间取决于处理器。相同输入的曲目会保存在本地构建缓存中。发布时只需提交源码和资源，忽略 node_modules 与 dist。原工作流会在更新 main 时将构建结果部署到 GitHub Pages。

## 新增文章

照常在 src/content/posts 下写 Markdown。文件名用英文和短横线，已有文章继续沿用原来的 slug。下面是最短可用写法。

```md
---
title: "龙头山的雪夜"
pubDate: 2026-12-17
---

风从山口吹过来，栈道上已经有了薄薄的一层白。
```

构建时按标题、标签与分类、摘要、正文开头依次匹配主题。未命中时根据月份选择。系统从内置画库取景，按文章标识、场景和动效决定动态细节与编曲。相似题材可以复用底图。新文章自带的 heroImage 或 cardImage 可以用作背景。希望每篇使用原画时，给它指定独有的 sceneImage 即可。未指定音乐会生成 MP3，无需外部音乐服务或密钥。普通发布会更新首页文章列表、归档、搜索和曲目单，首页默认按 pubDate 从新到旧取三篇非草稿。文章发布并完成构建后，唱片、题字、背景、曲目、动效随之更新，无需修改首页。

## 选哪三张唱片

- 要固定某篇，在文章开头的 YAML 里加 `featured: true`。置顶最多占三位，同为置顶时按发文时间排序，不足三位由其余新文补足。全部恢复 `featured: false` 即可回到纯时间排序。
- 点击「经典」即可听江岸、星夜、球场。经典名单在 `src/data/records.ts`，按已有文章的 slug 关联。
- 写作中请设 `draft: true`。发布时间用于排序，未来日期本身不会隐藏文章。

### 指定氛围和音乐

下列氛围和音乐字段均可选。以下示例直接使用包内文件。删去 soundtrack 一行即可按 72 拍生成新曲。

```yaml
---
title: "花开的时候"
pubDate: 2026-12-17
scene: spring
sceneImage: /river/art/crossing.webp
motion: petals
interaction: birds
soundtrack: /river/audio/stars.mp3
trackName: "花开之前"
tempo: 72
---
```

| 字段 | 用法 |
| --- | --- |
| scene | 选场景与乐器。可以仅填这一个字段。 |
| sceneImage | 自选插画或照片，优先级最高。文件放在 public/my-media/ 下时写 /my-media/文件名.webp。也接受 HTTPS 直链。 |
| motion | 覆盖默认动效，支持下表，以及 glow、confetti、pulse。 |
| interaction | 长按互动，默认 auto。上例平时落花，长按时飞起一群鸟。 |
| soundtrack | 有权使用的音频路径或 HTTPS 音频直链，建议本地 MP3。该项覆盖自动作曲。 |
| trackName | 曲名。新文章默认使用标题。 |
| tempo | 每分钟 48 至 122 拍。对自选音频只调整画面节拍，不改变播放速度。 |

| scene | 默认 motion | 场景 |
| --- | --- | --- |
| river | water | 江岸波光 |
| stars / dream | meteor | 星夜 / 梦境 |
| grass / ball | wind | 草地 / 球场 |
| station | leaves | 车站落叶 |
| study | window | 雨窗 |
| town | lantern | 小镇灯火 |
| snow | snow | 冬日飞雪 |
| spring | petals | 春日花瓣 |
| drive / peak | birds | 公路 / 山顶飞鸟 |
| midnight / cinema | rain | 夜雨 / 街角 |
| cake / lotto | glow | 烛光 / 数字 |
| campus / letter | paper | 校园 / 信笺纸飞机 |
| desktop | dust | 旧电脑浮尘 |
| code / game | signal | 代码 / 游戏 |
| stadium | confetti | 看台彩纸 |

## 长按互动

从首页或文章右上角进入「只看风景」，长按画面约半秒。也可以用键盘 F 触发。Esc 退出。电脑或手机开启减少动态效果时停用特效。

| interaction | 效果 | interaction | 效果 |
| --- | --- | --- | --- |
| auto | 跟随场景与动效 | none | 关闭长按 |
| fireworks | 烟花与倒影 | shower | 流星雨 |
| glow | 萤火 | confetti | 彩纸 |
| snow | 飞雪 | petals | 花瓣 |
| leaves | 落叶 | rain | 雨纹 |
| code | 像素 | birds | 归鸟 |
| letter | 纸飞机 | echo | 光波 |
| lanterns | 河灯 | | |

## 留言

默认启用 [giscus](https://giscus.app/zh-CN)，不需要腾讯云函数或私钥。点文章顶部的笔，或直接滚动到文末。访客可以阅读，用 GitHub 账号授权后留言。评论公开写入 [Boysoc/n2g 的 Discussions](https://github.com/Boysoc/n2g/discussions) 的 Ideas 分区。没有 GitHub 账号的读者也可以用邮件私下联系。

- 每篇以 https://n2g.cn/posts/文章标识/ 作为讨论标题。预览和正式站共用对应讨论，在私密预览上发表的留言也会公开。若文章网址未改，原有相同网址的 giscus 讨论可继续匹配。此前没有讨论的文章会在首条评论或表情出现时创建讨论。
- 如评论插件加载超时，页面会提供重试、GitHub 和邮件入口。配置可在 src/scripts/letters.ts 与 src/components/Comments.astro 中调整。
- 旧 Waline 评论没有搬迁。保留腾讯侧数据，先导出备份再考虑导入新服务。恢复 Waline 或新建支持游客的 [Waline 服务](https://waline.js.org/) 后，可在构建环境中设置 `PUBLIC_WALINE_SERVER` 为该服务的 HTTPS 公网地址并重新构建。不要放密钥。去掉此变量再构建即可切回 giscus。切换服务不会复制或删除任何评论。

## 文件位置

- src/data/album.ts 保存旧文映射与自动匹配规则。src/data/interactions.ts 决定长按效果。src/scripts/weather.ts 绘制动画。src/data/friends.ts 沿用原友链名单。
- src/music/render.mjs 在构建时写出配乐。三篇经典作品有预制音轨，其他文章与三个独立页面均可在构建时合成。播放器按需加载音频。
- 首页题字、文章封面、沉浸阅读标题和归档票面使用同款手写字体。中文字体分块加载，缺字回退到设备字体。字体与许可放在 public/river/fonts。
- 页面里的插画用于再现文章氛围。正文保留原文与配图。评论、外部链接和原文中的第三方嵌入仍取决于相应服务的可用性。
