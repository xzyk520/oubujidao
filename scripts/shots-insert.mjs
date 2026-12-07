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
await sleep(1300)

await page.evaluate(() => window.__story.goText('第一名的昵称'))
await sleep(1600)
await page.screenshot({ path: 'shots/d03-rank.png' })
console.log('shot d03-rank')

await page.evaluate(() => window.__story.goText('你暑假要不要来找我玩呀'))
await sleep(1400)
await page.screenshot({ path: 'shots/d04-moments.png' })
console.log('shot d04-moments')

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')
await browser.close()
