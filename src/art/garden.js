import { randomStream, TAU } from '../core/math.js'
import { path, oval, tile, line, glow, star } from './shapes.js'

const palettes = {
  moon: {
    soil: '#29504d',
    light: '#41705a',
    brick: '#588069',
    shade: '#284f4b',
    edge: '#142e38',
    leaf: ['#175450', '#277069', '#4d9670', '#79ac70'],
    flower: ['#ffd67b', '#f6b3c5', '#8fcce6'],
  },
  lake: {
    soil: '#24485b',
    light: '#356672',
    brick: '#557f83',
    shade: '#1e4052',
    edge: '#14273d',
    leaf: ['#1c4659', '#276379', '#34898a', '#56baaa'],
    flower: ['#a3e4ff', '#b4b7ff', '#eeabd9'],
  },
  amber: {
    soil: '#594743',
    light: '#865e46',
    brick: '#947657',
    shade: '#4e403d',
    edge: '#31293d',
    leaf: ['#713f49', '#a45042', '#cc784c', '#db9f53'],
    flower: ['#ffd975', '#fb9975', '#cfa7ed'],
  },
}
function leaf(c, x, y, len, a, color, detail = true) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(len / 30, len / 30)
  path(c, 'M0 0 Q-15 -12 0 -30 Q16 -8 0 0Z', color, '#08182d40', 1.5)
  if (detail) path(c, 'M0 -1 Q-1 -10 0 -23 Q3 -13 0 -1', '#dcffb034')
  c.restore()
}
function flower(c, x, y, r, color) {
  for (let i = 0; i < 5; i++)
    oval(
      c,
      x + Math.cos((i * TAU) / 5) * r * 0.58,
      y + Math.sin((i * TAU) / 5) * r * 0.58,
      r * 0.47,
      r * 0.44,
      color
    )
  oval(c, x, y, r * 0.35, r * 0.35, '#feca62', '#71474970')
}
function flora(c, p, x, y, size, rng) {
  oval(c, x, y, size * 0.77, size * 0.35, '#0f203a75')
  for (let i = 0; i < 6; i++)
    leaf(
      c,
      x,
      y,
      size * (0.62 + rng() * 0.54),
      (i - 2.5) * 0.47 + rng() * 0.28,
      p.leaf[Math.floor(rng() * 3.9)]
    )
  if (rng() > 0.58)
    flower(c, x + (rng() - 0.5) * size, y - size * 0.71, 3 + rng() * 5, p.flower[Math.floor(rng() * 3)])
}
function lamp(c, x, y) {
  c.save()
  c.translate(x, y)
  tile(c, -5, -14, 10, 31, 3, '#704e40', '#152432', 3)
  tile(c, -12, -34, 24, 27, 6, '#fca849', '#192033', 4)
  tile(c, -7, -31, 14, 19, 4, '#fff69e')
  path(c, 'M-18 -32 Q-14 -37 -2 -43 L0 -49 L3 -43 Q16 -37 18 -32Z', '#357271', '#182736', 3)
  line(c, -11, -34, 11, -34, '#83b499', 2)
  tile(c, -14, -11, 28, 7, 3, '#a76b3c', '#172731', 2)
  glow(c, 0, -21, 77, '#ffb63159')
  glow(c, 0, -21, 28, '#ffdc668c')
  c.restore()
}
function obstacle(c, p, o, theme, rng) {
  c.save()
  c.translate(o.x, o.y)
  const r = o.r
  oval(c, 2, 8, r + 8, r * 0.87, '#1120397d')
  if (theme === 'lake') {
    oval(c, 0, 0, r + 4, r * 0.89, '#153b58', '#a9dfd47d', 3)
    oval(c, 0, -4, r * 0.91, r * 0.74, '#297099', '#65adbd', 3)
    for (let i = 0; i < 6; i++) {
      const x = (rng() - 0.5) * r * 1.29,
        y = (rng() - 0.5) * r
      oval(c, x, y, r * 0.32, r * 0.21, p.leaf[i % 4], '#1e5268', 2)
      if (i % 2 === 0) flower(c, x, y - 4, 7, '#ffa2cc')
    }
    star(c, 2, 9, 8, '#b3f6ff')
  } else {
    oval(c, 0, 2, r, r * 0.85, '#805343', '#19283a', 4)
    for (let x = -r + 5; x < r; x += 11) line(c, x, -8, x, Math.sqrt(r * r - x * x) * 0.76, '#543e3b', 3)
    oval(c, 0, -11, r, r * 0.78, theme === 'amber' ? '#c88a53' : '#64423b', '#1c2b39', 3)
    if (theme === 'amber') {
      for (let i = 1; i < 5; i++) oval(c, 0, -10, r * i * 0.18, r * i * 0.13, null, '#925644', 2)
      line(c, 0, -10, r * 0.88, -13, '#684037', 3)
      flora(c, p, -r * 0.51, 10, 24, rng)
    } else {
      oval(c, 0, -10, r * 0.96, r * 0.79, '#22805d', '#75ad5f', 3)
      for (let i = 0; i < 16; i++)
        flora(c, p, Math.cos(i * 2) * r * 0.73, Math.sin(i * 2) * r * 0.55 - 6, 22 + rng() * 9, rng)
      for (let i = 0; i < 6; i++)
        flower(c, (rng() - 0.5) * r * 1.3, (rng() - 0.5) * r - 22, 6 + rng() * 6, p.flower[i % 3])
    }
  }
  c.restore()
}
function paint(c, map) {
  const p = palettes[map.theme],
    rng = randomStream(804)
  c.fillStyle = p.edge
  c.fillRect(0, 0, 1280, 720)
  const g = c.createRadialGradient(640, 368, 80, 640, 368, 714)
  g.addColorStop(0, p.light)
  g.addColorStop(1, p.soil)
  tile(c, 36, 77, 1208, 594, 45, g, '#0c1a2c', 9)
  // Offset paving and tiny speckle are cached for the entire run.
  c.save()
  c.beginPath()
  c.roundRect(49, 88, 1182, 566, 30)
  c.clip()
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 13; col++) {
      const x = col * 104 + (row % 2) * 52 - 64,
        y = row * 65 + 55
      c.globalAlpha = 0.04 + rng() * 0.1
      tile(c, x, y, 102, 63, 9, rng() < 0.65 ? p.brick : p.shade, p.shade, 1.5)
      if (rng() < 0.35) line(c, x + 10, y + 2, x + 57, y + 2, '#d2f5a7', 1)
    }
  }
  c.globalAlpha = 1
  for (let i = 0; i < 2200; i++) {
    const x = 40 + rng() * 1200,
      y = 80 + rng() * 590,
      r = 0.6 + rng() * 2
    oval(c, x, y, r * 1.4, r * 0.63, i % 3 ? '#1839432e' : '#e8ffad24')
    if (i % 19 === 0) {
      for (let j = 0; j < 3; j++) leaf(c, x, y, 4 + rng() * 8, (j - 1) * 0.5, '#cff99323', false)
    }
    if (i % 79 === 0) flower(c, x, y, 2.2 + rng() * 2.5, '#f2ffbd55')
  }
  c.globalAlpha = 0.115
  for (const r of [94, 104, 116]) oval(c, 640, 362, r, r * 0.88, null, '#c6f4bb', r === 104 ? 4 : 1.5)
  for (let j = 0; j < 8; j++) {
    c.save()
    c.translate(640, 362)
    c.rotate((TAU * j) / 8)
    leaf(c, 0, -6, 69, 0, '#ceefab')
    star(c, 0, -104, 9, '#ecffa3')
    c.restore()
  }
  c.restore()
  for (const [start, end, y] of [
    [20, 1260, 84],
    [20, 1260, 664],
  ]) {
    for (let x = start; x < end; x += 82) tile(c, x, y - 10, 81, 19, 5, '#69594d', '#172832', 3)
    for (let x = start + 18; x < end; x += 82) line(c, x, y - 6, x + 43, y - 6, '#a48e6d', 2)
  }
  for (const x of [38, 1242]) {
    for (let y = 77; y <= 652; y += 64) tile(c, x - 8, y, 16, 63, 4, '#655e50', '#162833', 3)
  }
  for (let i = 0; i < 130; i++) {
    const x = rng() * 1320 - 20,
      y = rng() * 46
    flora(c, p, x, 60 + y, 25 + rng() * 41, rng)
    flora(c, p, x, 710 + y, 33 + rng() * 43, rng)
  }
  for (let i = 0; i < 94; i++) {
    const x = i % 2 ? 25 + rng() * 30 : 1225 + rng() * 30
    flora(c, p, x, rng() * 720, 23 + rng() * 32, rng)
  }
  for (const x of [61, 339, 941, 1219]) for (const y of [100, 668]) lamp(c, x, y)
  for (const y of [258, 503]) for (const x of [38, 1242]) lamp(c, x, y)
  for (const o of map.obstacles) obstacle(c, p, o, map.theme, rng)
}
export function gardenPainter() {
  const back = document.createElement('canvas')
  back.width = 1280
  back.height = 720
  let current = null
  return (c, map, t) => {
    if (map !== current) {
      current = map
      paint(back.getContext('2d'), map)
    }
    c.drawImage(back, 0, 0)
    for (let i = 1; i <= 32; i++) {
      const x = ((i * 291) % 1260) + 12 * Math.cos(0.68 * t + i)
      const y = ((i * 181) % 693) + 13 * Math.sin(t * 0.48 + 2 * i)
      c.globalAlpha = (0.44 + 0.35 * Math.sin(1.43 * t + i * 3)) * 0.85
      glow(c, x, y, 10, '#dcff8355')
      oval(c, x, y, 1.9, 1.9, '#ffffa6')
    }
    c.globalAlpha = 1
  }
}
