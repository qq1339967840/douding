/**
 * Validate once, then index. Both the browser workshop and the Node builder
 * call this function. No part of the runtime evaluates author-provided code.
 */
import { fields, choices, refs, kinds, texts, validId, numberSpec, patterns } from './fields.js'
import { obstacleError, obstacleLimits } from './layout.js'
export { kinds, sprites, patterns, brains, styles } from './fields.js'

const integerFields = ['hp', 'reward', 'count', 'pierce', 'price', 'limit']
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const inList = (list, max) => Array.isArray(list) && list.length > 0 && list.length <= max

export function createRegistry(raw) {
  const db = Object.create(null)
  const all = new Set()
  for (const kind of kinds) {
    const table = (db[kind] = Object.create(null))
    if (!Array.isArray(raw?.[kind]) || !raw[kind].length) throw Error(kind + ' 至少需要一条记录')
    for (const def of raw[kind]) {
      if (!validId(def?.id))
        throw Error(kind + ' 的 ID 须以小写字母开头，最多 36 个小写字母、数字或连字符')
      if (all.has(def.id)) throw Error('重复 ID · ' + def.id)
      all.add(def.id)
      table[def.id] = structuredClone(def)
    }
  }
  for (const kind of kinds) for (const def of Object.values(db[kind])) validateOne(db, kind, def)
  return freeze(db)
}

function validateOne(db, kind, d) {
  const check = (ok, reason) => {
    if (!ok) throw Error(kind + '/' + d.id + ' · ' + reason)
  }
  const noExtra = (obj, allowed) => {
    check(isRecord(obj), '需要一个配置对象')
    for (const key of Object.keys(obj)) check(allowed.includes(key), '无法识别的字段 ' + key)
  }
  const num = (key, source = d) => {
    const [title, lo, hi] = numberSpec(kind, key),
      value = source[key]
    check(
      Number.isFinite(value) && value >= lo && value <= hi,
      key + ' ' + title + ' 应为 ' + lo + '–' + hi
    )
    if (integerFields.includes(key)) check(Number.isInteger(value), key + ' 须为整数')
  }
  const ref = (group, id) =>
    check(
      validId(id) && db[group][id],
      group + ' 缺少引用 ' + (typeof id === 'string' ? id : '（请填写 ID）')
    )
  noExtra(d, ['id', 'name', ...fields[kind]])
  for (const key of ['name', ...fields[kind]]) {
    const value = d[key]
    if (texts[key]) {
      check(
        typeof value === 'string' && value.trim().length && value.length <= texts[key],
        key + ' 应为 1–' + texts[key] + ' 个字符'
      )
    } else if (choices[key]) {
      check(typeof value === 'string' && Object.hasOwn(choices[key], value), key + ' 不在可选范围内')
    } else if (refs[key]) {
      ref(refs[key], value)
    } else if (key === 'tint') {
      check(typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value), 'tint 需要六位十六进制颜色')
    } else if (numberSpec(kind, key)) num(key)
  }
  if (kind === 'bosses') {
    check(inList(d.phases, 8), 'phases 需要 1–8 个阶段')
    let previous = 2
    for (const p of d.phases) {
      noExtra(p, ['at', 'interval', 'pattern', 'summon'])
      num('at', p)
      num('interval', p)
      check(previous === 2 ? p.at === 1 : p.at < previous, '首领血线应从 1 严格递减')
      previous = p.at
      check(
        inList(p.pattern, 16) && p.pattern.every((id) => patterns.includes(id)),
        '每阶段需要 1–16 个已登记的攻击动作'
      )
      if (p.pattern.includes('summon') || p.summon !== undefined) ref('monsters', p.summon)
    }
  }
  if (kind === 'waves') {
    check(inList(d.spawns, 32), 'spawns 需要 1–32 个候选')
    for (const s of d.spawns) {
      noExtra(s, ['monster', 'weight', 'after'])
      ref('monsters', s.monster)
      num('weight', s)
      num('after', s)
      check(d.duration === 0 || s.after < d.duration, '候选 ' + s.monster + ' 出现时间须早于本波结束')
    }
    check(
      d.spawns.some((s) => s.after === 0 || d.duration === 0),
      '至少一组敌人需从第 0 秒出现'
    )
  }
  if (kind === 'maps') {
    check(inList(d.waves, 20), 'waves 需要 1–20 个波次')
    d.waves.forEach((id, i) => {
      ref('waves', id)
      check((db.waves[id].duration === 0) === (i === d.waves.length - 1), '只有最后一波的时长应为 0')
    })
    check(
      Array.isArray(d.obstacles) && d.obstacles.length <= obstacleLimits.count,
      '花圃数量超出允许范围'
    )
    for (let i = 0; i < d.obstacles.length; i++) {
      noExtra(d.obstacles[i], ['x', 'y', 'r'])
      const problem = obstacleError(d.obstacles, i)
      check(!problem, problem)
    }
  }
}
function freeze(item) {
  if (item && typeof item === 'object') {
    for (const v of Object.values(item)) freeze(v)
    Object.freeze(item)
  }
  return item
}
