import puppeteer from 'puppeteer-core'

// 用法：node scripts/scene.mjs <节点id> [点击次数] [输出名]
const node = process.argv[2] ?? 'j1'
const clicks = Number(process.argv[3] ?? 0)
const out = process.argv[4] ?? 'preview'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = process.env.SHOT_URL ?? 'http://localhost:5273/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 810, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.title', { timeout: 15000 })

await page.evaluate((n) => {
  window.__shimeng.dispatch({ type: 'dev-jump', node: n })
}, node)
await sleep(400)

for (let i = 0; i < clicks; i++) {
  await page.evaluate(() => document.querySelector('.story')?.click())
  await sleep(260)
}
await sleep(300)
await page.screenshot({ path: `shots/${out}.png` })
console.log(`shot shots/${out}.png  (node=${node}, clicks=${clicks})`)

await browser.close()
