import { createRegistry, kinds } from './registry.js'
import { validId } from './fields.js'
export const FORMAT = 'douding-pack/v1'
export const FILE_LIMIT = 32 * 1024
export const PACK_LIMIT = 1024 * 1024
const bytes = (s) => new TextEncoder().encode(s).length
export const tableList = (db) => Object.fromEntries(kinds.map((k) => [k, Object.values(db[k])]))
export function readJSON(text, limit = FILE_LIMIT) {
  if (typeof text !== 'string' || bytes(text) > limit) throw Error('配置超过 ' + limit / 1024 + ' KB')
  let value
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch (error) {
    throw Error('JSON 格式有误。' + error.message)
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('配置根节点需要是一个对象')
  return value
}
export function newDraft(db, kind, original) {
  const draft = structuredClone(db[kind][original])
  for (let n = 1; ; n++) {
    const suffix = '-new' + (n === 1 ? '' : n)
    draft.id = original.slice(0, 36 - suffix.length) + suffix
    if (!kinds.some((k) => db[k][draft.id])) break
  }
  draft.name = Array.from(draft.name).slice(0, 6).join('') + '改'
  return draft
}
export function extend(db, kind, text) {
  if (!kinds.includes(kind)) throw Error('未注册的分类')
  const next = readJSON(text)
  const raw = tableList(db)
  raw[kind].push(next)
  return { db: createRegistry(raw), id: next.id }
}
export function makePack(db, original) {
  const tables = {}
  for (const kind of kinds) {
    const defs = Object.values(db[kind]).filter((d) => !original[kind][d.id])
    if (defs.length) tables[kind] = defs
  }
  return { format: FORMAT, tables }
}
export function asEntries(pack) {
  if (
    pack?.format !== FORMAT ||
    !pack.tables ||
    Array.isArray(pack.tables) ||
    typeof pack.tables !== 'object'
  )
    throw Error('请选择豆丁配置包。单份配置请在「派生新配置」内读取。')
  const result = []
  for (const [kind, rows] of Object.entries(pack.tables)) {
    if (!kinds.includes(kind) || !Array.isArray(rows)) throw Error('配置包分类错误 · ' + kind)
    for (const def of rows) {
      if (!validId(def?.id)) throw Error(kind + ' 内的 ID 格式有误')
      if (bytes(JSON.stringify(def, null, 2)) > FILE_LIMIT) throw Error('单项超过 32 KB · ' + def.id)
      result.push({ kind, def })
    }
  }
  if (!result.length || result.length > 256) throw Error('每个配置包可包含 1–256 条新增配置')
  return result
}
/** Validate the entire candidate graph in one pass, including forward references. */
export function importPack(db, text) {
  const pack = readJSON(text, PACK_LIMIT)
  const entries = asEntries(pack)
  const next = tableList(db)
  for (const { kind, def } of entries) next[kind].push(def)
  const candidate = createRegistry(next)
  return { db: candidate, entries }
}
export function buildPack(db, original) {
  const pack = makePack(db, original)
  const text = JSON.stringify(pack, null, 2) + '\n'
  importPack(original, text)
  return text
}
