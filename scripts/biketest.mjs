import puppeteer from 'puppeteer-core'

/* 自行车小游戏操作自测：按住 W 应持续上移，按住 S 持续下移，松开停止 */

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

const playerTop = () =>
  page.evaluate(() => parseFloat(document.querySelector('.bike__rider--player').style.top))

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
await page.evaluate(() => window.__story.goMinigame())
await sleep(700)

const start = await playerTop()

await page.keyboard.down('w')
await sleep(500)
await page.keyboard.up('w')
await sleep(200)
const afterUp = await playerTop()

await page.keyboard.down('s')
await sleep(700)
await page.keyboard.up('s')
await sleep(200)
const afterDown = await playerTop()

await sleep(600)
const idle = await playerTop()

console.log(`起始 ${start.toFixed(1)}% → 按 W ${afterUp.toFixed(1)}% → 按 S ${afterDown.toFixed(1)}% → 松开 ${idle.toFixed(1)}%`)
console.log(`上移生效：${afterUp < start - 3 ? '是' : '否'}`)
console.log(`下移生效：${afterDown > afterUp + 3 ? '是' : '否'}`)
console.log(`松开后停住：${Math.abs(idle - afterDown) < 1 ? '是' : '否'}`)
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

await browser.close()
