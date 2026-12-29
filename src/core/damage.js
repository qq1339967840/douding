import { aim, dist, stepToward, contain } from './math.js'
import { emit } from './events.js'

export function damage(s, e, amount, crit = 0, from = s.player) {
  if (e.hp <= 0 || e.spawn > 0) return false
  const critical = crit > 0 && s.combatRng() < crit
  const dealt = Math.max(1, Math.round(amount * (critical ? 1.85 : 1)))
  const angle = aim(from, e)
  s.damage += Math.min(dealt, e.hp)
  e.hp = Math.max(0, e.hp - dealt)
  e.flash = 0.11
  emit(s, critical ? 'crit' : 'hit', e, { amount: dealt, angle })
  if (!e.boss && e.def.brain !== 'tank') {
    stepToward(e, angle, critical ? 7 : 3)
    contain(e, s.map.obstacles)
  }
  if (e.hp === 0) {
    s.kills++
    emit(s, 'kill', e, { scale: e.boss ? 2.1 : 1 })
    if (e.boss) {
      s.bossDefeated = true
      return true
    }
    s.drops.push({ x: e.x, y: e.y, r: 7, value: e.def.reward, age: 0, heal: s.combatRng() < 0.065 })
  }
  return true
}
export function hurt(s, power, source) {
  const p = s.player
  if (p.invulnerable > 0 || p.dashing > 0 || p.hp <= 0) return
  const amount = Math.max(1, Math.round(power * (1 - s.stats.guard) * s.difficulty.damage))
  p.hp = Math.max(0, p.hp - amount)
  p.invulnerable = 0.78
  p.flash = 0.24
  s.taken += amount
  emit(s, 'hurt', p, { amount, angle: aim(source, p) })
}
export function bloom(s) {
  const p = s.player
  s.dew = 0
  s.blooms++
  const radius = 202 * s.stats.radius
  const amount = (40 + s.waveIndex * 12) * s.stats.pulse
  s.rings.push({ x: p.x, y: p.y, r: radius, age: 0, duration: 0.49, tint: '#aaffad' })
  emit(s, 'level', p)
  if (s.hero.passive === 'bloomHeal') p.hp = Math.min(s.hero.hp, p.hp + s.hero.value)
  for (const e of s.enemies) if (dist(e, p) < radius + e.r) damage(s, e, amount)
  s.bullets = s.bullets.filter((b) => b.friend || dist(b, p) > radius)
}
export function collect(s, dt) {
  const p = s.player
  const magnet = (p.dashing > 0 ? 202 : 96) * (s.hero.passive === 'dewAffinity' ? s.hero.value : 1)
  // Bloom can kill enemies mid-collection. Queue their drops for the next step.
  const pending = s.drops
  s.drops = []
  for (const d of pending) {
    d.age += dt
    const distance = dist(p, d)
    if (distance <= p.r + 11) {
      s.coins += d.value
      s.harvest++
      if (d.heal) p.hp = Math.min(s.hero.hp, p.hp + 8)
      emit(s, d.heal ? 'heal' : 'pickup', d)
      if (++s.dew >= s.capacity) bloom(s)
      continue
    }
    if (distance < magnet || d.pulled) {
      d.pulled = true
      stepToward(d, aim(d, p), Math.min(distance, dt * 630))
    }
    if (d.age < 26) s.drops.push(d)
  }
}
