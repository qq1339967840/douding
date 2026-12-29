/**
 * 豆丁 · 角色画册
 *
 * Native Canvas 2D, authored in local coordinates where one collision radius
 * is 32 units. The world owns position and simulation time. Shadows, poses,
 * petals, wings and ornaments are visual and never change the hit box.
 */
const INK = '#162636'
const CREAM = '#fff9de'
const WHITE = '#ffffff'
const PAWS = '#65413b'
const GLINT = '#fff7b0'
const TAU = Math.PI * 2
const pathCache = new Map()
const tintCache = Array.from({ length: 17 }, () => new Map())

// Static outlines are parsed once per realm. Minimal canvas implementations
// can replay the same absolute M/L/C/Q/Z command stream without SVG support.
function outline(ctx, data) {
  if (typeof Path2D === 'function') {
    let shape = pathCache.get(data)
    if (!shape) pathCache.set(data, (shape = new Path2D(data)))
    return shape
  }
  ctx.beginPath()
  const parts = data.match(/[MLCQZ]|-?(?:\d+\.?\d*|\.\d+)/g)
  let i = 0
  while (i < parts.length) {
    const cmd = parts[i++]
    if (cmd === 'M') ctx.moveTo(+parts[i++], +parts[i++])
    else if (cmd === 'L') ctx.lineTo(+parts[i++], +parts[i++])
    else if (cmd === 'Q') ctx.quadraticCurveTo(+parts[i++], +parts[i++], +parts[i++], +parts[i++])
    else if (cmd === 'C')
      ctx.bezierCurveTo(+parts[i++], +parts[i++], +parts[i++], +parts[i++], +parts[i++], +parts[i++])
    else if (cmd === 'Z') ctx.closePath()
  }
}

class Brush {
  constructor(ctx, radius, flash) {
    this.ctx = ctx
    this.detail = radius >= 16
    this.portrait = radius >= 44
    this.setFlash(flash)
  }
  setFlash(value) {
    this.step = Math.round(Math.min(1, Math.max(0, value || 0)) * 16)
  }
  tint(color) {
    if (!this.step || typeof color !== 'string') return color
    const table = tintCache[this.step]
    if (table.has(color)) return table.get(color)
    const amount = (this.step / 16) * (color === INK ? 0.86 : 1)
    let value = '#'
    for (let i = 1; i <= 5; i += 2) {
      const ch = parseInt(color.slice(i, i + 2), 16)
      value += Math.round(ch + (255 - ch) * amount)
        .toString(16)
        .padStart(2, '0')
    }
    value += color.slice(7)
    table.set(color, value)
    return value
  }
  gradient(top, bottom, a, b, c) {
    const g = this.ctx.createLinearGradient(-4, top, 3, bottom)
    g.addColorStop(0, this.tint(a))
    if (c) g.addColorStop(0.55, this.tint(b))
    g.addColorStop(1, this.tint(c || b))
    return g
  }
  paint(shape, fill, edge, width) {
    const c = this.ctx
    if (fill) {
      c.fillStyle = this.tint(fill)
      if (shape) c.fill(shape)
      else c.fill()
    }
    if (edge) {
      c.strokeStyle = this.tint(edge)
      c.lineWidth = width
      if (shape) c.stroke(shape)
      else c.stroke()
    }
  }
  path(data, fill, edge = INK, width = 2.7) {
    this.paint(outline(this.ctx, data), fill, edge, width)
  }
  patch(data, fill) {
    this.path(data, fill, null)
  }
  line(data, color = INK, width = 2) {
    this.path(data, null, color, width)
  }
  oval(x, y, rx, ry, color, edge = null, w = 2.5, angle = 0) {
    const c = this.ctx
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, TAU)
    this.paint(null, color, edge, w)
  }
  dot(x, y, r, color, edge = null, w = 2) {
    this.oval(x, y, r, r, color, edge, w)
  }
  begin(x = 0, y = 0, angle = 0, sx = 1, sy = 1) {
    const c = this.ctx
    c.save()
    c.translate(x, y)
    if (angle) c.rotate(angle)
    if (sx !== 1 || sy !== 1) c.scale(sx, sy)
  }
  end() {
    this.ctx.restore()
  }
}

function gleam(b, x, y, size, color = CREAM) {
  b.begin(x, y, 0, size, size)
  b.patch('M0 -1 Q.1 -.1 .8 0 Q.1 .1 0 1 Q-.1 .1 -.8 0 Q-.1 -.1 0 -1 Z', color)
  b.end()
}

function boot(b, x, y, angle, color = PAWS) {
  b.begin(x, y, angle)
  b.path('M-5 -5 L4 -5 L5 -1 Q9 0 8 4 Q5 7 -5 5 Q-7 2 -5 -5 Z', color, INK, 2.4)
  b.line('M-4 3 Q1 4 6 3', '#ffc67c', 1.4)
  if (b.portrait) b.line('M0 -.8 L3 -1.2', '#dc8a60', 1.25)
  b.end()
}

function buttonEye(b, x, y, blink, direction = 1) {
  if (blink) {
    b.begin(x, y, 0, direction, 1)
    b.line('M-3.7 1 Q0 -2 3.5 .6', INK, 2.6)
    b.end()
    return
  }
  b.oval(x, y, 3.3, 4.9, INK)
  b.dot(x - 0.6, y - 2.2, 1.23, WHITE)
  if (b.detail) b.dot(x + 0.9, y + 2.3, 0.78, '#86d8c0')
}

