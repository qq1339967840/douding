export const TAU = 2 * Math.PI
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const aim = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
export const point = (p, angle, r) => ({ x: p.x + Math.cos(angle) * r, y: p.y + Math.sin(angle) * r })
export const stepToward = (p, a, len) => {
  p.x += Math.cos(a) * len
  p.y += Math.sin(a) * len
}
export const nearest = (source, list, range, skip = []) => {
  let best = null
  for (const target of list) {
    if (target.hp <= 0 || target.spawn > 0 || skip.includes(target)) continue
    const d = dist(source, target) - target.r
    if (d < range) {
      range = d
      best = target
    }
  }
  return best
}
export function randomStream(seed) {
  let v = seed >>> 0
  return () => {
    v = (v + 0x6d2b79f5) >>> 0
    let n = v
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}
export function weighted(rng, entries) {
  let n = rng() * entries.reduce((sum, d) => sum + d.weight, 0)
  return entries.find((e) => (n -= e.weight) <= 0) ?? entries.at(-1)
}
export const field = Object.freeze({ left: 53, top: 94, right: 1227, bottom: 646 })
// The actor centre must stay in an inset rectangle and outside expanded circles.
// If a radial push crosses a wall, consider exact circle/wall and circle/circle
// intersections. This avoids oscillation at a blocked passage.
function resolvePinch(e, obstacles, left, top, right, bottom) {
  const gap = 1e-6
  let best = Infinity,
    px = e.x,
    py = e.y
  const consider = (x, y) => {
    if (x < left - gap || x > right + gap || y < top - gap || y > bottom + gap) return
    const d = (x - e.x) ** 2 + (y - e.y) ** 2
    if (d >= best || obstacles.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < (o.r + e.r) ** 2 - 1e-7))
      return
    best = d
    px = clamp(x, left, right)
    py = clamp(y, top, bottom)
  }
  for (const a of obstacles) {
    const r = a.r + e.r
    const angle = aim(a, e)
    consider(a.x + Math.cos(angle) * r, a.y + Math.sin(angle) * r)
    for (const x of [left, right]) {
      const y = Math.sqrt(r * r - (x - a.x) ** 2)
      if (Number.isFinite(y)) {
        consider(x, a.y - y)
        consider(x, a.y + y)
      }
    }
    for (const y of [top, bottom]) {
      const x = Math.sqrt(r * r - (y - a.y) ** 2)
      if (Number.isFinite(x)) {
        consider(a.x - x, y)
        consider(a.x + x, y)
      }
    }
    for (const b of obstacles) {
      if (b === a) continue
      const d = dist(a, b),
        rb = b.r + e.r
      if (d > r + rb || d <= Math.abs(r - rb)) continue
      const t = (d * d + r * r - rb * rb) / (2 * d),
        h = Math.sqrt(Math.max(0, r * r - t * t))
      const u = (b.x - a.x) / d,
        v = (b.y - a.y) / d
      consider(a.x + u * t - v * h, a.y + v * t + u * h)
      consider(a.x + u * t + v * h, a.y + v * t - u * h)
    }
  }
  for (const x of [left, right]) for (const y of [top, bottom]) consider(x, y)
  e.x = px
  e.y = py
}
export function contain(e, obstacles) {
  const left = field.left + e.r,
    right = field.right - e.r
  const top = field.top + e.r,
    bottom = field.bottom - e.r
  e.x = clamp(e.x, left, right)
  e.y = clamp(e.y, top, bottom)
  for (const o of obstacles) {
    const rx = o.r + e.r,
      dx = e.x - o.x,
      dy = e.y - o.y
    const dd = dx * dx + dy * dy
    if (dd >= rx * rx - 1e-7) continue
    const k = dd === 0 ? 0 : rx / Math.sqrt(dd)
    const x = o.x + (dd === 0 ? rx : dx * k),
      y = o.y + dy * k
    if (
      x >= left &&
      x <= right &&
      y >= top &&
      y <= bottom &&
      !obstacles.some((q) => q !== o && (q.x - x) ** 2 + (q.y - y) ** 2 < (q.r + e.r) ** 2 - 1e-7)
    ) {
      e.x = x
      e.y = y
    } else resolvePinch(e, obstacles, left, top, right, bottom)
    return
  }
}
export function circlesCollide(a, b) {
  return dist(a, b) < a.r + b.r
}
