import test from 'node:test'
import assert from 'node:assert/strict'
import { readBaseline, baselineDb } from './baseline.js'
import { createRegistry } from '../src/content/registry.js'
import { extend, trialOptions } from '../src/ui/lab.js'
import { createRun, tick } from '../src/core/run.js'
import { spriteKeys } from '../src/art/sprites.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

test('every shipped character references a registered drawing', () => {
  const db = baselineDb()
  for (const def of [
    ...Object.values(db.heroes),
    ...Object.values(db.monsters),
    ...Object.values(db.bosses),
  ])
    assert.ok(spriteKeys.includes(def.sprite), def.id)
})
test('registry makes an immutable copy and rejects ambiguous identities', () => {
  const raw = readBaseline(),
    db = createRegistry(raw)
  raw.heroes[0].hp = 1
  assert.notEqual(db.heroes[raw.heroes[0].id].hp, 1)
  assert.throws(() => {
    db.maps.garden.waves.pop()
  }, TypeError)
  raw.buds[0].id = raw.maps[0].id
  assert.throws(() => createRegistry(raw), /重复/)
})
for (const [reason, mutate] of [
  ['an unknown weapon', (x) => (x.heroes[0].weapon = 'none')],
  ['a dangling spawn', (x) => (x.waves[0].spawns[0].monster = 'missing')],
  ['a missing summon', (x) => (x.bosses[0].phases[1].summon = 'typo')],
  ['a boss threshold in reverse', (x) => (x.bosses[0].phases[1].at = 1)],
  ['a spawn overlap', (x) => (x.maps[0].obstacles = [{ x: 640, y: 180, r: 20 }])],
  ['a fractional projectile', (x) => (x.weapons[0].count = 1.1)],
  ['an early final wave', (x) => (x.maps[0].waves = ['dawn', 'first'])],
  ['an unsafe id', (x) => (x.monsters[0].id = '../../escape')],
  ['an unusable period', (x) => (x.weapons[0].period = 0)],
])
  test('rejects ' + reason, () => {
    const raw = readBaseline()
    mutate(raw)
    assert.throws(() => createRegistry(raw))
  })
test('all seven collections can be extended and the new definition can be played', () => {
  const db = baselineDb()
  for (const kind of Object.keys(db)) {
    const item = { ...Object.values(db[kind])[0], id: 'sample-test' }
    const next = extend(db, kind, JSON.stringify(item))
    assert.ok(!db[kind][item.id])
    const state = createRun(next.db, trialOptions(kind, item.id, { heroId: 'mint', mapId: 'garden' }, 42))
    tick(state)
    assert.equal(state.mode, 'play')
    if (kind === 'heroes') assert.equal(state.hero.id, item.id)
    if (kind === 'maps') assert.equal(state.map.id, item.id)
    if (kind === 'bosses') assert.equal(state.boss.def.id, item.id)
    if (kind === 'monsters') assert.equal(state.enemies[0].def.id, item.id)
    if (kind === 'weapons' || kind === 'buds') assert.ok(state.gear.includes(item.id))
    if (kind === 'waves') assert.equal(state.wave.id, item.id)
  }
})
test('vendored runtime digests match the FX manifest', () => {
  const base = new URL('../vendor/fx/', import.meta.url)
  const data = JSON.parse(readFileSync(new URL('manifest.json', base)))
  for (const [name, expected] of Object.entries(data.sha256)) {
    const bytes = readFileSync(new URL(name, base), 'utf8').replaceAll('\r\n', '\n')
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name)
  }
})