function heroFace(b, variant, blink) {
  b.oval(-12.5, 5.3, 4.2, 2.45, '#ff9479')
  b.oval(16.8, 5, 3.8, 2.25, '#ff9479')
  if (b.portrait) {
    b.line('M-14 5.8 L-13 4.5 M-11.8 6 L-10.8 4.7 M15.4 5.5 L16.4 4 M17.5 5.8 L18.5 4.3', '#ffc4a4', 0.73)
    b.dot(-16.7, 1.9, 0.84, '#fff8ce')
    b.dot(-14.6, 1.3, 0.54, '#fff8ce')
  }
  buttonEye(b, -6.3, 0.4, blink)
  buttonEye(b, 11, 0.4, blink, -1)
  if (variant === 'ember') {
    b.line('M-11 -8 L-4 -5 M9 -5 L15 -8', '#802d2e', 2.3)
    b.path('M-1 5 Q3 7 7 4 Q6 10 1 9 Z', CREAM, INK, 1.55)
  } else if (variant === 'dew') {
    b.oval(2.6, 6.2, 2, 2.45, '#322b49')
    b.oval(2.6, 7.2, 1.2, 0.8, '#ff9897')
  } else {
    b.path('M-1 5 Q2.5 6.4 6 5 Q5.3 10 2.5 10 Q-.3 10 -1 5 Z', '#70393e', INK, 1.55)
    b.oval(2.5, 8.1, 1.65, 0.91, '#ff8b7b')
    if (b.detail) b.line('M-11 -6 Q-9 -8 -6 -7 M10 -7 Q13 -8 15 -6', '#378164', 1.5)
  }
}

function sprig(b, sway) {
  b.begin(-2, -19, sway)
  b.oval(1, 1.7, 5.7, 1.65, '#428e5e63')
  b.path('M-1 1 Q2 -9 1 -15 L5 -15 Q5 -6 3 1 Q1 2 -1 1 Z', '#8fbc48', INK, 1.9)
  b.path(
    'M2 -9 C-8 -6 -18 -9 -21 -20 C-8 -23 0 -19 2 -9 Z',
    b.gradient(-21, -7, '#dafa7b', '#50c36c'),
    INK,
    2.5
  )
  b.patch('M0 -10 Q-9 -16 -19 -18 Q-13 -8 0 -10 Z', '#53ba64')
  b.line('M-16 -17 Q-7 -15 0 -10', '#36815a', 1.2)
  b.path(
    'M3 -12 C3 -23 16 -27 25 -25 C23 -14 13 -8 3 -12 Z',
    b.gradient(-27, -12, '#f9fb89', '#9ee562', '#52bf6c'),
    INK,
    2.6
  )
  b.patch('M5 -12 Q12 -19 22 -23 Q18 -12 5 -12 Z', '#6bcd51')
  b.line('M5 -12 Q12 -18 20 -21', '#458953', 1.35)
  if (b.detail) b.line('M8 -19 Q11 -22 16 -22', '#fcffb5', 1.8)
  if (b.portrait) {
    b.line('M-8 -14 L-9 -17 M-13 -16 L-15 -14 M11 -16 L13 -13 M16 -19 L17 -17', '#478956', 0.65)
    b.oval(-14.3, -17.8, 1.8, 1.6, '#b6fff4', '#428d71', 0.42)
    b.dot(-14.8, -18.4, 0.52, WHITE)
    b.dot(-10.5, -16.5, 0.72, '#e2ffe2')
  }
  b.end()
}

