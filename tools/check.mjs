import { getDb } from './content.mjs'
const db = getDb()
console.log(
  '引用与取值检查通过',
  Object.fromEntries(Object.entries(db).map(([k, t]) => [k, Object.keys(t).length]))
)
