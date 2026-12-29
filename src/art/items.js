// All item art lives in a 68-unit square with its origin at the slot centre.
// IDs select illustrations only. Unknown items inherit their gameplay family's mark.
const ink = '#162636'
const light = '#fff9de'
const cache = new Map()

function path(c, d) {
  if (typeof Path2D === 'function') {
    if (!cache.has(d)) cache.set(d, new Path2D(d))
    return cache.get(d)
  }
  c.beginPath()
  const parts = d.match(/[MLCQZ]|-?[\d.]+/g)
  let i = 0
  const n = () => Number(parts[i++])
  while (i < parts.length) {
    const op = parts[i++]
    if (op === 'M') c.moveTo(n(), n())
    else if (op === 'L') c.lineTo(n(), n())
    else if (op === 'Q') c.quadraticCurveTo(n(), n(), n(), n())
    else if (op === 'C') c.bezierCurveTo(n(), n(), n(), n(), n(), n())
    else c.closePath()
  }
}

class Pen {
  constructor(ctx, tint) {
    this.c = ctx
    this.tint = tint
  }
  gradient(a, b, y0 = -23, y1 = 24) {
    const g = this.c.createLinearGradient(-5, y0, 6, y1)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  shape(d, fill, width = 3, stroke = ink) {
    const c = this.c,
      p = path(c, d)
    if (fill) {
      c.fillStyle = fill
      if (p) c.fill(p)
      else c.fill()
    }
    if (width) {
      c.strokeStyle = stroke
      c.lineWidth = width
      if (p) c.stroke(p)
      else c.stroke()
    }
  }
  line(d, color = light, width = 2.2) {
    this.shape(d, null, width, color)
  }
  oval(x, y, w, h, fill, stroke = null, weight = 2.5, angle = 0) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = weight
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  at(x, y, angle, paint) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    paint()
    c.restore()
  }
  glint(x, y, r, color = light) {
    this.at(x, y, 0, () => {
      this.c.scale(r, r)
      this.shape('M0 -1 Q.12 -.1 .86 0 Q.12 .1 0 1 Q-.12 .1 -.86 0 Q-.12 -.1 0 -1Z', color, 0)
    })
  }
  rivet(x, y, r) {
    this.oval(x, y, r, r, this.gradient('#fff496', '#f18539', y - r, y + r), ink, 2.3)
    this.oval(x - r * 0.23, y - r * 0.32, r * 0.45, r * 0.25, light, null, 0, -0.4)
  }
}

function seed(p) {
  p.at(0, 0, 0.66, () => {
    p.line('M-27 4 L0 19 L27 4', ink, 4.6)
    p.line('M-27 4 L0 19 L27 4', '#ffe2a0', 1.85)
    p.shape('M-6 -3 L7 -3 L5 25 Q0 31 -5 25Z', p.gradient('#ffc879', '#9c583c', -3, 24))
    p.line('M-4 16 L4 12 M-4 22 L4 18', '#ffe2a0')
    p.shape(
      'M0 -8 C-5 -18 -24 -15 -29 7 Q-15 -2 -5 5 L0 3 L5 5 Q15 -2 29 7 C24 -15 5 -18 0 -8Z',
      p.gradient(p.tint, '#2d995b', -14, 6)
    )
    p.line('M-20 -6 Q-15 -11 -9 -9 M12 -9 Q16 -9 18 -7')
    p.shape('M-2 6 L-3 -15 L-8 -15 L0 -29 L8 -15 L3 -15 L2 6Z', '#f3ffb0', 2.4)
    p.oval(0, 0, 9.3, 9.3, p.gradient('#f5ff9d', '#55bb38', -8, 9), ink, 2.7)
    p.line('M-5 -2 Q-4 -5 -1 -5', light, 2.6)
  })
}

function sickle(p) {
  p.shape('M-6 -10 L4 -4 L-13 24 Q-18 29 -24 20Z', p.gradient('#fbba58', '#aa493b'))
  p.line('M-13 3 L-5 8 M-17 9 L-9 14 M-21 15 L-13 20', '#ffdd84', 2.6)
  p.shape(
    'M-13 -4 Q-8 -29 13 -26 Q26 -23 28 -8 Q30 11 7 21 Q22 2 8 -8 Q1 -13 -7 0Z',
    p.gradient('#fffccb', p.tint, -18, 10),
    3.4
  )
  p.shape('M-8 -6 Q-2 -22 11 -17 Q28 -10 17 10 Q21 -7 7 -10 Q-1 -12 -8 -6Z', '#e7a448', 0)
  p.line('M2 -22 Q13 -26 21 -16', '#ffffff', 2.8)
  p.rivet(-7, -4, 7)
  p.glint(22, 10, 5.7)
  p.glint(-20, -12, 4, p.tint)
}

