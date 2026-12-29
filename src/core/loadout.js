import { clamp } from './math.js'
import { emit } from './events.js'

export const SLOT_COUNT = 5
export const itemOf = (s, id) => s.db.weapons[id] || s.db.buds[id]
export const isWeapon = (s, id) => !!s.db.weapons[id]
export const refreshCost = (s) => 2 + s.rerolls * 2
export const sellPrice = (s, id) => Math.floor(itemOf(s, id).price * 0.6)
export function buildStats(db, gear) {
  const stats = { guard: 0, stride: 1, pulse: 1, radius: 1, thorns: 0, weapons: [] }
  for (const id of gear) {
    const bud = db.buds[id]
    if (bud && ['guard', 'stride', 'thorns', 'pulse'].includes(bud.stat)) {
      stats[bud.stat] += bud.value
      if (bud.stat === 'pulse') stats.radius += 0.2
    }
  }
  stats.guard = Math.min(0.65, stats.guard)
  gear.forEach((id, slot) => {
    const def = db.weapons[id]
    if (!def) return
    let boost = { power: 1, haste: 1, range: 1, crit: 0.09 }
    for (const neighbor of [gear[slot - 1], gear[slot + 1]]) {
      const bud = db.buds[neighbor]
      if (bud && Object.hasOwn(boost, bud.stat)) boost[bud.stat] += bud.value
    }
    stats.weapons.push({
      ...def,
      slot,
      cd: 0,
      boost,
      power: Math.round(def.power * boost.power),
      period: def.period / boost.haste,
      range: Math.round(def.range * boost.range),
      crit: clamp(boost.crit, 0, 1),
    })
  })
  return stats
}
function refill(s) {
  const pick = (group) => {
    const ids = Object.keys(group).filter((id) => !s.offers.includes(id))
    return ids[Math.floor(s.shopRng() * ids.length)] ?? null
  }
  s.offers = []
  for (const kind of ['weapons', 'buds', 'weapons', 'buds']) s.offers.push(pick(s.db[kind]))
}
export function enterShop(s) {
  s.mode = 'shop'
  s.rerolls = 0
  s.healed = false
  s.coins += 10
  s.player.hp = Math.min(s.hero.hp, s.player.hp + Math.ceil(s.hero.hp * 0.15))
  refill(s)
  emit(s, 'level')
}
/** Every change is validated before spending. Only commands can mutate a shop. */
export function trade(s, action, i, j) {
  if (s.mode !== 'shop') return false
  const slot = (x) => Number.isInteger(x) && x >= 0 && x < SLOT_COUNT
  switch (action) {
    case 'buy': {
      const id = s.offers[i]
      if (!Number.isInteger(i) || !id || s.coins < itemOf(s, id).price) return false
      const target = j ?? s.gear.indexOf(null)
      if (!slot(target) || s.gear[target]) return false
      s.coins -= itemOf(s, id).price
      s.gear[target] = id
      s.offers[i] = null
      break
    }
    case 'swap':
      if (!slot(i) || !slot(j) || i === j) return false
      ;[s.gear[i], s.gear[j]] = [s.gear[j], s.gear[i]]
      break
    case 'sell': {
      if (!slot(i) || !s.gear[i]) return false
      if (isWeapon(s, s.gear[i]) && s.stats.weapons.length <= 1) return false
      s.coins += sellPrice(s, s.gear[i])
      s.gear[i] = null
      break
    }
    case 'roll':
      if (s.coins < refreshCost(s)) return false
      s.coins -= refreshCost(s)
      s.rerolls++
      refill(s)
      break
    case 'heal':
      if (s.healed || s.player.hp >= s.hero.hp || s.coins < 5) return false
      s.player.hp = Math.min(s.hero.hp, s.player.hp + 32)
      s.coins -= 5
      s.healed = true
      break
    default:
      return false
  }
  s.stats = buildStats(s.db, s.gear)
  emit(s, action === 'heal' ? 'heal' : action === 'swap' ? 'click' : 'buy')
  return true
}
