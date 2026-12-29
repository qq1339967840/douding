const { chromium } = require('playwright-core'),
  path = require('node:path'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: require('./browser.cjs'),
    args: ['--autoplay-policy=no-user-gesture-required'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, acceptDownloads: true })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => {
      console.log('PAGE ERROR', e)
      errors.push(e.message)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') console.log(e.text().slice(0, 230))
    })
    p.on('request', (r) => {
      if (!r.url().startsWith('file:') && !r.url().startsWith('blob:')) errors.push('net')
    })
    await p.goto(pathToFileURL(path.resolve('dist/qa/index.html')).href)
    const snap = async (n) => {
      await p.waitForTimeout(130)
      await p.screenshot({ path: 'dist/qa/qa-' + n + '.png' })
    }
    const click = (a, x = '') => p.locator('[data-act="' + a + '"]' + x).click()
    const op = (a) =>
      p
        .locator('[data-op="' + a + '"]')
        .first()
        .click()
    const set = (field, value) => p.locator('[data-path="' + field + '"]').fill(String(value))
    await click('lab')
    await snap('lab')
    for (const kind of ['heroes', 'monsters', 'buds', 'weapons', 'waves', 'bosses', 'maps']) {
      await click('category', '[data-id="' + kind + '"]')
      await click('edit')
      await snap(kind)
      await set('id', 'qa-' + kind)
      if (kind === 'heroes') await set('hp', 139)
      if (kind === 'waves') {
        await op('add-spawns')
        await set('spawns.2.weight', 22)
      }
      if (kind === 'bosses') {
        await op('add-phases')
        await set('phases.3.at', 0.1)
        await op('add-move')
      }
      if (kind === 'maps') {
        const rect = await p.locator('#preview').boundingBox()
        await p.mouse.click(rect.x + 205, rect.y + 192)
        await p.locator('[data-path="theme"]').selectOption('lake')
        await snap('drag')
      }
      await op('json')
      let j = JSON.parse(await p.locator('#json').inputValue())
      assert.equal(j.id, 'qa-' + kind)
      if (kind === 'maps') assert.equal(j.obstacles.length, 5)
      if (kind === 'heroes') assert.equal(j.hp, 139)
      await op('form')
      await op('apply')
      await p.locator('.lab').waitFor({ state: 'visible' })
      console.log(kind, await p.locator('.dossier h2').innerText())
    }
    const [dl] = await Promise.all([p.waitForEvent('download'), click('savePack')])
    await dl.saveAs('dist/qa/qa-pack.json')
    const pack = JSON.parse(fs.readFileSync('dist/qa/qa-pack.json'))
    assert.equal(Object.keys(pack.tables).length, 7)
    await p.reload()
    await click('lab')
    await p.locator('#packFile').setInputFiles('dist/qa/qa-pack.json')
    await p.getByText(/已加入 7 条/).waitFor()
    await p.locator('#packFile').setInputFiles('dist/qa/qa-pack.json')
    await p.getByText(/重复 ID/).waitFor()
    await p.locator('#packFile').setInputFiles('examples/night-market.json')
    await p.getByText(/已加入 7 条/).waitFor()
    await snap('pack')
    await click('close')
    await click('hero', '[data-id="jade"]')
    await click('map')
    await click('map')
    await click('map')
    await click('map')
    await snap('custom')
    await click('play')
    await p.waitForTimeout(2050)
    await snap('play')
    assert.equal(errors.length, 0)
    console.log('passed', errors)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
