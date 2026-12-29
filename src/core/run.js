import { randomStream } from './math.js'
import { emit } from './events.js'
import { buildStats, enterShop, SLOT_COUNT } from './loadout.js'
import { makePlayer, movePlayer } from './player.js'
import { director, spawn } from './spawning.js'
import { moveEnemies } from './enemies.js'
import { updateZones } from './patterns.js'
import { useWeapons, flyBullets } from './weapons.js'
import { collect } from './damage.js'

export const STEP = 1 / 60
export const difficulty = {
  calm: { name: '漫游', damage: 0.65, life: 0.8, speed: 0.89 },
  normal: { name: '标准', damage: 1, life: 1, speed: 1 },
  wild: { name: '深夜', damage: 1.22, life: 1.28, speed: 1.12 },
}
export function createRun(db, options = {}) {
  const { heroId = 'mint', mapId = 'garden', level = 'normal', seed = 12345, practice = null } = options
  const hero = db.heroes[heroId],
    map = db.maps[mapId]
  if (!hero || !map || !Object.hasOwn(difficulty, level)) throw Error('不存在的角色、地图或难度')
  const gear = Array(SLOT_COUNT).fill(null)
  gear[1] = hero.weapon
  if (practice?.weapon) gear[1] = practice.weapon
  if (practice?.boss) {
    gear[3] = hero.weapon
    gear[2] = Object.keys(db.buds).find((k) => db.buds[k].stat === 'haste') ?? null
  }
  if (practice?.bud) gear[0] = practice.bud
  const s = {
    db,
    hero,
    map,
    level,
    difficulty: difficulty[level],
    seed: seed >>> 0,
    practice,
    spawnRng: randomStream(seed),
    combatRng: randomStream(seed ^ 0x729c),
    shopRng: randomStream(seed ^ 0xdef1),
    player: makePlayer(hero),
    mode: 'ready',
    elapsed: 0,
    events: [],
    nextId: 0,
    gear,
    stats: buildStats(db, gear),
    waveIndex: -1,
    kills: 0,
    coins: 0,
    blooms: 0,
    damage: 0,
    taken: 0,
    harvest: 0,
    dew: 0,
    capacity: hero.passive === 'dewAffinity' ? 4 : 6,
  }
  nextWave(s)
  return s
}
export function nextWave(s) {
  if (!['shop', 'ready'].includes(s.mode)) return false
  s.mode = 'play'
  s.waveIndex++
  s.clock = 0
  s.spawnCd = 0
  Object.assign(s, {
    enemies: [],
    arcs: [],
    bullets: [],
    drops: [],
    zones: [],
    rings: [],
    boss: null,
    bossDefeated: false,
  })
  const p = s.practice
  let wave = s.db.waves[s.map.waves[s.waveIndex]]
  if (p?.boss) wave = s.db.waves[s.map.waves.at(-1)]
  if (p?.wave) wave = s.db.waves[p.wave]
  if (p?.monster)
    wave = {
      name: '单体观察',
      duration: 30,
      spawns: [{ monster: p.monster, after: 0, weight: 1 }],
      limit: 6,
      interval: 2,
    }
  s.wave = wave
  s.stats = buildStats(s.db, s.gear)
  Object.assign(s.player, makePlayer(s.hero), { hp: s.player.hp })
  if (!wave.duration) spawn(s, s.db.bosses[p?.boss ?? s.map.boss], { x: 640, y: 180 }, true)
  else emit(s, 'wave', s.player, { title: wave.name })
  return true
}
function complete(s, win) {
  s.mode = win ? 'won' : 'lost'
  emit(s, win ? 'victory' : 'defeat')
}
export function tick(s, input = { x: 0, y: 0, dash: false }, dt = STEP) {
  if (s.mode !== 'play') return
  s.elapsed += dt
  s.clock += dt
  for (const key of ['arcs', 'rings']) s[key] = s[key].filter((f) => (f.age += dt) < f.duration)
  director(s, dt)
  movePlayer(s, dt, input)
  useWeapons(s, dt)
  moveEnemies(s, dt)
  updateZones(s, dt)
  flyBullets(s, dt)
  if (s.player.hp <= 0) {
    complete(s, false)
    return
  }
  collect(s, dt)
  s.enemies = s.enemies.filter((e) => e.hp > 0)
  if (s.bossDefeated) {
    complete(s, true)
    return
  }
  if (s.wave.duration && s.clock + 1e-8 >= s.wave.duration) {
    if (s.practice && !s.practice.full) complete(s, true)
    else enterShop(s)
  }
}
