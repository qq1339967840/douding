import { esc, portrait, panel, fillArt } from './screens.js'
import { icon } from './icons.js'
import { createEditor } from './editor.js'
import { category, kinds } from '../content/fields.js'
import { buildPack, importPack, PACK_LIMIT } from '../content/pack.js'
export { extend } from '../content/pack.js'
const descriptions = {
  heroes: (d, db) => [
    d.trait,
    '生命 ' + d.hp + '　移动 ' + d.speed + '　冲刺冷却 ' + d.dash + ' 秒',
    '初始武器　' + db.weapons[d.weapon].name,
  ],
  monsters: (d) => [
    d.tip,
    '生命 ' + d.hp + '　移动 ' + d.speed + '　攻击 ' + d.power,
    '基础半径 ' + d.r + '　掉落 ' + d.reward + ' 星露',
  ],
  bosses: (d) => [
    d.tip,
    '生命 ' + d.hp + '　绘制半径 ' + d.r + '　' + d.phases.length + ' 阶段',
    '阶段起点　' + d.phases.map((p) => Math.round(p.at * 100) + '%').join(' / '),
  ],
  weapons: (d) => [
    d.tip,
    '伤害 ' + d.power + '　间隔 ' + d.period + ' 秒　范围 ' + d.range,
    '售价 ' + d.price + ' 星露',
  ],
  buds: (d) => [d.tip, '售价 ' + d.price + ' 星露'],
  maps: (d, db) => [
    d.tip,
    '场地 1174 × 552　花圃 ' + d.obstacles.length + ' 座',
    '共 ' + d.waves.length + ' 波　首领 · ' + db.bosses[d.boss].name,
  ],
  waves: (d, db) => [
    d.duration ? d.duration + ' 秒　场上上限 ' + d.limit : '首领战　击败首领方可结束',
    d.spawns.map((i) => db.monsters[i.monster].name).join(' / '),
  ],
}
function thumb(def) {
  if (def.sprite || def.stat || def.style) return portrait(def, 24)
  return icon(def.waves ? 'map' : 'leaf', 34)
}

function labPanel(db, categoryId, selected, seed, customCount, message) {
  const ids = Object.keys(db[categoryId])
  const def = db[categoryId][selected] ?? db[categoryId][ids[0]]
  const bar = `<div class="packBar">
    <button data-act="loadPack">导入配置包</button>
    <button data-act="savePack" ${customCount ? '' : 'disabled'}>导出自建 · ${customCount}</button>
    <input id="packFile" type="file" hidden accept=".json,application/json">
  </div>`
  const body =
    bar +
    `<div class="tabs">${kinds.map((k) => `<button class="${categoryId === k ? 'current' : ''}" data-act="category" data-id="${k}">${category[k]} <small>${Object.keys(db[k]).length}</small></button>`).join('')}</div>
    <div class="labbody">
      <div class="library">${ids.map((id) => `<button class="${id === def.id ? 'current' : ''}" data-act="entry" data-id="${id}">${thumb(db[categoryId][id])}<b>${esc(db[categoryId][id].name)}</b></button>`).join('')}</div>
      <div class="dossier">
        <div class="picture">${def.sprite || def.style || def.stat ? portrait(def, 59) : icon(def.waves ? 'map' : 'leaf', 85)}</div>
        <small>${esc(def.id)}</small>
        <h2>${esc(def.name)}</h2>
        ${descriptions[categoryId](def, db)
          .map((v) => `<p>${esc(v)}</p>`)
          .join('')}
      </div>
    </div>
    <div class="footer">
      <button data-act="edit">${icon('flask', 18)} 派生新配置</button>
      <button data-act="export">${icon('save', 18)} 保存 JSON</button>
      <label class="seed">种子 <input id="seed" type="number" min="0" max="4294967295" value="${seed}"></label>
      <button class="primary" data-act="trial">进入试炼 ${icon('arrow')}</button>
    </div>`

  const info = message ? `<div class="packNotice" role="alert">${esc(message)}</div>` : ''
  return panel('图鉴与试炼', body + info, 'lab')
}
function download(file, text) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = file
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
export function trialOptions(category, id, sel, seed) {
  const cfg = { ...sel, seed, practice: {} }
  if (category === 'heroes') {
    cfg.heroId = id
    cfg.practice.full = true
  } else if (category === 'maps') {
    cfg.mapId = id
    cfg.practice.full = true
  } else
    cfg.practice[
      { monsters: 'monster', bosses: 'boss', buds: 'bud', weapons: 'weapon', waves: 'wave' }[category]
    ] = id
  return cfg
}

/** Local UI state survives returning from a trial. The content store is replaced atomically. */
export function createLab({ host, getDb, setDb, launch, getSelection, close, sound }) {
  const original = getDb()
  let kind = 'monsters',
    id = 'beetle',
    seed = 42,
    editor = null
  let serial = 0
  function dispose() {
    serial++
    editor?.destroy()
    editor = null
  }
  function render(message = '') {
    dispose()
    const revision = serial
    const db = getDb()
    const count = kinds.reduce(
      (n, k) => n + Object.keys(db[k]).length - Object.keys(original[k]).length,
      0
    )
    host.innerHTML = labPanel(db, kind, id, seed, count, message)
    fillArt(host, db)
    const root = host.querySelector('.lab')
    const active = root.querySelector('.library .current')
    if (active) active.parentElement.scrollTop = Math.max(0, active.offsetTop - 80)
    root.querySelector('#seed').addEventListener('input', (e) => {
      seed = Math.min(4294967295, Math.max(0, Math.floor(Number(e.target.value) || 0)))
    })
    const file = root.querySelector('#packFile')
    file.addEventListener('change', async () => {
      const f = file.files[0]
      if (!f) return
      try {
        if (f.size > PACK_LIMIT) throw Error('配置包上限为 1 MB')
        const text = await f.text()
        if (revision !== serial || !root.isConnected) return
        const result = importPack(db, text)
        setDb(result.db)
        kind = result.entries[0].kind
        id = result.entries[0].def.id
        render('已加入 ' + result.entries.length + ' 条配置，关闭游戏前可导出自建内容。')
      } catch (err) {
        if (revision === serial) render(err.message)
      }
    })
    root.addEventListener('click', (e) => {
      const button = e.target.closest('[data-act]')
      if (!button || button.disabled) return
      e.stopPropagation()
      const act = button.dataset.act
      sound()
      if (act === 'close') close()
      if (act === 'entry') {
        id = button.dataset.id
        render()
      }
      if (act === 'category') {
        kind = button.dataset.id
        id = Object.keys(db[kind])[0]
        render()
      }
      if (act === 'trial') launch(trialOptions(kind, id, getSelection(), seed))
      if (act === 'export') download(id + '.json', JSON.stringify(db[kind][id], null, 2) + '\n')
      if (act === 'loadPack') file.click()
      if (act === 'savePack') {
        try {
          download('douding-pack.json', buildPack(db, original))
        } catch (err) {
          render(err.message)
        }
      }
      if (act === 'edit') {
        serial++
        editor = createEditor({
          host,
          db,
          kind,
          id,
          sound,
          onCancel: () => render(),
          onSave: (result) => {
            setDb(result.db)
            id = result.id
            render('已加入图鉴。可直接试炼，或保存为 JSON。')
          },
        })
      }
    })
  }
  return {
    render,
    dispose,
    back() {
      if (!editor) return false
      render()
      return true
    },
    get editing() {
      return !!editor
    },
  }
}
