# 内容制作手册

## 第一次制作，先跑通示例包

准备 [play.html](../play.html) 和 [examples/night-market.json](../examples/night-market.json)。本地浏览器即可操作。**关页或刷新前先导出自建内容**，图鉴里的新增记录只留在当前页面，战绩和偏好设置另行保存。

1. 打开游戏，进入「图鉴与试炼」，点击「导入配置包」，选择 `night-market.json`。原版应提示加入 7 条配置。「导出自建」显示所有本次新增项的总数。
2. 在图鉴的「场地」中查看「晨雾花园」，确认有 2 座花圃、2 波敌人和终场首领「雾兰女王」。再切到「怪物」，选「露甲虫」进入单种敌人试炼。
3. 回到温室，选择园丁「翠芽」、场地「晨雾花园」、难度「漫游」。再次打开图鉴，选「园丁 → 翠芽」，把种子填为 `43`，点「进入试炼」。园丁试炼继承主界面选中的场地和难度，场地试炼同理继承所选园丁。
4. 检查花架第 2 格是否为「蕨叶箭」，第一波是否持续 20 秒。第 7 秒起刺针蜂加入候选池，实际出现时间受权重和场上数量影响。波间可购物，末波击败雾兰女王通关。试炼不计入战绩。
5. 选「导出自建」保存 `douding-pack.json`。在未添加过这组 ID 的原版页面重新导入，核对七项及引用。若只想单独保存一个模板，选中它再点「保存 JSON」。

| 示例中的关系 | 作用 |
|---|---|
| `jade → fern` | 翠芽以蕨叶箭开局。新枝 `stem` 是独立的相邻攻速芽，加入抽取池，不保证首店出现 |
| `morning → haze → mist-bug` | 晨雾花园第一波「雾气初升」使用新怪露甲虫，也复用内置 `sting` |
| `morning → dawn + orchid` | 末波复用内置首领波，场地决定实际登场的雾兰女王 |
| `orchid → mist-bug` | 第一阶段能召唤露甲虫，生命降至 55% 后切换动作序列 |

## 只做一项内容

打开「图鉴与试炼」，从园丁、场地、怪物、首领、武器、增益芽、波次中选择一个模板，点击「派生新配置」。系统先生成一个不冲突的 ID。用「表单」改参数和引用，或切到「JSON」粘贴完整对象。「读取 JSON」适用于当前分类的单个文件。检查预览后点「添加至图鉴」。要继续调整刚才的成品，可以再次派生。若要沿用原 ID，可在本地编辑导出的文件，用未载入该 ID 的页面复测。

单项校验要求被引用对象已存在。依次创建新怪、波次、场地即可逐项验证。多份配置需要互相引用时，按示例组织成一个包，导入时统一检查，表的先后顺序不限。

### 场地编辑

![地图表单、出生保护区和花圃拖动示意](editor.png)

- 在场地表单中选择主题、首领和波次。点预览空地新增花圃，拖动调整中心，滑杆修改半径。也可以用「＋ 花圃」自动寻找位置。松手前按 Esc 取消本次拖动。
- 画布获得焦点后，用 `[` 和 `]` 切换花圃。方向键每次移动 1 px，按住 Shift 每次移动 10 px。`+`、`-` 调半径，Insert 新增，Delete 或 Backspace 移除。精确坐标也可在 JSON 中填写。
- 最多 12 座。中心 x 范围 130–1150，y 范围 165–550，半径 12–70，花圃边缘间距至少 42 px。花圃中心到玩家出生点 (640,360) 的距离必须大于自身半径加 50，到首领出生点 (640,180) 必须大于自身半径加 88。布局检查在[编辑器和注册表间共享](../src/content/layout.js)。
- 路线含 1–20 波，只有最后一波时长为 0。增添普通波次时会插到末波之前。地图生命倍率 `danger` 范围为 0.5–3。通过布局校验后，用大体型首领实测夹角与狭道，检查冲刺后的站位。参见[场地标准](map-scale.md)。

### 文件与正式入库

在项目根目录使用 Node.js 22 或更新版本。首次构建运行 `npm ci`。下面第一条命令只检查，列出 7 项，不会改动仓库。第二条示范如何将**自己的包**拆为独立文件，先把路径换成实际导出文件的位置。

