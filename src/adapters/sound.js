import { createMusic } from '../../vendor/fx/music/index.js'
import { createSfx, sfxIds } from '../../vendor/fx/sfx/index.js'
export function audioMixer(settings) {
  let ctx,
    music,
    sfx,
    track = 'shop',
    closed = false
  const volume = () => {
    music?.setVolume(settings.mute ? 0 : settings.music * 0.6)
    sfx?.setVolume(settings.mute ? 0 : settings.effects * 0.8)
  }
  function schedule() {
    if (!music || closed) return
    if (settings.mute || !track || !settings.music) music.stop()
    else music.play(track).catch(() => {})
  }
  return {
    unlock() {
      if (!window.AudioContext || closed) return
      if (!ctx) {
        try {
          ctx = new AudioContext()
          music = createMusic(ctx)
          sfx = createSfx(ctx)
          volume()
          schedule()
        } catch {
          closed = true
          return
        }
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    },
    refresh() {
      volume()
      schedule()
    },
    change(id) {
      if (track === id) return
      track = id
      schedule()
    },
    play(type, x = 640) {
      if (!sfx || settings.mute || !sfxIds.includes(type)) return
      const pan = Math.max(-0.76, Math.min(0.76, (x - 640) / 830))
      sfx.play(type, { pan, gain: ['shot', 'hit', 'spawn', 'pickup'].includes(type) ? 0.48 : 0.8 })
    },
    pause() {
      if (ctx?.state === 'running') ctx.suspend().catch(() => {})
    },
    get available() {
      return !!ctx && !closed
    },
  }
}
