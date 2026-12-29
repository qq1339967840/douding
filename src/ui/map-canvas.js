import { gardenPainter } from '../art/garden.js'
import { line, oval, tile, label } from '../art/shapes.js'
import { clamp, dist, field } from '../core/math.js'
import { obstacleLimits as limits, obstacleError, protectedSpawns } from '../content/layout.js'

const gold = '#ffdf79',
  mint = '#86ffd6',
  lilac = '#e2bbff',
  coral = '#ff9c92',
  ink = '#0c2330'
const width = 1280,
  height = 720,
  initialRadius = 44
const themes = ['moon', 'lake', 'amber']
const playerRadius = 17

// Never feed a partially edited radius to gardenPainter's path and texture loops.
const drawable = (o) =>
  Number.isFinite(o?.x) &&
  Number.isFinite(o.y) &&
  Number.isFinite(o.r) &&
  o.x >= 0 &&
  o.x <= width &&
  o.y >= 0 &&
  o.y <= height &&
  o.r > 0 &&
  o.r <= limits.maxR
const center = (x, y, r) => ({
  x: clamp(Math.round(x), limits.left, limits.right),
  y: clamp(Math.round(y), limits.top, limits.bottom),
  r,
})
function hit(obstacles, p) {
  let index = -1,
    best = Infinity
  obstacles.forEach((o, i) => {
    if (!drawable(o)) return
    const d = dist(o, p)
    if (d < best && d <= Math.max(o.r, 26)) {
      best = d
      index = i
    }
  })
  return index
}

// Prefer open ground. Fall back to a smaller flowerbed on crowded custom maps.
function openSpot(obstacles) {
  for (const r of [initialRadius, 24, limits.minR]) {
    let best = null,
      score = -Infinity
    const next = [...obstacles, null],
      index = obstacles.length
    for (let y = limits.top; y <= limits.bottom; y += 35) {
      for (let x = limits.left; x <= limits.right; x += 34) {
        const o = (next[index] = { x, y, r })
        if (obstacleError(next, index)) continue
        const clearance = Math.min(
          x - field.left,
          field.right - x,
          y - field.top,
          field.bottom - y,
          ...protectedSpawns.map((s) => dist(o, s) - s.r),
          ...obstacles.map((q) => dist(o, q) - q.r)
        )
        if (clearance > score) {
          best = o
          score = clearance
        }
      }
    }
    if (best) return best
  }
  return null
}

function ring(c, o, r, color, weight, dash = []) {
  c.setLineDash(dash)
  oval(c, o.x, o.y, r, r, null, color, weight)
  c.setLineDash([])
}
function guides(c, list, index, error, issues) {
  const { left, top, right, bottom } = field
  tile(c, left, top, right - left, bottom - top, 1, '#0824312a', '#fff0b7aa', 3)
  c.setLineDash([14, 14])
  c.strokeStyle = '#f6ffe758'
  c.lineWidth = 2
  c.strokeRect(limits.left, limits.top, limits.right - limits.left, limits.bottom - limits.top)
  c.setLineDash([])
  for (const s of protectedSpawns) {
    const col = s.name === '玩家' ? mint : lilac
    ring(c, s, s.r, col, 4, [10, 7])
    oval(c, s.x, s.y, 9, 9, col, ink, 4)
    label(c, s.name, s.x, s.y + 29, 24, col)
  }
  list.forEach((o, i) => {
    if (!drawable(o)) return
    const active = i === index
    const col = issues[i] ? coral : active ? gold : '#fff9e4'
    ring(c, o, o.r + playerRadius, mint, 3, [9, 7])
    ring(c, o, o.r, ink, active ? 11 : 7)
    ring(c, o, o.r, col, active ? 7 : 4)
    if (active) {
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ])
        oval(c, o.x + o.r * dx, o.y + o.r * dy, 6, 6, col, ink, 2)
    }
    oval(c, o.x, o.y, 15, 15, ink)
    label(c, String(i + 1), o.x, o.y + 1, 23, col, 'center', null)
  })
  tile(c, 0, 0, width, 68, 0, '#0a1d29ed')
  tile(c, 0, 658, width, 62, 0, '#0a1d29ed')
  const o = list[index]
  label(c, '花圃  ' + list.length + ' / ' + limits.count, 32, 35, 29, '#d8f6e9', 'left', null)
  if (drawable(o)) {
    const short = (n) => Number(n.toFixed(1))
    label(c, '已选  ' + (index + 1), width / 2, 35, 29, gold, 'center', null)
    label(
      c,
      'X  ' + short(o.x) + '    Y  ' + short(o.y) + '    R  ' + short(o.r),
      1248,
      35,
      29,
      '#fff4d5',
      'right',
      null
    )
  }
  if (error) label(c, error, width / 2, 690, 28, coral, 'center', null)
  else {
    line(c, 35, 689, 78, 689, gold, 6)
    label(c, '花圃边缘', 96, 690, 26, '#ffe6a0', 'left', null)
    c.setLineDash([10, 7])
    line(c, 369, 689, 416, 689, mint, 4)
    c.setLineDash([])
    label(c, '玩家中心界线', 432, 690, 26, mint, 'left', null)
    const legend = protectedSpawns.map((s) => s.name + ' ' + s.r).join('   ·   ')
    label(c, '出生保护区    ' + legend, 1247, 690, 25, '#e6e4ff', 'right', null)
  }
}

