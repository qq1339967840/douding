import test from 'node:test'
import assert from 'node:assert/strict'
import { baselineDb } from './baseline.js'
import { simulate } from '../tools/balance.mjs'
import { createRun, tick, nextWave } from '../src/core/run.js'
import { buildStats, enterShop, trade } from '../src/core/loadout.js'
import { aim, dist, field, contain } from '../src/core/math.js'
import { collect, damage, hurt } from '../src/core/damage.js'
import { spawn } from '../src/core/spawning.js'
import { bossPlan, beginCast, finishCast } from '../src/core/patterns.js'
import { drain } from '../src/core/events.js'
const db = baselineDb()
const fresh = (opts = {}) => createRun(db, { seed: 42, ...opts })
test('one wave lasts exactly the specified number of fixed steps', () => {
  const s = fresh()
  const n = s.wave.duration * 60
  for (let i = 0; i < n - 1; i++) tick(s)
  assert.equal(s.mode, 'play')
  tick(s)
  assert.equal(s.mode, 'shop')
  assert.ok(s.offers.filter((id) => db.buds[id]).some((id) => db.buds[id].price <= s.coins))
  const clock = s.clock
  tick(s)
  assert.equal(s.clock, clock)
  assert.ok(nextWave(s))
  assert.equal(s.clock, 0)
  assert.equal(s.enemies.length, 0)
  assert.equal(s.player.x, 640)
  assert.ok(!nextWave(s))
})
test('player movement is normalized, bound by field and cannot tunnel through a planter', () => {
  const s = fresh(),
    p = s.player
  tick(s, { x: 1, y: 1 })
  assert.ok(Math.abs(dist(p, { x: 640, y: 360 }) - s.hero.speed / 60) < 1e-5)
  Object.assign(p, { x: -999, y: 4000 })
  contain(p, s.map.obstacles)
  assert.equal(p.x, field.left + p.r)
  assert.equal(p.y, field.bottom - p.r)
  const o = s.map.obstacles[0]
  Object.assign(p, { x: o.x - 92, y: o.y })
  for (let i = 0; i < 30; i++) tick(s, { x: 1, y: 0, dash: i === 0 })
  assert.ok(dist(p, o) >= p.r + o.r - 1e-5)
  assert.ok(p.x < o.x)
})
test('dash damages a particular monster once and prevents contact damage', () => {
  const s = fresh(),
    e = spawn(s, db.monsters.guard, { x: 715, y: 360 })
  e.spawn = 0
  s.player.invulnerable = 0
  for (let i = 0; i < 10; i++) {
    s.stats.weapons[0].cd = 1
    tick(s, { x: 1, y: 0, dash: true })
  }
  assert.equal(e.maxHp - e.hp, 22)
  assert.equal(s.player.hp, s.hero.hp)
  assert.equal(drain(s).filter((e) => e.type === 'dash').length, 1)
})
test('the last weapon cannot be sold and failed commands do not alter inventory', () => {
  const s = fresh()
  assert.equal(trade(s, 'sell', 1), false)
  enterShop(s)
  const saved = JSON.stringify([s.gear, s.offers, s.coins])
  for (const action of [
    ['buy', 0, 1],
    ['buy', 55],
    ['sell', 1],
    ['swap', -1, 1],
    ['sell', 0],
    ['heal'],
    ['unknown'],
  ])
    assert.equal(trade(s, ...action), false)
  assert.equal(JSON.stringify([s.gear, s.offers, s.coins]), saved)
  s.coins = 100
  assert.ok(trade(s, 'buy', 0, 3))
  assert.equal(trade(s, 'buy', 0), false)
  assert.ok(trade(s, 'swap', 3, 4))
  assert.ok(trade(s, 'sell', 1))
  s.player.hp = 1
  assert.ok(trade(s, 'heal'))
  assert.equal(s.player.hp, 33)
  assert.equal(trade(s, 'heal'), false)
})
test('one adjacent bud boosts two weapons; global bonuses stack separately', () => {
  let b = buildStats(db, ['seed', 'nectar', 'seed', 'shellbud', 'pollen'])
  assert.deepEqual(
    b.weapons.map((w) => w.power),
    [20, 20]
  )
  assert.equal(b.guard, 0.17)
  assert.equal(b.radius, 1.2)
  assert.equal(buildStats(db, ['seed', null, 'nectar']).weapons[0].power, 15)
})
test('shop rerolls never change combat or enemy randomness', () => {
  const a = fresh(),
    b = fresh()
  enterShop(a)
  enterShop(b)
  trade(a, 'roll')
  assert.equal(a.spawnRng(), b.spawnRng())
  assert.equal(a.combatRng(), b.combatRng())
})
test('bloom clears hostile bullets and preserves newly created pickups', () => {
  const s = fresh(),
    e = spawn(s, db.monsters.beetle, { x: 680, y: 360 })
  s.dew = s.capacity - 1
  e.spawn = 0
  s.bullets = [
    { x: 630, y: 360, friend: false },
    { x: 640, y: 360, friend: true },
  ]
  s.drops = [{ x: 640, y: 360, value: 1, age: 0 }]
  collect(s, 1 / 60)
  assert.equal(s.blooms, 1)
  assert.equal(s.dew, 0)
  assert.equal(e.hp, 0)
  assert.equal(s.drops.length, 1)
  assert.equal(s.bullets.length, 1)
  assert.equal(s.bullets[0].friend, true)
})
test('all boss patterns have a visible windup and safely resolve', () => {
  for (const boss of Object.keys(db.bosses)) {
    const s = fresh({ practice: { boss } }),
      e = s.boss
    e.spawn = 0
    for (const [index, phase] of e.def.phases.entries()) {
      e.hp = e.maxHp * phase.at
      bossPlan(s, e)
      assert.equal(e.phase, index)
      for (const id of phase.pattern) {
        beginCast(s, e, id)
        assert.ok(e.skill.initial >= 0.5)
        finishCast(s, e)
        assert.equal(e.skill, null)
      }
    }
    damage(s, e, e.maxHp)
    tick(s)
    assert.equal(s.mode, 'won')
    const time = s.elapsed
    tick(s)
    assert.equal(s.elapsed, time)
  }
})
test('death and victory are mutually exclusive and terminal', () => {
  const s = fresh()
  s.player.invulnerable = 0
  hurt(s, 10000, s.player)
  tick(s)
  assert.equal(s.mode, 'lost')
  assert.ok(!nextWave(s))
  assert.equal(drain(s).filter((e) => e.type === 'defeat').length, 1)
  for (let i = 0; i < 10; i++) tick(s)
  assert.deepEqual(drain(s), [])
})
test('the same inputs and seed reproduce the whole run', () => {
  assert.deepEqual(simulate(db, { seed: 99 }, 'walker'), simulate(db, { seed: 99 }, 'walker'))
})
for (const mapId of Object.keys(db.maps))
  test('clearable with normal control inputs on ' + mapId, () => {
    const runs = Object.keys(db.heroes).map((heroId) =>
      simulate(db, { heroId, mapId, level: 'calm', seed: 43 }, 'walker')
    )
    assert.ok(runs.some((r) => r.mode === 'won'))
    assert.ok(runs.every((r) => r.mode === 'won' || r.mode === 'lost'))
  })
