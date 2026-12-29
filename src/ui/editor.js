import { category, fields, texts, refs, labels, choices, numberSpec } from '../content/fields.js'
import { readJSON, extend, newDraft, FILE_LIMIT } from '../content/pack.js'
import { esc, panel } from './screens.js'
import { icon } from './icons.js'
import { drawSprite } from '../art/sprites.js'
import { drawItem } from '../art/items.js'
import { line, oval, label } from '../art/shapes.js'
import { mountMapCanvas } from './map-canvas.js'

const optionsFor = (table) => Object.fromEntries(Object.values(table).map((item) => [item.id, item.name]))
function select(path, options, value, title) {
  return `<select data-path="${path}" aria-label="${esc(title)}">${Object.entries(options)
    .map(
      ([id, name]) => `<option value="${esc(id)}" ${value === id ? 'selected' : ''}>${esc(name)}</option>`
    )
    .join('')}</select>`
}
function number(key, path, value, kind, disabled = false) {
  const [title, min, max, step] = numberSpec(kind, key)
  return `<label><span>${esc(title)}</span><input data-path="${path}" aria-label="${esc(title)}" type="number" value="${esc(value)}" min="${min}" max="${max}" step="${step}" ${disabled ? 'disabled' : ''}></label>`
}
function operation(op, title, value = '', extra = '') {
  return `<button type="button" data-op="${op}" data-index="${value}" ${extra}>${title}</button>`
}
function group(listKey, title, rows, creator) {
  return `<fieldset class="compound"><legend>${title}</legend>${rows}
   <div class="addrow">${operation('add-' + listKey, '＋ ' + creator)}</div></fieldset>`
}
function phaseRows(db, def) {
  const rows = def.phases
    .map((p, i) => {
      const casts = p.pattern
        .map(
          (cast, j) => `<div class="cast">
      ${select('phases.' + i + '.pattern.' + j, choices.pattern, cast, '第 ' + (i + 1) + ' 阶段动作 ' + (j + 1))}
      ${operation('remove-move', '×', i + '-' + j, 'title="移除动作"')}
    </div>`
        )
        .join('')
      const summon = p.pattern.includes('summon')
        ? `<label><span>召唤目标</span>
       ${select('phases.' + i + '.summon', optionsFor(db.monsters), p.summon, '召唤单位')}</label>`
        : ''
      return `<div class="phaseBox">
        <div class="phaseHead">第 ${i + 1} 阶段 ${i ? operation('remove-phases', '移除阶段', i) : '<small>起始阶段</small>'}</div>
        <div class="fieldGrid">${number('at', 'phases.' + i + '.at', p.at, 'bosses', !i)}
          ${number('interval', 'phases.' + i + '.interval', p.interval, 'bosses')}${summon}
        </div>
        <div class="castRow">${casts} ${operation('add-move', '＋ 动作', i)}</div>
      </div>`
    })
    .join('')
  return group('phases', '阶段顺序 · 血量比例从 1 递减', rows, '阶段')
}
function spawnRows(db, def) {
  const rows = def.spawns
    .map(
      (p, i) => `<div class="waveRow">
    <label><span>敌人</span>${select('spawns.' + i + '.monster', optionsFor(db.monsters), p.monster, '敌人 ' + (i + 1))}</label>
    ${number('weight', 'spawns.' + i + '.weight', p.weight, 'waves')}
    ${number('after', 'spawns.' + i + '.after', p.after, 'waves')}
    ${operation('remove-spawns', '×', i, 'title="移除生成候选"')}
  </div>`
    )
    .join('')
  return group('spawns', '生成候选 · 权重相对计算', rows, '敌人')
}
function waveRows(db, def) {
  const rows = def.waves
    .map((id, i) => {
      const final = i === def.waves.length - 1
      const pool = Object.values(db.waves).filter((d) => (d.duration === 0) === final)
      return `<div class="routeRow"><small>${final ? '首领' : '第 ' + (i + 1) + ' 波'}</small>
      ${select('waves.' + i, optionsFor(pool), id, '第 ' + (i + 1) + ' 波')}
      ${final ? '<small>固定末波</small>' : operation('remove-waves', '移除', i)}</div>`
    })
    .join('')
  return group('waves', '路线 · 末波绑定当前首领', rows, '普通波次')
}
function formFields(kind, def, db) {
  const parts = ['id', 'name', ...fields[kind]].map((key) => {
    const value = def[key]
    if (key === 'obstacles') return ''
    if (key === 'phases') return phaseRows(db, def)
    if (key === 'spawns') return spawnRows(db, def)
    if (key === 'waves') return waveRows(db, def)
    if (numberSpec(kind, key)) return number(key, key, value, kind)
    let inner
    if (choices[key] || refs[key]) {
      const options = choices[key] || optionsFor(db[refs[key]])
      inner = select(key, options, value, labels[key])
    } else if (key === 'tint') inner = `<input type="color" data-path="tint" value="${esc(value)}">`
    else
      inner = `<input type="text" data-path="${key}" maxlength="${texts[key]}" value="${esc(value)}" autocomplete="off" spellcheck="false">`
    return `<label class="${key === 'tip' || key === 'trait' ? 'wideField' : ''}"><span>${labels[key]}</span>${inner}</label>`
  })
  return parts.join('')
}