function bell(p) {
  p.shape('M3 -14 Q6 -28 21 -24 Q21 -10 4 -11Z', p.gradient('#bcff85', '#3aae83', -25, -9))
  p.line('M8 -17 Q11 -21 15 -21', '#eaff99', 1.8)
  p.line('M1 -9 Q5 -26 -7 -26 Q-19 -26 -21 -16', ink, 7)
  p.line('M1 -9 Q5 -26 -7 -26 Q-19 -26 -21 -16', '#73d893', 2.6)
  p.at(1, 3, -0.28, () => {
    p.oval(0, 12, 22, 7, '#385991', ink, 2.8)
    p.rivet(0, 17, 7)
    p.shape(
      'M-23 12 Q-16 6 -15 -5 C-14 -21 14 -21 15 -5 Q16 6 23 12 Q12 8 8 14 Q0 9 -8 14 Q-16 8 -23 12Z',
      p.gradient('#e2ffff', '#4285e5', -16, 13)
    )
    p.line('M-10 -5 Q-9 -10 -5 -11', light, 3)
    p.line('M6 -5 Q6 3 9 7 M-5 0 L-6 6', p.tint, 2.8)
  })
  p.glint(22, -8, 5, p.tint)
  p.glint(-24, 0, 4.2)
}

function clover(p) {
  for (let i = 0; i < 4; i++)
    p.at(0, 0, (i * Math.PI) / 2 - 0.2, () => {
      p.shape(
        'M-3 2 Q-15 -5 -14 -17 Q-12 -28 -2 -25 Q7 -33 15 -23 Q4 -20 9 -12 Q12 -4 2 2Z',
        p.gradient(p.tint, '#159e71', -27, 0),
        2.9
      )
      p.line('M-9 -16 Q-10 -22 -4 -21', light, 2.5)
      p.line('M0 -6 Q-4 -11 -2 -16', '#087c68', 1.8)
    })
  p.rivet(0, 0, 8)
  p.oval(0, 0, 3.1, 3.1, '#b55c45')
}

function iris(p) {
  p.at(0, 0, 0.67, () => {
    p.shape('M-4 -1 L4 -1 L3 27 L0 30 L-3 27Z', '#ffc86b')
    p.shape(
      'M0 6 Q-11 -5 -20 -9 Q-24 -1 -16 6 Q-12 10 -6 10 L-14 17 Q0 20 0 9 Q0 20 14 17 L6 10 Q12 10 16 6 Q24 -1 20 -9 Q11 -5 0 6Z',
      p.gradient('#eff2ff', '#9567e5', -6, 16)
    )
    p.shape('M0 -31 Q9 -18 9 -9 L0 9 L-9 -9 Q-9 -18 0 -31Z', p.gradient(p.tint, '#8463c9', -21, 4))
    p.shape('M0 -26 L0 3 L-6 -10Z', '#f6efff', 0)
    p.line('M-17 -2 L-11 3 M17 -2 L11 3', light)
    p.rivet(0, 8, 6)
  })
  p.glint(-15, -16, 8, p.tint)
  p.glint(22, 13, 5)
}

function pine(p) {
  for (const i of [-2, 2, -1, 1, 0])
    p.at(0, 12, i * 0.36, () => {
      p.shape('M-2 4 L-5 -20 L0 -40 L5 -20 L2 4Z', p.gradient('#ffec8c', p.tint, -35, -7), 2.55)
      p.shape('M-2 0 L0 -34 L3 -20 L2 4Z', '#ed753a', 0)
      p.line('M-2 -20 L-1 -26', light, 1.7)
    })
  p.shape('M-13 5 L13 5 L7 23 Q0 29 -7 23Z', '#a66037')
  p.shape('M-14 3 L14 3 L12 12 Q0 17 -12 12Z', '#6cce87')
  p.rivet(0, 10, 5.5)
  p.line('M-4 19 L2 21', '#ffca80')
}

