import test from 'node:test'
import assert from 'node:assert/strict'
import { baselineDb } from './baseline.js'
import { contain, dist, field } from '../src/core/math.js'
import { obstacleError } from '../src/content/layout.js'
const db = baselineDb()
test('a flower queen caught behind a lily pond projects to the nearest legal gap', () => {
  const e = { x: 352, y: 161, r: 67 },
    pond = db.maps.reef.obstacles[0]
  contain(e, db.maps.reef.obstacles)
  assert.equal(e.y, 161)
  assert.ok(Math.abs(dist(e, pond) - 113) < 1e-6)
})
test('a legal custom passage admits a gardener and resolves a trapped boss without jitter', () => {
  // The two edges are 44 px apart. A 34 px player fits but a 134 px boss cannot.
  const beds = [
    { x: 260, y: 350, r: 48 },
    { x: 400, y: 350, r: 48 },
  ]
  for (const i of [0, 1]) assert.equal(obstacleError(beds, i), null)
  const player = { x: 330, y: 350, r: 17 }
  contain(player, beds)
  assert.deepEqual(player, { x: 330, y: 350, r: 17 })
  for (const order of [beds, beds.toReversed()]) {
    const boss = { x: 330, y: 350, r: 67 }
    contain(boss, order)
    for (const o of beds) assert.ok(Math.abs(dist(boss, o) - (boss.r + o.r)) < 1e-6)
    const resolved = { ...boss }
    for (let frame = 0; frame < 60; frame++) contain(boss, order)
    assert.deepEqual(boss, resolved)
  }
})
test('placement permits a 42 px gap but excludes the two spawn protection boundaries', () => {
  const first = { x: 260, y: 350, r: 48 }
  assert.equal(obstacleError([first, { x: 398, y: 350, r: 48 }], 1), null)
  assert.ok(obstacleError([first, { x: 397.99, y: 350, r: 48 }], 1))
  for (const [y, clearance] of [
    [360, 50],
    [180, 88],
  ]) {
    const x = 640 + clearance + 20
    assert.ok(obstacleError([{ x, y, r: 20 }], 0))
    assert.equal(obstacleError([{ x: x + 0.01, y, r: 20 }], 0), null)
  }
  assert.ok(obstacleError([first, { x: 400, y: 350, r: '48' }], 0))
})
test('all shipped arenas resolve player, monster and boss positions even from illegal starts', () => {
  let count = 0
  for (const map of Object.values(db.maps))
    for (const r of [17, 18, 21, 23, 24, 32, 65, 67, 86])
      for (let x = 0; x <= 1280; x += 8)
        for (let y = 0; y <= 720; y += 8) {
          const e = { x, y, r }
          contain(e, map.obstacles)
          count++
          assert.ok(
            e.x >= field.left + r &&
              e.x <= field.right - r &&
              e.y >= field.top + r &&
              e.y <= field.bottom - r
          )
          for (const o of map.obstacles) assert.ok(dist(e, o) >= r + o.r - 1e-6)
        }
  assert.equal(count, 395577)
})
