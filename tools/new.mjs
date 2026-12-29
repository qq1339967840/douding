import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getDb,root } from './content.mjs'
const [kind,id,template,displayName]=process.argv.slice(2)
const db=getDb()
if (!Object.hasOwn(db,kind) || !/^[a-z][a-z0-9-]{0,35}$/.test(id??'') || !db[kind][template]) {
  console.error('用法 npm run new -- monsters pear-bug beetle 梨甲虫\n可选分类',Object.keys(db).join(' / '))
  process.exit(1)
}
if (Object.values(db).some(t=>Object.hasOwn(t,id))) throw Error('ID 已存在')
const def={...db[kind][template],id,name:displayName||'新'+db[kind][template].name.slice(0,12)}
if (!def.name.trim()||def.name.length>14) throw Error('名称应为 1 至 14 个字符')
const file=resolve(root,'content',kind,id+'.json')
writeFileSync(file,JSON.stringify(def,null,2)+'\n',{flag:'wx'})
console.log('已创建',file,'\n编辑后运行 npm run verify。')
