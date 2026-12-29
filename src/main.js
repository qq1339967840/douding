import { createRegistry } from './content/registry.js'
import { createRun, tick, nextWave, STEP, difficulty } from './core/run.js'
import { drain } from './core/events.js'
import { trade } from './core/loadout.js'
import { drawCover } from './art/cover.js'
import { makeBattle } from './art/battle.js'
import { controls } from './adapters/input.js'
import { audioMixer } from './adapters/sound.js'
import { loadSettings, saveSettings, remember } from './adapters/storage.js'
import {
  home,
  battleControls,
  endScreen,
  pauseScreen,
  optionsScreen,
  helpScreen,
  historyScreen,
  fillArt,
  panel,
} from './ui/screens.js'
import { createLab } from './ui/lab.js'
import { shop, bindShop } from './ui/shop.js'

const $ = (id) => document.getElementById(id)
const root = $('game'),
  ui = $('ui'),
  modal = $('modal'),
  pad = $('touch'),
  c = $('world').getContext('2d', { alpha: false })
let db = createRegistry(__CONTENT__)
const settings = loadSettings()
const mixer = audioMixer(settings),
  battle = makeBattle(c, settings)
const selection = { heroId: 'mint', mapId: 'garden', level: 'normal' }
const lab = createLab({
  host: modal,
  getDb: () => db,
  setDb: (next) => {
    db = next
  },
  launch: play,
  getSelection: () => selection,
  close,
  sound: () => mixer.play('click'),
})
let run = null,
  lastConfig = null,
  selected = null,
  dialog = null,
  previousDialog = null,
  toastTimer
let previous = performance.now(),
  debt = 0,
  time = 0