function view(kind, jsonMode, jsonText, def, db) {
  const isMap = kind === 'maps'
  const drawTools = isMap
    ? `<div class="mapbar">
    ${operation('add-obstacle', '＋ 花圃')}
    <label>半径 <input type="range" aria-label="花圃半径" min="12" max="70" step="1" id="radius"></label>
    <output id="radiusVal"></output>
    ${operation('remove-obstacle', '移除')}
    </div>`
    : ''
  const body = `<div class="atelier">
    <div class="previewPane">
      <canvas id="preview" width="1024" height="576" aria-label="${isMap ? '场地布局，可拖动花圃' : '内容预览'}"></canvas>
      ${drawTools}
      <div id="summary" class="previewSummary"></div>
      <p id="validation" class="error" aria-live="polite"></p>
    </div>
    <div class="fieldsWrap">
      <div class="fieldBar"> <code>content/${kind}/</code><div>
        ${operation('form', '表单', '', jsonMode ? '' : 'class="current"')}
        ${operation('json', 'JSON', '', jsonMode ? 'class="current"' : '')}</div>
      </div>
      ${
        jsonMode
          ? `<textarea id="json" spellcheck="false" aria-label="JSON 配置">${esc(jsonText)}</textarea>`
          : `<div class="fieldsScroller"><div class="fieldGrid">${formFields(kind, def, db)}</div></div>`
      }
    </div>
  </div>
  <div class="footer">
    ${operation('cancel', '取消编辑')}
    ${operation('read', '读取 JSON')}
    <input type="file" accept=".json,application/json" hidden id="localFile">
    <span>本次添加仅在当前页面生效，记得导出保存。</span>
    <button class="primary" data-op="apply" data-act="saveCopy">添加至图鉴 ${icon('arrow', 19)}</button>
  </div>`
  return panel('新建' + category[kind], body, 'creator')
}

