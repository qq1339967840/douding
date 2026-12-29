import { action, esc, portrait } from './screens.js'
import { icon } from './icons.js'
import { drawItem } from '../art/items.js'
import { buildStats, isWeapon, itemOf, refreshCost, sellPrice } from '../core/loadout.js'

// All projections are made from snapshots. The game still owns selection and trade.
const localStats = new Set(['power', 'haste', 'range', 'crit'])
const statName = { power: '伤害', haste: '间隔', range: '范围', crit: '暴击' }
const pct = (n) => Math.round(n * 100) + '%'
const format = {
  power: (w) => w.power,
  haste: (w) => w.period.toFixed(2) + 's',
  range: (w) => w.range,
  crit: (w) => pct(w.crit),
}
const globalStats = {
  guard: [['伤害减免', (stats) => pct(stats.guard)]],
  stride: [['移动速度', (stats) => pct(stats.stride)]],
  thorns: [['冲刺基础加成', (stats) => '+' + stats.thorns]],
  pulse: [
    ['盛放伤害', (stats) => pct(stats.pulse)],
    ['盛放范围', (stats) => pct(stats.radius)],
  ],
}
const validSlot = (s, n) => Number.isInteger(n) && n >= 0 && n < s.gear.length
const purchaseSlot = (s, selected) =>
  validSlot(s, selected) && !s.gear[selected] ? selected : s.gear.indexOf(null)
const weaponAt = (stats, slot) => stats.weapons.find((w) => w.slot === slot)

// Each edge starts at a local modifier and ends at its adjacent weapon.
function links(db, gear) {
  const edges = []
  gear.forEach((id, from) => {
    if (!localStats.has(db.buds[id]?.stat)) return
    for (const to of [from - 1, from + 1]) {
      if (db.weapons[gear[to]]) edges.push({ from, to })
    }
  })
  return edges
}

function nextWave(s) {
  const index = s.waveIndex + 1
  const wave = s.db.waves[s.map.waves[index]]
  if (!wave) return ''
  const boss = wave.duration === 0 ? s.db.bosses[s.map.boss] : null
  const lead = boss || s.db.monsters[wave.spawns[0]?.monster]
  const heading = boss ? '首领战 · ' + boss.name : wave.name + ' · ' + wave.duration + ' 秒'
  const detail = boss ? '击败首领即可通关' : '存活到倒计时结束'
  return `<div class="shop-next${boss ? ' is-boss' : ''}" title="${esc(detail)}">
    ${lead ? portrait(lead, 19) : ''}
    <div><small>下一波　${index + 1} / ${s.map.waves.length}</small><b>${esc(heading)}</b></div>
  </div>`
}

function offerCard(s, id, index, full) {
  if (!id) return `<div class="sold">${icon('leaf', 40)}已入袋</div>`
  const d = itemOf(s, id)
  const short = Math.max(0, d.price - s.coins)
  const problem = full ? '花架已满' : short ? '差 ' + short + ' 星露' : ''
  const type = isWeapon(s, id) ? '武器' : localStats.has(d.stat) ? '相邻增益' : '全局增益'
  // Native disabled buttons cannot receive focus. Keep their wrapper discoverable.
  const accessibility = problem
    ? `tabindex="0" role="group" aria-label="${esc(d.name)}，${type}，${d.price} 星露，${problem}，${esc(d.tip)}"`
    : ''
  return `<div class="shop-card" data-inspect="offer" data-index="${index}" ${accessibility}>
    <button class="offer" style="--tint:${d.tint}" data-act="buy" data-i="${index}" ${problem ? 'disabled' : ''}>
      <div class="kind">${type}</div>
      ${portrait(d, 40)}<b>${esc(d.name)}</b>
      <span title="${esc(d.tip)}">${esc(d.tip)}</span>
      <strong>${icon('star', 15)} ${d.price}<i></i>${problem || '购入'}</strong>
    </button>
  </div>`
}

function gearButton(s, id, i, selected) {
  const d = itemOf(s, id)
  const label = d ? d.name : '空位'
  return `<button data-act="slot" data-i="${i}" data-inspect="gear" data-index="${i}"
      aria-label="第 ${i + 1} 格，${esc(label)}" aria-pressed="${selected === i}"
      class="slot ${selected === i ? 'picked' : ''}" title="${esc(label)}">
    <i class="slot-id">${i + 1}</i>
    ${d ? portrait(d, 24) : '<span class="empty">＋</span><canvas class="slot-ghost" width="136" height="136" hidden></canvas>'}
    <span class="slot-name">${esc(label)}</span>
  </button>`
}

