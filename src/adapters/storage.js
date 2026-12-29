const defaults = { music: 0.62, effects: 0.72, mute: false, reduce: false, damage: true, hitboxes: false }
function get(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('douding.v1.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function put(key, value) {
  try {
    localStorage.setItem('douding.v1.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function loadSettings() {
  const settings = get('settings', {})
  const out = { ...defaults }
  for (const [k, v] of Object.entries(out))
    if (typeof settings[k] === typeof v)
      out[k] = typeof v === 'number' ? Math.min(1, Math.max(0, settings[k])) : settings[k]
  return out
}
export const saveSettings = (s) => put('settings', s)
export function records() {
  const data = get('records', [])
  return Array.isArray(data) ? data : []
}
export function remember(s) {
  if (s.practice) return
  const next = {
    hero: s.hero.name,
    map: s.map.name,
    seed: s.seed,
    level: s.level,
    won: s.mode === 'won',
    kills: s.kills,
    stage: s.waveIndex + 1,
    time: Math.floor(s.elapsed),
  }
  return put('records', [next, ...records()].slice(0, 20))
}
