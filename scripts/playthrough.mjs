import puppeteer from 'puppeteer-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5273/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 810, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`)
})

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 15000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 15000 })

// 点「进入梦境」
await page.click('.title__menu .menu-btn')
await sleep(400)

let actions = 0
let sawEnding = false

for (let i = 0; i < 600; i++) {
  if (await page.$('.ending')) {
    sawEnding = true
    break
  }
  if (await page.$('.mg')) {
    await page.evaluate(() => window.__shimeng.dispatch({ type: 'mg-win' }))
    actions++
    await sleep(120)
    continue
  }
  if (await page.$('.choices')) {
    await page.click('.choice')
    actions++
    await sleep(200)
    continue
  }
  const story = await page.$('.story')
  if (!story) break
  await page.evaluate(() => document.querySelector('.story')?.click())
  actions++
  await sleep(90)
}

const save = await page.evaluate(() => localStorage.getItem('shimeng.save.v1'))
const parsed = save ? JSON.parse(save) : null

console.log(`actions: ${actions}`)
console.log(`ending reached: ${sawEnding}`)
console.log(`items: ${parsed ? parsed.items.join(', ') : '(none)'}`)
console.log(`ended flag: ${parsed ? parsed.ended : '-'}`)
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

if (!sawEnding) {
  await page.screenshot({ path: 'shots/fail-playthrough.png' })
}

await browser.close()
