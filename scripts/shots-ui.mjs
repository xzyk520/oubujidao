import puppeteer from 'puppeteer-core'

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
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`)
})

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })

// 章节选择
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.title__menu .btn')].find((x) =>
    x.textContent.includes('章节选择'),
  )
  b.click()
})
await sleep(500)
await page.screenshot({ path: 'shots/e01-chapters.png' })
console.log('shot e01-chapters')

// 进第一关
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.chapter-item')].find((x) =>
    x.textContent.includes('嫉妒'),
  )
  b.click()
})
await sleep(1500)
console.log('ch1 steps:', await page.evaluate(() => window.__story.total))

// 跳到 1.3 的选项
await page.evaluate(() => window.__story.goText('他把那本画满房子的画册放进箱子'))
await sleep(900)
await page.evaluate(() => document.querySelector('.prologue')?.click())
await sleep(700)
await page.screenshot({ path: 'shots/e02-choice.png' })
console.log('choice visible:', Boolean(await page.$('.choice')))

// 选第一项
await page.evaluate(() => document.querySelectorAll('.choice__btn')[0].click())
await sleep(900)
await page.screenshot({ path: 'shots/e03-branch.png' })

// 跳过面板
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.hud__btn')].find((x) => x.textContent.includes('跳过'))
  b.click()
})
await sleep(600)
await page.screenshot({ path: 'shots/e04-skip.png' })
const summary = await page.evaluate(
  () => document.querySelectorAll('.skip__opt span')[0]?.textContent ?? '',
)
console.log('摘要:', summary.slice(0, 80))

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')
await browser.close()
