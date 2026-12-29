/**
 * 豆丁 · 温室夜景
 * One cached illustration at the current canvas density. Only the actors,
 * glints, little flying lights and a few hanging vines are animated.
 */
import { drawSprite, spriteKeys } from './sprites.js'

const SIZE = [1280, 720]
const TAU = Math.PI * 2
const palettes = {
  moon: {
    sky: ['#0a1836', '#21516a', '#69b6a0'],
    air: '#6cf4d1',
    moon: '#fff9cf',
    crater: '#decf90',
    light: '#ffd86a',
    distant: ['#41878b', '#285f71', '#194752', '#122f3c'],
    metal: ['#102c39', '#29515b', '#67998a', '#b3bd7f'],
    leaves: [
      ['#102e39', '#143e45', '#265659'],
      ['#144546', '#1f6657', '#438667'],
      ['#196058', '#308361', '#75ad66'],
      ['#2a745a', '#6baa5a', '#b7d871'],
    ],
    moss: ['#315e43', '#609746', '#91c852', '#d2e777'],
    caps: [
      ['#8e3153', '#da5562', '#ff9875'],
      ['#266277', '#3eb39f', '#92f5ce'],
    ],
    bark: ['#462e37', '#825042', '#b87548', '#e1a65d'],
    veil: '#071829',
    bloom: '#ffc475',
  },
  lake: {
    sky: ['#101736', '#294985', '#69c3d4'],
    air: '#73e2ff',
    moon: '#e9faff',
    crater: '#a4c7e8',
    light: '#8bffea',
    distant: ['#4b80ac', '#375879', '#203e65', '#152944'],
    metal: ['#10233b', '#283f66', '#5a92ad', '#a0d6cb'],
    leaves: [
      ['#13263e', '#1b3555', '#30506c'],
      ['#15374e', '#1c5669', '#3a8381'],
      ['#1b5068', '#288b8a', '#63bbc2'],
      ['#366b8c', '#60bdac', '#aff6d4'],
    ],
    moss: ['#215c57', '#358c6e', '#64bd84', '#aeeda2'],
    caps: [
      ['#623b8b', '#aa65cc', '#ffc2e3'],
      ['#12687c', '#3cbac6', '#98fff4'],
    ],
    bark: ['#342f48', '#664760', '#9a6a67', '#d39b7a'],
    veil: '#09172d',
    bloom: '#e9b8ff',
  },
  amber: {
    sky: ['#261935', '#70405e', '#ef9069'],
    air: '#ffbf82',
    moon: '#ffefac',
    crater: '#e7b45f',
    light: '#ffe783',
    distant: ['#b06770', '#814967', '#543856', '#2e283f'],
    metal: ['#271f38', '#50384f', '#9b6e60', '#dbad6c'],
    leaves: [
      ['#282639', '#34333c', '#555043'],
      ['#343c3c', '#536446', '#978b49'],
      ['#564836', '#937134', '#c7ad52'],
      ['#8c542f', '#d7893c', '#ffce68'],
    ],
    moss: ['#525337', '#8b7834', '#c09b37', '#f8ce5e'],
    caps: [
      ['#9b3450', '#e05c48', '#ffa050'],
      ['#83532e', '#e39537', '#ffde80'],
    ],
    bark: ['#402632', '#713840', '#af5c3c', '#e89950'],
    veil: '#191629',
    bloom: '#ffa878',
  },
}

