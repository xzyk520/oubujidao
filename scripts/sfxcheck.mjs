import puppeteer from 'puppeteer-core'

const URL = 'http://127.0.0.1:5273/'
const acts = ['prologue', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6']

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: 'new',
  args: ['--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 1280, height: 720 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console error]', m.text())
})

await page.goto(URL, { waitUntil: 'networkidle2' })

for (const act of acts) {
  await page.evaluate((a) => {
    localStorage.setItem(
      'oubujidao.save.v1',
      JSON.stringify({ phase: 'story', act: a, step: 0, version: 1, updatedAt: Date.now() }),
    )
  }, act)
  await page.reload({ waitUntil: 'networkidle2' })
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === '继续')
    if (btn) btn.click()
  })
  await page.waitForSelector('.dialogue, .chapter, .stage', { timeout: 15000 })
  await new Promise((r) => setTimeout(r, 700))

  const total = await page.evaluate(() => {
    const s = window.__sfx
    window.__events = []
    const origAmb = s.setAmb.bind(s)
    s.setAmb = (n) => {
      window.__events.push({ amb: n === null ? 'null' : n })
      return origAmb(n)
    }
    const origHit = s.hit.bind(s)
    s.hit = (n) => {
      window.__events.push({ hit: n })
      return origHit(n)
    }
    return window.__story.total
  })

  const rows = []
  for (let i = 0; i < total; i += 1) {
    if (i === 0) {
      // 已经停在第 0 步了，先去隔壁再回来，才能看到第 0 步触发了什么
      await page.evaluate(() => window.__story.go(1))
      await new Promise((r) => setTimeout(r, 90))
    }
    await page.evaluate((n) => {
      window.__events = []
      window.__story.go(n)
    }, i)
    await new Promise((r) => setTimeout(r, 90))
    const got = await page.evaluate(() => ({
      events: window.__events.slice(),
      text: document.querySelector('.dialogue__text')?.textContent ?? '',
      speaker: document.querySelector('.dialogue__who')?.textContent ?? '',
    }))
    if (got.events.length) {
      rows.push(
        `${String(i).padStart(3)} ${got.events.map((e) => (e.amb !== undefined ? 'amb=' + e.amb : 'hit=' + e.hit)).join(' ')}  | ${got.speaker} ${got.text.slice(0, 30)}`,
      )
    }
  }
  console.log(`\n=== ${act} (${total} 步) 运行时实际触发 ===`)
  for (const r of rows) console.log(r)
}

await browser.close()
