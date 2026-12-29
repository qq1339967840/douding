import { touchRadius, playerDrawRadius } from '../core/measure.js'
import { createParticles, particleEvents } from '../../vendor/fx/particles/index.js'
import { TAU, clamp, point, field } from '../core/math.js'
import { orbitPositions } from '../core/weapons.js'
import { itemOf } from '../core/loadout.js'
import { drawSprite } from './sprites.js'
import { drawItem } from './items.js'
import { gardenPainter } from './garden.js'
import { path, oval, tile, line, glow, label, star } from './shapes.js'

function telegraph(c, e, t) {
  if (e.spawn > 0) {
    const a = e.boss ? 1.45 : 0.58,
      k = Math.min(1, e.spawn / a)
    const r = e.r + 6
    oval(c, e.x, e.y, r, r * 0.75, '#ff835631', '#ffc482', 2)
    oval(c, e.x, e.y, r * (1 + k), r * 0.75 * (1 + k), null, '#ffb767a5', 2)
    label(c, '!', e.x, e.y, 23, '#ffcb8b')
    return
  }
  const h = e.skill
  if (!h) return
  const k = 1 - h.delay / h.initial
  c.save()
  c.translate(e.x, e.y)
  c.rotate(h.angle)
  if (h.kind === 'dash') {
    const w = e.r * 0.75
    tile(c, 0, -w, h.length, w * 2, 18, '#ff6c5e44', '#ffab69', 2)
    tile(c, 0, -w, h.length * k, w * 2, 15, '#ff876342')
    for (let i = 0; i < h.length - 12; i += 42) {
      line(c, i, -7, i + 10, 0, '#ffdb98', 2.5)
      line(c, i, 7, i + 10, 0, '#ffdb98', 2.5)
    }
  } else if (h.kind === 'quake') {
    oval(c, 0, 0, h.r, h.r, '#fd696333', '#ff8b80', 3)
    oval(c, 0, 0, h.r * k, h.r * k, '#fc686343')
  } else if (h.kind === 'fan') {
    const n = e.boss ? 7 + e.phase * 2 : 3
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * (e.boss ? 0.194 : 0.27)
      line(c, 0, 0, Math.cos(a) * 150, Math.sin(a) * 150, '#ffd79e7e', 2)
    }
  } else if (h.kind === 'ring') {
    for (let i = 0; i < 12 + 4 * e.phase; i++) {
      const a = (TAU * i) / (12 + 4 * e.phase)
      star(c, Math.cos(a) * (e.r + 17), Math.sin(a) * (e.r + 17), 6, '#ffb980')
    }
  }
  c.restore()
  label(c, '!', e.x, e.y - e.r - 14 + 2 * Math.sin(t * 14), 25, '#ffe484')
}
function actor(c, e, t) {
  if (e.spawn > 0) return
  drawSprite(c, e.def.sprite, e.x, e.y, e.r, t, e.facing, e.walking, clamp(e.flash / 0.14, 0, 1))
  if (e.hp < e.maxHp && !e.boss) {
    const y = e.y - e.r - 11
    tile(c, e.x - 17, y, 34, 5, 3, '#11212e')
    tile(c, e.x - 16, y + 1, (32 * e.hp) / e.maxHp, 3, 2, '#ff9282')
  }
}
function projectile(c, b) {
  const start = point(b, b.angle + Math.PI, b.friend ? 19 : 12)
  line(c, start.x, start.y, b.x, b.y, b.tint + '7f', b.r * 1.38)
  if (!b.friend) glow(c, b.x, b.y, 17, '#ff493a9e')
  oval(c, b.x, b.y, b.r, b.r, b.tint, b.friend ? '#19373a' : '#63233e', 2)
  oval(c, b.x - 1, b.y - 1, b.r * 0.53, b.r * 0.53, b.friend ? '#fffed7' : '#ffebe3')
}
function arc(c, f) {
  const k = f.age / f.duration
  c.save()
  c.globalAlpha = 1 - k
  if (f.points) {
    c.beginPath()
    f.points.forEach((p, i) => {
      if (!i) c.moveTo(p.x, p.y)
      else {
        const a = f.points[i - 1]
        for (let j = 1; j <= 5; j++)
          c.lineTo(
            a.x + ((p.x - a.x) * j) / 5 + (j < 5 ? Math.sin(j * 14 + k * 8) * 9 : 0),
            a.y + ((p.y - a.y) * j) / 5 + (j < 5 ? Math.cos(j * 5 + k * 8) * 9 : 0)
          )
      }
    })
    c.strokeStyle = f.tint
    c.lineWidth = 6
    c.stroke()
    c.strokeStyle = '#f6fdff'
    c.lineWidth = 2
    c.stroke()
  } else {
    c.translate(f.x, f.y)
    c.rotate(f.angle)
    const r = f.r * (0.84 + 0.16 * k)
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, r, -1.85, 1.85)
    c.closePath()
    c.fillStyle = f.tint + '32'
    c.fill()
    c.beginPath()
    c.arc(0, 0, r, -1.85, 1.85)
    c.strokeStyle = f.tint
    c.lineWidth = 7
    c.stroke()
    c.beginPath()
    c.arc(0, 0, r - 3, -1.68, 1.68)
    c.strokeStyle = '#fffce5'
    c.lineWidth = 3
    c.stroke()
  }
  c.restore()
}
function debug(c, s) {
  c.save()
  c.setLineDash([5, 4])
  tile(
    c,
    field.left,
    field.top,
    field.right - field.left,
    field.bottom - field.top,
    1,
    null,
    '#fff782',
    2
  )
  for (const w of s.stats.weapons) {
    oval(c, s.player.x, s.player.y, w.range, w.range, null, w.tint, 1.5)
    label(c, w.name + ' ' + w.range, s.player.x, s.player.y - Math.min(w.range, 285), 13, w.tint)
  }
  c.setLineDash([])
  for (const o of s.map.obstacles) oval(c, o.x, o.y, o.r, o.r, null, '#ffd682', 2)
  for (const e of s.enemies) {
    oval(c, e.x, e.y, e.r, e.r, null, '#ffdb86', 1.5)
    oval(c, e.x, e.y, touchRadius(e), touchRadius(e), null, '#ff6f89', 1.5)
  }
  oval(c, s.player.x, s.player.y, s.player.r, s.player.r, null, '#baffff', 2)
  label(c, 'F2  碰撞视图     淡蓝  玩家    黄  命中    红  接触    虚线  武器范围', 640, 116, 15)
  c.restore()
}