function gradient(ctx, x, y, x1, y1, colors) {
  const g = ctx.createLinearGradient(x, y, x1, y1)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function light(c, x, y, radius, tint, strength) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, tint)
  g.addColorStop(0.3, tint + '8e')
  g.addColorStop(1, tint + '00')
  const alpha = c.globalAlpha
  c.globalAlpha *= strength
  c.fillStyle = g
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  c.globalAlpha = alpha
}
function oval(c, x, y, w, h, fill, edge, lineWidth = 1, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, TAU)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (edge) {
    c.lineWidth = lineWidth
    c.strokeStyle = edge
    c.stroke()
  }
}
function shape(c, d, fill, stroke, width = 1) {
  const p = typeof d === 'string' ? new Path2D(d) : d
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke(p)
  }
}
const stroke = (c, d, color, width) => shape(c, d, null, color, width)
function twinkle(c, x, y, size, color) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.beginPath()
  c.moveTo(0, -1)
  c.quadraticCurveTo(0.06, -0.1, 0.79, 0)
  c.quadraticCurveTo(0.06, 0.1, 0, 1)
  c.quadraticCurveTo(-0.06, 0.1, -0.79, 0)
  c.quadraticCurveTo(-0.06, -0.1, 0, -1)
  c.fillStyle = color
  c.fill()
  c.restore()
}
function rng(seed) {
  let n = seed
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

// A folded leaf. The split down the centre and asymmetric ridge give each
// frond a readable silhouette even when several overlap in dark blue light.
function leaf(c, x, y, size, width, tilt, shades, veins = false, curl = false) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(width / 36, size / 104)
  const d = curl
    ? 'M0 0 C-40 -25 -37 -52 -27 -60 L-15 -53 Q-28 -65 -16 -73 L-7 -67 Q-14 -83 12 -104 Q41 -86 32 -63 L19 -56 Q42 -61 28 -39 L13 -34 Q39 -37 0 0Z'
    : 'M0 0 C-39 -33 -29 -74 8 -104 Q49 -58 0 0Z'
  shape(c, d, gradient(c, -3, -103, 2, 0, [shades[2], shades[1], shades[0]]), shades[0], 2.5)
  const p = new Path2D(d)
  c.clip(p)
  shape(c, 'M3 -1 Q-12 -53 10 -108 L63 -100 L62 5 L0 3Z', shades[0] + '98')
  stroke(c, 'M1 0 Q-8 -52 9 -99', shades[2] + 'cd', 2.3)
  if (veins) {
    stroke(
      c,
      'M-2 -26 Q-14 -38 -23 -40 M-2 -41 Q-15 -53 -26 -57 M0 -58 L-13 -72 M2 -73 L-5 -84 M0 -20 Q10 -39 22 -41 M0 -40 Q16 -55 27 -57 M2 -58 Q11 -70 22 -71',
      shades[2] + '98',
      1.55
    )
    stroke(c, 'M-17 -71 Q-7 -91 7 -99', '#ffffd651', 2.9)
    oval(c, -10, -48, 2.4, 4, '#e9faaf38')
    oval(c, -14, -44, 1.2, 1.6, '#e9faaf35')
  }
  c.restore()
}

function tendril(c, p, x, y, length, sway, shade) {
  c.save()
  c.translate(x, y)
  c.rotate(sway)
  const stem = new Path2D()
  stem.moveTo(0, 0)
  stem.bezierCurveTo(-22, length * 0.32, 15, length * 0.65, -4, length)
  stroke(c, stem, p.leaves[shade][0], 4)
  stroke(c, stem, p.leaves[shade][2] + '9a', 1.1)
  for (let k = 0, at = 14; at < length - 6; k++, at += 20) {
    const side = k % 2 ? -1 : 1
    const t = at / length
    const xx = -66 * t * (1 - t) ** 2 + 45 * t * t * (1 - t) - 4 * t ** 3
    leaf(
      c,
      xx,
      at,
      37 - 18 * t,
      14 - 5 * t,
      Math.PI + side * (0.8 + 0.17 * Math.sin(k)),
      p.leaves[shade],
      true
    )
  }
  leaf(c, -4, length - 8, 24, 8.3, 2.79, p.leaves[shade])
  c.restore()
}