const canPlay = () => run?.mode === 'play' && !dialog
function resize() {
  const width = window.visualViewport?.width || innerWidth,
    height = window.visualViewport?.height || innerHeight
  root.style.transform = 'translate(-50%, -50%) scale(' + Math.min(width / 1280, height / 720) + ')'
}
window.addEventListener('resize', resize)
window.visualViewport?.addEventListener('resize', resize)
resize()
function toast(message) {
  clearTimeout(toastTimer)
  $('toast').textContent = message
  $('toast').hidden = false
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2200)
}
function music() {
  if (dialog === 'pause' || dialog === 'confirm' || previousDialog === 'pause') mixer.change(null)
  else if (!run || run.mode === 'shop') mixer.change('shop')
  else if (run.mode !== 'play') mixer.change(null)
  else mixer.change(run.boss ? 'boss' : 'battle')
}
const input = controls(root, (key, e) => {
  if (key === 'Escape') {
    if (dialog) close()
    else if (canPlay()) show('pause')
    else if (run?.mode === 'shop') show('confirm')
    else if (run) backHome()
    return true
  }
  if (key === 'KeyM') {
    mute()
    return true
  }
  if (key === 'F2') {
    settings.hitboxes = !settings.hitboxes
    saveSettings(settings)
    if (dialog === 'settings') render()
    toast(settings.hitboxes ? '碰撞与武器范围已开启' : '已关闭碰撞视图')
    return true
  }
  if (key === 'KeyP' && (canPlay() || dialog === 'pause')) {
    dialog ? close() : show('pause')
    return true
  }
  if (dialog) return false
  if (key === 'Enter' && !run && !e.target.matches('button')) {
    play()
    return true
  }
  if (canPlay() && ['Space', 'ShiftLeft', 'ShiftRight'].includes(key)) {
    input.dash()
    return true
  }
  if (canPlay() && key.startsWith('Arrow')) return true
  return false
})
function render() {
  pad.hidden = !canPlay()
  if (dialog || run?.mode !== 'play') $('toast').hidden = true
  root.classList.toggle('reduced', settings.reduce)
  if (!run) {
    ui.innerHTML = home(db, selection, settings)
    const roster = ui.querySelector('.roster'),
      chosen = roster.querySelector('.chosen')
    if (chosen) roster.scrollLeft = chosen.offsetLeft + (chosen.offsetWidth - roster.clientWidth) / 2
  } else if (run.mode === 'play') ui.innerHTML = battleControls(settings)
  else if (run.mode === 'shop') ui.innerHTML = shop(run, selected)
  else ui.innerHTML = endScreen(run)
  ui.inert = !!dialog
  const dialogs = {
    pause: () => pauseScreen(run),
    settings: () => optionsScreen(settings),
    help: helpScreen,
    records: historyScreen,
    confirm: () =>
      panel(
        '结束本局？',
        '<p>当前的花架与星露会留在这次夜巡中。退出后可以重新选择园丁。</p><div class="footer"><button data-act="close">继续本局</button><button data-act="quit" class="primary">返回温室</button></div>'
      ),
  }
  fillArt(ui, db)
  if (run?.mode === 'shop') bindShop(ui, run, selected)
  if (dialog === 'lab') lab.render()
  else {
    lab.dispose()
    modal.innerHTML = dialog ? dialogs[dialog]() : ''
    fillArt(modal, db)
  }
  if (!run && db.heroes[selection.heroId]) {
    const activeHero = ui.querySelector('.portrait.chosen')
    if (activeHero) activeHero.parentElement.scrollLeft = activeHero.offsetLeft - 145
  }
  updateButton()
  music()
}
function updateButton() {
  if (!canPlay()) return
  const dash = $('dash')
  if (!dash) return
  const p = run.player
  dash.style.setProperty('--ratio', 100 * (1 - p.dashCd / run.hero.dash) + '%')
  const text = p.dashCd > 0 ? p.dashCd.toFixed(1) + 's' : '冲刺'
  const span = dash.querySelector('span')
  if (span.textContent !== text) span.textContent = text
  dash.classList.toggle('charging', p.dashCd > 0)
}
function show(name) {
  input.reset()
  previousDialog = dialog
  dialog = name
  render()
}
function close() {
  if (dialog === 'lab' && lab.back()) return
  dialog = previousDialog
  previousDialog = null
  input.reset()
  render()
}
function backHome() {
  run = null
  selected = null
  dialog = previousDialog = null
  input.reset()
  battle.reset()
  render()
}
function mute() {
  settings.mute = !settings.mute
  mixer.refresh()
  saveSettings(settings)
  if (dialog !== 'lab') render()
}
function flush() {
  for (const event of drain(run)) {
    battle.ingest(event)
    mixer.play(event.type, event.x)
  }
}
function play(config = { ...selection, seed: Math.floor(Math.random() * 4294967296) }) {
  input.reset()
  mixer.unlock()
  dialog = previousDialog = null
  selected = null
  battle.reset()
  run = createRun(db, config)
  lastConfig = config
  flush()
  render()
  if (!run.practice && !recordsHint) {
    toast('WASD 或拖动移动　·　空格冲刺　·　靠近星露自动收取')
    recordsHint = true
  }
}
let recordsHint = false
function cycle(values, current, direction) {
  return values[(values.indexOf(current) + direction + values.length) % values.length]
}
const handlers = {
  play: () => play(),
  hero: (b) => {
    selection.heroId = b.dataset.id
    render()
  },
  prev: () => changeMap(-1),
  next: () => changeMap(1),
  map: () => changeMap(1),
  level: () => {
    selection.level = cycle(Object.keys(difficulty), selection.level, 1)
    render()
  },
  settings: () => show('settings'),
  mute,
  full: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('此窗口不支持全屏，可用浏览器全屏快捷键。')
    }
  },
  help: () => show('help'),
  records: () => show('records'),
  pause: () => show('pause'),
  close,
  home: () => (run?.mode === 'play' ? show('confirm') : backHome()),
  quit: backHome,
  retry: () => play(lastConfig),
  dash: () => {
    if (canPlay()) input.dash()
  },
  continue: () => {
    if (!nextWave(run)) return
    input.reset()
    battle.reset()
    selected = null
    flush()
    render()
  },
  buy: (b) => {
    const target = selected !== null && !run.gear[selected] ? selected : undefined
    if (trade(run, 'buy', +b.dataset.i, target)) selected = null
    else toast('花架已满，先出售一件装备再购买。')
    flush()
    render()
  },
  slot: (b) => {
    const i = +b.dataset.i
    if (selected === null) selected = i
    else {
      if (selected !== i) trade(run, 'swap', selected, i)
      selected = null
    }
    flush()
    render()
  },
  sell: () => {
    if (trade(run, 'sell', selected)) selected = null
    flush()
    render()
  },
  roll: () => {
    trade(run, 'roll')
    flush()
    render()
  },
  heal: () => {
    trade(run, 'heal')
    flush()
    render()
  },
  lab: () => show('lab'),
}
function changeMap(direction) {
  const keys = [
    'garden',
    'reef',
    'amber',
    ...Object.keys(db.maps).filter((k) => !['garden', 'reef', 'amber'].includes(k)),
  ]
  selection.mapId = cycle(keys, selection.mapId, direction)
  render()
}
document.addEventListener('pointerdown', (e) => {
  mixer.unlock()
  if (e.target.closest('[data-act="dash"]') && canPlay()) input.dash()
})
document.addEventListener('keydown', () => mixer.unlock())
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b || b.disabled) return
  const a = b.dataset.act
  if (a === 'dash' && e.detail > 0) return
  if (!['play', 'buy', 'sell', 'dash', 'heal', 'roll', 'slot', 'retry', 'continue', 'trial'].includes(a))
    mixer.play('click')
  handlers[a]?.(b)
})
root.addEventListener('input', (e) => {
  const el = e.target
  const key = el.dataset.option
  if (!key) return
  settings[key] = el.type === 'checkbox' ? el.checked : Number(el.value) / 100
  if (el.type === 'range') el.nextElementSibling.value = el.value + '%'
  root.classList.toggle('reduced', settings.reduce)
  mixer.refresh()
  saveSettings(settings)
})
function stopInputs() {
  input.reset()
  if (canPlay()) show('pause')
}
window.addEventListener('blur', stopInputs)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopInputs()
    mixer.pause()
  } else {
    previous = performance.now()
    mixer.unlock()
  }
})
function frame(now) {
  const dt = Math.max(0, Math.min((now - previous) / 1000, 0.1))
  previous = now
  time += dt
  if (!run)
    drawCover(
      c,
      time,
      db.heroes[selection.heroId].sprite,
      db.maps[selection.mapId].theme,
      settings.reduce
    )
  else {
    const active = canPlay()
    if (active) {
      debt += dt
      while (debt >= STEP && canPlay()) {
        tick(run, input.sample())
        debt -= STEP
      }
      flush()
      if (run.mode !== 'play') {
        if (run.mode !== 'shop') remember(run)
        input.reset()
        debt = 0
        render()
      } else updateButton()
    } else debt = 0
    battle.draw(run, active ? dt : 0)
  }
  requestAnimationFrame(frame)
}
render()
requestAnimationFrame(frame)
