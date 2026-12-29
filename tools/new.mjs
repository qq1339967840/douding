import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getDb, root } from './content.mjs'
import { extend } from '../src/content/pack.js'
const [kind, id, template, displayName] = process.argv.slice(2)
const db = getDb()
if (!Object.hasOwn(db, kind) || !id || !db[kind][template]) {
  console.error(
    '用法 npm run new -- monsters pear-bug beetle 梨甲虫\n可选分类',
    Object.keys(db).join(' / ')
  )
  process.exit(1)
}
const def = {
  ...db[kind][template],
  id,
  name: displayName || '新' + db[kind][template].name.slice(0, 12),
}
const text = JSON.stringify(def, null, 2) + '\n'
extend(db, kind, text)
const file = resolve(root, 'content', kind, id + '.json')
writeFileSync(file, text, { flag: 'wx' })
console.log('已创建', file, '\n编辑后运行 npm run verify。')
