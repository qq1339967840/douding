import { aim, TAU, dist, point, clamp, field } from './math.js'
import { spit } from './weapons.js'
import { addMinions } from './spawning.js'
import { hurt } from './damage.js'
import { emit } from './events.js'

export function zone(s, p, r, warn, lasting, power) {
  s.zones.push({
    x: clamp(p.x, field.left, field.right),
    y: clamp(p.y, field.top, field.bottom),
    r,
    life: lasting,
    delay: warn,
    initial: warn,
    power,
  })
}
export function updateZones(s, dt) {
  s.zones = s.zones.filter((z) => {
    if (z.delay > 0) {
      z.delay -= dt
      return true
    }
    z.life -= dt
    if (dist(s.player, z) < z.r + s.player.r * 0.5) hurt(s, z.power, z)
    return z.life > 0
  })
}
export function beginCast(s, e, kind) {
  const delay = e.boss ? (kind === 'dash' ? 0.95 : 0.8) : kind === 'dash' ? 0.69 : 0.58
  const angle = aim(e, s.player)
  const length = e.boss ? 460 : 274
  const r = e.boss ? 161 : 91
  e.skill = { kind, angle, length, r, delay, initial: delay }
  if (e.boss || kind === 'dash') emit(s, 'warn', e)
  if (kind === 'rain') {
    zone(s, s.player, 73, 1.21, 0.39, e.power)
    const count = 4 + 2 * e.phase,
      offset = s.combatRng() * TAU
    for (let i = 0; i < count; i++)
      zone(
        s,
        point(s.player, offset + (TAU * i) / count, 162 + 52 * s.combatRng()),
        58,
        1.25 + i * 0.065,
        0.47,
        e.power
      )
  }
}
const patterns = {
  dash(s, e, skill) {
    e.rush = skill.length
    e.angle = skill.angle
  },
  ring(s, e, { angle }) {
    const count = 12 + 4 * e.phase
    spit(s, e, angle + 0.15, count, TAU / count, 139 + 15 * e.phase)
  },
  fan(s, e, { angle }) {
    spit(s, e, angle, e.boss ? 7 + e.phase * 2 : 3, e.boss ? 0.194 : 0.27, e.boss ? 234 : 165)
  },
  summon(s, e) {
    addMinions(s, e, e.def.phases[e.phase].summon)
  },
  quake(s, e, { r }) {
    zone(s, e, r, 0, 0.24, e.power)
    s.rings.push({ x: e.x, y: e.y, r, age: 0, duration: 0.42, tint: '#ff9072' })
  },
  rain() {
    /* Each marked patch is already tracking its own countdown. */
  },
}
export function finishCast(s, e) {
  patterns[e.skill.kind](s, e, e.skill)
  e.skill = null
}
/** Stage changes are driven by the boss definition, independently of the arena. */
export function bossPlan(s, e) {
  const phases = e.def.phases
  let stage = e.phase
  while (stage < phases.length - 1 && e.hp / e.maxHp <= phases[stage + 1].at) stage++
  if (e.phase !== stage) {
    e.phase = stage
    e.cast = 0
    e.cooldown = 0.65
    emit(s, 'boss', e, { title: e.def.name + ' · 第 ' + (stage + 1) + ' 阶段' })
  }
  const spec = phases[e.phase]
  if (e.cooldown <= 0) {
    beginCast(s, e, spec.pattern[e.cast++ % spec.pattern.length])
    e.cooldown = spec.interval
  }
}