function gardenHero(b, variant, pose) {
  const fire = variant === 'ember'
  const water = variant === 'dew'
  const hat = fire ? '#ff7041' : water ? '#58d8f0' : '#78e2a4'
  const band = fire ? '#35d7b7' : water ? '#b292ff' : '#ffcd4d'
  const dark = fire ? '#16877e' : water ? '#684ea1' : '#ce672b'
  const suit = fire ? '#5c4156' : water ? '#365b91' : '#237b6c'

  boot(b, -11.8 - 4.3 * pose.stride, 25 - Math.max(0, pose.stride) * 5.5, -0.13 - 0.2 * pose.stride)
  boot(b, 11.5 + 4.3 * pose.stride, 24.9 - Math.max(0, -pose.stride) * 5.5, 0.05 + 0.22 * pose.stride)

  // A satchel and trailing neckerchief sit behind the shoulders.
  b.begin(-21, 7, -0.12 + pose.sway * 0.05)
  b.path('M-7 -8 Q-9 -11 -2 -12 L5 -11 Q9 -11 9 0 L8 9 Q-2 14 -7 10 Z', '#bf7444')
  b.path('M-8 -7 Q-1 -12 7 -7 L5 -1 L-6 1 Z', '#f7b66b', INK, 1.7)
  b.dot(-3.5, -2.2, 1.6, '#ffed89', INK, 1)
  b.end()
  b.begin(-11, 11, 0.12 * pose.sway + 0.15 * pose.stride)
  b.path('M1 0 Q-10 -9 -21 -6 L-17 -1 L-22 3 Q-10 1 0 7 Z', band, INK, 2.3)
  b.patch('M-17 -1 Q-8 -3 0 5 Q-9 1 -20 2 Z', dark)
  b.end()
  b.path('M-17 5 Q-21 21 -10 23 Q0 25 12 23 Q21 21 18 5 Z', suit)
  b.line('M-10 20 Q1 23 11 20', '#96d9b8', 1.23)
  b.path('M-3 16 L4 16 L4 21 Q0 23 -3 21 Z', '#e39b42', INK, 1.28)
  b.dot(0.4, 19.4, 1.45, '#fff29a')
  if (b.portrait) b.line('M-13 18 L-13 20 M-7 18 L-7 19 M8 18 L8 19 M13 17 L13 19', '#cce4be', 0.65)

  if (water) {
    b.path(
      'M-21 -15 C-17 -22 -4 -26 2 -39 C3 -42 6 -41 8 -35 C12 -25 24 -17 24 -3 C25 13 13 18 -1 18 C-19 18 -30 2 -21 -15 Z',
      b.gradient(-36, 19, '#b9f9ff', '#64d9ff', '#5488dd')
    )
    b.patch('M-23 -5 C-21 7 -6 13 8 11 Q19 9 23 -3 Q23 17 2 17 Q-19 18 -23 -5 Z', '#497fcd')
    b.line('M-14 -16 Q-7 -22 0 -27', '#e9feff', 3.4)
    b.line('M7 -25 Q9 -21 13 -18', '#a0f8ff', 1.8)
    b.dot(15.5, -28 + pose.sway, 3.4, '#60dffa', INK, 1.7)
    b.dot(15, -29.5 + pose.sway, 1.1, WHITE)
    if (b.portrait) {
      b.line('M-17 -7 Q-10 -11 -2 -12 M12 -13 Q16 -10 18 -5', '#d0f8ff6a', 1.45)
      b.oval(8.4, -14.7, 1.9, 2.15, '#7adaed', '#bafcff', 0.6)
      b.dot(7.95, -15.5, 0.6, WHITE)
      b.dot(5.1, -18, 0.97, '#d8fdff')
      gleam(b, 0.8, -23.1, 2.25, '#f0fffd')
    }
    b.begin(-17, -11, -0.3 + pose.sway * 0.06)
    for (let i = 0; i < 5; i++) {
      b.begin(0, 0, (i * TAU) / 5)
      b.oval(0, -4.5, 3, 3.8, '#f4d7ff', '#594383', 1.25)
      b.end()
    }
    b.dot(0, 0, 3, '#ffcb65', '#674475', 1.1)
    b.end()
  } else if (fire) {
    b.path(
      'M-22 -9 C-22 -19 -15 -22 -19 -31 Q-10 -30 -5 -24 C-5 -29 -1 -34 -2 -40 Q8 -35 10 -24 Q15 -27 16 -32 Q21 -24 18 -17 C29 -6 25 15 5 17 Q-22 21 -22 -9 Z',
      b.gradient(-38, 18, '#ff9546', '#ff6a4f', '#d43d51')
    )
    b.patch(
      'M-10 -20 Q-3 -19 1 -30 Q4 -28 5 -21 Q10 -21 13 -24 C12 -14 2 -11 -10 -20 Z',
      b.gradient(-28, -15, '#fff382', '#ffb449')
    )
    b.patch('M-20 -8 Q-19 10 4 12 Q19 10 23 -2 Q22 17 1 16 Q-21 17 -20 -8 Z', '#c5384a')
    b.line('M-15 -11 Q-13 -16 -8 -17', '#ffe0a0', 3.2)
    b.path(
      'M-20 -10 L-29 -11 Q-23 -18 -13 -16 L-19 -23 Q-11 -24 -6 -16 Q-7 -12 -20 -10 Z',
      '#88cd56',
      INK,
      2
    )
    if (b.portrait) {
      b.line('M-25 -12 Q-18 -13 -9 -15 M-15 -21 L-9 -15', '#468652', 0.9)
      b.line('M-18 -12 Q-13 -13 -10 -14 M3 -31 Q5 -30 6 -26', '#ffeb94', 1.35)
      b.line('M15 -10 Q19 -7 19 -3', '#ff9881', 1.83)
      gleam(b, -10.5, -32 + pose.sway * 1.4, 2.58, '#ffd661')
      b.dot(13, -36 - pose.sway, 1.1, '#ffc84e')
    }
    b.dot(-17, -5, 1.75, '#ffc38a')
  } else {
    b.path(
      'M-24 -3 C-26 -17 -12 -24 0 -22 C17 -23 25 -13 24 0 C23 13 12 18 0 18 C-17 18 -24 10 -24 -3 Z',
      b.gradient(-23, 19, '#e1ffc0', '#8becae', '#4aae84')
    )
    b.patch('M-22 -5 Q-21 7 -5 11 Q16 14 22 -3 Q22 13 3 16 Q-18 18 -22 -5 Z', '#4ac58c')
    b.line('M-17 -11 Q-14 -16 -7 -17', '#f8ffe3', 3.6)
    b.dot(-19, -6, 1.6, '#faffdf')
    if (b.detail) {
      b.oval(14, -12, 1.9, 1, '#63be8d', null, 0, 0.47)
      b.oval(17, -9, 1.26, 0.77, '#63be8d')
    }
    sprig(b, pose.sway * 0.09 + pose.stride * 0.12)
  }

  heroFace(b, variant, pose.blink)
  b.path('M-17 10 Q-2 16 17 10 L17 15 Q9 20 0 18 L-15 16 Z', band, INK, 2.3)
  b.line('M-6 16 Q2 18 10 15', dark, 1.5)
  b.path('M-16 11 Q-11 10 -9 15 L-15 20 L-20 15 Z', band, INK, 2)
  b.dot(-13, 14, 1.3, GLINT)
  for (const side of [-1, 1]) {
    b.begin(
      side * 19.6,
      11 - side * pose.stride * 3 + side * pose.sway * 0.57,
      -0.27 * side + pose.stride * 0.22
    )
    b.oval(0, 2.5, 5.2, 6.3, suit, INK, 2.25)
    b.oval(0, 0.3, 4.65, 4.8, hat, INK, 1.95)
    b.line('M-2 -1 Q-1 -3 1 -2', CREAM, 1.25)
    if (b.portrait) b.line('M-3 1 Q-1 4 2 2', '#284b6a42', 1.27)
    b.end()
  }
}

