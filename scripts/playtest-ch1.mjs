import puppeteer from 'puppeteer-core'

/* 第一关（上半）自测：
   1. 从序章章节卡进入第一关
   2. 点击推进到 1.2 的小游戏
   3. 小游戏能自己跑完并把控制权交回来
   4. 继续点击能一路到章节卡
   5. 全程无报错 */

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

const index = () => page.evaluate(() => window.__story.index())

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(400)

// 序章章节卡 → 第一关
await page.evaluate(() => window.__story.go(61))
await sleep(900)
await page.evaluate(() => document.querySelector('.chapter .btn')?.click())
await sleep(1300)
console.log(`进入第一关，总步数 ${await page.evaluate(() => window.__story.total)}`)

// 直接落到小游戏步
const mgIndex = await page.evaluate(() => window.__story.goMinigame())
await sleep(800)
console.log(`第 ${mgIndex} 步是小游戏，挂载：${Boolean(await page.$('.bike'))}`)

// 等小游戏跑完
const t0 = Date.now()
let after = -1
for (let i = 0; i < 45; i++) {
  await sleep(1000)
  after = await index()
  if (after > mgIndex) break
}
console.log(`小游戏结束，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s，回到第 ${after} 步`)

// 继续点到章节卡
let clicks = 0
let reachedCard = false
for (let i = 0; i < 120; i++) {
  if (await page.$('.chapter')) {
    reachedCard = true
    break
  }
  await page.evaluate(() => document.querySelector('.prologue')?.click())
  clicks += 1
  await sleep(220)
}
console.log(`再点击 ${clicks} 次，停在第 ${await index()} 步，章节卡：${reachedCard ? '出现' : '未出现'}`)

await page.screenshot({ path: 'shots/c99-end.png' })
console.log(errors.length ? `\nERRORS:\n${errors.join('\n')}` : 'no page errors')

await browser.close()
