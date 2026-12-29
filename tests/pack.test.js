import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { baselineDb } from './baseline.js'
import {
  importPack,
  buildPack,
  newDraft,
  extend,
  FILE_LIMIT,
  PACK_LIMIT,
  readJSON,
} from '../src/content/pack.js'
import { createRun } from '../src/core/run.js'
import { simulate } from '../tools/balance.mjs'

const db = baselineDb()
const example = readFileSync(new URL('../examples/night-market.json', import.meta.url), 'utf8')
test('installed example and extra maps do not change the 33 built-in test fixtures', () => {
  const installed = importPack(db, example).db
  const custom = { ...installed.maps.morning, id: 'a-hard-map', danger: 3 }
  const all = extend(installed, 'maps', JSON.stringify(custom)).db
  const restored = baselineDb((kind, id) => all[kind][id])
  assert.equal(Object.values(restored).flatMap(Object.keys).length, 33)
  assert.deepEqual(restored, db)
  assert.deepEqual(Object.keys(restored.maps), ['amber', 'garden', 'reef'])
  assert.deepEqual(importPack(restored, example).db, installed)
  // The real extended registry still owns its user data and rejects duplicates.
  assert.equal(all.maps['a-hard-map'].danger, 3)
  assert.throws(() => importPack(all, example), /重复/)
})
test('resolve a complete seven-category scenario regardless of table order', () => {
  const result = importPack(db, example)
  assert.equal(result.entries.length, 7)
  const cfg = { heroId: 'jade', mapId: 'morning', level: 'calm', seed: 43 }
  const s = createRun(result.db, cfg)
  assert.equal(s.gear[1], 'fern')
  assert.equal(s.map.boss, 'orchid')
  assert.equal(s.wave.spawns[0].monster, 'mist-bug')
  assert.equal(simulate(result.db, cfg, 'walker').mode, 'won')
})
test('round-trip without copying any builtin definition', () => {
  const first = importPack(db, example).db
  const encoded = buildPack(first, db)
  const second = importPack(db, encoded)
  assert.equal(second.entries.length, 7)
  assert.deepEqual(second.db, first)
  assert.ok(!JSON.parse(encoded).tables.heroes.some((row) => row.id === 'mint'))
})
test('broken packs and conflicting names do not partially update the registry', () => {
  const before = JSON.stringify(db)
  for (const edit of [
    (x) => (x.tables.maps[0].boss = 'not-a-boss'),
    (x) => (x.tables.maps[0].id = 'mint'),
    (x) => (x.tables.waves[0].spawns[1].after = 999),
    (x) => (x.tables.monsters[0].id = '../../path'),
    (x) => x.tables.bosses[0].phases[0].pattern.push('unrecognized'),
    (x) => (x.tables.heroes[0].sprtie = 'sprout'),
    (x) => (x.tables.maps[0].obstacles[0].r = '25'),
    (x) => (x.tables.heroes[0].id = ''),
    (x) => (x.tables.unknown = []),
    (x) => (x.format = 'other-format'),
  ]) {
    const input = JSON.parse(example)
    edit(input)
    assert.throws(() => importPack(db, JSON.stringify(input)))
    assert.equal(JSON.stringify(db), before)
  }
  const first = importPack(db, example).db
  assert.throws(() => importPack(first, example), /重复/)
})
test('ids stay unique when the same template is cloned repeatedly', () => {
  const a = newDraft(db, 'monsters', 'beetle')
  const b = extend(db, 'monsters', JSON.stringify(a)).db
  const second = newDraft(b, 'monsters', 'beetle')
  assert.notEqual(a.id, second.id)
  assert.equal(JSON.parse(buildPack(b, db)).tables.monsters.length, 1)
})
test('reject oversized content and invalid roots, accept UTF-8 BOM', () => {
  assert.throws(() => readJSON('雪'.repeat(Math.ceil(FILE_LIMIT / 3))), /超过/)
  assert.throws(() => importPack(db, 'x'.repeat(PACK_LIMIT + 1)), /超过/)
  for (const input of ['false', 'null', '[]', '3', 'oops']) assert.throws(() => readJSON(input))
  assert.deepEqual(readJSON('\ufeff{"id":42}'), { id: 42 })
})