function angryEyes(b, x, y, size, tone, blink, pupil = true) {
  b.begin(x, y, 0, size, size)
  for (const side of [-1, 1]) {
    b.begin(0, 0, 0, side, 1)
    if (blink) b.line('M3 1 Q8 -1 13 -2', tone, 2.7)
    else {
      b.path('M2 1 Q6 -1 13 -5 Q15 3 10 5 Q4 7 2 1 Z', tone, INK, 1.75)
      if (pupil) {
        b.oval(7.1 + side * 0.75, 1.6, 1.9, 2.85, INK)
        if (b.detail) b.dot(7 + side * 0.75, 0.36, 0.72, WHITE)
      }
    }
    b.end()
  }
  b.end()
}

function legs(b, pose, color) {
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const flick = side * (i === 0 ? -1 : 1) * pose.stride
      b.begin(side * 16, 8 + i * 8, i * 0.38 * side + flick * 0.24, side, 1)
      b.line('M0 0 Q7 -5 11 2 L12 7', INK, 5)
      b.line('M1 -1 Q7 -4 10 1', color, 2.25)
      b.end()
    }
  }
}

function bug(b, p) {
  legs(b, p, '#825769')
  for (const side of [-1, 1]) {
    b.begin(side * 10, -12, p.sway * 0.19, side, 1)
    b.line('M0 1 Q0 -10 8 -13', INK, 3.3)
    b.dot(8, -13, 3.1, '#ffba6e', INK, 2.2)
    b.end()
  }
  b.oval(-1, 1, 23, 23, b.gradient(-23, 21, '#ff9d59', '#ed524d', '#a63752'), INK, 3)
  b.patch('M-22 3 Q-8 14 19 4 Q15 23 -2 22 Q-18 21 -22 3 Z', '#b43650')
  b.line('M-1 -21 Q4 -12 2 2', '#612940', 2.5)
  b.oval(-13.4, -7, 4.8, 4.2, '#432e45')
  b.oval(13, -10, 3.9, 3.5, '#432e45')
  b.dot(-18, 3, 2.95, '#432e45')
  b.dot(16, 2, 2.3, '#432e45')
  b.line('M-15 -14 Q-12 -17 -7 -17', '#ffdfba', 3.3)
  if (b.detail) b.dot(8, -16, 1.4, '#ffd7a3')
  b.path(
    'M-15 10 Q-14 0 0 -2 Q15 -5 21 7 Q25 21 6 24 Q-13 25 -15 10 Z',
    b.gradient(-3, 24, '#514560', '#222e42'),
    INK,
    2.8
  )
  b.begin(4, 16)
  b.path('M-5 -2 Q-16 5 -6 11 Q-9 6 -1 4 Z', '#ded7ae', INK, 1.8)
  b.path('M5 -2 Q16 5 6 11 Q9 6 1 4 Z', '#ded7ae', INK, 1.8)
  b.end()
  angryEyes(b, 4, 9, 1.01, '#ffdf7c', p.blink)
}

function bee(b, p) {
  const flutter = Math.sin(p.t * (p.moving ? 34 : 22))
  b.path('M-20 0 L-34 12 L-16 13 Z', '#fbe4c8', INK, 2.6)
  for (const side of [-1, 1]) {
    b.begin(-5, -8, side * 0.55 + flutter * 0.23, side * (1 - flutter * 0.09), 1)
    b.path('M-2 2 Q-8 -18 4 -25 C18 -31 19 -6 1 3 Z', '#b6f5f7dd', INK, 2.5)
    b.line('M1 -3 Q9 -9 9 -18 M4 -7 L11 -7', '#6daaba', 1.4)
    b.line('M0 -18 Q1 -22 5 -22', CREAM, 2.3)
    b.end()
  }
  b.begin(-5, 16, p.stride * 0.23)
  b.line('M-11 -3 L-14 5 M3 0 L6 6', INK, 4.7)
  b.end()
  b.begin(-5, 2, -0.17)
  b.oval(0, 0, 21.5, 16.8, b.gradient(-16, 15, '#ffec91', '#ffc64c', '#e3892f'), INK, 3)
  b.patch('M-14 -12 Q-6 -6 -12 14 L-6 16 Q1 -5 -7 -16 Z', '#463546')
  b.patch('M-20 -6 Q-17 0 -19 8 L-16 11 Q-11 1 -17 -10 Z', '#463546')
  b.line('M-4 -12 Q1 -14 5 -11', '#fff3b1', 2.8)
  b.end()
  for (const side of [-1, 1]) {
    b.begin(10 + 6 * side, -9, p.sway * 0.12, side, 1)
    b.line('M0 -2 Q3 -12 8 -13', INK, 2.7)
    b.oval(8, -13, 2.7, 2, '#57334a', INK, 1.7)
    b.end()
  }
  b.path(
    'M-4 -5 L-7 -9 L0 -9 L-1 -15 L6 -13 C20 -21 30 -7 28 5 C27 17 16 23 5 18 L-1 20 L0 14 L-6 14 L-4 8 Q-9 1 -4 -5 Z',
    b.gradient(-16, 19, '#ffe682', '#ffc850', '#e78035'),
    INK,
    2.8
  )
  b.patch('M-2 -4 Q1 -9 12 -6 Q24 -10 26 -2 C29 9 24 13 12 11 C0 15 -5 9 -2 -4 Z', '#443447')
  b.line('M6 -11 Q10 -14 15 -12', '#fff2a9', 2)
  angryEyes(b, 12, 2, 0.92, '#fff6bd', p.blink)
  b.path('M9 13 L12 16 L15 13', null, INK, 1.7)
}