function drawInspection(canvas, kind, def, db) {
  const ctx = canvas.getContext('2d')
  ctx.save()
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 512, 288)
  const paint = ctx.createRadialGradient(256, 140, 12, 256, 141, 301)
  paint.addColorStop(0, '#255659')
  paint.addColorStop(1, '#0b2536')
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, 512, 288)
  for (let x = 16; x < 512; x += 24) line(ctx, x, 0, x, 288, '#abd6da12', 1)
  for (let y = 0; y < 289; y += 24) line(ctx, 0, y, 512, y, '#abd6da12', 1)
  if (kind === 'waves') {
    const entries = def.spawns.slice(0, 8)
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i],
        mon = db.monsters[e.monster],
        x = 72 + (i % 4) * 122,
        y = entries.length <= 4 ? 128 : 77 + 117 * Math.floor(i / 4)
      drawSprite(ctx, mon.sprite, x, y, 31, 0, 1)
      label(ctx, '+' + e.after + ' 秒', x, y + 47, 14, '#dafbd5')
    }
    label(ctx, def.duration ? def.duration + ' 秒生存' : '击破首领', 256, 22, 15)
  } else if (def.sprite) {
    const r = kind === 'heroes' ? 26 : Math.max(8, Math.min(86, def.r || 18))
    drawSprite(ctx, def.sprite, 142, 144, r, 0.6, 1)
    oval(ctx, 142, 144, kind === 'heroes' ? 17 : r, kind === 'heroes' ? 17 : r, null, '#9ffdd6', 1.5)
    drawSprite(ctx, def.sprite, 379, 143, 74, 0.6, -1)
    label(ctx, '1:1  ·  命中圈', 142, 261, 15, '#b6e6e5')
    label(ctx, '外观', 379, 261, 15, '#ffe79b')
  } else {
    for (const [x, r] of [
      [82, 20],
      [204, 24],
      [365, 40],
    ]) {
      oval(ctx, x, 140, r + 10, r + 10, '#0d2738', '#a2d4b363', 2)
      drawItem(ctx, def, x, 140, r)
      label(ctx, 'R ' + r, x, 231, 16, '#eae9c7')
    }
    label(ctx, '战斗栏　　/　　花架　　/　　商店', 256, 44, 16, '#a4ddce')
  }
  ctx.restore()
}