function selectionControls(s, selected) {
  const id = s.gear[selected]
  if (!id) {
    const target = purchaseSlot(s, selected)
    return `<small class="shop-target">${target < 0 ? '已满 · 选一件装备出售' : '购入位置 · 第 ' + (target + 1) + ' 格'}</small>`
  }
  const canSell = !isWeapon(s, id) || s.stats.weapons.length > 1
  return `<button data-act="sell" ${!canSell ? 'disabled' : ''}>${canSell ? '出售第 ' + (selected + 1) + ' 格　+' + sellPrice(s, id) + ' 星露' : '保留最后一件武器'}</button>`
}

export function shop(s, selected) {
  const full = !s.gear.includes(null)
  const cost = refreshCost(s)
  const healing = s.healed ? '已补给' : s.player.hp >= s.hero.hp ? '生命已满' : '回复 32　5 星露'
  return `<section class="veil">
    <div class="shop sheet">
      <div class="shophead">
        <div class="shop-title"><small>第 ${s.waveIndex + 1} 波完成　·　生命 +15%　星露 +10</small><h1>林间小铺</h1></div>
        ${nextWave(s)}
        <div class="funds">${icon('heart', 21)} ${s.player.hp} / ${s.hero.hp} <strong>${icon('star', 22)} ${s.coins} 星露</strong></div>
        ${action('settings', 'settings', '设置')}
      </div>
      <div class="offers">${s.offers.map((id, i) => offerCard(s, id, i, full)).join('')}</div>
      <div class="arrange">
        <div class="shop-rack">
          <div class="rack-head"><h3>花架</h3>
            <small>点空位指定购买位置，点两格交换</small>
            ${selectionControls(s, selected)}
          </div>
          <div class="slots">${s.gear.map((id, i) => gearButton(s, id, i, selected)).join('')}</div>
        </div>
        <div class="gearInfo" role="status" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="footer">
        <button data-act="roll" ${s.coins < cost ? 'disabled' : ''}>${icon('refresh', 18)} 刷新　${cost} 星露</button>
        <button data-act="heal" ${s.healed || s.coins < 5 || s.player.hp >= s.hero.hp ? 'disabled' : ''}>${icon('heart', 18)} ${healing}</button>
        <button class="primary" data-act="continue">${s.waveIndex === s.map.waves.length - 2 ? '挑战首领' : '下一波'} ${icon('arrow')}</button>
      </div>
    </div>
  </section>`
}

const hint = (message) => `<div class="shop-hint">${esc(message)}</div>`
const heading = (name, badge) =>
  `<div class="inspect-heading"><b>${esc(name)}</b><small>${esc(badge)}</small></div>`
function delta(before, after) {
  return before === after
    ? `<em>${esc(after)}</em>`
    : `<span class="shop-delta">${esc(before)} ${icon('arrow', 15)} <em>${esc(after)}</em></span>`
}

function weaponStats(base, boosted) {
  return (
    '<div class="weapon-stats">' +
    Object.keys(statName)
      .map((stat) => {
        const f = format[stat]
        return `<div><span>${statName[stat]}</span>${delta(f(base), f(boosted))}</div>`
      })
      .join('') +
    '</div>'
  )
}

function statRow(name, before, after) {
  return `<div class="stat-row"><span>${esc(name)}</span>${delta(before, after)}</div>`
}

function suggestPosition(s, gear, slot, edges) {
  if (!localStats.has(s.db.buds[gear[slot]]?.stat)) return null
  const count = edges.filter((e) => e.from === slot).length
  let best = null
  gear.forEach((id, i) => {
    if (id) return
    const n = [i - 1, i + 1].filter((j) => isWeapon(s, gear[j])).length
    if (n > (best?.count ?? count)) best = { slot: i, count: n }
  })
  return best
}