function slug(b, p) {
  b.begin(-9, 0, -0.11 + p.sway * 0.07)
  b.oval(0, 0, 19.4, 20.8, b.gradient(-21, 20, '#e4b0fb', '#ae75cc', '#5c568e'), INK, 2.9)
  b.path(
    'M-12 12 C-25 -8 -5 -24 9 -12 C21 -2 12 14 0 10 C-12 8 -9 -6 -2 -6 Q6 -7 5 1 Q4 5 -1 3',
    null,
    '#593e7c',
    3.6
  )
  b.line('M-11 -11 Q-7 -16 1 -16 M11 -8 Q15 -3 14 2', '#ffe1ec', 2.4)
  if (b.detail) b.dot(-12, -7, 1.6, CREAM)
  b.end()
  b.path(
    'M-30 19 Q-22 14 -20 10 Q-6 15 1 10 Q5 9 4 -1 C5 -11 23 -11 25 -2 Q27 7 27 11 Q34 18 21 21 Q2 25 -24 23 Q-33 24 -30 19 Z',
    b.gradient(-7, 23, '#e4ff8d', '#a5df62', '#54b774'),
    INK,
    2.6
  )
  b.patch('M-26 19 Q-16 16 -3 19 Q9 21 24 15 Q24 21 0 21 Q-13 23 -26 19 Z', '#70ba53')
  b.line('M-18 16 Q-14 14 -11 16 M-6 18 L-4 18', '#ebffac', 2)
  for (const side of [-1, 1]) {
    b.begin(15 + 6.1 * side, 0, 0.21 * side + p.sway * 0.1)
    b.line('M0 0 L0 -12', INK, 6)
    b.line('M0 0 L0 -12', '#badc6c', 3.3)
    b.oval(0, -12, 6.6, 7.3, '#d9f276', INK, 2.3)
    b.oval(0.6, -11.6, 4.9, 5.6, CREAM)
    if (p.blink) b.line('M-3 -11 L4 -11', INK, 2.3)
    else {
      b.oval(1.8, -11.6, 2.5, 3.6, INK)
      b.dot(1, -13, 0.95, WHITE)
    }
    b.end()
  }
  b.oval(8, 6.6, 2.6, 1.5, '#f89b70')
  b.oval(22.5, 6.6, 2.5, 1.5, '#f89b70')
  b.line('M11 5 Q15 10 20 5', '#294e40', 1.9)
  b.path('M13 8 L14 12 Q16 14 17 9', '#6cbaa5', '#28694f', 1.2)
}

function shroom(b, p) {
  boot(b, -9 - 3 * p.stride, 21 - Math.max(0, p.stride) * 5, -0.2, '#624172')
  boot(b, 9 + 3 * p.stride, 21 - Math.max(0, -p.stride) * 5, 0.2, '#624172')
  b.path(
    'M-11 -5 Q-12 8 -17 13 Q-23 22 -10 23 L13 23 Q24 21 17 13 Q12 6 13 -5 Z',
    b.gradient(0, 23, '#f3b2db', '#ffecbd', '#e7a2b0')
  )
  b.oval(-14, 16, 2.6, 1.5, '#e784a4')
  b.oval(14.5, 15.5, 2.3, 1.6, '#e784a4')
  b.begin(1.5, 8)
  if (p.blink) b.line('M-9 2 L-4 1 M4 1 L9 2', INK, 2.5)
  else {
    b.oval(-6, 0.3, 2.6, 4, '#40213f', null, 0, -0.36)
    b.oval(7, 0.3, 2.6, 4, '#40213f', null, 0, 0.36)
    b.dot(-6.5, -1, 0.9, '#ffede3')
    b.dot(6.6, -1, 0.9, '#ffede3')
  }
  b.path('M-3 8 Q0 5 4 8 L2 12 L1 9 L-2 11 Z', CREAM, INK, 1.5)
  b.end()
  b.begin(0, -2, p.sway * 0.047 + p.stride * 0.083)
  b.oval(0, 0, 28.4, 7, '#ae5991', INK, 2.6)
  for (let i = -3; i <= 3; i++) {
    b.begin(i * 6, 0.45, -i * 0.16)
    b.line('M0 -2 L0 4', '#743e77', 1.45)
    b.end()
  }
  b.path(
    'M-30 2 Q-26 -8 -22 -12 C-16 -25 -9 -30 1 -29 C14 -28 19 -18 23 -10 Q29 -4 30 2 Q24 8 18 3 Q13 8 6 3 Q2 7 -5 3 Q-11 9 -17 3 Q-25 8 -30 2 Z',
    b.gradient(-29, 7, '#ff98cf', '#d54ab2', '#72357e'),
    INK,
    2.8
  )
  b.oval(-10, -16, 6, 4, '#ffe6e1', null, 0, -0.51)
  b.oval(10.3, -12.8, 4.9, 5.5, '#ffe5cd', null, 0, -0.2)
  b.dot(-0.9, -7.1, 3.4, '#81f6ce')
  b.oval(-20, -5, 3.2, 2.4, '#89f8d3', null, 0, -0.52)
  b.dot(20, -4.3, 2.35, '#80eecb')
  b.line('M-3 -24 Q1 -26 5 -24', '#fff5dc', 2.6)
  b.end()
}

