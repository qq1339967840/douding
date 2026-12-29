/** Parameter descriptions are shared by the in-game editor and the CLI validator. */
export const kinds = ['heroes', 'maps', 'monsters', 'bosses', 'weapons', 'buds', 'waves']
export const category = {
  heroes: '园丁',
  maps: '场地',
  monsters: '怪物',
  bosses: '首领',
  weapons: '武器',
  buds: '增益芽',
  waves: '波次',
}
export const choices = {
  sprite: {
    sprout: '青芽',
    ember: '椒粒',
    dew: '小满',
    bug: '壳壳',
    bee: '刺针蜂',
    slug: '苔壳蜗',
    shroom: '斑点伞',
    wisp: '灯笼灵',
    shell: '盾角将',
    moth: '眠月蛾',
    rose: '荆棘花后',
  },
  brain: {
    chase: '直线追击',
    charge: '锁定冲锋',
    trail: '残留孢子',
    shoot: '保持距离散射',
    weave: '左右摆动',
    tank: '近身震地',
  },
  passive: { bloomHeal: '盛放治疗', dashDamage: '冲刺伤害倍率', dewAffinity: '吸取范围倍率' },
  style: { bolt: '直射', sweep: '扇形挥砍', chain: '连锁', orbit: '环绕' },
  stat: {
    power: '相邻伤害',
    range: '相邻范围',
    haste: '相邻攻速',
    crit: '相邻暴击',
    guard: '全局减伤',
    stride: '全局移速',
    thorns: '冲刺加伤',
    pulse: '盛放加伤',
  },
  pattern: { fan: '扇射', ring: '弹环', dash: '直冲', summon: '召唤', rain: '落花', quake: '震地' },
  theme: { moon: '温室', lake: '水庭', amber: '果园' },
}
export const ranges = {
  hp: ['生命', 1, 100000, 1],
  speed: ['移速 / 秒', 1, 500, 1],
  dash: ['冲刺冷却 / 秒', 0.25, 15, 0.05],
  r: ['参考半径', 8, 86, 1],
  power: ['攻击力', 1, 300, 1],
  reward: ['掉落星露', 0, 100, 1],
  value: ['效果数值', 0.01, 100, 0.01],
  danger: ['生命倍率', 0.5, 3, 0.01],
  period: ['攻击间隔 / 秒', 0.08, 12, 0.01],
  range: ['攻击范围', 32, 1600, 1],
  count: ['弹数 / 目标数', 1, 16, 1],
  spread: ['弹间夹角 / 弧度', 0, 6.29, 0.01],
  pierce: ['穿透次数', 0, 50, 1],
  price: ['售价', 1, 500, 1],
  duration: ['时长 / 秒，0 为首领', 0, 240, 1],
  interval: ['生成间隔 / 秒', 0.18, 30, 0.01],
  limit: ['在场上限', 1, 80, 1],
  after: ['出现秒数', 0, 240, 0.1],
  weight: ['权重', 0.01, 990, 0.01],
  at: ['血量比例', 0.01, 1, 0.01],
}
export const fields = {
  heroes: ['role', 'sprite', 'weapon', 'hp', 'speed', 'dash', 'passive', 'value', 'tint', 'trait'],
  maps: ['theme', 'boss', 'danger', 'tint', 'waves', 'obstacles', 'tip'],
  monsters: ['sprite', 'brain', 'r', 'hp', 'speed', 'power', 'reward', 'tip'],
  bosses: ['sprite', 'r', 'hp', 'speed', 'power', 'phases', 'tip'],
  weapons: ['style', 'power', 'period', 'range', 'count', 'spread', 'pierce', 'price', 'tint', 'tip'],
  buds: ['stat', 'value', 'price', 'tint', 'tip'],
  waves: ['duration', 'interval', 'limit', 'spawns'],
}
export const refs = { weapon: 'weapons', boss: 'bosses', monster: 'monsters', summon: 'monsters' }
export const labels = {
  id: '唯一 ID',
  name: '显示名',
  role: '职业',
  sprite: '角色外观',
  weapon: '初始武器',
  brain: '移动与攻击',
  trait: '被动说明',
  tip: '图鉴提示',
  tint: '代表色',
  passive: '被动类型',
  theme: '美术主题',
  boss: '终场首领',
  style: '攻击方式',
  stat: '加成对象',
  monster: '敌人',
  summon: '召唤单位',
}
export const texts = { id: 36, name: 14, tip: 120, role: 14, trait: 120 }
export function numberSpec(kind, key) {
  if (kind === 'heroes' && key === 'value') return ['被动数值', 0.1, 25, 0.01]
  if (kind === 'weapons' && key === 'power') return ['基础伤害', 1, 1000, 1]
  if (kind === 'bosses' && key === 'interval') return ['施法间隔 / 秒', 0.5, 15, 0.01]
  return ranges[key]
}
export const validId = (id) => typeof id === 'string' && /^[a-z][a-z0-9-]{0,35}$/.test(id)
export const patterns = Object.keys(choices.pattern)
export const sprites = Object.keys(choices.sprite)
export const brains = Object.keys(choices.brain)
export const styles = Object.keys(choices.style)
