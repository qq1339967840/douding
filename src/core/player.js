import { playerRadius } from './measure.js'
import { contain, aim, dist, stepToward } from './math.js'
import { emit } from './events.js'
import { damage } from './damage.js'

export function makePlayer(def) {
  return {
    x: 640,
    y: 360,
    r: playerRadius,
    hp: def.hp,
    direction: 0,
    facing: 1,
    walking: false,
    invulnerable: 1.2,
    dashCd: 0,
    dashing: 0,
    flash: 0,
    dashed: new Set(),
  }
}
export function movePlayer(s, dt, input) {
  const p = s.player
  p.invulnerable = Math.max(0, p.invulnerable - dt)
  p.flash = Math.max(0, p.flash - dt)
  p.dashCd = Math.max(0, p.dashCd - dt)
  const length = Math.hypot(input.x, input.y)
  p.walking = length > 0.05
  if (p.dashing <= 0 && p.walking) {
    p.direction = Math.atan2(input.y, input.x)
    if (Math.abs(input.x) > 0.06) p.facing = Math.sign(input.x)
  }
  if (input.dash && !p.dashCd) {
    p.dashing = 0.17
    p.invulnerable = Math.max(0.32, p.invulnerable)
    p.dashCd = s.hero.dash
    p.dashed.clear()
    emit(s, 'dash', p, { angle: p.direction, color: s.hero.tint })
  }
  if (p.dashing > 0) {
    stepToward(p, p.direction, dt * 912)
    p.dashing -= dt
    for (const e of s.enemies)
      if (e.spawn <= 0 && dist(e, p) < e.r + 33 && !p.dashed.has(e.uid)) {
        const strength = (22 + s.stats.thorns) * (s.hero.passive === 'dashDamage' ? s.hero.value : 1)
        damage(s, e, strength, 0, p)
        p.dashed.add(e.uid)
      }
  } else if (p.walking)
    stepToward(p, p.direction, s.hero.speed * s.stats.stride * dt * Math.min(1, length))
  contain(p, s.map.obstacles)
}