function night(c, p, rand) {
  c.fillStyle = gradient(c, 0, -35, 0, 490, p.sky)
  c.fillRect(0, 0, ...SIZE)
  light(c, 933, 216, 358, p.air, 0.17)
  light(c, 1078, 114, 185, p.moon, 0.36)
  for (let i = 0; i < 270; i++) {
    const x = 490 + rand() * 805
    const y = rand() * 354
    const s = 0.18 + rand() ** 4 * 1.64
    oval(c, x, y, s, s, rand() > 0.5 ? p.moon + 'cb' : '#b7f0ffab')
    if (s > 1.6) light(c, x, y, 11, p.air, 0.21)
  }

  c.save()
  c.translate(1078, 121)
  c.scale(0.77, 0.77)
  light(c, 0, 0, 88, p.moon, 0.52)
  oval(c, 0, 0, 54, 54, gradient(c, -15, -47, 14, 52, ['#fffceb', p.moon, p.crater]), p.moon, 2)
  oval(c, -4, -6, 47, 46, p.moon + '66')
  for (const [x, y, s] of [
    [-27, -12, 11],
    [-12, -24, 5],
    [-33, 7, 5],
    [20, 25, 9],
    [10, 15, 3.5],
    [36, 8, 4.5],
  ]) {
    oval(c, x, y, s, s * 0.83, p.crater + '60')
    stroke(
      c,
      'M' + (x - s) + ' ' + y + 'q' + s + ' ' + -s * 1.4 + ' ' + s * 1.77 + ' ' + -s * 0.23,
      p.moon + 'b2',
      1.2
    )
  }
  oval(c, 0, 0, 64, 64, null, p.moon + '38', 1.1)
  oval(c, 0, 0, 83, 83, null, p.moon + '22')
  c.restore()

  // Distant ribbons of mist and four overlapping woodland ridges.
  for (const [x, y, ratio] of [
    [1010, 149, 0.76],
    [1175, 128, 0.59],
    [845, 106, 0.63],
    [734, 198, 0.77],
    [1080, 246, 0.91],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(ratio, ratio)
    shape(
      c,
      'M-119 8Q-88 4-59 4Q-46-13-26-5Q-14-23 12-12Q30-14 43 1Q94 1 126 8Q10 16-119 8Z',
      p.moon + '35'
    )
    stroke(c, 'M-77 3 Q-46 3 -31 1 M15 11L95 8', p.moon + '57', 2)
    c.restore()
  }
  for (let level = 0; level < 4; level++) {
    const y = 276 + level * 41
    const d = new Path2D()
    d.moveTo(320, 540)
    for (let x = 320; x < 1352; x += 14) {
      const h = 32 * Math.sin(0.012 * x + level * 3) + 20 * Math.sin(0.029 * x + level * 0.55)
      d.lineTo(x, y + h + rand() * 9)
      if (level > 0 && rand() < 0.64) {
        const l = 15 + rand() * 67
        d.lineTo(x - 1, y + h - l * 0.52)
        d.lineTo(x + 4, y + h - l)
        d.lineTo(x + 12, y + h - l * 0.62)
      }
    }
    d.lineTo(1352, 545)
    d.closePath()
    shape(c, d, p.distant[level])
    if (level === 2) {
      for (let n = 0; n < 51; n++) {
        const x = 525 + rand() * 750
        const yy = 326 + rand() * 76
        oval(c, x, yy, 1.5, 2.1, p.light + '8c')
        light(c, x, yy, 8.5, p.light, 0.27)
      }
    }
  }
  c.fillStyle = p.distant[3]
  c.fillRect(0, 445, 1280, 275)
}

function glasshouse(c, p, rand) {
  const [iron, edge, highlight, brass] = p.metal
  // Thin pane reflections, inset copper rails, and a pair of roof arches.
  shape(c, 'M834 0L916 0L659 360L589 343Z', gradient(c, 820, 0, 659, 287, ['#bff5f729', '#9cffff03']))
  shape(c, 'M939 0L958 0L706 350L681 350Z', '#d9fffc0a')
  shape(c, 'M1159 0L1216 0L956 404L908 395Z', gradient(c, 1180, 0, 1030, 378, ['#d2fff729', '#c3fff305']))
  for (const x of [535, 704, 827, 1020, 1186, 1280]) {
    c.fillStyle = iron
    c.fillRect(x - 5, 0, 10, 460)
    c.fillStyle = edge
    c.fillRect(x - 3, 0, 5, 460)
    c.fillStyle = highlight + '85'
    c.fillRect(x + 1, 0, 1.6, 460)
    for (const y of [176, 323]) {
      c.fillStyle = edge
      c.fillRect(x - 9, y - 5, 18, 10)
      c.fillStyle = brass
      c.fillRect(x - 8, y - 5, 16, 1)
    }
  }
  for (const y of [176, 323]) {
    stroke(c, 'M430 ' + y + 'H1290', iron, 8)
    stroke(c, 'M430 ' + (y - 2) + 'H1290', highlight + '8d', 1.4)
  }
  for (const r of [350, 382]) {
    const arch = new Path2D()
    arch.ellipse(924, 395, r, r * 1.035, 0, Math.PI, TAU)
    stroke(c, arch, iron, 15)
    stroke(c, arch, edge, 9)
    stroke(c, arch, brass + 'a0', 2)
    const inset = new Path2D()
    inset.ellipse(924, 395, r - 4.4, r * 1.035 - 4.4, 0, Math.PI, TAU)
    stroke(c, inset, highlight + 'a8', 1.5)
  }
  for (let i = 0; i <= 24; i++) {
    const a = (i * Math.PI) / 24
    const x = Math.cos(a)
    const y = -Math.sin(a) * 1.035
    const bridge = new Path2D()
    bridge.moveTo(924 + x * 350, 395 + y * 350)
    bridge.lineTo(924 + x * 382, 395 + y * 382)
    stroke(c, bridge, iron, 5.8)
    stroke(c, bridge, edge, 2)
    for (const r of [350, 382]) {
      oval(c, 924 + x * r, 395 + y * r, 4, 4, brass, iron, 1.3)
      oval(c, 923 + x * r, 394 + y * r, 1.4, 1.4, '#f9eca9')
    }
  }
  c.fillStyle = gradient(c, 0, 397, 0, 555, [edge, iron, p.veil])
  c.fillRect(0, 401, 1280, 310)
  c.fillStyle = brass
  c.fillRect(455, 401, 825, 2)
  c.fillStyle = iron
  c.fillRect(455, 411, 825, 8)
  for (let i = 0; i < 80; i++) {
    const xx = 515 + rand() * 796
    const yy = 108 + rand() * 300
    oval(c, xx, yy, 0.5 + rand() * 1.6, 1 + rand() * 2.5, '#d2faed29')
  }
  light(c, 898, 289, 276, p.air, 0.26)
}

function lantern(c, p, x, y, scale) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  const iron = '#2c2534'
  const bronze = '#cb8845'
  stroke(c, 'M0 -450 L0 -46 M-8 -35 Q-10 -54 0 -53 Q10 -54 8 -35', iron, 4)
  stroke(c, 'M-1 -450L-1 -52', '#d9be7c', 1.1)
  light(c, 0, 0, 105, p.light, 0.34)
  shape(
    c,
    'M-20 -21L-17 15Q-12 28 0 31Q13 28 17 15L20 -21Z',
    gradient(c, -5, -24, 5, 26, ['#cd7841', p.light, '#fff2af']),
    iron,
    4
  )
  shape(c, 'M-19 -17L-16 13Q-14 20 -10 21L-12 -17Z', '#bf5e3e8e')
  shape(c, 'M12 -17L10 20Q17 15 18 -15Z', '#eb8c4689')
  stroke(c, 'M-10 -17 Q-12 7 -7 23M10 -17Q12 7 7 23', '#805435', 2.1)
  shape(
    c,
    'M-24 -18L-24 -22Q-11 -29 -7 -38L7 -38Q11 -29 24 -22L24 -18Z',
    gradient(c, -8, -36, 5, -17, ['#f3c778', '#725142']),
    iron,
    3
  )
  shape(c, 'M-18 -25Q-5 -28 0 -37L-2 -24Z', '#2c4a47')
  shape(c, 'M3 -36L18 -24L6 -25Z', '#564035')
  shape(c, 'M-17 18Q0 23 17 18L12 28L0 35L-12 28Z', '#7f5035', iron, 3)
  stroke(c, 'M-12 23Q0 26 12 23M-18 -20H17', '#ffd171', 1.7)
  light(c, 0, 2, 48, '#ffda6b', 0.6)
  stroke(c, 'M0 33V43', iron, 3)
  oval(c, 0, 44, 4.7, 4.7, p.light, '#693c31', 1.6)
  twinkle(c, 0, 1, 12.5, '#ffffdf')
  c.restore()
}

