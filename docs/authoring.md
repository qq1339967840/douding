# 内容制作手册

## 两种入口

**先在游戏内试做**。打开「图鉴与试炼」，选择对应类别和模板，点「派生新配置」。填入新 ID 和名称，修改参数或读取本机 JSON，点「校验并添加至图鉴」。选中刚添加的条目，固定种子后进入试炼。退回温室，再去图鉴点「保存 JSON」。导入内容只在当前页面有效，不会覆盖项目文件。每份编辑内容限 32 KB。

**正式入库**。把导出的 JSON 放入 `content/类别/ID.json`。也可在项目根目录执行 `npm run new -- 类别 新ID 模板ID 显示名`。所有类别的 ID 必须全局唯一，以小写字母开头，只用小写字母、数字、连字符，最长 36 字符。文件名必须与 ID 一致。创建命令采用独占写入，保护已有内容。重新执行 `npm run verify`，打开新生成的 `dist/index.html`。

## 单独创建的最小步骤

| 类别 | 示例命令 | 第一批要改的字段 | 独立验收 |
| --- | --- | --- | --- |
| 园丁 | `npm run new -- heroes lime mint 青柠` | hp、speed、dash、weapon、passive、value、trait、tint | 图鉴开完整路线，暂停看初始武器，核对被动 |
| 地图 | `npm run new -- maps grove garden 雾林` | theme、obstacles、waves、danger、boss | F2 查出生点，跑到末波确认首领 |
| 普通怪 | `npm run new -- monsters pear-bug beetle 梨甲虫` | brain、r、hp、speed、power、reward、tip | 30 秒单种敌人试炼，观察预警与命中 |
| 首领 | `npm run new -- bosses eclipse luna 食月蛾` | r、hp、phases 中的 at、interval、pattern、summon | 直接进首领战，至少看一次阶段切换与召唤 |
| 武器 | `npm run new -- weapons acorn seed 榛果弩` | style、power、period、range、count、spread、pierce、price | 试炼把它替换为起始武器，F2 查射程 |
| 增益芽 | `npm run new -- buds syrup nectar 糖浆` | stat、value、price、tip | 试炼装在首武器左侧，暂停对比伤害 |
| 波次 | `npm run new -- waves rush swarm 暖风` | duration、limit、interval、spawns | 单波试炼，检查入场顺序和场上上限 |

示例是独立的，执行其中一行即可开始。园丁和地图能在主界面直接选择。武器和芽参加商店抽取。怪物、波次、首领需要打通下述引用后才会出现在指定的正式路线。

## 示例任务：让新怪出现在新地图的第二波

1. 用上表的命令创建 `pear-bug`、`rush`、`grove`。打开 `content/monsters/pear-bug.json`，将 brain 改为 charge，生命设为 36，速度设为 98，更新 tip，保留已有 sprite 先验行为。
2. 在 `content/waves/rush.json` 的 spawns 数组中新增 `{"monster":"pear-bug","weight":3,"after":5}`。保留至少一条 after 为 0 的记录。weight 是可用候选之间的相对权重，after 是从本波开始计算的秒数。
3. 打开 `content/maps/grove.json`，将 waves 第二项改为 rush，保留末项 dawn。只有最后一波允许 duration 为 0，含义是等到击败该地图首领。若同时添加 eclipse，则将该地图的 boss 改为 eclipse。
4. 运行 `npm run check`。先用图鉴直接测试梨甲虫，再单测暖风，最后从雾林第一波进入第二波。对照原有月光温室，确认其第二波仍为原记录。
5. 保存正常难度和固定种子的一组结果，复核拥挤、边界、贴图和首领血线。提交新增的三个文件以及对应测试。若刷新未生效，先确认打开的是 dist 里的新构建。

## 字段词典

| 类别 | 已登记行为 | 语义 |
| --- | --- | --- |
| 怪物脑 | chase、charge、trail、shoot、weave、tank | 追击、直线突进、留下伤害区、保持距离散射、摆动追踪、近距震地 |
| 首领攻击 | fan、ring、dash、summon、rain、quake | 定向扇射、整圈弹幕、锁定冲刺、召唤、延迟落点、震地 |
| 武器 | bolt、sweep、chain、orbit | 弹道、扇形挥砍、连锁、环绕 |
| 左右增益 | power、haste、crit、range | 相邻武器伤害、攻速、暴击率、距离。放在两把武器中间可同时影响两把 |
| 全局增益 | guard、stride、thorns、pulse | 减伤、移速、冲刺伤害、盛放威力与范围 |
| 角色特性 | bloomHeal、dashDamage、dewAffinity | 盛放回复固定生命、冲刺伤害倍率、吸取半径倍率且充能从 6 减为 4 |
| 主题 | moon、lake、amber | 夜间温室、莲池庭院、秋日果园。障碍随主题换外观 |
| 视觉 | sprout、ember、dew、bug、bee、slug、shroom、wisp、shell、moth、rose | 由绘制层按键选择造型，和数值 ID 分开 |

**首领阶段示例**。第一段 at 必须等于 1，之后严格递减，最多 8 段。interval 是两次启动施法的基础间隔，实际还受正在执行的招式约束。pattern 从头依次轮转。含 summon 时必须指定已注册的怪物。

```json
[
  { "at": 1, "interval": 2.7, "pattern": ["fan", "dash"] },
  { "at": 0.55, "interval": 2.1, "pattern": ["ring", "summon", "rain"], "summon": "sting" }
]
```

## 什么时候需要代码

- 全新的怪物脑需要更新 `src/core/enemies.js` 的行为表和 `registry.js` 的 brains。攻击原语在 `patterns.js` 执行，预警在 `art/battle.js` 的 telegraph 中绘制。测试应覆盖进入、预警结束、死亡取消和重入。
- 全新图形需要在 `art/sprites.js` 或 `art/items.js` 登记。先看[尺寸表](dimensions.md)，保持锚点与碰撞一致。当前图鉴只能选择已有图形键，不能把脚本写进 JSON。
- 真正新机制如反弹、召唤物继承属性或持续中毒，需要补生命周期和上限测试。不要把运算放到按钮、粒子或音效代码中。
- 在命令行引用不合法时，检查报错中出现的分类、文件 ID 和字段。先修数据，再决定是否新增枚举。禁止用跳过校验来掩盖断开的引用。
