import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getDb, root } from './content.mjs'
import { importPack } from '../src/content/pack.js'

const [file, flag] = process.argv.slice(2)
if (!file || (flag && flag !== '--write'))
  throw Error('用法 npm run pack:check -- 路径/配置包.json [--write]')
const { entries } = importPack(getDb(), readFileSync(resolve(file), 'utf8'))
const pending = entries.map(({ kind, def }) => ({
  kind,
  def,
  file: resolve(root, 'content', kind, def.id + '.json'),
}))
const conflicts = pending.filter((p) => existsSync(p.file))
if (conflicts.length) throw Error('文件已存在 · ' + conflicts[0].file)
for (const entry of pending) console.log(entry.kind + ' / ' + entry.def.id + ' · ' + entry.def.name)
if (flag === '--write') {
  for (const entry of pending)
    writeFileSync(entry.file, JSON.stringify(entry.def, null, 2) + '\n', { flag: 'wx' })
  console.log('已新增 ' + entries.length + ' 份配置，请运行 npm run verify。')
} else console.log('校验通过，未写入文件。追加 --write 即可新增上述内容。')