function mushroom(c, p, x, y, scale, tilt, variant) {
  const [dark, middle, top] = p.caps[variant]
  const edge = '#202738'
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(scale, scale)
  light(c, 0, -36, 67, top, 0.18)
  shape(
    c,
    'M-12 2Q-4 -14 -9 -36L9 -35Q5 -12 14 0Q2 7 -12 2Z',
    gradient(c, 3, -34, -6, 5, ['#d89f75', '#fff4bd', '#bcb986']),
    edge,
    3
  )
  stroke(c, 'M-4 -25Q-1 -13 -5 -6 M5 -15L7 -7', '#b67766', 1.6)
  shape(c, 'M-13 -22Q-2 -29 12 -23L10 -17L6 -20L2 -17L-6 -19L-10 -16Z', '#ffddaa', '#855361', 1.7)
  oval(c, 0, -37, 34, 10.6, '#f8c690', edge, 2.5)
  for (let i = -4; i < 5; i++) {
    if (!i) continue
    stroke(c, 'M' + i * 3 + ' -37 L' + i * 6.6 + ' ' + (-28 - 0.28 * i * i), '#ba6e64', 1.4)
  }
  shape(
    c,
    'M-36 -36 C-30 -58 -16 -69 -4 -69 Q20 -74 37 -37 Q36 -31 24 -34 Q-1 -38 -26 -33 Q-36 -30 -36 -36Z',
    gradient(c, -3, -70, 9, -32, [top, middle, dark]),
    edge,
    3
  )
  shape(c, 'M-28 -45Q-17 -63 1 -61Q-7 -65 -17 -58Z', '#fff8dc92')
  stroke(c, 'M-28 -36 Q-6 -41 28 -36', top + 'ac', 1.6)
  oval(c, -12, -51, 6.4, 4.3, '#fff6d8', null, 0, -0.4)
  oval(c, 7, -61, 5.6, 3.1, '#ffedcd', null, 0, 0.38)
  oval(c, 16, -46, 4.5, 5.1, '#ffffd9')
  oval(c, 1, -43, 2.1, 2.1, '#fff0d5')
  oval(c, -25, -42, 2.8, 1.9, '#fff0d5')
  stroke(c, 'M-11 -63 Q-7 -66 0 -66', '#fff7ce', 2.1)
  c.restore()
}

