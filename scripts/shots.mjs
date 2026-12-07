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

const jumpTo = async (i) => {
  await page.evaluate((n) => window.__prologue.go(n), i)
}

await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 20000 })
await sleep(1600)
await shot('p00-title')

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(600)

const total = await page.evaluate(() => window.__prologue.total)
console.log(`total steps: ${total}`)

await jumpTo(1)
await sleep(2600)
await shot('p01-ceiling')

await jumpTo(2)
await sleep(1700)
await shot('p02-iv')

await jumpTo(3)
await sleep(2400)
await shot('p03-ward')

await jumpTo(4)
await sleep(1500)
await shot('p04-nurse')

await jumpTo(5)
await sleep(2600)
await shot('p05-monitor')

await jumpTo(6)
await sleep(1500)
await shot('p06-waveform')

await jumpTo(7)
await sleep(900)
await shot('p07-outlines-bus')
await sleep(2400)
await shot('p08-outlines-mid')
await sleep(2400)
await shot('p09-outlines-late')

await jumpTo(8)
await sleep(950)
await shot('p10-house-push')

await jumpTo(9)
await sleep(2400)
await shot('p11-study')

await jumpTo(10)
await sleep(1500)
await shot('p12-voice')

await jumpTo(11)
await sleep(2600)
await shot('p13-narration')

await jumpTo(16)
await sleep(2200)
await shot('p14-sprite')

await jumpTo(17)
await sleep(2200)
await shot('p15-dialogue')

await jumpTo(22)
await sleep(2200)
await shot('p16-dialogue2')

await jumpTo(36)
await sleep(2600)
await shot('p17-third')

await jumpTo(37)
await sleep(2200)
await shot('p18-chapter')

console.log(errors.length ? `\nERRORS:\n${errors.join('\n')}` : '\nno page errors')
await browser.close()
