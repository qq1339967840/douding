const { chromium } = require('playwright-core'),
  path = require('node:path'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: require('./browser.cjs') })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 920 }, acceptDownloads: true })
    page.setDefaultTimeout(4500)
    const errors = []
    page.on('pageerror', (e) => {
      console.log('ERROR', e)
      errors.push(e.message)
    })
    page.on('request', (r) => {
      if (!r.url().startsWith('file:') && !r.url().startsWith('blob:')) errors.push('net')
    })
    await page.goto(pathToFileURL(path.resolve('dist/qa/scale.html')).href)
    const read = (id) => page.locator('#' + id).innerText()
    await page.screenshot({ path: 'dist/qa/scale-home.png', fullPage: true })
    assert.equal(await read('distance'), '388.0 px')
    assert.equal(await read('status'), '可锁定目标')
    await page.selectOption('#weapon', 'clover')
    assert.equal(await read('status'), '叶刃未接触')
    const r = await page.locator('canvas').boundingBox()
    const move = (x, y) =>
      page.mouse.move(r.x + (x * r.width) / 1280, r.y + (y * r.height) / 720, { steps: 8 })
    await move(834, 360)
    await page.mouse.down()
    await move(543, 360)
    await page.mouse.up()
    assert.equal(await read('status'), '叶刃触及目标')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await read('distance'), '96.0 px')
    await page.keyboard.press('Shift+ArrowRight')
    assert.equal(await read('distance'), '95.0 px')
    await move(542, 360)
    await page.mouse.down()
    await move(500, 360)
    await page.mouse.up()
    assert.equal(await read('status'), '进入接触范围')
    await page.click('#reset')
    await page.check('#frame')
    await page.uncheck('#grid')
    await page.uncheck('#hit')
    await page.uncheck('#showRange')
    for (const id of ['map', 'hero', 'enemy', 'weapon']) {
      for (const item of await page
        .locator('#' + id + ' option')
        .evaluateAll((opts) => opts.map((o) => o.value)))
        await page.selectOption('#' + id, item)
    }
    for (const id of ['grid', 'hit', 'showRange']) await page.check('#' + id)
    await page.selectOption('#weapon', 'sickle')
    await page.selectOption('#enemy', 'beetle')
    const pending = page.waitForEvent('download')
    await page.click('#save')
    const file = await pending
    await file.saveAs('dist/qa/scale-export.png')
    const png = fs.readFileSync('dist/qa/scale-export.png')
    assert.equal(png.readUInt32BE(16), 1280)
    assert.equal(png.readUInt32BE(20), 720)
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      if (width === 390) await page.screenshot({ path: 'dist/qa/scale-mobile.png', fullPage: true })
    }
    assert.deepEqual(errors, [])
    console.log('PASS scale: selector, range, contact, mouse, arrows, PNG, five widths, offline')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