function daisy(c, p, x, y, size, tint) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  for (let i = 0; i < 5; i++) {
    c.rotate(TAU / 5)
    oval(c, 0, -5, 3.8, 5.5, tint, '#9b613a', 0.75)
    oval(c, -1.4, -6.7, 1.1, 2, '#fff9df8c')
  }
  oval(c, 0, 0, 4.2, 4.2, '#f9bb3f', '#744637', 1.15)
  oval(c, -1.2, -1.1, 1.55, 1.4, '#fffac1')
  c.restore()
}

function garden(c, p, rand) {
  for (let i = 0; i < 64; i++) {
    const x = 495 + rand() * 839
    const h = 34 + rand() * 102 + Math.abs(x - 914) * 0.16
    leaf(
      c,
      x,
      471 + rand() * 48,
      h,
      h * (0.19 + rand() * 0.23),
      rand() * 2 - 1,
      p.leaves[i % 3 ? 0 : 1],
      false,
      i % 6 === 0
    )
  }
  // Garden around the edges, leaving a clear circular opening for the hero.
  const sprays = [
    [631, 447, 247, 72, -0.09, 1, 1],
    [677, 444, 204, 61, 0.31, 1, 0],
    [677, 442, 133, 45, 0.72, 2, 1],
    [640, 490, 194, 59, -0.31, 2, 0],
    [685, 505, 137, 48, 0.37, 2, 1],
    [708, 485, 89, 29, -0.74, 3, 0],
    [1195, 438, 229, 70, 0.34, 1, 1],
    [1150, 440, 188, 61, 0.07, 2, 0],
    [1187, 440, 153, 56, -0.38, 1, 1],
    [1235, 483, 180, 60, 0.74, 2, 1],
    [1138, 471, 123, 45, -0.67, 2, 0],
    [1089, 471, 63, 27, -0.74, 3, 0],
    [1180, 514, 148, 53, 0.46, 2, 1],
  ]
  for (const [x, y, h, w, a, i, curl] of sprays) leaf(c, x, y, h, w, a, p.leaves[i], true, curl)
  for (const [x, y, s] of [
    [713, 415, 0.75],
    [1214, 338, 0.85],
    [1263, 278, 0.65],
    [629, 275, 0.7],
    [1098, 404, 0.57],
  ]) {
    stroke(c, 'M' + x + ' ' + (y + 73) + ' q-20 -50 0 -73', p.leaves[2][0], 4)
    leaf(c, x - 9, y + 36, 29, 11, -0.98, p.leaves[2])
    daisy(c, p, x, y, s, p.bloom)
  }

  for (let i = 0; i < 23; i++) {
    const x = 519 + rand() * 725
    if (x > 753 && x < 1091) continue
    const y = 298 + rand() * 128
    const r = rand() * 2.1 + 1.6
    light(c, x, y, r * 6.2, p.light, 0.31)
    oval(c, x, y, r, r * 1.45, p.bloom, '#7c6545', 1)
    oval(c, x - 0.5, y - 1.2, r * 0.63, r * 0.78, p.moon)
  }
}

