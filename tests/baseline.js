import { readFileSync } from 'node:fs'
import { createRegistry } from '../src/content/registry.js'

// Fixed roster and order keep the seeded shop, combat bots and example imports
// reproducible after pack --write. Production check/build still load all files.
const ids = {
  heroes: ['mint', 'pepper', 'rain'],
  maps: ['amber', 'garden', 'reef'],
  monsters: ['beetle', 'cap', 'guard', 'moss', 'shade', 'sting'],
  bosses: ['luna', 'thorn'],
  weapons: ['bell', 'clover', 'iris', 'pine', 'seed', 'sickle'],
  buds: ['breeze', 'nectar', 'night', 'pollen', 'root', 'sap', 'shellbud', 'thornbud'],
  waves: ['dawn', 'first', 'mist', 'siege', 'swarm'],
}

function load(kind, id) {
  const url = new URL('../content/' + kind + '/' + id + '.json', import.meta.url)
  return JSON.parse(readFileSync(url, 'utf8').replace(/^\uFEFF/, ''))
}

// Each call returns fresh mutable fixtures, including for negative tests.
export function readBaseline(read = load) {
  return Object.fromEntries(
    Object.entries(ids).map(([kind, names]) => [
      kind,
      names.map((id) => {
        const def = read(kind, id)
        if (def?.id !== id) throw Error('缺少内置配置或 ID 不匹配 · ' + kind + '/' + id)
        return structuredClone(def)
      }),
    ])
  )
}
export function baselineDb(read) {
  return createRegistry(readBaseline(read))
}
