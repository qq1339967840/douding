const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url')
;(async () => {
  const b = await chromium.launch({ executablePath: require('./browser.cjs'), headless: true })
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    const issues = []
    p.on('pageerror', (e) => issues.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text().slice(0, 200))
    })
    await p.addInitScript(() => {
      Math.random = () => 42 / 4294967296
      let id = 0,
        clock = performance.now(),
        wait = []
      window.requestAnimationFrame = (f) => {
        wait.push(f)
        return ++id
      }
      window.advance = (n) => {
        for (let i = 0; i < n; i++) {
          clock += 100
          const batch = wait
          wait = []
          batch.forEach((fn) => fn(clock))
        }
      }
    })
    await p.goto(pathToFileURL(path.resolve('dist/qa/index.html')).href)
    const step = (n) => p.evaluate((n) => window.advance(n), n)
    const shot = (n) => p.screenshot({ path: 'dist/qa/' + n + '.png', timeout: 5000 })
    const cmd = async (a, qual = '') =>
      p.locator('[data-act="' + a + '"]' + qual).evaluate((el) => el.click())
    await step(1)
    await cmd('play')
    await step(221)
    assert.equal(await p.locator('.shop').count(), 1)
    await shot('shop2')
    console.log('Shop', await p.locator('.funds').innerText())
    await p
      .locator('.offer:not(:disabled)')
      .first()
      .evaluate((el) => el.click())
    await cmd('slot', '[data-i="1"]')
    await cmd('slot', '[data-i="4"]')
    assert(await p.locator('.slot').nth(4).innerText())
    await cmd('continue')
    await step(125)
    await shot('wave2b')
    for (let i = 0; i < 6; i++) {
      if (await p.locator('.summary').count()) break
      if (await p.locator('.shop').count()) await cmd('continue')
      await step(360)
    }
    await shot('result')
    console.log(await p.locator('h1').innerText(), issues)
    assert.equal(await p.locator('.summary').count(), 1)
    await cmd('retry')
    await step(5)
    assert(await p.locator('#dash').count())
    await cmd('pause')
    await cmd('home')
    await cmd('quit')
    await cmd('records')
    assert.equal(await p.locator('.list>div').count(), 1)
    await cmd('close')
    await cmd('lab')
    await cmd('category', '[data-id="monsters"]')
    await cmd('edit')
    await p.locator('[data-op="json"]').evaluate((el) => el.click())
    const j = JSON.parse(await p.locator('#json').inputValue())
    j.hp = -1
    await p.locator('#json').fill(JSON.stringify(j))
    await cmd('saveCopy')
    assert((await p.locator('.error').innerText()).includes('hp'))
    j.hp = 9
    j.name = '新豆虫'
    await p.locator('#json').fill(JSON.stringify(j))
    await cmd('saveCopy')
    assert(await p.getByText('新豆虫').count())
    await cmd('trial')
    await step(313)
    await shot('trialwin')
    assert.equal(await p.locator('h1').innerText(), '试炼通过')
    console.log('flow passed', issues)
    assert.equal(issues.length, 0)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
