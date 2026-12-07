import puppeteer from 'puppeteer-core'

/* 小偶避障自测：采样整局，统计前方绿色自行车与障碍物的最小垂直间距，
   间距小于碰撞半高就算"穿模"。 */

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5273/'
const RIVAL_X = 51
const HIT_DY = 0.062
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
await sleep(1200)
await page.evaluate(() => window.__story.goMinigame())
await sleep(2600) // 越过倒计时

let minClear = 1
let overlapFrames = 0
let samples = 0
let passes = 0

for (let i = 0; i < 300; i += 1) {
  const snap = await page.evaluate(
    ({ rivalX }) => {
      const s = window.__bike
      if (!s) return null
      let worst = 1
      let near = 0
      for (const o of s.obs) {
        if (Math.abs(o.x - rivalX) < 9) {
          near += 1
          worst = Math.min(worst, Math.abs(o.y - s.rivalY))
        }
      }
      return { worst, near, done: s.done }
    },
    { rivalX: RIVAL_X },
  )
  if (!snap) break
  if (snap.near > 0) {
    passes += 1
    minClear = Math.min(minClear, snap.worst)
    if (snap.worst < HIT_DY) overlapFrames += 1
  }
  samples += 1
  if (snap.done) break
  await sleep(100)
}

console.log(`采样 ${samples} 帧，其中 ${passes} 帧有小偶经过障碍`)
console.log(`最小垂直间距 ${minClear.toFixed(3)}（碰撞阈值 ${HIT_DY}）`)
console.log(`穿模帧数：${overlapFrames} → ${overlapFrames === 0 ? '没有穿模' : '仍有穿模'}`)
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

await browser.close()