```sh
npm run pack:check -- examples/night-market.json
npm run pack:check -- ./douding-pack.json --write
npm run verify
npm run release
```

- 包格式为 `{"format":"douding-pack/v1","tables":{...}}`，其中每个分类对应一个数组。总文件最多 1 MiB，1–256 条新增记录，每条按格式化后的 UTF-8 字节计算，最多 32 KiB。内置内容不随「导出自建」重复导出，接收方应有相同的基础配置。
- 不带 `--write` 时只读。带 `--write` 时先整包校验和检查目标路径，再逐个独占创建 `content/类别/ID.json`。同名会被拒绝。若写入过程中出现磁盘故障，用 `git status` 核对实际新增文件，不能假设磁盘写入会整批自动回退。
- 单份 JSON 可直接放进对应目录，也可执行下表的派生命令。ID 在七类之间全局唯一，以小写字母开头，只含小写字母、数字、连字符，最多 36 个字符。文件名与 ID 一致。名称和职业限 14 个字符，特性和提示限 120 个字符，颜色写成 `#RRGGBB`。无法识别的配置字段会被拒绝。
- `npm run verify` 会依次校验、测试、生成 `dist/index.html` 与 `dist/scale.html`。`npm run release` 会重新验证并同步根目录的 `play.html` 与 `scale.html`。只改 JSON 后直接打开旧的离线文件，仍会看到上次打包的内容。
- 打开 [scale.html](../scale.html)，选择场地、园丁、普通怪或首领和武器，对照碰撞与射程。尺寸页使用构建时的内容，游戏页面刚导入的临时条目需要先保存入库并重新构建。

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

## 把一只新怪放进新场地的第二波

1. 用上表的命令创建 `pear-bug`、`rush`、`grove`。打开 `content/monsters/pear-bug.json`，将 brain 改为 charge，生命设为 36，速度设为 98，更新 tip。先保留原来的 sprite，单独验证冲锋行为。
2. 在 `content/waves/rush.json` 的 spawns 数组中新增 `{"monster":"pear-bug","weight":3,"after":5}`。每波允许 1–32 个候选，预览按配置顺序显示前 8 个。普通波次至少一条 after 为 0，所有 after 都要早于本波结束。weight 是可用候选之间的相对权重，after 是从本波开始计算的秒数。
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

**首领阶段示例**。第一段 at 必须等于 1，之后严格递减，最低 0.01，最多 8 段。interval 范围为 0.5–15 秒，实际间隔还受正在执行的招式约束。每段 pattern 包含 1–16 个动作，从头依次轮转。含 summon 时必须指定已注册的怪物。用表单增删阶段和动作后，检查召唤目标及各阶段血线。

```json
[
  { "at": 1, "interval": 2.7, "pattern": ["fan", "dash"] },
  { "at": 0.55, "interval": 2.1, "pattern": ["ring", "summon", "rain"], "summon": "sting" }
]
```

## 什么时候需要代码

- 全新的怪物脑需要更新 `src/core/enemies.js` 的行为表和 [fields.js](../src/content/fields.js) 的 `choices.brain`。攻击动作在 `patterns.js` 执行，预警在 `art/battle.js` 的 telegraph 中绘制。测试应覆盖进入、预警结束、死亡取消和重入。
- 新增增益效果时，同时检查 [花架预览](shop.md) 和 `loadout.js`。实际数值由 `buildStats` 计算。试放不会扣款，购买后两边显示的数值应一致。图标和判定参见[道具与武器标准](item-scale.md)。
- 全新图形需要在 `art/sprites.js` 或 `art/items.js` 登记。先看[尺寸表](dimensions.md)，保持锚点与碰撞一致。当前图鉴只能选择已有图形键，不能把脚本写进 JSON。
- 真正新机制如反弹、召唤物继承属性或持续中毒，需要补生命周期和上限测试。不要把运算放到按钮、粒子或音效代码中。
- 在命令行引用不合法时，检查报错中出现的分类、文件 ID 和字段。先修数据，再决定是否新增枚举。禁止用跳过校验来掩盖断开的引用。
