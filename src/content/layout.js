/** Shared by the content registry and the visual map editor, in world pixels. */
export const obstacleLimits = Object.freeze({
  left: 130,
  right: 1150,
  top: 165,
  bottom: 550,
  minR: 12,
  maxR: 70,
  count: 12,
  gap: 42,
})
// Keep enough free space around both spawns, including custom bosses up to R86.
// These are placement buffers, independent of the combat collision radii.
export const protectedSpawns = Object.freeze([
  Object.freeze({ x: 640, y: 360, r: 50, name: '玩家' }),
  Object.freeze({ x: 640, y: 180, r: 88, name: '首领' }),
])

/** Check one obstacle against the full draft. Return null on success. */
export function obstacleError(obstacles, index) {
  const l = obstacleLimits
  if (!Array.isArray(obstacles)) return 'obstacles 应为数组'
  if (obstacles.length > l.count) return '花圃最多 ' + l.count + ' 座'
  if (!Number.isInteger(index) || index < 0 || index >= obstacles.length) return '请选择花圃'
  // A partially typed neighbour must never reach the distance calculations.
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i]
    for (const key of ['x', 'y', 'r']) {
      if (!Number.isFinite(o?.[key])) return '花圃 ' + (i + 1) + ' 的 ' + key + ' 应为数值'
    }
  }
  const o = obstacles[index]
  if (o.x < l.left || o.x > l.right) return '花圃横坐标应为 ' + l.left + '–' + l.right
  if (o.y < l.top || o.y > l.bottom) return '花圃纵坐标应为 ' + l.top + '–' + l.bottom
  if (o.r < l.minR || o.r > l.maxR) return '花圃半径应为 ' + l.minR + '–' + l.maxR
  for (const s of protectedSpawns) {
    if (Math.hypot(o.x - s.x, o.y - s.y) <= o.r + s.r) return s.name + '出生点被覆盖，请移远'
  }
  for (let i = 0; i < obstacles.length; i++) {
    const q = obstacles[i]
    if (i !== index && Math.hypot(q.x - o.x, q.y - o.y) < o.r + q.r + l.gap)
      return '与花圃 ' + (i + 1) + ' 的间隙需至少 ' + l.gap + ' px'
  }
  return null
}
