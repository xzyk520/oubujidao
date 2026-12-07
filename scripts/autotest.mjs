import puppeteer from 'puppeteer-core'

/* 自动播放自测：打开开关后，不点任何东西，台词应每隔 3 秒自己往前走 */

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

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(500)

await page.evaluate(() => window.__story.goText('白光散去'))
await sleep(600)

// 打开自动
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.hud__btn')].find((b) =>
    b.textContent?.includes('自动'),
  )
  btn?.click()
})
await sleep(400)

const start = await page.evaluate(() => window.__story.index())
const marks = []
for (let i = 0; i < 9; i++) {
  await sleep(1000)
  marks.push(await page.evaluate(() => window.__story.index()))
}
const end = await page.evaluate(() => window.__story.index())

console.log(`起点 ${start}，9 秒内推进到 ${end}，共前进 ${end - start} 步`)
console.log(`逐秒：${marks.join(' → ')}`)
console.log(`自动推进：${end > start ? '正常' : '未生效'}`)
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

await browser.close()
