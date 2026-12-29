import { bladeRadius, sweepCos, sweepInner, jumpRange } from './measure.js'
import { TAU, aim, nearest, dist, point, stepToward } from './math.js'
import { emit } from './events.js'
import { damage, hurt } from './damage.js'

function shoot(s, source, angle, speed, r, range, power, tint, weapon) {
  s.bullets.push({
    x: source.x,
    y: source.y,
    r,
    angle,
    speed,
    range,
    power,
    tint,
    friend: !!weapon,
    pierce: weapon?.pierce || 0,
    crit: weapon?.crit || 0,
    hitIds: [],
  })
}
export function spit(s, e, angle, count, spread, speed) {
  for (let i = 0; i < count; i++)
    shoot(s, e, angle + spread * (i - (count - 1) / 2), speed, 7, 1350, e.power, '#ff7a83')
  emit(s, 'enemyShot', e)
}
export function orbitPositions(s, w) {
  return Array.from({ length: w.count }, (_, i) =>
    point(s.player, s.elapsed * 3.8 + (TAU * i) / w.count + w.slot, w.range)
  )
}
const fire = {
  bolt(s, w, enemy, angle) {
    const muzzle = point(s.player, angle, 15)
    for (let i = 0; i < w.count; i++)
      shoot(s, muzzle, angle + (i - (w.count - 1) / 2) * w.spread, 620, 6, w.range, w.power, w.tint, w)
    emit(s, 'shot', muzzle, { angle, color: w.tint })
  },
  sweep(s, w, enemy, angle) {
    const p = s.player
    for (const e of s.enemies)
      if (
        dist(e, p) < w.range + e.r &&
        (dist(e, p) < sweepInner || Math.cos(aim(p, e) - angle) > sweepCos)
      )
        damage(s, e, w.power, w.crit)
    s.arcs.push({ x: p.x, y: p.y, angle, r: w.range, tint: w.tint, age: 0, duration: 0.22 })
    emit(s, 'slash', p, { angle, color: w.tint })
  },
  chain(s, w, enemy, angle) {
    const hit = [],
      points = [{ x: s.player.x, y: s.player.y }]
    let current = enemy,
      prev = s.player
    for (let i = 0; current && i < w.count; i++) {
      points.push({ x: current.x, y: current.y })
      damage(s, current, w.power * 0.85 ** i, w.crit, prev)
      hit.push(current)
      prev = current
      current = nearest(prev, s.enemies, jumpRange * w.boost.range, hit)
    }
    s.arcs.push({ points, age: 0, tint: w.tint, duration: 0.19 })
    emit(s, 'shot', s.player, { angle, color: w.tint })
  },
  orbit(s, w) {
    for (const orb of orbitPositions(s, w))
      for (const e of s.enemies) if (dist(orb, e) <= e.r + bladeRadius) damage(s, e, w.power, w.crit, orb)
  },
}
export function useWeapons(s, dt) {
  for (const w of s.stats.weapons) {
    w.cd -= dt
    if (w.cd > 0) continue
    if (w.style === 'orbit') {
      fire.orbit(s, w)
      w.cd = w.period * 0.4
      continue
    }
    const enemy = nearest(s.player, s.enemies, w.range)
    if (!enemy) {
      w.cd = 0
      continue
    }
    const direction = aim(s.player, enemy)
    fire[w.style](s, w, enemy, direction)
    w.cd += w.period
  }
}
export function flyBullets(s, dt) {
  s.bullets = s.bullets.filter((b) => {
    const length = dt * b.speed
    b.range -= length
    stepToward(b, b.angle, length)
    if (b.x < 20 || b.y < 60 || b.x > 1260 || b.y > 680) return false
    if (b.friend) {
      for (const e of s.enemies) {
        if (e.hp <= 0 || e.spawn > 0 || b.hitIds.includes(e.uid) || dist(b, e) > b.r + e.r) continue
        damage(s, e, b.power, b.crit, b)
        b.hitIds.push(e.uid)
        if (b.pierce-- <= 0) return false
        b.power *= 0.88
      }
    } else if (dist(b, s.player) < b.r + s.player.r) {
      hurt(s, b.power, b)
      return false
    }
    return b.range > 0
  })
}
