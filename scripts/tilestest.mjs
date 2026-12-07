import puppeteer from 'puppeteer-core'

/* 三消自测：拖动相邻两格，交换后能凑成三连就应该消掉并加分 */

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5273/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio'],
  defaultViewport: { width: 1440, height: 810, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

const stat = (i) =>
  page.evaluate((n) => Number(document.querySelectorAll('.tiles__hud b')[n].textContent), i)

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(400)
await page.evaluate(() => window.__story.go(window.__story.total - 1))
await sleep(700)
await page.evaluate(() => document.querySelector('.chapter .btn')?.click())
await sleep(1200)
await page.evaluate(() => window.__story.goMinigame('tiles'))
await sleep(900)

const rect = await page.evaluate(() => {
  const r = document.querySelector('.tiles__board').getBoundingClientRect()
  return { x: r.x, y: r.y, w: r.width, h: r.height }
})
const cell = rect.w / 6
const cx = (c) => rect.x + cell * (c + 0.5)
const cy = (r) => rect.y + cell * (r + 0.5)

async function drag(r1, c1, r2, c2) {
  await page.mouse.move(cx(c1), cy(r1))
  await page.mouse.down()
  // 中途几帧，模拟真实拖动
  await page.mouse.move(cx(c1) + (cx(c2) - cx(c1)) * 0.5, cy(r1) + (cy(r2) - cy(r1)) * 0.5)
  await sleep(80)
  await page.mouse.move(cx(c2), cy(r2))
  await sleep(80)
  await page.mouse.up()
  await sleep(1300)
}

const before = await stat(1)
let cleared = 0

let moveOk = true
for (let r = 0; r < 6; r += 1) {
  const s0 = await stat(1)
  const m0 = await stat(0)
  await drag(r, 0, r, 1)
  const s1 = await stat(1)
  const m1 = await stat(0)
  if (s1 > s0) cleared += 1
  if (m1 !== m0 - 1) moveOk = false
  console.log(
    `第 ${r} 行 0↔1：步数 ${m0}→${m1}  得分 ${s0} → ${s1}${s1 > s0 ? '  ✔ 消除' : ''}`,
  )
}
console.log(moveOk ? '步数：每次交换都减 1，正确' : '步数：有交换没扣步数，不对')

const after = await stat(1)
const moves = await stat(0)
console.log(`\n初始分 ${before} → 现在 ${after}，有效交换 ${cleared} 次，剩余步数 ${moves}`)
console.log(after > before ? '结论：交换能触发消除并计分' : '结论：没有触发消除')
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

await page.screenshot({ path: 'shots/d01-tiles.png' })
await browser.close()
