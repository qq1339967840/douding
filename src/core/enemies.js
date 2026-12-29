import { touchRadius } from './measure.js'
import { aim, dist, stepToward, contain } from './math.js'
import { hurt } from './damage.js'
import { emit } from './events.js'
import { beginCast, finishCast, bossPlan, zone } from './patterns.js'

const brains = {
  chase(s, e) {
    return 1
  },
  weave(s, e) {
    e.angle += Math.sin(e.age * 5 + e.uid) * 0.9
    return 1
  },
  charge(s, e, d) {
    if (e.cooldown <= 0 && d < 355) {
      beginCast(s, e, 'dash')
      e.cooldown = 2.35
      return 0
    }
    return 1
  },
  trail(s, e) {
    if (e.trail <= 0) {
      zone(s, e, 29, 0.63, 2.4, e.power)
      e.trail = 1
    }
    return 1
  },
  shoot(s, e, d) {
    if (e.cooldown <= 0 && d < 468) {
      beginCast(s, e, 'fan')
      e.cooldown = 2.5
      return 0
    }
    return d < 187 ? -0.66 : d > 310 ? 1 : 0
  },
  tank(s, e, d) {
    if (e.cooldown <= 0 && d < 123) {
      beginCast(s, e, 'quake')
      e.cooldown = 2.15
      return 0
    }
    return 1
  },
}
export function moveEnemies(s, dt) {
  for (const e of s.enemies) {
    if (e.hp <= 0) continue
    e.flash = Math.max(0, e.flash - dt)
    if (e.spawn > 0) {
      e.spawn -= dt
      if (e.spawn <= 0) emit(s, 'spawn', e, { scale: e.boss ? 1.6 : 0.65 })
      continue
    }
    e.age += dt
    e.cooldown -= dt
    e.trail -= dt
    e.walking = false
    if (e.rush > 0) {
      const length = Math.min(e.rush, dt * (e.boss ? 720 : 608))
      stepToward(e, e.angle, length)
      e.rush -= length
      e.walking = true
    } else if (e.skill) {
      e.skill.delay -= dt
      if (e.skill.delay <= 0) finishCast(s, e)
    } else {
      e.angle = aim(e, s.player)
      e.facing = Math.cos(e.angle) < 0 ? -1 : 1
      let speed
      if (e.boss) {
        bossPlan(s, e)
        speed = e.skill ? 0 : 1 + e.phase * 0.18
      } else speed = brains[e.def.brain](s, e, dist(e, s.player))
      if (speed) {
        const obstruction = s.map.obstacles.find(
          (o) => dist(o, e) <= o.r + e.r + 3 && Math.cos(aim(e, o) - e.angle) > 0.18
        )
        if (obstruction) {
          const off = aim(e, obstruction)
          e.angle = off + (Math.sin(e.angle - off) >= 0 ? 1 : -1) * 1.59
        }
        stepToward(e, e.angle, e.speed * speed * dt)
        e.walking = true
      }
    }
    contain(e, s.map.obstacles)
    if (dist(e, s.player) < touchRadius(e) + s.player.r) hurt(s, e.power, e)
  }
  // Stable separation avoids jitter. The admission limit keeps this pass bounded.
  for (let i = 0; i < s.enemies.length; i++) {
    const a = s.enemies[i]
    if (a.hp <= 0 || a.spawn > 0) continue
    for (let j = i + 1; j < s.enemies.length; j++) {
      const b = s.enemies[j]
      if (b.hp <= 0 || b.spawn > 0) continue
      const overlap = (a.r + b.r) * 0.9 - dist(a, b)
      if (overlap <= 0) continue
      const dir = aim(a, b)
      if (!a.boss) stepToward(a, dir, -overlap * 0.46)
      if (!b.boss) stepToward(b, dir, overlap * 0.46)
    }
    contain(a, s.map.obstacles)
  }
}
