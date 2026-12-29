import test from 'node:test'
import assert from 'node:assert/strict'
import { baselineDb } from './baseline.js'
import { createRun } from '../src/core/run.js'
import { nearest, dist } from '../src/core/math.js'
import { touchRadius, playerRadius, bladeRadius } from '../src/core/measure.js'
import { addMinions } from '../src/core/spawning.js'
import { orbitPositions } from '../src/core/weapons.js'
const db = baselineDb()
test('summons count the boss and never exceed the current wave cap', () => {
  const s = createRun(db, { practice: { boss: 'luna' } })
  s.wave = { ...s.wave, limit: 2 }
  addMinions(s, s.boss, 'sting')
  addMinions(s, s.boss, 'sting')
  assert.equal(s.enemies.length, 2)
  assert.equal(s.enemies[1].def.id, 'sting')
})
test('targeting measures to the hit circle, not the smaller contact radius', () => {
  const s = createRun(db, { practice: { boss: 'luna' } })
  const enemy = s.boss
  enemy.spawn = 0
  const p = s.player
  const { range } = db.weapons.seed
  assert.equal(p.r, playerRadius)
  assert.ok(Math.abs(touchRadius(enemy) + p.r - 71.6) < 1e-8)
  Object.assign(enemy, { x: p.x + range + enemy.r, y: p.y })
  assert.equal(nearest(p, [enemy], range), null)
  enemy.x -= 0.01
  assert.equal(nearest(p, [enemy], range), enemy)
})
test('a three-blade orbit uses the configured centreline and a separate contact radius', () => {
  const s = createRun(db)
  const blades = orbitPositions(s, { ...db.weapons.clover, slot: 0 })
  assert.equal(blades.length, 3)
  for (const blade of blades) assert.ok(Math.abs(dist(blade, s.player) - 97) < 1e-7)
  assert.equal(bladeRadius, 21)
})
