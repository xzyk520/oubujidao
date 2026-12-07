import puppeteer from 'puppeteer-core'

/* 生产构建冒烟测试：不依赖任何开发钩子，只验证
   标题页能出、点开始能进演出、资源路径正确、无报错。 */

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5274/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio'],
  defaultViewport: { width: 1440, height: 810, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
const errors = []
const failed = []
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`)
})
page.on('response', (r) => {
  if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`)
})

await page.goto(URL, { waitUntil: 'networkidle2' })
await page.waitForSelector('.title', { timeout: 20000 })
const hasHook = await page.evaluate(() => typeof window.__prologue !== 'undefined')

await page.evaluate(() => document.querySelector('.title__menu .btn--primary').click())
await page.waitForSelector('.stage', { timeout: 15000 })
await sleep(3500)
await page.screenshot({ path: 'shots/p98-prod.png' })

const bgOk = await page.evaluate(() => {
  const img = document.querySelector('.layer')
  return img ? img.complete && img.naturalWidth > 0 : false
})

console.log(`debug hook exposed: ${hasHook}`)
console.log(`first shot image loaded: ${bgOk}`)
console.log(`failed requests: ${failed.length ? failed.join(', ') : 'none'}`)
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors')

await browser.close()