function describe(s, gear, edges, slot, preview, suggestion) {
  if (slot < 0)
    return (
      heading('花架已满', gear.length + ' / ' + gear.length) +
      hint('先点选花架上的一件装备并出售，腾出空位后再购入。')
    )
  const id = gear[slot],
    item = itemOf(s, id)
  if (!item) {
    return (
      heading('第 ' + (slot + 1) + ' 格 · 空位', '可放置') +
      hint('选择这里作为购买位置。把相邻增益芽放在两件武器之间，可以同时强化两件武器。')
    )
  }
  const effective = preview ? buildStats(s.db, gear) : s.stats
  const nearby = edges.filter((e) => e.from === slot || e.to === slot)
  const badge = preview ? '试放 · 第 ' + (slot + 1) + ' 格' : '第 ' + (slot + 1) + ' 格'
  const title = heading(item.name, badge)
  if (isWeapon(s, id)) {
    const base = buildStats(s.db, [id]).weapons[0]
    const boost = weaponAt(effective, slot)
    const source = nearby.map((edge) => itemOf(s, gear[edge.from]).name)
    return (
      title +
      weaponStats(base, boost) +
      hint(source.length ? '基础 → 生效　·　' + source.join('、') : '把相邻增益芽放在武器左右两侧。')
    )
  }
  const without = gear.slice()
  without[slot] = null
  const previous = preview ? s.stats : buildStats(s.db, without)
  if (localStats.has(item.stat)) {
    const suggest =
      suggestion && '第 ' + (suggestion.slot + 1) + ' 格可强化 ' + suggestion.count + ' 件武器。'
    if (!nearby.length) {
      return (
        title +
        '<div class="shop-warning">这里没有相邻武器</div>' +
        hint(suggest || '把它移到武器旁边，才会提供加成。')
      )
    }
    const f = format[item.stat]
    return (
      title +
      nearby
        .map(({ to }) => {
          const name = (to < slot ? '左 · ' : '右 · ') + itemOf(s, gear[to]).name
          return statRow(name, f(weaponAt(previous, to)), f(weaponAt(effective, to)))
        })
        .join('') +
      hint(statName[item.stat] + '变化　·　' + (suggest || '强化 ' + nearby.length + ' 件相邻武器'))
    )
  }
  const rows = globalStats[item.stat] || []
  return (
    title +
    rows.map(([label, f]) => statRow(label, f(previous), f(effective))).join('') +
    hint('全局生效，放在哪一格都可以。')
  )
}

/** Attach only to the newly rendered shop. No listeners persist across renders. */
export function bindShop(ui, s, selected) {
  const shop = ui.querySelector('.shop')
  if (!shop || shop.dataset.bound) return
  shop.dataset.bound = 'true'
  const slots = Array.from(shop.querySelectorAll('.slot'))
  const info = shop.querySelector('.gearInfo')
  const defaultSlot = validSlot(s, selected) ? selected : (s.stats.weapons[0]?.slot ?? 0)
  const target = purchaseSlot(s, selected)
  let active
  function show(control) {
    if (control === active) return
    active = control
    const offer = control?.dataset.inspect === 'offer'
    const index = control ? Number(control.dataset.index) : defaultSlot
    const slot = offer ? target : index
    const gear = s.gear.slice()
    if (offer && slot >= 0) gear[slot] = s.offers[index]
    const edges = links(s.db, gear)
    const suggestion = suggestPosition(s, gear, slot, edges)
    for (const [i, button] of slots.entries()) {
      button.classList.toggle('inspected', slot === i && !!control)
      button.classList.toggle(
        'benefit',
        edges.some((e) => e.from === slot && e.to === i)
      )
      button.classList.toggle(
        'boosting',
        edges.some((e) => e.to === slot && e.from === i)
      )
      button.classList.toggle('suggested', suggestion?.slot === i)
      const edge = edges.find((e) => Math.min(e.from, e.to) === i)
      button.classList.toggle('to-right', edge?.from === i)
      button.classList.toggle('to-left', edge?.to === i)
      button.classList.toggle('lit', !!edge && (edge.to === slot || edge.from === slot))
      const ghost = button.querySelector('.slot-ghost')
      if (!ghost) continue
      const visible = offer && i === slot
      ghost.hidden = !visible
      button.querySelector('.empty').hidden = visible
      button.classList.toggle('projected', visible)
      const item = visible ? itemOf(s, gear[i]) : null
      button.querySelector('.slot-name').textContent = item ? item.name : '空位'
      if (item) {
        const ctx = ghost.getContext('2d')
        ctx.clearRect(0, 0, ghost.width, ghost.height)
        drawItem(ctx, item, 68, 68, 48)
      }
    }
    info.innerHTML = describe(s, gear, edges, slot, offer, suggestion)
  }
  const find = (element) => element?.closest?.('[data-inspect]') || null
  // A rerender under a stationary mouse can send a late pointerover. Keep a
  // keyboard preview until a real pointer movement or a focus change.
  let focusPreview = false
  function inspect(event) {
    if (event.type === 'pointerover' && focusPreview) return
    focusPreview = event.type === 'focusin'
    show(find(event.target))
  }
  function restore(event) {
    if (event.type === 'pointerout' && focusPreview) return
    focusPreview = false
    const next = find(event.relatedTarget)
    if (next && shop.contains(next)) {
      show(next)
      return
    }
    const focused = shop.querySelector(':focus-visible')
    show(event.type === 'focusout' ? null : find(focused))
  }
  shop.addEventListener('pointerover', inspect)
  shop.addEventListener('pointermove', inspect)
  shop.addEventListener('pointerout', restore)
  shop.addEventListener('focusin', inspect)
  shop.addEventListener('focusout', restore)
  show(null)
}