function hud(c, s) {
  const p = s.player
  const panel = '#0b2131f0',
    edge = '#59868a'
  tile(c, 21, 15, 295, 66, 20, panel, edge, 1.6)
  drawSprite(c, s.hero.sprite, 54, 50, 22, 0)
  label(c, s.hero.name, 88, 37, 17, '#edffe3', 'left', null)
  label(c, p.hp + ' / ' + s.hero.hp, 293, 37, 16, '#edffec', 'right', null)
  tile(c, 88, 54, 205, 12, 6, '#243e4d')
  tile(c, 88, 54, (205 * p.hp) / s.hero.hp, 12, 6, p.hp > s.hero.hp * 0.25 ? '#90eb97' : '#ff7c72')
  if (p.hp > 0) tile(c, 90, 55, (201 * p.hp) / s.hero.hp, 4, 4, '#ffffff50')
  tile(c, 448, 13, 384, 70, 21, panel, edge, 1.6)
  if (s.boss) {
    const e = s.boss
    label(c, e.def.name, 475, 36, 19, '#ffd88e', 'left', null)
    label(
      c,
      '阶段 ' +
        (e.phase + 1) +
        ' / ' +
        e.def.phases.length +
        '   ' +
        Math.ceil((100 * e.hp) / e.maxHp) +
        '%',
      804,
      36,
      15,
      '#ffd1b8',
      'right',
      null
    )
    tile(c, 474, 53, 330, 12, 6, '#44374a')
    tile(c, 474, 53, (330 * e.hp) / e.maxHp, 12, 6, '#ff8b82')
    for (const phase of e.def.phases.slice(1))
      line(c, 474 + 330 * phase.at, 53, 474 + 330 * phase.at, 65, '#522535', 2.5)
  } else {
    const remain = Math.max(0, Math.ceil(s.wave.duration - s.clock))
    label(
      c,
      s.practice ? '试炼场' : '第 ' + (s.waveIndex + 1) + ' / ' + s.map.waves.length + ' 波',
      474,
      37,
      17,
      '#a9ead4',
      'left',
      null
    )
    label(c, s.wave.name, 640, 37, 19, '#fff6d4', 'center', null)
    label(
      c,
      Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0'),
      803,
      37,
      20,
      '#ffe190',
      'right',
      null
    )
    tile(c, 474, 57, 330, 7, 4, '#294653')
    tile(c, 474, 57, 330 * clamp(s.clock / s.wave.duration, 0, 1), 7, 4, '#8ad9c3')
  }
  tile(c, 950, 19, 184, 52, 17, panel, edge, 1.5)
  star(c, 973, 45, 13, '#ffdf74')
  label(c, '' + s.coins, 992, 46, 20, '#ffe391', 'left', null)
  line(c, 1032, 30, 1032, 59, '#47717b', 1)
  label(c, '击败 ' + s.kills, 1050, 45, 16, '#d4e9e8', 'left', null)
  tile(c, 24, 651, 245, 52, 17, panel, edge, 1.4)
  label(c, '盛放', 43, 677, 17, '#bcf6cf', 'left', null)
  for (let i = 0; i < s.capacity; i++) {
    const x = 108 + i * (136 / (s.capacity - 1))
    oval(c, x, 677, 8, 10, i < s.dew ? '#9ef4ac' : '#254854', '#579482', 1.3, 0.35)
    if (i < s.dew) oval(c, x - 1, 674, 2, 4, '#fffacb')
  }
  const left = 640 - s.gear.length * 30
  for (let i = 0; i < s.gear.length; i++) {
    const def = itemOf(s, s.gear[i]),
      x = left + i * 60
    tile(c, x + 3, 651, 54, 54, 14, def ? panel : '#0b2131a0', def?.tint || '#43696a', 1.6)
    if (def) drawItem(c, def, x + 30, 678, 20)
    else label(c, '·', x + 30, 678, 22, '#6c9696')
  }
}
export function makeBattle(c, settings) {
  const paint = gardenPainter(),
    fx = createParticles({ seed: 86, maxParticles: 425, reducedMotion: settings.reduce })
  let texts = [],
    shake = 0,
    flash = 0,
    banner = null
  function ingest(e) {
    if (particleEvents.includes(e.type))
      fx.emit(e.type, e.x, e.y, {
        angle: e.angle || 0,
        scale: e.scale ?? 1,
        ...(e.color ? { color: e.color } : {}),
      })
    if (e.type === 'hurt') {
      shake = 6
      flash = 0.35
    }
    if (e.type === 'crit') shake = Math.max(1.7, shake)
    if (e.type === 'boss' || e.type === 'wave')
      banner = { title: e.title, age: 0, boss: e.type === 'boss' }
    if (settings.damage && e.amount) texts.push({ ...e, age: 0 })
  }
  return {
    ingest,
    reset() {
      texts = []
      shake = flash = 0
      fx.clear()
      banner = null
    },
    draw(s, dt) {
      const p = s.player,
        t = settings.reduce ? 0 : s.elapsed,
        sim = dt
      shake = Math.max(0, shake - dt * 29)
      flash = Math.max(0, flash - dt)
      fx.setReducedMotion(settings.reduce)
      fx.update(sim)
      c.save()
      if (!settings.reduce && shake > 0) c.translate(Math.cos(t * 176) * shake, Math.sin(t * 110) * shake)
      paint(c, s.map, t)
      for (const z of s.zones) {
        const active = z.delay <= 0
        oval(c, z.x, z.y, z.r, z.r, active ? '#f05b5587' : '#f87b723a', active ? '#ffd390' : '#ff9c7e', 2)
        if (!active)
          oval(c, z.x, z.y, z.r * (1 - z.delay / z.initial), z.r * (1 - z.delay / z.initial), '#fd68514e')
        if (!active) label(c, '!', z.x, z.y, 19, '#ffd788')
      }
      for (const d of s.drops) {
        const y = d.y + Math.sin(t * 4 + d.x) * 2
        glow(c, d.x, y, 18, d.heal ? '#a5fd8d91' : '#ffdf797c')
        oval(c, d.x, y, 6, 8, d.heal ? '#8ffd9c' : '#ffe37c', '#43374c', 1.7, 0.5)
        oval(c, d.x - 1, y - 3, 2.3, 2.5, '#fffce2')
        if (d.heal) label(c, '+', d.x, y - 10, 15, '#b7ff84')
      }
      for (const e of s.enemies) telegraph(c, e, t)
      for (const e of s.enemies) actor(c, e, t)
      for (const f of s.arcs) arc(c, f)
      for (const w of s.stats.weapons)
        if (w.style === 'orbit') {
          oval(c, p.x, p.y, w.range, w.range, null, w.tint + '66', 1)
          for (const orb of orbitPositions(s, w)) drawItem(c, w, orb.x, orb.y, 16)
        }
      for (const f of s.rings) {
        const a = f.age / f.duration
        c.globalAlpha = 1 - a
        oval(c, f.x, f.y, f.r * (1 - (1 - a) ** 3), f.r * (1 - (1 - a) ** 3), f.tint + '3e', f.tint, 4)
        c.globalAlpha = 1
      }
      if (p.invulnerable > 0) oval(c, p.x, p.y, 32, 32, '#86f6fd20', '#c4fff1aa', 2)
      oval(c, p.x, p.y + 16, 24, 8, null, '#dbffb8bb', 2.5)
      drawSprite(
        c,
        s.hero.sprite,
        p.x,
        p.y,
        playerDrawRadius,
        t,
        p.facing,
        p.walking,
        clamp(p.flash * 4, 0, 1)
      )
      if (!p.dashCd) star(c, p.x, p.y - 45, 5, '#fff69b')
      for (const b of s.bullets) projectile(c, b)
      fx.draw(c)
      texts = texts.filter((e) => {
        e.age += dt
        const a = e.age / 0.62
        if (a >= 1) return false
        c.globalAlpha = clamp((1 - a) * 2, 0, 1)
        const hurt = e.type === 'hurt',
          crit = e.type === 'crit'
        label(
          c,
          (hurt ? '−' : '') + e.amount + (crit ? '!' : ''),
          e.x,
          e.y - 24 - 42 * a,
          crit ? 23 : hurt ? 22 : 16,
          hurt ? '#ff938b' : crit ? '#ffe576' : '#f6fbe6'
        )
        c.globalAlpha = 1
        return true
      })
      c.restore()
      if (settings.hitboxes) debug(c, s)
      if (!settings.reduce && flash > 0) {
        c.globalAlpha = flash * 0.75
        c.fillStyle = '#ff6759'
        c.fillRect(0, 0, 1280, 720)
        c.globalAlpha = 1
      }
      if (banner) {
        banner.age += dt
        const k = clamp((1.65 - banner.age) * 2.5, 0, 1)
        c.globalAlpha = k
        tile(c, 507, 98, 266, 46, 19, '#102532db', banner.boss ? '#ffc071' : '#94e6c5', 1.6)
        label(c, banner.title, 640, 121, 21, banner.boss ? '#ffce90' : '#c3f6ce')
        c.globalAlpha = 1
        if (!k) banner = null
      }
      hud(c, s)
    },
  }
}
