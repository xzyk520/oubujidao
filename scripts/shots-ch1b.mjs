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
const goText = (s) => page.evaluate((x) => window.__story.goText(x), s)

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
console.log('ch1 steps:', await page.evaluate(() => window.__story.total))

// 1.5 Color Tiles
await goText('时间又跳了一下')
await sleep(900)
const tilesIdx = await page.evaluate(() => {
  const s = window.__story
  return s.total
})
await page.evaluate(() => {
  // 跳到第一个 tiles 关卡步
  const el = document.querySelector('.prologue')
  for (let i = 0; i < 200; i += 1) {
    // 用键盘推进不可靠，直接找 DOM 不可行；改用钩子
  }
})
// 用 goMinigame 只找 bike，这里手动推进到 tiles
for (let i = 0; i < 12; i += 1) {
  if (await page.$('.tiles')) break
  await page.evaluate(() => document.querySelector('.prologue')?.click())
  await sleep(260)
}
await sleep(800)
await shot('d01-tiles')

// 玩几步看消除
await page.keyboard.press('ArrowLeft')
await sleep(300)
await page.keyboard.press('ArrowUp')
await sleep(600)
await shot('d02-tiles-play')

// 1.6 排行榜
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.tiles__result .btn')][0]
  btn?.click()
})
await sleep(1500)
for (let i = 0; i < 6; i += 1) {
  await page.evaluate(() => document.querySelector('.prologue')?.click())
  await sleep(330)
}
await sleep(600)
await shot('d03-rank')

await goText('你暑假要不要来找我玩呀')
await sleep(1400)
await shot('d04-moments')

// 1.7 出租屋
await page.evaluate(() => document.querySelector('.prologue')?.click())
await sleep(300)
for (let i = 0; i < 16; i += 1) {
  if (await page.$('.chores')) break
  await page.evaluate(() => document.querySelector('.prologue')?.click())
  await sleep(330)
}
await sleep(900)
await shot('d05-chores')

// 1.9 分屏
await page.evaluate(() => window.__story.goFx('split'))
await sleep(1200)
for (let i = 0; i < 30; i += 1) {
  if (await page.$('.split')) break
  await page.evaluate(() => document.querySelector('.prologue')?.click())
  await sleep(330)
}
await sleep(2000)
await shot('d06-split-typing')
await sleep(4200)
await shot('d07-split-deleted')

console.log(errors.length ? `\nERRORS:\n${errors.join('\n')}` : '\nno page errors')
await browser.close()