function stump(c, p, rand) {
  const [bark0, bark1, bark2, bark3] = p.bark
  const [deep, mid, bright, lime] = p.moss
  c.save()
  c.translate(911, 485)
  oval(c, 0, 134, 267, 53, '#0c132f8b')
  shape(
    c,
    'M-204 -7Q-185 108 -238 146Q-180 158 -136 151Q-118 173 -47 145Q-26 161 6 155Q42 174 87 147Q132 169 153 144Q190 168 241 143Q195 95 203 -10 Z',
    gradient(c, -192, 50, 177, 67, [bark0, bark1, bark2, bark1, bark0]),
    '#151e2b',
    5
  )
  // Irregular vertical plates and knot holes.
  for (let i = -5; i <= 5; i++) {
    const x = i * 35.4 + rand() * 9
    const drift = Math.sign(x) * (i * i + rand() * 19)
    const sy = 23 + rand() * 18
    const bend = rand() * 29 - 13
    const d = new Path2D()
    d.moveTo(x, sy)
    d.bezierCurveTo(x + bend, sy + 20, x - 12, 91, x + drift, 150)
    d.quadraticCurveTo(x + 12, 101, x + 7, 69)
    d.lineTo(x + 15, sy)
    d.closePath()
    shape(c, d, bark0 + 'b8')
    stroke(c, 'M' + (x + 17) + ' ' + sy + ' q-9 18 0 52', bark3 + '78', 3.7)
    for (let j = 0; j < 5; j++) {
      const xp = x + 9 + rand() * 25
      const yp = 52 + rand() * 77
      stroke(
        c,
        'M' + xp + ' ' + yp + 'q' + (rand() * 8 - 4) + ' 9 2 ' + (12 + rand() * 16),
        j % 2 ? bark0 + '87' : bark3 + '68',
        1 + rand() * 2.4
      )
    }
  }
  for (const [x, y, scale] of [
    [-87, 90, 1],
    [66, 119, 0.75],
    [140, 67, 0.6],
  ]) {
    oval(c, x, y, 14 * scale, 23 * scale, bark0, bark3, 2, 0.19)
    oval(c, x - 1, y, 9 * scale, 16 * scale, bark1, bark2, 1.5, 0.24)
    oval(c, x - 1, y + 1, 5 * scale, 11 * scale, bark0)
  }

  oval(c, 0, 6, 213, 53, deep, '#17382f', 4.7)
  oval(c, 0, -2, 211, 47, gradient(c, -7, -45, 3, 44, [mid, bright, lime]), deep, 2)
  oval(c, 0, -3, 178, 39, '#8b613e', '#5f6436', 3)
  oval(c, 0, -5, 174, 36, gradient(c, -125, -21, 108, 25, [bark2, '#edc981', bark3]), '#fce091', 2.5)
  for (let i = 0; i < 6; i++) {
    const r = 161 - i * 24
    oval(c, 6 - 1.8 * i, -5 + 0.1 * i, r, r * 0.191, null, bark1 + '8e', 1.8)
    oval(c, 5 - 1.8 * i, -3.5, r - 3, r * 0.187, null, '#fff1b676', 1.14)
  }
  stroke(c, 'M-170 -8L-129 -5L-114 -9L-87 -7M130 18L110 7L123 9M94 -35L78 -26L65 -25', bark1, 2.35)

  // Cushion moss breaks up the regular rim of the cut log.
  for (let i = 0; i < 44; i++) {
    const a = (i * TAU) / 44
    const front = i <= 22
    const x = Math.cos(a) * 197
    const y = Math.sin(a) * 47 + (front ? 5 : -3)
    const r = rand() * 12 + 11
    oval(c, x, y, r * 1.29, r * 0.54, deep, deep, 2.5)
    oval(c, x, y - 4, r * 1.25, r * 0.55, mid)
    oval(c, x - 2, y - 7, r * 1.12, r * 0.46, bright)
    for (let j = 0; j < 4; j++) {
      const dx = rand() * r * 1.63 - r * 0.82
      const dy = rand() * 6
      oval(c, x + dx, y - 9 + dy, 1.3 + rand() * 2.2, 1.6, i % 3 === 0 ? lime : '#e4f4828c')
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 === 0 ? 1 : -1) * (126 + rand() * 82)
    const y = 14 + rand() * 22
    leaf(c, x, y, 17 + rand() * 25, 7 + rand() * 7, rand() * 2.1 - 1.05, p.leaves[i % 2 ? 3 : 2], true)
  }
  for (const [x, y, len, a] of [
    [-180, 18, 107, -0.23],
    [-153, 34, 65, 0.25],
    [-46, 49, 54, -0.27],
    [142, 27, 98, -0.28],
    [180, 21, 58, 0.28],
  ]) {
    tendril(c, p, x, y, len, a, 2)
  }
  for (const [x, y, s] of [
    [-175, 7, 0.82],
    [-150, 34, 0.59],
    [-118, 38, 0.64],
    [110, 41, 0.95],
    [164, 22, 0.75],
    [149, 13, 0.49],
  ]) {
    daisy(c, p, x, y, s, s > 0.7 ? p.moon : p.bloom)
  }
  mushroom(c, p, 169, -2, 0.53, 0.21, 1)
  mushroom(c, p, 194, 3, 0.34, 0.34, 1)
  c.restore()
}