function wisp(b, p) {
  b.begin(-11, 2, 0.12 * p.sway)
  b.path(
    'M9 -14 Q-12 -4 -18 -15 Q-21 -3 -10 2 Q-21 5 -23 0 Q-24 12 -12 15 Q-16 20 -21 18 Q-12 28 2 20 L10 10 Z',
    '#695ab3',
    INK,
    2.2
  )
  b.end()
  b.path(
    'M-20 -7 Q-17 -20 -5 -21 Q1 -24 0 -31 Q9 -29 11 -21 Q21 -23 18 -28 Q26 -22 23 -12 C34 4 23 17 13 19 Q8 29 0 23 Q-7 31 -18 22 Q-12 21 -13 18 Q-25 11 -20 -7 Z',
    b.gradient(-30, 24, '#d9fff4', '#70d7f1', '#836bd6'),
    INK,
    2.7
  )
  b.patch('M-18 2 Q-18 -12 -4 -12 Q9 -17 18 -11 Q26 -4 21 8 Q15 17 5 14 Q-10 19 -18 2 Z', '#3f427a')
  b.line('M-12 -10 Q-10 -13 -5 -13 M11 -16 L15 -17', '#f2fffb', 2.6)
  b.oval(-4.8, 1, 3.3, p.blink ? 1.1 : 5.6, '#9afff4')
  b.oval(12.5, 0.6, 3.3, p.blink ? 1.1 : 5.6, '#9afff4')
  b.oval(3.5, 8, 2.4, 3, '#1d2d59')
  b.dot(-11.6, 7.4, 1.7, '#bc8fef')
  b.dot(17.5, 6.7, 1.7, '#bc8fef')
  if (b.detail) gleam(b, -5.6, -1, 2, WHITE)
  b.dot(-27, -16 + p.sway * 3, 3.2, '#9cf9e9', '#434874', 1.5)
  gleam(b, 25, -21 - p.sway * 2, 4.1, '#bcfff9')
}

function shell(b, p) {
  for (const side of [-1, 1]) {
    b.begin(17 * side, 17 + side * p.stride * 2.2, side * 0.24, side, 1)
    b.path('M-8 -9 Q4 -13 8 -8 L12 3 Q4 9 -6 6 Z', '#4e5d70', INK, 2.7)
    b.path('M-6 0 L8 -3 L10 2 L-5 5 Z', '#d9a652', INK, 1.65)
    b.end()
  }
  b.oval(0, 5, 24.6, 20.6, '#293d54', INK, 3)
  b.path('M-20 13 Q0 25 21 12 L18 21 L3 28 L-14 24 Z', b.gradient(15, 26, '#8c9cac', '#4d6680'), INK, 2.6)
  b.line('M-10 20 L-6 21 M1 23 L5 23 M11 21 L15 19', '#a7c4bc', 1.7)
  for (const side of [-1, 1]) {
    b.begin(side * 18, -7, p.sway * 0.04, side, 1)
    b.path('M-8 -4 Q6 -8 12 -19 Q14 -5 6 3 L0 6 Z', '#f4ce7e', INK, 2.6)
    b.patch('M-2 1 Q9 -4 11 -15 Q11 -2 4 2 Z', '#bd7839')
    b.end()
  }
  b.path(
    'M-27 1 Q-24 -19 -11 -22 Q0 -27 12 -22 Q24 -18 27 1 L22 12 L16 1 L4 5 L-11 1 L-21 12 Z',
    b.gradient(-24, 9, '#b4c6cd', '#60768f', '#324961'),
    INK,
    3
  )
  b.path('M-4 -24 L1 -29 L7 -23 L6 2 L2 7 L-2 2 Z', b.gradient(-28, 4, '#ffe8a3', '#bd7e41'), INK, 2)
  b.line('M-21 -10 Q-17 -18 -10 -18 M13 -15 Q16 -14 18 -11', '#dce4d8', 2.2)
  b.line('M-22 3 L-12 -2 L-4 0 M8 0 L18 -2 L23 3', '#e7b65e', 2)
  b.dot(1, -15, 3.4, '#ff794e', '#683e3d', 1.3)
  angryEyes(b, 2.5, 9.2, 1.08, '#ff8557', p.blink, false)
}

