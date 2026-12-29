import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { root } from './content.mjs'
for (const [src, dst] of [
  ['dist/index.html', 'play.html'],
  ['dist/scale.html', 'scale.html'],
]) {
  const html = readFileSync(resolve(root, src))
  if (!html.includes('豆丁') || html.includes('<!--CODE-->')) throw Error('未得到完整的离线包')
  writeFileSync(resolve(root, dst), html)
  console.log(dst, 'SHA-256', createHash('sha256').update(html).digest('hex'))
}
