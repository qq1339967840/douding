export function controls(root, onKey) {
  const pressed = new Set()
  let pointer = null,
    touchX = 0,
    touchY = 0,
    pending = false
  const stick = document.getElementById('stick'),
    nub = stick.firstElementChild
  function release() {
    pressed.clear()
    touchX = touchY = 0
    pointer = null
    pending = false
    stick.hidden = true
  }
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input,select,textarea,[contenteditable=true]') && e.code !== 'Escape') return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.repeat) {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.code))
        e.preventDefault()
      return
    }
    pressed.add(e.code)
    if (onKey(e.code, e)) e.preventDefault()
  })
  document.addEventListener('keyup', (e) => pressed.delete(e.code))
  const pad = document.getElementById('touch')
  function position(e) {
    const rect = root.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * 1280) / rect.width,
      y: ((e.clientY - rect.top) * 720) / rect.height,
    }
  }
  pad.addEventListener('pointerdown', (e) => {
    if (pointer || e.button !== 0) return
    const p = position(e)
    pointer = { ...p, id: e.pointerId }
    pad.setPointerCapture(e.pointerId)
    stick.hidden = false
    stick.style.left = p.x + 'px'
    stick.style.top = p.y + 'px'
    nub.style.transform = 'translate(0,0)'
  })
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer?.id) return
    const p = position(e),
      dx = p.x - pointer.x,
      dy = p.y - pointer.y,
      l = Math.max(52, Math.hypot(dx, dy))
    touchX = dx / l
    touchY = dy / l
    nub.style.transform = 'translate(' + touchX * 42 + 'px,' + touchY * 42 + 'px)'
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(event, (e) => {
      if (e.pointerId === pointer?.id) {
        touchX = touchY = 0
        pointer = null
        stick.hidden = true
      }
    })
  const held = (...keys) => (keys.some((k) => pressed.has(k)) ? 1 : 0)
  return {
    dash: () => {
      pending = true
    },
    reset: release,
    sample: () => {
      const x = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA')
      const y = held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW')
      const result = { x: x || touchX, y: y || touchY, dash: pending }
      pending = false
      return result
    },
  }
}