function moonWing(b, phase, side) {
  // Hindwings swing a fraction behind the forewings.
  b.begin(0, 3, 0.13 - phase * 0.11, 1 - phase * 0.05, 1)
  b.path(
    'M2 -7 C25 -13 39 4 32 17 Q31 23 24 23 Q18 26 21 35 Q11 31 12 20 Q4 25 1 12 Z',
    b.gradient(-6, 34, '#bcb5ee', '#8a80d9', '#544c9a'),
    INK,
    2
  )
  b.patch('M7 -1 Q25 -1 29 11 Q26 18 19 17 Q14 15 12 10 Z', '#e6decf')
  b.line('M9 6 Q20 14 19 28 M16 15 Q24 20 28 17', '#514b86', 1.1)
  b.oval(23, 11, 5.2, 4.5, '#514b83', '#ffe9a5', 1.4)
  b.dot(23.7, 10.5, 2.2, '#88f9d7')
  b.end()
  b.begin(3, -3, -0.05 - phase * 0.106, 0.93 + phase * 0.105, 1)
  b.path(
    'M1 8 C-1 -12 13 -26 29 -28 Q39 -29 42 -37 C44 -25 43 -17 40 -12 Q46 -3 36 1 Q38 9 30 10 Q27 17 18 13 Q10 15 1 8 Z',
    b.gradient(-31, 13, '#fffde3', '#cfe9f8', '#8377c4'),
    INK,
    2.15
  )
  b.patch(
    'M6 5 Q16 -17 32 -22 Q40 -25 41 -31 Q42 -16 36 -11 Q41 -5 34 -1 Q33 6 27 6 Q20 11 6 5 Z',
    '#6b65ab'
  )
  b.patch('M6 4 Q16 -17 31 -22 Q33 -15 27 -4 Q16 5 6 4 Z', '#9ea8e1')
  b.line('M4 5 Q15 -6 27 -10 M7 6 Q19 1 27 2 M6 3 Q13 -15 24 -21', '#4c4e89', 1)
  b.oval(26, -10, 9.4, 8.8, '#f7d88e', '#55406e', 1.5)
  b.dot(26.7, -10.4, 6.6, '#393965')
  b.path('M25 -15 Q26 -9 32 -9 Q29 -4 24 -7 Q20 -10 25 -15 Z', '#fffceb', null)
  gleam(b, 28.7, -12.7, 2.2, '#96ffef')
  b.dot(35, -17, 1.8, '#fff5cd')
  b.dot(34, -5, 1.2, '#ffedab')
  b.dot(29, 2.7, 1.55, '#fff9cb')
  b.dot(23, 6, 1.15, '#97f4da')
  b.line('M11 -10 Q17 -21 28 -24', WHITE, 1.45)
  b.end()
  if (b.detail) gleam(b, 35, 19 + phase * 2.5 * side, 3.3, '#faf3ac')
}

function moth(b, p) {
  for (const side of [-1, 1]) {
    b.begin(0, 0, 0, side, 1)
    moonWing(b, Math.sin(p.t * (p.moving ? 10 : 5.5) + side * 0.075), side)
    b.end()
  }
  b.path('M-8 5 Q-12 18 0 30 Q13 19 9 5 Z', '#5f5095', INK, 2.1)
  b.line('M-6 16 Q0 20 7 16 M-3 22 Q1 24 4 22', '#ecd79e', 1.45)
  for (const side of [-1, 1]) {
    b.begin(side * 6, -11, p.sway * 0.1, side, 1)
    b.line('M0 0 Q1 -15 11 -19 Q16 -21 14 -15', INK, 2.3)
    b.line('M1 -4 Q3 -14 10 -17', '#fff5cd', 0.87)
    b.dot(13.6, -16, 2.5, '#ffdf78', INK, 1.1)
    b.end()
  }
  b.path(
    'M-10 -3 Q-20 2 -13 7 L-16 11 L-8 10 L-9 15 L-1 12 L2 16 L7 11 L12 14 L12 9 L17 9 L14 3 Q19 -2 7 -5 Z',
    b.gradient(-4, 15, '#fffee3', '#e3caec'),
    INK,
    1.8
  )
  b.oval(0, -7, 14.4, 13.2, '#b8b1e1', INK, 2.2)
  b.path(
    'M-13 -8 Q-11 -16 -3 -12 Q0 -10 4 -13 Q12 -15 14 -7 Q15 5 2 6 Q-11 6 -13 -8 Z',
    b.gradient(-13, 6, '#47406b', '#272e50'),
    INK,
    1.5
  )
  b.begin(1, -4)
  if (!p.blink) {
    for (const side of [-1, 1]) {
      b.oval(side * 6, -1, 2.75, 4.6, '#b1ffec')
      b.oval(side * 6, -0.7, 1, 2.7, '#4d6293')
      b.dot(side * 6 - 0.7, -3, 0.94, WHITE)
    }
  } else b.line('M-9 0 Q-6 2 -3 0 M3 0 Q6 2 9 0', '#affcea', 1.6)
  b.path('M-1 3 L0 5 L2 3 Z', '#ffd18a', null)
  b.end()
  b.path(
    'M-5 -20 Q-9 -28 0 -32 Q-3 -25 4 -24 Q7 -24 8 -27 Q9 -19 3 -17 L0 -13 Z',
    b.gradient(-31, -14, '#fffbd3', '#e8a951'),
    '#544066',
    1.35
  )
  b.path('M0 5 L5 9 L0 15 L-5 9 Z', '#e4ae5a', '#543c5f', 1.2)
  b.path('M0 7 L2 9 L0 12 L-2 9 Z', '#a6fcdf', null)
}

function thorns(b, p, side) {
  b.begin(0, 0, side * 0.07 * p.sway, side, 1)
  const vine = 'M9 14 C20 37 42 23 37 9 Q35 0 30 4 Q26 7 32 10'
  b.line(vine, INK, 6.7)
  b.line(vine, '#39906f', 4.1)
  b.line('M14 20 Q22 29 31 22 M37 14 Q38 10 35 7', '#88cb73', 1.13)
  b.path('M20 24 L23 33 L26 24 M35 20 L43 19 L37 15 M37 9 L43 6 L36 5', '#d5e77d', INK, 1.24)
  b.path('M17 13 Q24 3 36 4 Q35 16 17 18 Z', '#4fb66a', INK, 1.6)
  b.line('M18 17 L30 9', '#28684e', 1.2)
  b.end()
}