export function createEditor({ host, db, kind, id, onSave, onCancel, sound }) {
  let draft = newDraft(db, kind, id),
    jsonMode = false,
    raw = '',
    mapCanvas = null
  let root = null,
    selection = 0
  const el = (key) => root.querySelector('#' + key)
  function error(message = '') {
    el('validation').textContent = message
  }
  function updateMapInfo() {
    const o = draft.obstacles[selection]
    if (!el('radius')) return
    el('radius').disabled = !o || jsonMode
    el('radius').value = o?.r ?? 12
    el('radiusVal').textContent = o ? o.r + ' px' : '—'
    root.querySelector('[data-op="remove-obstacle"]').disabled = !o || jsonMode
    root.querySelector('[data-op="add-obstacle"]').disabled = jsonMode || draft.obstacles.length >= 12
    el('summary').textContent = o
      ? '花圃 ' + (selection + 1) + '　中心 (' + o.x + ', ' + o.y + ')　·　拖动调整，点空地添加'
      : '点空地放置花圃。场地坐标与游戏一致。'
  }
  function preview() {
    if (mapCanvas) {
      mapCanvas.draw()
      updateMapInfo()
    } else {
      drawInspection(el('preview'), kind, draft, db)
      el('summary').textContent =
        kind === 'waves'
          ? '按配置顺序预览前 8 组，数字为最早出现时间。'
          : draft.sprite
            ? '左图为实战大小，右图可检查造型。'
            : '图标以实际绘制半径显示，攻击距离在试炼中按 F2 查看。'
    }
  }
  function show(scroll = 0) {
    mapCanvas?.destroy()
    mapCanvas = null
    host.innerHTML = view(kind, jsonMode, raw, draft, db)
    root = host.querySelector('.creator')
    if (kind === 'maps') {
      mapCanvas = mountMapCanvas(
        el('preview'),
        () => draft,
        (obstacles, index) => {
          draft.obstacles = obstacles
          selection = index
          updateMapInfo()
          error()
        }
      )
      selection = mapCanvas.selected()
      el('preview').style.pointerEvents = jsonMode ? 'none' : 'auto'
      el('preview').tabIndex = jsonMode ? -1 : 0
    }
    preview()
    const scroller = root.querySelector('.fieldsScroller')
    if (scroller) scroller.scrollTop = scroll
    root.addEventListener('input', input)
    root.addEventListener('click', click)
    el('localFile').addEventListener('change', async (e) => {
      const f = e.target.files[0]
      if (!f) return
      if (f.size > FILE_LIMIT) {
        error('单条配置最多 32 KB')
        return
      }
      const active = root
      try {
        const text = await f.text()
        if (active !== root || !root.isConnected) return
        raw = text
        jsonMode = true
        show()
        loadText()
      } catch (err) {
        error(err.message)
      }
    })
  }
  function loadText() {
    const next = readJSON(el('json').value)
    // Permit a duplicated ID while editing, but require uniqueness on save.
    const temp = { ...next, id: newDraft(db, kind, id).id }
    extend(db, kind, JSON.stringify(temp))
    if (typeof next.id !== 'string') throw Error('请填写 ID')
    draft = next
    jsonMode = false
    show()
  }
  function input(e) {
    error()
    const target = e.target
    if (target.id === 'radius') {
      if (!mapCanvas.setRadius(+target.value)) updateMapInfo()
      return
    }
    const path = target.dataset.path
    if (!path) return
    const keys = path.split('.')
    const key = keys.pop()
    const dest = keys.reduce((d, k) => d[k], draft)
    dest[key] =
      target.type === 'number' ? (target.value === '' ? null : Number(target.value)) : target.value
    if (keys.includes('pattern')) {
      const phase = draft.phases[Number(keys[1])]
      if (phase.pattern.includes('summon')) phase.summon ??= Object.keys(db.monsters)[0]
      else delete phase.summon
      show(root.querySelector('.fieldsScroller').scrollTop)
      return
    }
    preview()
  }
  function click(e) {
    const b = e.target.closest('[data-op]')
    if (!b || b.disabled) return
    e.stopPropagation()
    const op = b.dataset.op,
      rawIndex = b.dataset.index
    const index = Number(rawIndex)
    const offset = root.querySelector('.fieldsScroller')?.scrollTop || 0
    error()
    sound()
    try {
      if (op === 'apply') {
        const result = extend(db, kind, jsonMode ? el('json').value : JSON.stringify(draft))
        onSave(result)
      } else if (op === 'cancel') onCancel()
      else if (op === 'read') el('localFile').click()
      else if (op === 'json' && !jsonMode) {
        raw = JSON.stringify(draft, null, 2)
        jsonMode = true
        show()
      } else if (op === 'form' && jsonMode) loadText()
      else if (op === 'add-obstacle') {
        if (!mapCanvas.add()) error('未找到可添加的位置')
      } else if (op === 'remove-obstacle') mapCanvas.remove()
      else if (op === 'add-move') {
        const p = draft.phases[index]
        if (p.pattern.length >= 16) throw Error('每阶段最多 16 个动作')
        p.pattern.push('ring')
        show(offset)
      } else if (op === 'remove-move') {
        const [i, j] = rawIndex.split('-').map(Number),
          phase = draft.phases[i]
        if (phase.pattern.length <= 1) throw Error('每阶段至少 1 个动作')
        phase.pattern.splice(j, 1)
        if (!phase.pattern.includes('summon')) delete phase.summon
        show(offset)
      } else if (op === 'add-phases') {
        if (draft.phases.length >= 8) throw Error('最多 8 个阶段')
        const at = Math.floor(draft.phases.at(-1).at * 50) / 100
        if (at < 0.01) throw Error('上一阶段已接近 0，请先调整血线')
        draft.phases.push({ at, interval: 2.4, pattern: ['fan'] })
        show(100000)
      } else if (op === 'add-spawns') {
        if (draft.spawns.length >= 32) throw Error('最多 32 个候选')
        draft.spawns.push({ monster: Object.keys(db.monsters)[0], after: 0, weight: 1 })
        show(100000)
      } else if (op === 'add-waves') {
        if (draft.waves.length >= 20) throw Error('每条路线最多 20 波')
        draft.waves.splice(-1, 0, Object.values(db.waves).find((v) => v.duration > 0).id)
        show(100000)
      } else if (op.startsWith('remove-')) {
        const list = draft[op.slice(7)]
        if (list.length <= 1) throw Error('至少保留 1 条配置')
        list.splice(index, 1)
        show(offset)
      }
    } catch (err) {
      error(err.message)
    }
  }
  show()
  return {
    destroy() {
      mapCanvas?.destroy()
      root = null
    },
  }
}
