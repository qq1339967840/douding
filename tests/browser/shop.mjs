import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import executablePath from './browser.cjs'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { readBaseline } from '../baseline.js'
import { root } from '../../tools/content.mjs'
const dir = path.resolve(root, 'dist/qa')
const read = (file) => fs.readFileSync(path.resolve(root, file), 'utf8')
const css = read('src/style.css') + '\n' + read('src/ui/shop.css')
const harness = `
import {shop,bindShop} from './src/ui/shop.js'
import {fillArt} from './src/ui/screens.js'
import {buildStats,trade} from './src/core/loadout.js'
import {createRegistry} from './src/content/registry.js'
import {createRun} from './src/core/run.js'
const db=createRegistry(__CONTENT__)
window.db=db
window.trade=trade
const ui=document.getElementById('ui')
window.renderCase = ({gear=['seed',null,'sickle','breeze','iris'],offers=['bell','nectar','pine','pollen'],selected=null,coins=24,index=0,author=false}={}) => {
  const s=createRun(db)
  Object.assign(s,{gear,offers,stats:buildStats(db,gear),mode:'shop',waveIndex:index,coins,rerolls:0,healed:false})
  s.player.hp=82
  ui.innerHTML=shop(s,selected)
  fillArt(ui,db)
  bindShop(ui,s,selected)
  window.s=s
  window.state=JSON.stringify(s)
}
window.check = () => {
  const issues=[]
  for (const el of document.querySelectorAll('.shop, .shop .offer, .shop .offers, .shop .arrange, .shop .slots, .shop .gearInfo, .shop .weapon-stats>div, .shop .shop-hint, .shop .stat-row, .shop .shop-next')) {
    if(el.scrollWidth > el.clientWidth+2 || el.scrollHeight>el.clientHeight+2)issues.push([el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
  }
  if(JSON.stringify(s)!==window.state)issues.push('mutated!')
  return issues
}
window.renderCase()
`
const bundled = await build({
  absWorkingDir: root,
  plugins: [
    {
      name: 'local',
      setup(b) {
        b.onResolve({ filter: /.*/ }, ({ path: p, importer }) => ({
          path: path.resolve(importer ? path.dirname(importer) : root, p),
          namespace: 'test',
        }))
        b.onLoad({ filter: /.*/, namespace: 'test' }, (args) => ({
          contents: args.path === path.resolve(root, 'harness.js') ? harness : read(args.path),
          loader: 'js',
        }))
      },
    },
  ],
  entryPoints: ['harness.js'],
  bundle: true,
  write: false,
  format: 'iife',
  charset: 'utf8',
  define: { __CONTENT__: JSON.stringify(readBaseline()), __VERSION__: '"test"' },
})
const browser = await chromium.launch({
  executablePath,
  headless: true,
  artifactsDir: dir,
  args: [
    '--no-first-run',
    '--disable-default-apps',
    '--disable-background-networking',
    '--disable-sync',
    '--no-default-browser-check',
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.on('pageerror', (e) => console.log('ERROR', e.message))
  await p.setContent(
    '<meta charset="UTF-8"><style>' +
      css +
      '#game{transform:translate(-50%,-50%);background:radial-gradient(#1d6961,#11333c)}</style><div id="game"><main id="ui"></main></div><script>' +
      bundled.outputFiles[0].text +
      '</script>'
  )
  await p.waitForSelector('.shop', { timeout: 2000 })
  async function capture(n) {
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const issues = await p.evaluate(() => check())
    console.log(
      n,
      JSON.stringify(issues),
      (await p.locator('.gearInfo').innerText()).replaceAll('\n', ' ')
    )
    assert.deepEqual(issues, [])
    await p.screenshot({ path: path.join(dir, 'shop-' + n + '.png'), animations: 'disabled' })
  }
  const offer = (i) => p.locator('[data-inspect="offer"]').nth(i)
  const gear = (i) => p.locator('[data-act="slot"][data-i="' + i + '"]')
  const inspect = async (options) => {
    await p.mouse.move(10, 10)
    await p.evaluate((o) => renderCase(o), options)
  }
  const text = () => p.locator('.gearInfo').innerText()
  await capture('default')
  await offer(1).hover()
  await capture('nectar')
  assert.equal(await p.locator('.benefit').count(), 2)
  assert.equal(await p.locator('.lit').count(), 2)
  assert.equal(await p.locator('.projected').count(), 1)
  assert.match(await text(), /20/)
  assert.match(await text(), /45/)
  await p.mouse.move(100, 100)
  assert.equal(await p.locator('.projected').count(), 0)
  await offer(3).focus()
  await p.locator('[data-act="buy"][data-i="3"]').focus()
  await capture('pulse')
  assert.match(await text(), /165%/)
  assert.equal(await p.locator('.benefit').count(), 0)
  await gear(3).focus()
  await capture('gear')
  assert.match(await text(), /0.50s/)
  await inspect({ gear: [null, 'seed', null, null, null], selected: 2, coins: 2, index: 3 })
  await offer(1).focus()
  await capture('poor')
  assert.equal(await p.locator('.projected').getAttribute('data-i'), '2')
  assert.ok(await p.locator('[data-act="buy"][data-i="1"]').isDisabled())
  await inspect({ gear: ['seed', 'nectar', 'sickle', 'night', 'pine'], selected: 3, index: 3 })
  await offer(3).hover()
  await capture('full')
  assert.match(await text(), /已满/)
  assert.equal(await p.locator('[data-act="buy"]:disabled').count(), 4)
  await inspect({
    gear: ['seed', 'nectar', null, 'breeze', 'pine'],
    offers: [null, 'sap', 'iris', 'root'],
    selected: 2,
    index: 2,
  })
  await p.locator('[data-act="buy"][data-i="2"]').hover()
  await capture('combo')
  assert.equal(await p.locator('.boosting').count(), 2)
  assert.equal(await p.locator('.lit').count(), 2)
  assert.match(await text(), /44/)
  await inspect({ gear: [null, null, null, null, 'bell'], index: 1, coins: 13 })
  await offer(1).hover()
  await capture('lonely')
  assert.match(await text(), /没有相邻武器/)
  await inspect({ gear: [null, 'seed', null, null, null], selected: 1, coins: 13 })
  await capture('starter')
  assert.ok(await p.locator('[data-act="sell"]').isDisabled())
  await inspect({
    gear: ['seed', null, 'bell', null, 'pine'],
    offers: ['sap', 'night', 'shellbud', 'thornbud'],
    selected: 3,
  })
  await offer(0).hover()
  assert.match(await text(), /465/)
  assert.match(await text(), /438/)
  await offer(1).hover()
  assert.match(await text(), /36%/)
  await offer(2).hover()
  assert.match(await text(), /17%/)
  await offer(3).hover()
  assert.match(await text(), /\+13/)
  await inspect({
    gear: [null, 'seed', null, 'bell', null],
    offers: ['nectar', 'night', 'breeze', 'root'],
  })
  await offer(0).hover()
  assert.equal(await p.locator('.suggested').getAttribute('data-i'), '2')
  assert.equal(await p.locator('.projected').getAttribute('data-i'), '0')
  await capture('suggestion')
  const result = await p.evaluate(() => {
    let tested = 0
    for (const id of [...Object.keys(db.weapons), ...Object.keys(db.buds)]) {
      for (let n = 0; n < 5; n++) {
        for (const rich of [true, false]) {
          const candidate = db.weapons[id]
            ? ['nectar', 'breeze', 'night', 'sap', 'seed']
            : ['seed', 'sickle', 'iris', 'pine', 'bell']
          candidate[n] = null
          if (!candidate.includes('seed')) candidate[(n + 3) % 5] = 'seed'
          window.renderCase({
            gear: candidate,
            offers: [id, null, null, null],
            selected: n,
            coins: rich ? 200 : 1,
            index: n % 4,
          })
          const entry = document.querySelector('[data-inspect="offer"]')
          entry.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
          const projected = document.querySelector('.slot.projected')
          if (!projected || Number(projected.dataset.i) !== n)
            return { id, n, rich, error: 'mismatching projection' }
          if (entry.querySelector('[data-act="buy"]').disabled === rich)
            return { id, n, rich, error: 'mismatching price' }
          const issues = check()
          if (issues.length) return { id, n, rich, issues }
          if (window.trade(s, 'buy', 0, n) !== rich) return { id, n, rich, error: 'trade result' }
          if ((s.gear[n] === id) !== rich) return { id, n, rich, error: 'incorrect slot' }
          tested++
        }
      }
    }
    return tested
  })
  console.log('matrix', result)
  assert.equal(result, 140)
  console.log('PASS')
} finally {
  await browser.close()
}
