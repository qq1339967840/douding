export function path(ctx, d, fill, stroke, width = 2) {
  const p = new Path2D(d)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(p)
  }
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke(p)
  }
}
export function oval(c, x, y, rx, ry, col, outline, thickness = 1, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  if (col) {
    c.fillStyle = col
    c.fill()
  }
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = thickness
    c.stroke()
  }
}
export function tile(c, x, y, w, h, r, col, outline, thickness = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (col) {
    c.fillStyle = col
    c.fill()
  }
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = thickness
    c.stroke()
  }
}
export function line(c, x, y, x2, y2, col, w = 2) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x2, y2)
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
}
export function glow(c, x, y, r, col, outer = 'transparent') {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, outer)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
export function label(
  c,
  str,
  x,
  y,
  sz,
  col = '#fff9dd',
  align = 'center',
  outline = '#102b33',
  weight = 800
) {
  c.save()
  c.font = weight + ' ' + sz + 'px "Microsoft YaHei",sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (outline) {
    c.lineWidth = Math.max(2, sz / 5)
    c.strokeStyle = outline
    c.strokeText(str, x, y)
  }
  c.fillStyle = col
  c.fillText(str, x, y)
  c.restore()
}
export function star(c, x, y, r, col) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  path(c, 'M0 -1 Q.12 -.1 .85 0 Q.12 .1 0 1 Q-.12 .1 -.85 0 Q-.12 -.1 0 -1', col)
  c.restore()
}
