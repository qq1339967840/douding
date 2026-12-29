import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { root } from './content.mjs'
const fx = resolve(process.argv[2] ?? resolve(root, '../douding-fx'))
const inside = resolve(root, 'vendor/fx')
const hashes = {}
for (const key of ['sfx', 'music', 'particles']) {
  mkdirSync(resolve(inside, key), { recursive: true })
  for (const file of ['index.js', 'index.d.ts']) {
    const name = key + '/' + file
    const data = readFileSync(resolve(fx, name), 'utf8').replaceAll('\r\n', '\n')
    hashes[name] = createHash('sha256').update(data).digest('hex')
    writeFileSync(resolve(inside, name), data)
  }
}
writeFileSync(
  resolve(inside, 'manifest.json'),
  JSON.stringify(
    {
      upstream: 'https://github.com/qq1339967840/douding-fx',
      sha256: hashes,
    },
    null,
    2
  ) + '\n'
)
console.log('Bundled FX modules updated')
