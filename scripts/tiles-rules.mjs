import puppeteer from 'puppeteer-core'

const N = 4
const START = 8
const idx = (r, c) => r * N + c
const DIRS = ['up', 'down', 'left', 'right']
const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

function slideOnce(tiles, dir) {
  const next = tiles.map((t) => ({ ...t }))
  const occ = new Map()
  for (const t of next) occ.set(idx(t.row, t.col), t)
  let moved = false
  const rows = [...Array(N).keys()]
  const cols = [...Array(N).keys()]
  const rowOrder = dir === 'down' ? [...rows].reverse() : rows
  const colOrder = dir === 'right' ? [...cols].reverse() : cols
  for (const r of rowOrder) {
    for (const c of colOrder) {
      const t = occ.get(idx(r, c))
      if (!t || t.blocker) continue
      const nr = r + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0)
      const nc = c + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0)
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue
      if (occ.has(idx(nr, nc))) continue
      occ.delete(idx(r, c))
      t.row = nr
      t.col = nc
      occ.set(idx(nr, nc), t)
      moved = true
    }
  }
  return { tiles: next, moved }
}

function groupsOf(tiles) {
  const occ = new Map()
  for (const t of tiles) occ.set(idx(t.row, t.col), t)
  const seen = new Set()
  const out = []
  for (const t of tiles) {
    if (t.blocker) continue
    if (seen.has(idx(t.row, t.col))) continue
    const stack = [t]
    const found = []
    seen.add(idx(t.row, t.col))
    while (stack.length) {
      const cur = stack.pop()
      found.push(cur)
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = occ.get(idx(cur.row + dr, cur.col + dc))
        if (!nb || nb.blocker || seen.has(idx(nb.row, nb.col))) continue
        if (nb.color !== t.color) continue
        seen.add(idx(nb.row, nb.col))
        stack.push(nb)
      }
    }
    if (found.length >= 4) out.push(found)
  }
  return out
}

function simulate(tiles, dir) {
  const first = slideOnce(tiles, dir)
  if (!first.moved) return { moved: false, groups: 0, tiles }
  let current = first.tiles
  let groups = 0
  for (let round = 0; round < 6; round += 1) {
    const gs = groupsOf(current)
    if (!gs.length) break
    const ids = new Set(gs.flat().map((t) => t.col + ':' + t.row + ':' + t.color))
    groups += gs.length
    current = current.filter((t) => !ids.has(t.col + ':' + t.row + ':' + t.color))
    const again = slideOnce(current, dir)
    if (again.moved) current = again.tiles
    else break
  }
  return { moved: true, groups, tiles: current }
}

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: 'new',
  args: ['--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 1500, height: 850 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
await page.goto('http://127.0.0.1:5273/', { waitUntil: 'networkidle2' })
await page.evaluate(() => {
  localStorage.setItem('oubujidao.save.v1', JSON.stringify({ phase: 'story', act: 'ch1', step: 0, version: 1, updatedAt: Date.now() }))
})
await page.reload({ waitUntil: 'networkidle2' })
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === '继续')
  if (b) b.click()
})
await page.waitForSelector('.dialogue', { timeout: 15000 })
await page.evaluate(() => window.__story.goMinigame('tiles'))
await new Promise((r) => setTimeout(r, 700))
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === '开始')
  if (b) b.click()
})
await page.waitForSelector('.tiles__board', { timeout: 15000 })
await new Promise((r) => setTimeout(r, 1200))

