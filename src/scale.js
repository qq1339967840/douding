import { createRegistry } from './content/registry.js'
import { aim, contain, dist, field, nearest } from './core/math.js'
import {
  playerDrawRadius,
  playerRadius,
  touchRadius,
  bladeRadius,
  sweepCos,
  sweepInner,
  jumpRange,
} from './core/measure.js'
import { orbitPositions } from './core/weapons.js'
import { gardenPainter } from './art/garden.js'
import { drawSprite } from './art/sprites.js'
import { drawItem } from './art/items.js'
import { label, tile, oval, line } from './art/shapes.js'

const db = createRegistry(__CONTENT__)
const $ = (id) => document.getElementById(id)
const canvas = $('board'),
  c = canvas.getContext('2d'),
  paint = gardenPainter()
const p = { x: 446, y: 360, r: playerRadius },
  e = { x: 834, y: 360, r: 65, hp: 1, spawn: 0 }
const sky = '#95deff',
  gold = '#ffe591',
  mint = '#90ffd2',
  pink = '#ff8997'
const { left, top, right, bottom } = field
function fill(id, kind, group) {
  const parent = group ? document.createElement('optgroup') : $(id)
  if (group) {
    parent.label = group
    $(id).append(parent)
  }
  for (const d of Object.values(db[kind])) parent.append(new Option(d.name, d.id))
}
fill('map', 'maps')
fill('hero', 'heroes')
fill('enemy', 'monsters', '普通怪物')
fill('enemy', 'bosses', '首领')
fill('weapon', 'weapons')
$('map').value = 'garden'
$('hero').value = 'mint'
$('enemy').value = 'luna'
$('weapon').value = 'seed'
const circle = (a, r, color, w = 2, fill = null) => oval(c, a.x, a.y, r, r, fill, color, w)
const check = (id) => $(id).checked
function guides(map) {
  paint(c, map, 1)
  c.fillStyle = '#091d2c49'
  c.fillRect(0, 0, 1280, 720)
  if (check('grid')) {
    for (let x = 0; x < 1280; x += 40) line(c, x, 0, x, 720, x % 200 ? '#b2faf02b' : '#b2faf055', 1)
    for (let y = 0; y < 720; y += 40) line(c, 0, y, 1280, y, y % 200 ? '#b2faf02b' : '#b2faf055', 1)
  }
  c.strokeStyle = '#ddf4dfce'
  c.lineWidth = 2
  c.setLineDash([11, 6])
  c.strokeRect(left, top, right - left, bottom - top)
  if (check('hit')) for (const o of map.obstacles) circle(o, o.r, '#fffce38f')
  c.setLineDash([])
}
function reach(w, orbs) {
  const a = aim(p, e)
  c.save()
  if (w.style === 'sweep') {
    const half = Math.acos(sweepCos)
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.arc(p.x, p.y, w.range, a - half, a + half)
    c.closePath()
    c.fillStyle = '#95deff21'
    c.fill()
    c.strokeStyle = sky
    c.lineWidth = 2
    c.stroke()
    circle(p, Math.min(sweepInner, w.range), sky, 1)
  } else {
    circle(p, w.range, sky, 2, w.style === 'orbit' ? null : '#95deff0e')
    if (w.style === 'chain' && w.count > 1) {
      c.setLineDash([6, 8])
      circle(e, jumpRange, sky, 1.8)
    }
    for (const orb of orbs) {
      drawItem(c, w, orb.x, orb.y, 16)
      circle(orb, bladeRadius, sky)
    }
  }
  c.restore()
}
function actor(def, a, size, hero) {
  const color = hero ? mint : gold
  drawSprite(c, def.sprite, a.x, a.y, hero ? playerDrawRadius : a.r, 0.7, p.x <= e.x === hero ? 1 : -1)
  if (check('frame')) {
    c.strokeStyle = '#fff'
    c.lineWidth = 1.5
    c.setLineDash([4, 4])
    c.strokeRect(a.x - size / 2, a.y - size / 2, size, size)
    c.setLineDash([])
  }
  if (check('hit')) {
    circle(a, a.r, color, 2.6)
    if (!hero) circle(a, touchRadius(a), pink)
    circle(a, 2, '#fff', 1.5, '#fff')
  }
}
function repaint() {
  const map = db.maps[$('map').value],
    hero = db.heroes[$('hero').value],
    w = db.weapons[$('weapon').value]
  const enemy = $('enemy').value,
    boss = db.bosses[enemy],
    target = boss || db.monsters[enemy]
  const size = boss ? 240 : 96
  e.r = target.r
  for (const actor of [p, e]) contain(actor, map.obstacles)
  const d = dist(e, p),
    contact = touchRadius(e) + p.r
  const orbit = w.style === 'orbit'
  const orbs = orbit ? orbitPositions({ player: p, elapsed: 0 }, { ...w, slot: 0 }) : []
  const reaches = orbit ? orbs.some((o) => dist(o, e) <= e.r + bladeRadius) : !!nearest(p, [e], w.range)
  const state =
    d < contact
      ? '进入接触范围'
      : reaches
        ? orbit
          ? '叶刃触及目标'
          : '可锁定目标'
        : orbit
          ? '叶刃未接触'
          : '超出锁定范围'
  guides(map)
  if (check('showRange')) reach(w, orbs)
  c.setLineDash([5, 5])
  line(c, p.x, p.y, e.x, e.y, '#fffae7', 1.8)
  c.setLineDash([])
  actor(hero, p, 112, true)
  actor(target, e, size, false)
  if (d > Math.max(210, 3.6 * e.r)) {
    const x = (e.x + p.x) / 2,
      y = (e.y + p.y) / 2
    tile(c, x - 52, y - 16, 104, 32, 10, '#0b202cf5', '#ffe59174', 1.5)
    label(c, d.toFixed(1) + ' px', x, y, 17, gold)
  }
  tile(c, 32, 16, 1216, 61, 18, '#0a2030ed', '#578e86')
  label(c, '豆丁  /  ' + map.name, 56, 46, 22, gold, 'left', null)
  label(c, '1280 × 720    ·    活动区  1174 × 552', 640, 46, 19, '#bce6cf')
  label(
    c,
    '中心距  ' + d.toFixed(1) + '    /    ' + state,
    1220,
    46,
    19,
    d < contact ? pink : mint,
    'right',
    null
  )
  tile(c, 32, 656, 1216, 54, 17, '#0a2020ed', '#558783')
  label(c, hero.name + '  ·  r ' + p.r, 56, 683, 19, mint, 'left')
  label(c, target.name + '  ·  r ' + e.r, 398, 683, 19, gold, 'left')
  drawItem(c, w, 895, 683, 20)
  label(c, w.name + '  ·  ' + w.range, 930, 683, 19, sky, 'left')
  $('playerSize').textContent = '112 × 112 / ' + p.r
  $('enemySize').textContent = size + ' × ' + size + ' / ' + e.r
  $('weaponSize').textContent = '96 × 96 / ' + w.range
  $('distance').textContent = d.toFixed(1) + ' px'
  $('status').textContent = state
  $('status').style.color = d < contact ? pink : mint
  $('touch').textContent = '< ' + String(+contact.toFixed(3)) + ' px'
  $('hint').textContent = {
    bolt: '蓝圈为基础锁定范围。目标边缘进入蓝圈即可锁定，发射后按弹道结算。',
    chain: '蓝圈为首次锁定范围。第二跳起会从上一个目标向外寻找 ' + jumpRange + ' 单位内的目标。',
    sweep:
      '按目标方向自动瞄准，蓝色扇形为攻击区。中心距小于 ' + sweepInner + ' 时忽略朝向，仍需满足射程。',
    orbit:
      '蓝圈为旋转轨道。这里只看第 1 格武器在第 0 秒的叶刃位置。每片的命中半径为 ' + bladeRadius + '。',
  }[w.style]
}
function pos(ev) {
  const r = canvas.getBoundingClientRect()
  return { x: (1280 * (ev.clientX - r.left)) / r.width, y: (720 * (ev.clientY - r.top)) / r.height }
}
let drag = null
canvas.onpointerdown = (ev) => {
  if (drag) return
  const pt = pos(ev)
  const who = dist(pt, p) <= dist(pt, e) ? p : e
  canvas.setPointerCapture(ev.pointerId)
  drag = { who, id: ev.pointerId, dx: pt.x - who.x, dy: pt.y - who.y }
}
canvas.onpointermove = (ev) => {
  if (ev.pointerId !== drag?.id) return
  const pt = pos(ev)
  drag.who.x = Math.round(pt.x - drag.dx)
  drag.who.y = Math.round(pt.y - drag.dy)
  repaint()
}
canvas.onlostpointercapture = (ev) => {
  if (ev.pointerId === drag?.id) drag = null
}
canvas.onkeydown = (ev) => {
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
    ev.key
  ]
  if (!direction) return
  ev.preventDefault()
  const who = ev.shiftKey ? p : e
  who.x += direction[0]
  who.y += direction[1]
  repaint()
}
$('reset').onclick = () => {
  p.x = 446
  p.y = 360
  e.x = 834
  e.y = 360
  repaint()
}
$('save').onclick = () => {
  const link = document.createElement('a')
  link.download = ['douding', $('map').value, $('enemy').value, $('weapon').value].join('-') + '.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
document.querySelectorAll('select,input').forEach((el) => (el.onchange = repaint))
repaint()
