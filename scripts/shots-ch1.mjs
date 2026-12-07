import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5273/'
const OUT = 'shots'

mkdirSync(OUT, { recursive: true })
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

const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log(`shot ${name}`)
}
const goText = (sub) => page.evaluate((s) => window.__story.goText(s), sub)
const goLast = () => page.evaluate(() => window.__story.go(window.__story.total - 1))

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(500)

// 序章结尾的章节卡
await goLast()
await sleep(1600)
await shot('c00-prologue-card')

await page.evaluate(() => document.querySelector('.chapter .btn')?.click())
await sleep(1500)
console.log(`chapter 1 steps: ${await page.evaluate(() => window.__story.total)}`)

await goText('白光散去')
await sleep(2400)
await shot('c01-study')

await goText('隔壁的灯灭了')
await sleep(2000)
await shot('c02-lightsout')

await goText('两个孩子推着自行车')
await sleep(2000)
await shot('c03-roadside')

await goText('我怎么又到这儿了')
await sleep(1500)
await shot('c03b-avatar-xiaoji')

await goText('这是你记得的一天')
await sleep(1500)
await shot('c03c-avatar-xiaodao')

await goText('快点！你怎么这么慢')
await sleep(1500)
await shot('c03d-avatar-xiaoou')

// 小游戏
await page.evaluate(() => window.__story.goMinigame())
await sleep(3600)
await shot('c04-bike-start')
await sleep(5200)
await shot('c05-bike-play')

await goText('对了，我昨天又改了一下')
await sleep(2400)
await shot('c06-sketchbook')

await goText('时间跳了一下')
await sleep(2400)
await shot('c07-luggage')

await goText('车慢慢驶远')
await sleep(2400)
await shot('c08-farewell')

// 自动播放开关：打开后拍一张
await goText('知道了。')
await sleep(1200)
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('.hud__btn')]
  const auto = btns.find((b) => b.textContent?.includes('自动'))
  auto?.click()
})
await sleep(1200)
await shot('c10-auto-on')
console.log(`auto label: ${await page.evaluate(() => document.querySelector('.hud__btn')?.textContent)}`)

await goLast()
await sleep(2000)
await shot('c09-chapter-card')

console.log(errors.length ? `\nERRORS:\n${errors.join('\n')}` : '\nno page errors')
await browser.close()