/**
 * Edit obstacles in world coordinates. The host synchronously stores each new
 * array from onChange. Dragging previews a candidate, committing on release.
 * The initial selection is index 0, or -1 for an empty map.
 */
export function mountMapCanvas(canvas, getDraft, onChange) {
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  const paint = gardenPainter()
  const initial = {
    cursor: canvas.style.cursor,
    touchAction: canvas.style.touchAction,
    tab: canvas.getAttribute('tabindex'),
    name: canvas.getAttribute('aria-label'),
  }
  canvas.style.touchAction = 'none'
  canvas.style.cursor = 'crosshair'
  if (initial.tab === null) canvas.tabIndex = 0
  if (initial.name === null)
    canvas.setAttribute(
      'aria-label',
      '场地编辑。点击空地新增，拖动花圃定位。方括号键切换，方向键移动，删除键移除。'
    )

  let index = 0,
    drag = null,
    frame = 0,
    closed = false,
    cache = null,
    key = ''
  function read() {
    let map
    try {
      map = getDraft()
    } catch {
      map = null
    }
    const source = map?.obstacles
    const list = Array.isArray(source) ? source.slice(0, limits.count) : []
    const theme = themes.includes(map?.theme) ? map.theme : 'moon'
    const error = !Array.isArray(source)
      ? '请先补全花圃列表'
      : source.length > limits.count
        ? '花圃最多 ' + limits.count + ' 座'
        : ''
    index = list.length ? clamp(index, 0, list.length - 1) : -1
    return { list, theme, error, unknownTheme: theme !== map?.theme }
  }
  function render(state, selected = index, message = '') {
    if (closed) return
    const { list, theme, error, unknownTheme } = state
    const obstacles = list.filter(drawable).map(({ x, y, r }) => ({ x, y, r }))
    const id = theme + JSON.stringify(obstacles)
    if (id !== key) {
      cache = { theme, obstacles }
      key = id
    }
    paint(c, cache, 0)
    const issues = Array.from(list, (_, i) => obstacleError(list, i))
    const problem =
      message || error || issues.find(Boolean) || (unknownTheme ? '主题未识别，暂用月光温室' : '')
    guides(c, list, selected, problem, issues)
  }
  function draw() {
    if (!closed) render(read())
  }
  function fail(state, message) {
    render(state, index, message)
    return false
  }
  function publish(list, selected) {
    if (closed) return false
    index = selected
    onChange(list, selected)
    draw()
    return true
  }
  function edit(state, i, o) {
    if (closed || state.error) return fail(state, state.error)
    const next = state.list.slice()
    next[i] = o
    const error = obstacleError(next, i)
    return error ? fail(state, error) : publish(next, i)
  }
  function add() {
    const state = read()
    if (closed || state.error) return fail(state, state.error)
    if (state.list.length >= limits.count) return fail(state, '花圃最多 ' + limits.count + ' 座')
    const o = openSpot(state.list)
    return o ? edit(state, state.list.length, o) : fail(state, '请先调整已有花圃，留出空间')
  }
  function remove() {
    const state = read()
    if (closed || state.error || index < 0) return false
    state.list.splice(index, 1)
    return publish(state.list, Math.min(index, state.list.length - 1))
  }
  function setRadius(r) {
    const state = read()
    if (index < 0 || closed) return false
    if (typeof r === 'string' && r.trim() !== '') r = Number(r)
    return edit(state, index, { ...state.list[index], r })
  }

  // CSS scales the entire game. clientX/Y and the DOMRect use the same units.
  // Subtract scaled border widths so a decorative frame cannot shift a drop.
  function position(e) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || !canvas.clientWidth || !canvas.clientHeight) return null
    const x = ((e.clientX - rect.left) * canvas.offsetWidth) / rect.width - canvas.clientLeft
    const y = ((e.clientY - rect.top) * canvas.offsetHeight) / rect.height - canvas.clientTop
    return { x: (x * width) / canvas.clientWidth, y: (y * height) / canvas.clientHeight }
  }
  function down(e) {
    if (drag || e.button !== 0 || e.isPrimary === false) return
    const p = position(e)
    if (!p) return
    const state = read(),
      i = hit(state.list, p)
    if (state.error) return fail(state, state.error)
    if (i < 0) {
      if (state.list.length >= limits.count) return fail(state, '花圃最多 ' + limits.count + ' 座')
      if (p.x < limits.left || p.x > limits.right || p.y < limits.top || p.y > limits.bottom)
        return fail(state, '请在虚线矩形内放置花圃')
    }
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    const o = state.list[i]
    const target = i < 0 ? state.list.length : i
    drag = {
      id: e.pointerId,
      target,
      start: p,
      count: state.list.length,
      dx: o ? p.x - o.x : 0,
      dy: o ? p.y - o.y : 0,
      next: o || center(p.x, p.y, initialRadius),
    }
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
    if (i >= 0 && i !== index) publish(state.list, i)
    preview()
  }
  function preview() {
    frame = 0
    if (!drag || closed) return
    const state = read()
    state.list[drag.target] = drag.next
    render(state, drag.target, obstacleError(state.list, drag.target))
  }
  function move(e) {
    const p = position(e)
    if (!p) return
    if (!drag) {
      canvas.style.cursor = hit(read().list, p) < 0 ? 'crosshair' : 'grab'
      return
    }
    if (e.pointerId !== drag.id) return
    drag.next = { ...drag.next, ...center(p.x - drag.dx, p.y - drag.dy, drag.next.r) }
    if (!frame) frame = requestAnimationFrame(preview)
  }
  function release() {
    const pending = drag
    drag = null
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    if (pending && canvas.hasPointerCapture(pending.id)) canvas.releasePointerCapture(pending.id)
    canvas.style.cursor = 'crosshair'
    return pending
  }
  function end(e) {
    if (!drag || drag.id !== e.pointerId) return
    const pending = release()
    if (e.type !== 'pointerup') return draw()
    const state = read(),
      o = state.list[pending.target]
    const p = position(e)
    // Selecting a fractional coordinate from imported JSON must not snap it.
    if (!p || state.list.length !== pending.count || (o && dist(p, pending.start) < 0.5)) return draw()
    const next = { ...pending.next, ...center(p.x - pending.dx, p.y - pending.dy, pending.next.r) }
    if (o && o.x === next.x && o.y === next.y) return draw()
    edit(state, pending.target, next)
  }
  function keyboard(e) {
    if (canvas.style.pointerEvents === 'none' || e.ctrlKey || e.metaKey || e.altKey) return
    if (drag) {
      if (e.key === 'Escape') {
        release()
        draw()
        e.stopPropagation()
        e.preventDefault()
      }
      return
    }
    const state = read(),
      o = state.list[index]
    const step = e.shiftKey ? 10 : 1
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (e.key === 'Insert') add()
    else if (!o || state.error) return
    else if (e.key === 'Delete' || e.key === 'Backspace') remove()
    else if (e.key === '[' || e.key === ']') {
      const n = state.list.length
      publish(state.list, (index + (e.key === '[' ? -1 : 1) + n) % n)
    } else if (e.key === '+' || e.key === '-') setRadius(o.r + (e.key === '+' ? 1 : -1))
    else if (Object.hasOwn(dirs, e.key) && drawable(o)) {
      const [dx, dy] = dirs[e.key]
      edit(state, index, { ...o, ...center(o.x + dx * step, o.y + dy * step, o.r) })
    } else return
    e.stopPropagation()
    e.preventDefault()
  }
  const bindings = {
    pointerdown: down,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
    keydown: keyboard,
  }
  for (const [type, fn] of Object.entries(bindings)) canvas.addEventListener(type, fn)
  function destroy() {
    if (closed) return
    closed = true
    for (const [type, fn] of Object.entries(bindings)) canvas.removeEventListener(type, fn)
    release()
    canvas.style.cursor = initial.cursor
    canvas.style.touchAction = initial.touchAction
    for (const [name, value] of [
      ['tabindex', initial.tab],
      ['aria-label', initial.name],
    ]) {
      if (value === null) canvas.removeAttribute(name)
      else canvas.setAttribute(name, value)
    }
    cache = null
  }
  draw()
  return { draw, selected: () => index, setRadius, remove, add, destroy }
}