function rose(b, p) {
  for (const side of [-1, 1]) thorns(b, p, side)
  b.begin(0, 0, p.sway * 0.069)
  for (let i = 0; i < 8; i++) {
    b.begin(0, 0, (i * TAU) / 8 + 0.27)
    b.path(
      'M-7 -13 Q-16 -26 1 -37 Q4 -30 10 -30 Q7 -19 2 -15 Z',
      i % 2 ? '#398b61' : '#5bab65',
      INK,
      1.86
    )
    b.line('M0 -16 L2 -30', '#215b47', 1.22)
    b.end()
  }
  const back = b.gradient(-34, 1, '#ff8791', '#df385f', '#841f58')
  for (let i = 0; i < 8; i++) {
    b.begin(0, 0, (i * TAU) / 8)
    b.path('M-10 -10 C-22 -25 -12 -36 -3 -33 Q5 -39 12 -31 Q18 -23 7 -9 Z', back, '#49223d', 1.9)
    b.patch('M-8 -13 Q-12 -25 -3 -28 Q-6 -21 8 -19 L5 -10 Z', '#bf2758')
    b.line('M-8 -29 Q-5 -32 -1 -30 M3 -32 Q7 -33 10 -29', '#ffb999', 1.44)
    b.end()
  }
  b.end()
  const front = b.gradient(-23, -4, '#ffab83', '#f45a71', '#b52c60')
  for (let i = 0; i < 6; i++) {
    b.begin(0, 0, (i * TAU) / 6 + 0.39 - p.sway * 0.055)
    b.path('M-7 -6 Q-18 -20 -7 -24 C-3 -24 2 -25 9 -21 Q15 -15 7 -7 Z', front, '#762343', 1.52)
    b.line('M-8 -19 Q-4 -22 2 -21', '#ffc19c', 1.48)
    b.end()
  }
  b.oval(0, 1.4, 16.9, 15.2, b.gradient(-14, 17, '#662448', '#361f44', '#521e3e'), INK, 2.1)
  angryEyes(b, 1.3, 0, 1.02, '#ffdc79', p.blink)
  b.line('M-2 8 Q2 11 6 7', '#ffd7af', 1.65)
  b.patch('M-1 9 L.1 12 L1 9 Z', '#fffbd2')
  b.dot(-11, 7.6, 1.45, '#d95176')
  b.dot(13, 7.5, 1.45, '#d95176')
  b.path(
    'M-13 -21 L-6 -17 L0 -29 L6 -17 L13 -21 L10 -11 Q0 -7 -10 -11 Z',
    b.gradient(-28, -9, '#fffba3', '#ffcd5c', '#d28736'),
    '#5a3033',
    1.85
  )
  b.path('M0 -22 L4 -16 L0 -11 L-4 -16 Z', '#82f2c7', '#754638', 1.24)
  b.dot(-11.5, -21, 1.8, GLINT, '#6f3c36', 0.9)
  b.dot(11.5, -21, 1.8, GLINT, '#6f3c36', 0.9)
  gleam(b, -1, -17.3, 2.3, WHITE)
  gleam(b, -24, 11 + p.sway, 3.2)
  gleam(b, 23, -12 + p.sway, 2.75, '#fff2ae')
}

const painters = Object.freeze({
  sprout: (b, p) => gardenHero(b, 'sprout', p),
  ember: (b, p) => gardenHero(b, 'ember', p),
  dew: (b, p) => gardenHero(b, 'dew', p),
  bug,
  bee,
  slug,
  shroom,
  wisp,
  shell,
  moth,
  rose,
})

export const spriteKeys = Object.freeze(Object.keys(painters))

/**
 * Draw a complete sprite and ground shadow at the current world transform.
 * Time is in seconds, facing is ±1, flash is white-hit intensity in [0,1].
 */
export function drawSprite(ctx, key, x, y, radius, time, facing = 1, moving = false, flash = 0) {
  if (!(radius > 0) || !Number.isFinite(radius) || !Number.isFinite(x) || !Number.isFinite(y)) return
  const kind = Object.hasOwn(painters, key) ? key : 'sprout'
  const t = Number.isFinite(time) ? time : 0
  const flying = kind === 'bee' || kind === 'wisp' || kind === 'moth'
  const stride = moving ? Math.sin(t * (kind === 'shell' ? 10 : 15)) : 0
  const sway = Math.sin(t * (flying ? 4.4 : 3.17))
  const lift = flying ? 3 + sway * 2.25 : moving ? Math.abs(stride) * 2.2 : 0.74 * sway
  const blink = (t + kind.length * 0.27) % 3.87 > 3.735
  const b = new Brush(ctx, radius, 0)
  ctx.save()
  try {
    ctx.translate(x, y)
    ctx.scale(((facing < 0 ? -1 : 1) * radius) / 32, radius / 32)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.shadowColor = 'transparent'
    ctx.setLineDash?.([])
    const r = (kind === 'rose' ? 28 : flying ? 18 : 23) - 0.48 * lift
    b.oval(0, 25.4, r, 5.9, '#03152169')
    b.oval(-1, 25, 0.69 * r, 3.8, '#04162444')
    b.setFlash(flash)
    ctx.translate(0, -lift)
    ctx.rotate(moving ? 0.045 + stride * 0.048 : 0.022 * sway)
    painters[kind](b, { t, stride, sway, blink, moving })
  } finally {
    ctx.restore()
  }
}
