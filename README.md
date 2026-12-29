# 豆丁 · 夜巡温室

一款可离线玩的俯视角生存构筑原型。你是夜间温室的园丁。穿过虫群收集星露，引发盛放，在五格花架上组合武器和增益芽，最后击退眠月蛾或荆棘花后。

**先试玩**　下载仓库，直接双击根目录的 [play.html](play.html)。这个文件已经包含程序、图画、三段音乐、音效和粒子。无需安装引擎、启动服务器或登录。GitHub 的文件页面只能查看源文件，请用下载按钮保存后打开。

![月光温室选角画面](docs/title.png)

**0.2 创作入口**　打开 [scale.html](scale.html) 可以直接拖动园丁和敌人测距，切换武器并导出原寸标注图。在游戏「图鉴与试炼」中导入 [晨雾花园配置包](examples/night-market.json)，可一次试用七类内容各一个新实例。关闭网页前请先导出自建内容。

## 根据你的任务选入口

| 你想做什么 | 直接看这里 |
| --- | --- |
| 看参考游戏有哪些系统、哪些关系经过实际核验 | [安装包分析与证据边界](docs/reference-analysis.md) |
| 安排下一轮工作、找优先级和验收条件 | [设计目标与路线图](docs/roadmap.md) |
| 知道地图、玩家、怪物、Boss、武器多大 | [尺寸对照台](scale.html) · [制作标准](docs/dimensions.md) · [地图图纸](docs/map-scale.png) · [角色图纸](docs/sprite-scale.png) · [武器图纸](docs/item-scale.png) |
| 单独创建园丁、场地、怪物或 Boss | [内容制作手册](docs/authoring.md) · 游戏主界面「图鉴与试炼」 |
| 查看商店相邻加成、试放和购买 | [林间小铺](docs/shop.md) |
| 给武器或敌人增加新的行为 | [程序架构与接口](docs/architecture.md) |
| 复用原声、打击音效、粒子编辑器 | [独立素材仓库 douding-fx](https://github.com/qq1339967840/douding-fx) |
| 查测试、局内数值与已知边界 | [验收记录](docs/validation.md) |

## 第一局怎么玩

1. 选青芽、月光温室和标准难度，按 Enter 开始。用 WASD、方向键或拖动移动，武器自动瞄准。空格沿朝向冲刺，能越过敌人、伤害沿途目标。
2. 靠近黄色星露会吸收，绿色还能治疗。左下角充满时自动盛放，范围伤害并消除附近敌弹。普通波次只需存活至倒计时结束。
3. 在林间小铺买装备。点击两个格子可换位，将蜂蜜放在两把武器中间，让左右都获得加成。点击已装备的物品可查看加成结果或出售。
4. 最后一波必须击败首领。地面红圈填满前避开，看到直线冲锋就横移。Esc / P 暂停，M 静音，F2 显示碰撞与射程。设置里可关震屏和伤害数字。
5. 只想看一个怪物或首领时，打开「图鉴与试炼」，选中目标直接试跑。可以派生新配置、导入 JSON、校验并导出。临时配置在关闭游戏后消失，正式新增请按[制作手册](docs/authoring.md)入库。

![首领战与场地](docs/boss.png)

## 创作示例

![独立地图编辑器](docs/editor.png)

## 目前的内容

3 位园丁 · 3 张地图 · 6 种普通怪 · 2 位三阶段首领 · 6 件武器 · 8 种增益芽 · 5 份可复用波次 · 3 档难度。月光温室、萤火水庭各 5 波，琥珀果园为 4 波短程高压路线。初版保留本机最近 20 局，无云存档、持续联网、付费或局外养成。

## 开发

Node.js 22+，本次以 Node 24 验证。构建使用 esbuild，浏览器回归使用 playwright-core 和本机 Chrome 或 Edge。使用自带配置和素材快照，单独克隆本仓库即可开发。

```sh
npm ci
npm run verify
npm run dev
```

- `npm run dev` 启动 127.0.0.1:4173，修改后刷新。`npm run build` 生成 `dist/index.html` 和 `dist/scale.html`，不覆盖已发布文件。
- `npm run new -- monsters pear-bug beetle 梨甲虫` 创建新文件。`npm run check` 检查所有 ID、取值、出生点和引用。`npm test` 可脱离浏览器执行。
- 两仓并排时，以 `npm run sync:fx` 主动更新 `vendor/fx`。先运行素材仓库测试，再回主仓库验收并提交摘要。
- `npm run test:browser` 运行浏览器回归。`npm run release` 校验、测试、构建并同步 `play.html` 和 `scale.html`。
- `npm run pack:check -- examples/night-market.json` 只校验示例，添加 `--write` 将实际创建 7 个新文件。
- 本地战绩和声音偏好依赖浏览器允许的本机存储。换浏览器、文件位置或隐私模式时可能不共享。

[0.1.0 首版存档](https://github.com/qq1339967840/douding/tree/cfab1485d3c762ad21c45d5b08eb0861dd63e4cd) · [版本记录](CHANGELOG.md)

此项目使用原创图形和游戏内容。[参考分析](docs/reference-analysis.md)仅记录安装目录的结构性观察，不需要原游戏文件。公开可读，尚未指定开源许可证。