function breeze(p) {
  p.shape(
    'M-17 11 Q-21 -15 11 -26 Q13 -19 7 -14 L17 -16 Q12 9 -11 10Z',
    p.gradient('#dcffbc', '#30c48d', -20, 7)
  )
  p.line('M-21 15 Q-7 1 3 -15', '#185b56', 3)
  p.line('M-11 -4 Q-8 -11 -3 -13', light, 2.7)
  const wind =
    'M-24 5 L10 5 C30 5 29 -11 22 -11 Q17 -11 18 -6 M-16 15 L6 15 C21 15 19 25 12 25 M-25 15 L-24 15'
  p.line(wind, ink, 8)
  p.line(wind, p.tint, 3.4)
  p.glint(-22, -12, 5.2)
}

function nectar(p) {
  p.shape(
    'M-12 -20 L12 -20 L14 -9 Q27 -4 22 13 Q19 25 11 25 L-11 25 Q-21 23 -22 13 Q-27 -4 -14 -9Z',
    p.gradient('#ffec74', '#df641e', -7, 23)
  )
  p.shape(
    'M-16 -21 L16 -21 L16 -13 Q27 -5 17 -3 Q11 -5 12 4 Q10 11 5 7 Q3 5 4 -2 Q-3 2 -7 -4 Q-19 2 -22 -5 L-16 -13Z',
    p.gradient('#ffe685', p.tint, -18, 5),
    2.5
  )
  p.shape('M-16 -26 L16 -26 Q21 -22 17 -15 L-17 -15 Q-21 -22 -16 -26Z', '#b56b46')
  p.line('M-13 -22 L4 -22', '#ffcb85', 2.7)
  p.line('M-14 -12 L10 -12', light, 2.2)
  p.shape('M-12 10 L-5 6 L2 10 L2 17 L-5 21 L-12 17Z', '#ffeb9f', 2.1, '#97442e')
  p.oval(-5, 13, 3.4, 3.4, '#ed8a26')
  p.line('M-17 3 Q-19 7 -17 11', light, 2.6)
  p.glint(23, 5, 5)
}

function night(p) {
  p.shape(
    'M3 -29 C4 -19 22 -9 22 5 C22 34 -23 34 -23 6 C-23 -8 -5 -16 3 -29Z',
    p.gradient('#dfcaff', '#5246ad', -21, 21),
    3.3
  )
  p.shape('M-4 -9 Q-11 9 12 6 Q6 20 -7 14 Q-20 7 -4 -9Z', '#fff6a8', 2.2, '#52377c')
  p.glint(7, -3, 6.5)
  p.glint(21, -16, 5, p.tint)
  p.line('M-15 -4 L-8 -12', light, 3.2)
  p.oval(-17, 2, 1.6, 1.6, light)
  p.line('M16 8 Q13 15 8 17', '#b8b4ff', 2.6)
}

function pollen(p) {
  for (let i = 0; i < 5; i++)
    p.at(-2, 0, i * Math.PI * 0.4 - 0.23, () => {
      p.shape(
        'M-6 -3 C-20 -20 -4 -33 3 -26 C15 -22 13 -11 6 -3Z',
        p.gradient('#ffe2ea', '#ec689a', -26, -4),
        2.85
      )
      p.line('M-6 -17 Q-6 -22 -1 -22', light, 2.5)
    })
  p.rivet(-2, 0, 11.5)
  for (const [x, y, r] of [
    [-6, 3, 1.7],
    [1, 5, 1.8],
    [3, -2, 1.6],
  ])
    p.oval(x, y, r, r, '#cb6c34')
  p.oval(19, -18, 4, 4, '#ffdb67', ink, 2.1)
  p.oval(-20, -18, 2.7, 2.7, '#ffdd7d', ink, 1.9)
  p.glint(25, -10, 4, p.tint)
}

function root(p) {
  p.shape(
    'M-11 -17 L9 -17 L6 0 Q22 -5 25 8 L25 16 Q21 22 1 22 L-16 22 Q-21 17 -17 11 L-12 0Z',
    p.gradient(p.tint, '#4267bb', -10, 18)
  )
  p.shape('M-15 12 Q8 18 25 9 Q30 17 21 21 Q4 27 -17 21 Q-21 18 -15 12Z', '#ffe486', 2.6)
  p.shape('M-15 -24 L13 -24 L11 -13 Q-2 -10 -14 -14Z', '#b4edff')
  p.shape('M-4 -5 Q-18 -4 -26 -17 Q-29 -5 -23 0 L-27 0 Q-21 10 -6 6Z', '#fcffe8', 2.6)
  p.line('M-20 -3 L-12 1', '#72bfd6')
  p.line('M3 6 L6 2 M10 5 L13 1', light, 2.5)
  p.line('M-10 -20 L3 -20', light, 2.6)
  p.glint(21, -10, 5, p.tint)
}