function foreground(c, p, rand) {
  for (let i = 0; i < 60; i++) {
    const x = 412 + rand() * 889
    const y = 663 + rand() * 72
    const h = 45 + rand() * 90
    leaf(c, x, y, h, h * 0.31, rand() * 2.25 - 1.1, p.leaves[i % 2], true, i % 4 === 0)
  }
  mushroom(c, p, 605, 567, 1.57, -0.32, 0)
  mushroom(c, p, 681, 570, 1.22, 0.16, 0)
  mushroom(c, p, 634, 592, 0.81, -0.07, 1)
  mushroom(c, p, 1152, 574, 1.47, 0.15, 1)
  mushroom(c, p, 1221, 543, 1.17, 0.43, 0)
  mushroom(c, p, 1194, 595, 0.86, -0.26, 1)
  mushroom(c, p, 1100, 602, 0.61, -0.24, 0)
  for (let i = 0; i < 24; i++) {
    const x = 504 + rand() * 810
    const y = 601 + rand() * 73
    const h = 32 + rand() * 67
    leaf(c, x, y, h, h * 0.35, rand() * 2.25 - 1.1, p.leaves[i % 3 === 0 ? 2 : 1], true, true)
  }
  for (const [x, y, h, w, a, i] of [
    [561, 602, 182, 60, -0.4, 1],
    [635, 655, 151, 60, -1.17, 2],
    [693, 632, 107, 39, -0.74, 2],
    [661, 689, 166, 65, 0.62, 1],
    [777, 689, 141, 43, -0.32, 1],
    [861, 666, 113, 38, -1.11, 2],
    [1203, 685, 164, 53, 0.33, 1],
    [1267, 663, 217, 81, 0.32, 2],
    [1182, 697, 166, 52, -0.76, 2],
    [1133, 675, 118, 44, -0.36, 1],
    [1027, 658, 106, 37, 0.81, 2],
    [990, 707, 132, 45, 0.97, 1],
  ])
    leaf(c, x, y, h, w, a, p.leaves[i], true, true)
  for (const [x, y, s] of [
    [580, 568, 0.7],
    [765, 594, 1.05],
    [787, 585, 0.61],
    [1051, 597, 0.8],
    [1166, 555, 0.85],
    [1247, 547, 0.95],
  ]) {
    daisy(c, p, x, y, s, p.bloom)
  }
}

function illustration(c, p) {
  const rand = rng(61041)
  c.lineCap = c.lineJoin = 'round'
  night(c, p, rand)
  glasshouse(c, p, rand)
  garden(c, p, rand)
  lantern(c, p, 673, 215, 1.02)
  lantern(c, p, 1213, 217, 0.76)

  // Upper canopy and small pendant blooms, framing an open moonlit pane.
  for (const [x, y, length, a, i] of [
    [1199, -18, 143, -0.22, 1],
    [1175, -17, 116, -0.09, 2],
    [1260, -4, 198, 0.05, 1],
    [633, -29, 182, -0.03, 1],
    [705, -19, 186, 0.16, 2],
    [757, -38, 147, -0.06, 2],
    [817, -26, 114, 0.18, 1],
    [925, -25, 76, 0.05, 2],
  ]) {
    tendril(c, p, x, y, length, a, i)
  }
  for (let i = 0; i < 46; i++) {
    const x = 470 + rand() * 850
    if (x > 981 && x < 1170) continue
    const size = (44 + rand() * 80) * (x > 833 && x < 980 ? 0.57 : 1.12)
    leaf(
      c,
      x,
      -29,
      size,
      size * (0.23 + rand() * 0.14),
      Math.PI + rand() * 1.66 - 0.83,
      p.leaves[i % 3 ? 1 : 0],
      true,
      i % 4 === 0
    )
  }
  for (const [x, y, s] of [
    [764, 94, 0.91],
    [1161, 52, 1.13],
    [1203, 107, 0.75],
    [638, 134, 0.96],
    [690, 77, 0.66],
  ]) {
    daisy(c, p, x, y, s, p.bloom)
  }

  stump(c, p, rand)
  foreground(c, p, rand)

  // Subtle grain is generated once with the background; it does not flicker.
  for (let i = 0; i < 4100; i++) {
    const x = 420 + rand() * 866
    const y = rand() * 704
    c.fillStyle = i % 2 ? '#fffbd80b' : '#0409260b'
    c.fillRect(x, y, 1 + rand() * 2.2, 0.75 + rand() * 1.6)
  }

  // Leave the title, selection controls and footer in their own quiet area.
  c.fillStyle = gradient(c, 423, 0, 731, 0, [
    p.veil,
    p.veil + 'f9',
    p.veil + 'da',
    p.veil + '70',
    p.veil + '00',
  ])
  c.fillRect(0, 0, 1280, 720)
  light(c, 292, 168, 316, p.air, 0.09)
  for (let i = 0; i < 63; i++) {
    const x = rand() * 542
    const y = rand() * 630
    const r = 0.56 + rand() ** 3 * 1.3
    oval(c, x, y, r, r, p.air + '25')
  }
  c.save()
  c.globalAlpha = 0.27
  for (let i = 0; i < 9; i++) {
    leaf(c, rand() * 490, -23, 56 + rand() * 85, 39, 2.35 + rand() * 1.4, p.leaves[0], true)
    leaf(c, rand() * 537, 709, 72 + rand() * 122, 52, rand() * 2.4 - 1.2, p.leaves[0], true, true)
  }
  c.restore()
  c.fillStyle = gradient(c, 0, 535, 0, 720, [p.veil + '00', p.veil + '28', p.veil + 'b5', p.veil])
  c.fillRect(0, 535, 1280, 185)
}

