import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { kinds, createRegistry } from '../src/content/registry.js'
export const root = fileURLToPath(new URL('../', import.meta.url))
export function readContent() {
  const data = {}
  for (const kind of kinds) {
    const dir = resolve(root, 'content', kind)
    data[kind] = readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => {
        const def = JSON.parse(readFileSync(resolve(dir, f), 'utf8').replace(/^\uFEFF/, ''))
        if (f !== def.id + '.json') throw Error(kind + '/' + f + ' 文件名和 ID 不一致')
        return def
      })
  }
  createRegistry(data)
  return data
}
export function getDb() {
  return createRegistry(readContent())
}