function sap(p) {
  p.shape(
    'M-19 -16 L4 -27 L21 -13 L24 10 L7 26 L-16 21 L-25 6Z',
    p.gradient('#f5ffae', '#a1c937', -20, 19),
    3.2
  )
  p.shape('M-16 -14 L3 -22 L-8 -10 L-18 5 L-21 5Z', light, 0)
  p.shape('M3 -22 L17 -11 L20 7 L11 11 L12 -5Z', '#c5e860', 0)
  p.shape('M-12 19 L6 22 L19 10 L9 13 L-8 13Z', '#6ca744', 0)
  p.shape('M-8 10 Q-14 -6 8 -10 Q13 10 -8 10Z', '#61b455', 2.35, '#367c44')
  p.line('M-10 13 L3 -3', '#327749', 2.4)
  p.line('M-16 -9 L-17 -3', '#ffffff', 3)
  p.glint(16, -16, 7)
  p.oval(-14, 11, 2, 2, p.tint)
}

function shellbud(p) {
  p.shape('M-2 -12 Q-3 -29 17 -27 Q17 -13 -2 -12Z', '#86d06c')
  p.line('M3 -21 L9 -24', '#dfff93', 1.8)
  p.shape(
    'M1 -21 Q6 -14 14 -11 Q28 -5 25 10 Q23 26 0 26 Q-22 26 -25 10 Q-29 -4 -16 -11 Q-6 -14 1 -21Z',
    p.gradient('#fec58a', '#a44e30', -13, 22),
    3.1
  )
  p.shape('M-24 9 Q-4 17 24 9 Q27 25 0 26 Q-25 25 -24 9Z', p.tint, 2.6)
  p.line('M-11 18 L-8 20 M-3 17 L1 20 M8 16 L11 18', '#cf844f', 2.4)
  p.line('M-18 2 Q-18 -5 -10 -7', light, 3)
  p.shape('M-6 -3 L4 -8 L14 -3 Q16 7 4 12 Q-7 7 -6 -3Z', '#ffdb7b', 2.1, '#78352f')
  p.shape('M4 -5 L11 -1 Q11 5 4 9Z', '#e59048', 0)
}

function thornbud(p) {
  p.shape('M0 13 Q-19 -2 -26 14 Q-20 25 -4 22 L0 29 L5 22 Q20 25 26 12 Q17 0 0 13Z', '#76d373')
  p.line('M-21 13 Q-18 9 -13 10 M15 16 L20 13', '#d9ff9d', 2.1)
  p.shape(
    'M-10 10 L-23 -9 L-11 -6 L-4 -18 L3 -28 L11 -7 L23 -13 L16 4 L23 7 L10 15 L-5 15Z',
    p.gradient(p.tint, '#d13952', -19, 14),
    3.2
  )
  p.shape('M-7 9 L0 -9 L8 10 L0 15Z', '#ffce7c', 2.1, '#9e3348')
  p.line('M-5 -9 L1 -19', light, 2.7)
  p.line('M12 4 L16 -4', '#ffc397')
  p.glint(-19, -18, 4.6, p.tint)
}

const icons = {
  seed,
  sickle,
  bell,
  clover,
  iris,
  pine,
  breeze,
  nectar,
  night,
  pollen,
  root,
  sap,
  shellbud,
  thornbud,
}
const family = {
  bolt: seed,
  sweep: sickle,
  chain: bell,
  orbit: clover,
  haste: breeze,
  power: nectar,
  crit: night,
  pulse: pollen,
  stride: root,
  range: sap,
  guard: shellbud,
  thorns: thornbud,
}

export function drawItem(ctx, def, x, y, r) {
  if (!(r > 0) || !Number.isFinite(r)) return
  const paint = Object.hasOwn(icons, def?.id)
    ? icons[def.id]
    : Object.hasOwn(family, def?.style)
      ? family[def.style]
      : Object.hasOwn(family, def?.stat)
        ? family[def.stat]
        : seed
  ctx.save()
  try {
    ctx.translate(x, y)
    ctx.scale(r / 34, r / 34)
    ctx.lineCap = ctx.lineJoin = 'round'
    const tint = /^#[\da-f]{6}$/i.test(def?.tint) ? def.tint : '#bdff92'
    paint(new Pen(ctx, tint))
  } finally {
    ctx.restore()
  }
}
