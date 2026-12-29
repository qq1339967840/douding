import { TAU, field, dist, point, contain, weighted } from './math.js'
import { emit } from './events.js'

function border(s) {
  let p
  for (let i = 0; i < 10; i++) {
    const f = field,
      a = s.spawnRng(),
      side = Math.floor(s.spawnRng() * 4)
    p =
      side < 2
        ? { x: side ? f.left + 36 : f.right - 36, y: f.top + 40 + (f.bottom - f.top - 80) * a }
        : { x: f.left + 40 + (f.right - f.left - 80) * a, y: side === 2 ? f.top + 36 : f.bottom - 36 }
    if (dist(p, s.player) > 315) break
  }
  return p
}
export function spawn(s, def, pos, boss = false) {
  const where = pos ?? border(s)
  const scale = s.difficulty.life * s.map.danger
  const hp = Math.ceil(def.hp * scale * (boss ? 1 : 1 + 0.14 * s.waveIndex))
  const e = {
    def,
    uid: ++s.nextId,
    boss,
    x: where.x,
    y: where.y,
    r: def.r,
    hp,
    maxHp: hp,
    power: Math.round(def.power * (1 + 0.075 * s.waveIndex)),
    speed: def.speed * s.difficulty.speed,
    facing: 1,
    walking: false,
    angle: 0,
    age: 0,
    spawn: boss ? 1.45 : 0.58,
    flash: 0,
    cooldown: boss ? 1.15 : 0.65 + s.spawnRng(),
    phase: 0,
    cast: 0,
    skill: null,
    rush: 0,
    trail: 0,
  }
  contain(e, s.map.obstacles)
  s.enemies.push(e)
  if (boss) {
    s.boss = e
    emit(s, 'boss', e, { title: def.name })
  }
  return e
}
export function addMinions(s, source, id) {
  for (let i = 0; i < 2 && s.enemies.length < Math.min(15, s.wave.limit); i++)
    spawn(s, s.db.monsters[id], point(source, s.spawnRng() * TAU, 124))
}
export function director(s, dt) {
  const wave = s.wave
  s.spawnCd -= dt
  if (s.spawnCd > 0 || s.enemies.length >= wave.limit) return
  const active = wave.spawns.filter((d) => d.after <= s.clock)
  if (!active.length) return
  const burst = s.boss ? 1 : s.clock < 0.1 ? 3 : 1 + (s.spawnRng() < 0.17 + s.waveIndex * 0.065 ? 1 : 0)
  for (let i = 0; i < burst && s.enemies.length < wave.limit; i++) {
    const spec = weighted(s.spawnRng, active)
    spawn(s, s.db.monsters[spec.monster])
  }
  s.spawnCd = wave.interval * (0.87 + s.spawnRng() * 0.3)
}