let scene
function background(ctx, theme, palette) {
  const matrix = ctx.getTransform?.()
  const density = matrix && Math.hypot(matrix.a, matrix.b) > 1.08 ? 1.5 : 1
  if (!scene || scene.theme !== theme || scene.density !== density) {
    const width = SIZE[0] * density
    const height = SIZE[1] * density
    const canvas =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(width, height)
        : ctx.canvas?.ownerDocument?.createElement('canvas')
    if (!canvas) {
      illustration(ctx, palette)
      return
    }
    canvas.width = width
    canvas.height = height
    // Rasterize once on the CPU. This avoids hundreds of one-off GPU paths
    // during the first frame, while subsequent frames only blit the result.
    const ink = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
    ink.scale(density, density)
    illustration(ink, palette)
    scene = { theme, density, canvas }
  }
  ctx.drawImage(scene.canvas, 0, 0, ...SIZE)
}

const fireflies = (() => {
  const rand = rng(1129)
  return Array.from({ length: 28 }, () => ({
    x: 604 + rand() * 643,
    y: 140 + rand() * 459,
    size: 1.2 + rand() * 2.45,
    phase: rand() * TAU,
    speed: 0.44 + rand() * 0.87,
  })).filter((f) => Math.hypot(f.x - 912, f.y - 347) > 147)
})()

/** Draw into an already configured 1280 × 720 world viewport. */
export function drawCover(ctx, time, heroSprite = 'sprout', theme = 'moon', reducedMotion = false) {
  const t = reducedMotion || !Number.isFinite(time) ? 0 : time
  const mode = Object.hasOwn(palettes, theme) ? theme : 'moon'
  const p = palettes[mode]
  const hero = spriteKeys.includes(heroSprite) ? heroSprite : 'sprout'
  ctx.save()
  try {
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.shadowColor = 'transparent'
    if (typeof Path2D === 'function') {
      background(ctx, mode, p)
      tendril(ctx, p, 789, -15, 116, 0.2 + 0.062 * Math.sin(t * 1.19), 2)
      tendril(ctx, p, 1258, -24, 180, 0.11 + 0.06 * Math.cos(t * 1.43), 2)
      for (const [x, y, r] of [
        [744, 166, 6.5],
        [974, 92, 5.5],
        [1029, 142, 4.7],
        [1154, 208, 7.3],
        [830, 124, 3.7],
      ]) {
        twinkle(ctx, x, y, r * (1 + 0.35 * Math.cos(t * 2.5 + y)), p.moon)
      }
      light(ctx, 674, 215, 71, p.light, 0.15 + 0.05 * Math.sin(3 * t))
      light(ctx, 1212, 218, 62, p.light, 0.15 + 0.05 * Math.cos(3.2 * t))
    } else {
      ctx.fillStyle = p.veil
      ctx.fillRect(0, 0, ...SIZE)
    }

    light(ctx, 920, 347, 208, p.air, 0.26 + 0.055 * Math.sin(t * 2))
    drawSprite(ctx, 'bee', 1158 + 12 * Math.sin(t * 1.24), 377 + 8 * Math.cos(t * 2.24), 39, t + 0.7, -1)
    drawSprite(ctx, 'slug', 740, 452, 36, t + 0.44)
    drawSprite(ctx, hero, 912, 358, 142, t, -1)

    for (const f of fireflies) {
      const tick = f.phase + t * f.speed
      const x = f.x + Math.cos(tick) * 14
      const y = f.y + Math.sin(tick * 1.37) * 10
      const radius = f.size * (0.72 + 0.28 * Math.cos(tick * 2.5))
      light(ctx, x, y, radius * 7.5, p.light, 0.47)
      oval(ctx, x, y, radius, radius * 1.13, p.moon)
      if (f.size > 3) twinkle(ctx, x, y, radius * 2.5, p.light)
    }
  } finally {
    ctx.restore()
  }
}
