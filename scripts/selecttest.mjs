import puppeteer from 'puppeteer-core'

/* 选中自测：双击字幕、以及从字幕上拖拽，都不应该产生选区 */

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
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(400)
await page.evaluate(() => window.__story.go(window.__story.total - 1))
await sleep(600)
await page.evaluate(() => document.querySelector('.chapter .btn')?.click())
await sleep(1300)
await page.evaluate(() => window.__story.goText('白光散去'))
await sleep(1800)

const computed = await page.evaluate(() => getComputedStyle(document.body).userSelect)

// 双击字幕
const box = await page.evaluate(() => {
  const r = document.querySelector('.dialogue__text').getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
})
await page.mouse.click(box.x, box.y, { clickCount: 2 })
await sleep(200)
const selAfterDouble = await page.evaluate(() => window.getSelection().toString())

// 在字幕上拖拽
await page.mouse.move(box.x - 120, box.y)
await page.mouse.down()
await page.mouse.move(box.x + 120, box.y, { steps: 10 })
await page.mouse.up()
await sleep(200)
const selAfterDrag = await page.evaluate(() => window.getSelection().toString())

// 全选
await page.keyboard.down('Control')
await page.keyboard.press('KeyA')
await page.keyboard.up('Control')
const selAfterCtrlA = await page.evaluate(() => window.getSelection().toString())

console.log(`body user-select: ${computed}`)
console.log(`双击后选区长度: ${selAfterDouble.length}`)
console.log(`拖拽后选区长度: ${selAfterDrag.length}`)
console.log(`Ctrl+A 后选区长度: ${selAfterCtrlA.length}`)
console.log(
  selAfterDouble.length === 0 && selAfterDrag.length === 0
    ? '结论：无法选中文本'
    : '结论：仍然可以选中',
)

await browser.close()
