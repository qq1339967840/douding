/** One-way feed for rendering, sound, analytics and headless tests. */
export function emit(s, type, at = s.player, extra = {}) {
  s.events.push({ type, x: at.x, y: at.y, ...extra })
}
export function drain(s) {
  return s.events.splice(0)
}
