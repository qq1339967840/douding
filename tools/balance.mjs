/** Repeatable smoke bot. It never reads future random draws or edits fight state. */
import { pathToFileURL } from 'node:url'
import { getDb } from './content.mjs'
import { createRun, nextWave, tick } from '../src/core/run.js'
import { trade } from '../src/core/loadout.js'
import { dist, aim } from '../src/core/math.js'
import { drain } from '../src/core/events.js'
export function pilot(s, kind = 'walker') {
  if (kind === 'idle') return { x: 0, y: 0, dash: false }
  const p = s.player
  let target = { x: 640 + 390 * Math.cos(s.clock * 0.52), y: 360 + 194 * Math.sin(s.clock * 0.52) }
  let best = kind === 'walker' ? 210 : 480
  for (const d of s.drops)
    if (dist(p, d) < best) {
      target = d
      best = dist(p, d)
    }
  const dir = aim(p, target)
  let x = Math.cos(dir),
    y = Math.sin(dir),
    dash = false
  for (const e of s.enemies) {
    const r = dist(p, e) - e.r
    if (e.spawn > 0) continue
    if (r < 53) dash = true
    if (r < 94) {
      const k = (94 - r) / 62
      x -= Math.cos(aim(p, e)) * k
      y -= Math.sin(aim(p, e)) * k
    }
  }
  if (kind === 'careful') {
    for (const b of [...s.bullets, ...s.zones])
      if (!b.friend && dist(p, b) < b.r + 64) {
        x -= Math.cos(aim(p, b)) * 1.4
        y -= Math.sin(aim(p, b)) * 1.4
        if (dist(p, b) < b.r + 31) dash = true
      }
  }
  return { x, y, dash }
}
export function autoShop(s) {
  if (s.player.hp < s.hero.hp * 0.55) trade(s, 'heal')
  if (s.stats.weapons.length === 1 && s.coins >= 10) {
    const affordable = s.offers.findIndex((id) => s.db.weapons[id]?.price <= s.coins)
    if (affordable >= 0) trade(s, 'buy', affordable, 3)
  }
  let slot = s.gear.indexOf(null)
  for (const idx of [0, 2, 1, 3])
    if (slot !== -1) {
      if (trade(s, 'buy', idx, slot)) slot = s.gear.indexOf(null)
    }
  nextWave(s)
}
export function simulate(db, options, kind) {
  const s = createRun(db, options)
  let command
  for (let frame = 0; frame < 60 * 245; frame++) {
    if (s.mode === 'shop') autoShop(s)
    if (s.mode !== 'play') break
    if (frame % 6 === 0) command = pilot(s, kind)
    tick(s, command)
    drain(s)
  }
  return {
    hero: s.hero.id,
    map: s.map.id,
    seed: s.seed,
    mode: s.mode,
    seconds: Math.round(s.elapsed),
    wave: s.waveIndex + 1,
    hp: s.player.hp,
    kills: s.kills,
    damage: s.damage,
    harvest: s.harvest,
    blooms: s.blooms,
    gear: s.gear,
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const db = getDb(),
    runs = Math.max(1, Number(process.argv[2]) || 2),
    level = process.argv[3] || 'normal',
    kind = process.argv[4] || 'walker'
  const rows = []
  for (const mapId of Object.keys(db.maps))
    for (const heroId of Object.keys(db.heroes)) {
      const trails = Array.from({ length: runs }, (_, i) =>
        simulate(db, { heroId, mapId, seed: 42 + i, level }, kind)
      )
      const mean = (k) => Math.round((trails.reduce((v, t) => v + t[k], 0) / runs) * 10) / 10
      rows.push({
        mapId,
        heroId,
        won: trails.filter((t) => t.mode === 'won').length,
        runs,
        seconds: mean('seconds'),
        wave: mean('wave'),
        kills: mean('kills'),
        harvest: mean('harvest'),
        hp: mean('hp'),
      })
    }
  console.table(rows)
}