async function read() {
  return page.evaluate(() => {
    const hud = [...document.querySelectorAll('.tiles__hud > div')].map((d) => ({
      value: d.querySelector('b')?.textContent ?? '',
      label: d.querySelector('span')?.textContent ?? '',
    }))
    const grid = Array.from({ length: 16 }, () => '.')
    const tiles = []
    for (const el of document.querySelectorAll('.ctile')) {
      const m = (el.getAttribute('style') || '').match(/calc\((\d+)%/g) || []
      // 百分比是「格数 × 100%」（2 格 = 200%），除以 100 才是格子下标
      const col = Number((m[0] || '0').replace(/[^\d]/g, '')) / 100
      const row = Number((m[1] || '0').replace(/[^\d]/g, '')) / 100
      const face = el.querySelector('.ctile__face')?.className || ''
      const c = /c(\d)/.exec(face)
      const blocker = face.includes('c-block')
      const color = blocker ? 0 : Number(c ? c[1] : 0)
      grid[row * 4 + col] = blocker ? '#' : String(color)
      tiles.push({ row, col, color, blocker })
    }
    return {
      moves: Number(hud[0]?.value),
      score: Number(hud[1]?.value),
      level: Number(hud[2]?.value),
      tiles,
      grid,
    }
  })
}

const show = (g) => [0, 1, 2, 3].map((r) => g.slice(r * 4, r * 4 + 4).join(' ')).join(' / ')

let st = await read()
console.log('开局：步数', st.moves, '关卡', st.level, '方块', st.tiles.length)
console.log('牌面：', show(st.grid))

let lastLevel = st.level
let checkedRefund = false
for (let i = 0; i < 40 && st.moves > 0; i += 1) {
  const sims = DIRS.map((d) => ({ dir: d, ...simulate(st.tiles, d) })).filter((s) => s.moved)
  if (!sims.length) {
    console.log('四个方向都推不动')
    break
  }
  sims.sort((a, b) => b.groups - a.groups)
  const pick = sims[0]
  const before = st
  await page.keyboard.press(KEY[pick.dir])
  await new Promise((r) => setTimeout(r, 1400))
  st = await read()
  const left = st.tiles.filter((t) => !t.blocker).length
  const delta = st.moves - before.moves
  const levelChanged = st.level !== before.level
  const expectDelta = -1 + pick.groups
  let verdict = ''
  if (levelChanged) verdict = st.moves === START ? `✅ 换关补回 ${START}` : `✗ 换关后 ${st.moves}`
  else if (st.moves > 0) {
    verdict = delta === expectDelta ? `✅ 步数 -1+${pick.groups}` : `✗ 步数变化 ${delta}，期望 ${expectDelta}`
    if (pick.groups >= 2) checkedRefund = true
  }
  console.log(
    `按 ${pick.dir}：预测消 ${pick.groups} 组 | 步数 ${before.moves}→${st.moves} | 关卡 ${before.level}→${st.level} | 剩 ${left} 块 ${verdict}`,
  )
  if (levelChanged) {
    lastLevel = st.level
    await page.screenshot({ path: 'shots/tiles-level2.png' })
    break
  }
}
console.log('refund 规则核对：', checkedRefund ? '已覆盖 ≥2 组的情况' : '本次未遇到 ≥2 组的一步')

// 故意走“消不掉”的方向，把步数耗到 0，验证结束
for (let i = 0; i < 40 && st.moves > 0 && !(await page.$('.tiles__result')); i += 1) {
  const sims = DIRS.map((d) => ({ dir: d, ...simulate(st.tiles, d) })).filter((s) => s.moved)
  if (!sims.length) break
  sims.sort((a, b) => a.groups - b.groups)
  const pick = sims[0]
  const before = st
  await page.keyboard.press(KEY[pick.dir])
  await new Promise((r) => setTimeout(r, 1200))
  st = await read()
  console.log(`拖时间 按 ${pick.dir}：消 ${pick.groups} 组 | 步数 ${before.moves}→${st.moves} | 关卡 ${st.level}`)
  if (st.moves <= 0) break
}
await new Promise((r) => setTimeout(r, 600))
const over = await page.evaluate(() => ({
  result: Boolean(document.querySelector('.tiles__result')),
  text: document.querySelector('.tiles__result')?.textContent ?? null,
}))
console.log('结束面板：', JSON.stringify(over))

await page.screenshot({ path: 'shots/tiles-moves.png' })
await browser.close()
