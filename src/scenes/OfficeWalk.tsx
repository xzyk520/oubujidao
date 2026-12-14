import { useEffect, useReducer, useRef, useState } from 'react'
import { sfx } from '../sfx'
import { MiniResult } from './MiniResult'
import { GameIntro } from './GameIntro'

/* 3.2 办公室小游戏（Overcooked 式）
   底图 + 柜子 / 文件夹桌 / 老板 三层独立贴图；按 y 排序做前后遮挡。
   两类任务：
     同事任务：柜子取原件 → 打印 →（>1 份要复印）→ 文件夹桌装订 → 交给同事
     老板任务：柜子取原件 → 打印 → 交给老板 → 等 3s → 取回
                → OK：去 1 号工位发邮件 / 销毁：拿去碎纸机
   三处意外：打印机卡纸、碎纸机满载、任务超时来电。 */

const W = 1000
const H = 585
const SPEED = 240
const SHIFT = 1.6
const TIME = 180
const TASK_LIMIT = 45
const SPAWN_MAX = 12
const SPAWN_MIN = 6
const COPY_S = 2
const BOSS_S = 3
const MAIL_S = 2
const CLEAR_S = 1.5
const EMPTY_S = 1.5
const JAM_CHANCE = 0.2
const SHRED_CAP = 4
const COPY_MAX = 5
const BOSS_OK = 0.7
const PLAYER_H = 115
const PHONE_S = 6
const PHONE_PENALTY = 5

type Color = 'red' | 'blue'

/** 走动梯形：上沿过四个工位点，左沿过打印机/垃圾桶，右沿过复印机/碎纸机 */
const WALK = [
  { x: 185, y: 152 },
  { x: 725, y: 152 },
  { x: 911, y: 556 },
  { x: 51, y: 556 },
]

/** 家具阻挡：中间三件 + 老板桌 */
const BLOCKS = [
  { x0: 420, y0: 252, x1: 680, y1: 330 },
  { x0: 425, y0: 400, x1: 605, y1: 556 },
]

const PTS = {
  desk: { x: 360, y: 172, r: 45 },
  mates: [
    { x: 455, y: 149, r: 45 },
    { x: 565, y: 149, r: 45 },
    { x: 670, y: 152, r: 45 },
  ],
  printer: { x: 220, y: 181, r: 60 },
  copier: { x: 790, y: 292, r: 56 },
  shredder: { x: 855, y: 392, r: 52 },
  trash: { x: 130, y: 380, r: 50 },
  boss: { x: 510, y: 421, r: 55 },
}

/** 中间三件：竖向区域，上下两条走廊都能触发 */
const ZONES = {
  red: { x0: 410, y0: 198, x1: 490, y1: 362 },
  blue: { x0: 490, y0: 198, x1: 570, y1: 362 },
  table: { x0: 575, y0: 198, x1: 690, y1: 362 },
}

type Stage = 'work' | 'boss-wait' | 'boss-ok' | 'boss-bad' | 'done'
interface Task {
  id: number
  kind: 'mate' | 'boss'
  color: Color
  count: number
  /** 双色任务的第二种颜色 */
  color2?: Color
  count2?: number
  mate: number
  stage: Stage
  left: number
  total: number
  expired: boolean
  bossLeft: number
}

type Hand =
  | { kind: 'empty' }
  | { kind: 'files'; color: Color; count: number; printed: boolean }
  | { kind: 'folder'; red: number; blue: number }

const COLOR_NAME: Record<Color, string> = { red: '红', blue: '蓝' }

function scaleAt(y: number): number {
  const t = Math.min(1, Math.max(0, (y - WALK[0].y) / (WALK[3].y - WALK[0].y)))
  return 0.9 + t * 0.15
}

function inQuad(x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = WALK.length - 1; i < WALK.length; j = i++) {
    const a = WALK[i]
    const b = WALK[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

function canStand(x: number, y: number): boolean {
  if (!inQuad(x, y)) return false
  for (const b of BLOCKS) {
    if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return false
  }
  return true
}

function inZone(z: { x0: number; y0: number; x1: number; y1: number }, x: number, y: number) {
  return x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1
}

function dist(p: { x: number; y: number }, q: { x: number; y: number }) {
  return Math.hypot(p.x - q.x, p.y - q.y)
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function handText(h: Hand): string {
  if (h.kind === 'empty') return '手上：空'
  if (h.kind === 'files') return `手上：${COLOR_NAME[h.color]}色${h.printed ? '打印件' : '原件'} ×${h.count}`
  return `手上：文件夹（红 ${h.red} · 蓝 ${h.blue}）`
}

export function OfficeWalk({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [started, setStarted] = useState(false)
  const [over, setOver] = useState(false)
  const [tick, setTick] = useState(0)
  const [copyOpen, setCopyOpen] = useState(false)
  const [tip, setTip] = useState('')
  const [banner, setBanner] = useState('')
  const [stats, setStats] = useState({ done: 0, failed: 0, wrong: 0 })

  const startedRef = useRef(false)
  const overRef = useRef(false)
  const timeR = useRef(TIME)
  const pos = useRef({ x: 560, y: 372 })
  const keys = useRef<Record<string, boolean>>({})
  const faceLeft = useRef(false)
  const walkPhase = useRef(0)
  const walkBob = useRef(0)

  const hand = useRef<Hand>({ kind: 'empty' })
  const folderOnTable = useRef({ red: 0, blue: 0 })
  const tasks = useRef<Task[]>([])
  const taskId = useRef(1)
  const spawnIn = useRef(6)
  const printerJam = useRef(false)
  const shredUsed = useRef(0)
  const phoneOn = useRef(false)
  const phoneT = useRef(0)
  const busy = useRef<{ kind: 'clear' | 'empty' | 'mail' | 'copy' | null; left: number }>({ kind: null, left: 0 })
  const statsR = useRef({ done: 0, failed: 0, wrong: 0 })
  const bannerT = useRef(0)
  const statTick = useRef(-1)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bgRef = useRef<HTMLImageElement | null>(null)
  const spriteRef = useRef<HTMLImageElement | null>(null)
  const cabinetsRef = useRef<HTMLImageElement | null>(null)
  const tableRef = useRef<HTMLImageElement | null>(null)
  const bossRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    const load = (src: string, ref: { current: HTMLImageElement | null }) => {
      const img = new Image()
      img.src = src
      img.onload = () => {
        ref.current = img
      }
    }
    load('/assets/ch3/3.2-office-empty.webp', bgRef)
    load('/assets/ch3/xiaoji-chibi.webp', spriteRef)
    load('/assets/ch3/3.2-cabinets.webp', cabinetsRef)
    load('/assets/ch3/3.2-table.webp', tableRef)
    load('/assets/ch3/3.2-boss.webp', bossRef)
  }, [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  const say = (text: string) => setTip(text)

  const showBanner = (text: string) => {
    setBanner(text)
    bannerT.current = 2.4
  }

  const activeTasks = () => tasks.current.filter((t) => t.stage !== 'done')

  function spawnTask() {
    const active = activeTasks()
    if (active.length >= 3) return
    const bossExists = active.some((t) => t.kind === 'boss')
    const useBoss = !bossExists && Math.random() < 0.3
    const color: Color = Math.random() < 0.5 ? 'red' : 'blue'
    if (useBoss) {
      tasks.current.push({
        id: taskId.current++,
        kind: 'boss',
        color,
        count: 1,
        mate: 0,
        stage: 'work',
        left: TASK_LIMIT,
        total: TASK_LIMIT,
        expired: false,
        bossLeft: 0,
      })
      showBanner('老板要一份文件')
    } else {
      const mate = Math.floor(Math.random() * 3)
      const two = Math.random() < 0.35
      const limit = two ? TASK_LIMIT + 15 : TASK_LIMIT
      if (two) {
        const other: Color = color === 'red' ? 'blue' : 'red'
        const n1 = 1 + Math.floor(Math.random() * 2)
        const n2 = 1 + Math.floor(Math.random() * 2)
        tasks.current.push({
          id: taskId.current++,
          kind: 'mate',
          color,
          count: n1,
          color2: other,
          count2: n2,
          mate,
          stage: 'work',
          left: limit,
          total: limit,
          expired: false,
          bossLeft: 0,
        })
        showBanner(`同事${'ABC'[mate]}要 ${COLOR_NAME[color]}${n1} + ${COLOR_NAME[other]}${n2}`)
      } else {
        const count = 1 + Math.floor(Math.random() * 5)
        tasks.current.push({
          id: taskId.current++,
          kind: 'mate',
          color,
          count,
          mate,
          stage: 'work',
          left: limit,
          total: limit,
          expired: false,
          bossLeft: 0,
        })
        showBanner(`同事${'ABC'[mate]}要 ${COLOR_NAME[color]}${count} 份`)
      }
    }
    sfx.hit('chat')
  }

  function finishTask(t: Task) {
    t.stage = 'done'
    statsR.current.done += 1
    setStats({ ...statsR.current })
    sfx.hit('collect')
  }

  const folderCount = (h: Hand) => {
    if (h.kind === 'folder') return h.red + h.blue
    return h.kind === 'files' ? h.count : 0
  }

  function matches(t: Task): boolean {
    const h = hand.current
    if (h.kind !== 'folder') return false
    const want = { red: 0, blue: 0 }
    want[t.color] += t.count
    if (t.color2) want[t.color2] += t.count2 ?? 0
    return h.red === want.red && h.blue === want.blue
  }

  function deliverToMate(i: number) {
    const t = activeTasks().find((x) => x.kind === 'mate' && x.mate === i && x.stage === 'work')
    if (!t) {
      say('这位同事现在不需要东西')
      return
    }
    if (hand.current.kind !== 'folder') {
      say('需要文件夹：先去文件夹桌装订')
      return
    }
    if (!matches(t)) {
      statsR.current.wrong += 1
      setStats({ ...statsR.current })
      say('送错了！拿这袋去碎纸机销毁')
      sfx.hit('chat')
      return
    }
    hand.current = { kind: 'empty' }
    finishTask(t)
    say('交付成功')
    force()
  }

  function giveBoss() {
    const t = activeTasks().find((x) => x.kind === 'boss' && x.stage === 'work')
    if (!t) {
      say('老板现在没有要文件')
      return
    }
    if (hand.current.kind !== 'folder') {
      say('需要文件夹：先去文件夹桌装订')
      return
    }
    if (t.color === 'red' ? hand.current.red !== 1 || hand.current.blue !== 0 : hand.current.blue !== 1 || hand.current.red !== 0) {
      statsR.current.wrong += 1
      setStats({ ...statsR.current })
      say('老板要的不是这份，拿去碎纸机销毁')
      return
    }
    hand.current = { kind: 'empty' }
    t.stage = 'boss-wait'
    t.bossLeft = BOSS_S
    say('老板在修改，3 秒后回来取')
    sfx.hit('pickup')
    force()
  }

  function takeBackFromBoss(t: Task) {
    if (t.stage !== 'boss-wait') return
    t.bossLeft = BOSS_S
  }

  function collectBoss() {
    const t = activeTasks().find((x) => x.kind === 'boss')
    if (!t) return
    if (t.stage === 'boss-wait') {
      say('老板还在改，等一下')
      return
    }
    if (t.stage !== 'boss-ok' && t.stage !== 'boss-bad') {
      say('老板现在没有东西给你')
      return
    }
    if (t.stage === 'boss-ok') {
      hand.current = { kind: 'folder', red: t.color === 'red' ? 1 : 0, blue: t.color === 'blue' ? 1 : 0 }
      say('老板说 OK，去 1 号工位发邮件')
      showBanner('老板说 OK → 去 1 号工位发邮件')
    } else {
      hand.current = { kind: 'folder', red: t.color === 'red' ? 1 : 0, blue: t.color === 'blue' ? 1 : 0 }
      say('老板说不行，拿去碎纸机销毁')
      showBanner('老板说不行 → 拿去碎纸机销毁')
    }
    sfx.hit('collect')
    force()
  }

  function doPrint() {
    if (busy.current.kind) {
      say('手头正忙，等一下')
      return
    }
    if (printerJam.current) {
      busy.current = { kind: 'clear', left: CLEAR_S }
      say('在清理卡纸…')
      sfx.hit('pickup')
      return
    }
    const h = hand.current
    if (h.kind !== 'files' || h.printed) {
      say(h.kind === 'files' ? '这已经是打印件了' : '手上没有可打印的原件')
      return
    }
    if (Math.random() < JAM_CHANCE) {
      printerJam.current = true
      say('打印机卡纸了！再按空格清纸')
      sfx.hit('chat')
      force()
      return
    }
    hand.current = { kind: 'files', color: h.color, count: h.count, printed: true }
    sfx.hit('printer')
    say('打印好了：需要多份就去复印机，否则去文件夹桌装订')
    force()
  }

  function startCopy(n: number) {
    const h = hand.current
    if (h.kind !== 'files' || !h.printed) {
      say('需要先有打印件才能复印')
      setCopyOpen(false)
      return
    }
    if (busy.current.kind) {
      say('手头正忙')
      setCopyOpen(false)
      return
    }
    // 复印期间不能离开，结束后自动进手
    copyPending.current = { color: h.color, count: n }
    hand.current = { kind: 'empty' }
    busy.current = { kind: 'copy', left: COPY_S }
    setCopyOpen(false)
    sfx.hit('printer')
    say(`复印 ${n} 份中…（别走开）`)
    force()
  }

  const copyPending = useRef<{ color: Color; count: number } | null>(null)

  function takeFile(c: Color) {
    const h = hand.current
    if (h.kind === 'folder') {
      say('手上拿着文件夹，先放回桌上')
      return
    }
    if (h.kind === 'files') {
      say(h.printed ? '手上已经有打印件了，先去复印或装订' : '手上已经有原件了，先去打印机')
      return
    }
    hand.current = { kind: 'files', color: c, count: 1, printed: false }
    sfx.hit('pickup')
    say(`拿了 1 份${COLOR_NAME[c]}色原件，去打印机打印`)
    force()
  }

  function folderTable() {
    const h = hand.current
    const f = folderOnTable.current
    if (h.kind === 'empty') {
      if (f.red + f.blue === 0) {
        say('桌上文件夹是空的，先去放文件')
        return
      }
      hand.current = { kind: 'folder', red: f.red, blue: f.blue }
      folderOnTable.current = { red: 0, blue: 0 }
      say('拿走了文件夹')
    } else if (h.kind === 'folder') {
      folderOnTable.current = { red: f.red + h.red, blue: f.blue + h.blue }
      hand.current = { kind: 'empty' }
      say('文件夹放回桌上')
    } else {
      if (!h.printed) {
        say('这是原件，不能直接装订：先去打印机')
        return
      }
      folderOnTable.current = {
        red: f.red + (h.color === 'red' ? h.count : 0),
        blue: f.blue + (h.color === 'blue' ? h.count : 0),
      }
      hand.current = { kind: 'empty' }
      say('文件放进文件夹了')
    }
    sfx.hit('pickup')
    force()
  }

  function shred() {
    if (busy.current.kind) {
      say('手头正忙')
      return
    }
    if (shredUsed.current >= SHRED_CAP) {
      say('碎纸机满了，先去垃圾桶倒废纸')
      return
    }
    if (hand.current.kind === 'empty') {
      say('手上没有可销毁的东西')
      return
    }
    shredUsed.current += 1
    hand.current = { kind: 'empty' }
    sfx.hit('printer')
    say(shredUsed.current >= SHRED_CAP ? '碎纸机满了，去垃圾桶倒' : '销毁完成')
    // 老板任务的销毁分支：销毁即完成
    const t = activeTasks().find((x) => x.kind === 'boss' && x.stage === 'boss-bad')
    if (t) finishTask(t)
    force()
  }

  function emptyTrash() {
    if (busy.current.kind) return
    busy.current = { kind: 'empty', left: EMPTY_S }
    say('倒废纸中…')
  }

  function mail() {
    if (busy.current.kind) return
    const t = activeTasks().find((x) => x.kind === 'boss' && x.stage === 'boss-ok')
    if (!t) {
      say('现在没有要发的邮件')
      return
    }
    if (hand.current.kind !== 'folder') {
      say('先把老板改好的文件拿回来')
      return
    }
    busy.current = { kind: 'mail', left: MAIL_S }
    say('发邮件中…')
  }

  function answerPhone() {
    if (!phoneOn.current) return
    phoneOn.current = false
    phoneT.current = 0
    sfx.hit('chat')
    say('电话接了')
    force()
  }

  /** 找到最近的交互对象 */
  function act() {
    if (!startedRef.current || overRef.current) return
    const p = pos.current
    type Hit = { id: string; d: number; i?: number }
    const hits: Hit[] = []
    const add = (id: string, d: number, i?: number) => hits.push({ id, d, i })

    if (phoneOn.current) add('phone', dist(p, PTS.desk))
    add('desk', dist(p, PTS.desk))
    PTS.mates.forEach((m, i) => add('mate', dist(p, m), i))
    add('printer', dist(p, PTS.printer))
    add('copier', dist(p, PTS.copier))
    add('shredder', dist(p, PTS.shredder))
    add('trash', dist(p, PTS.trash))
    add('boss', dist(p, PTS.boss))
    add('red', inZone(ZONES.red, p.x, p.y) ? 0 : 9999)
    add('blue', inZone(ZONES.blue, p.x, p.y) ? 0 : 9999)
    add('table', inZone(ZONES.table, p.x, p.y) ? 0 : 9999)

    hits.sort((a, b) => a.d - b.d)
    const best = hits[0]
    if (!best) return
    const reach = best.id === 'red' || best.id === 'blue' || best.id === 'table' ? 0 : 1
    if (reach === 1) {
      const pt =
        best.id === 'phone' || best.id === 'desk'
          ? PTS.desk
          : best.id === 'mate'
            ? PTS.mates[best.i ?? 0]
            : best.id === 'printer'
              ? PTS.printer
              : best.id === 'copier'
                ? PTS.copier
                : best.id === 'shredder'
                  ? PTS.shredder
                  : best.id === 'trash'
                    ? PTS.trash
                    : PTS.boss
      if (best.d > pt.r) return
    }

    // 手上有文件夹时，先去交付 / 放回 / 销毁，别在别的站台乱按
    const needMail = activeTasks().some((x) => x.kind === 'boss' && x.stage === 'boss-ok')
    if (
      hand.current.kind === 'folder' &&
      !['mate', 'boss', 'table', 'shredder', 'phone'].includes(best.id) &&
      !(best.id === 'desk' && (phoneOn.current || needMail))
    ) {
      say('手中有文件夹，请先处理')
      return
    }

    switch (best.id) {
      case 'phone':
        answerPhone()
        break
      case 'desk':
        if (phoneOn.current) answerPhone()
        else mail()
        break
      case 'mate':
        deliverToMate(best.i ?? 0)
        break
      case 'printer':
        doPrint()
        break
      case 'copier':
        if (busy.current.kind === 'copy') say('正在复印，别走开…')
        else if (busy.current.kind) say('手头正忙')
        else if (hand.current.kind === 'files' && hand.current.printed) setCopyOpen(true)
        else say('需要先有一份打印件')
        break
      case 'shredder':
        shred()
        break
      case 'trash':
        if (shredUsed.current >= SHRED_CAP) emptyTrash()
        else say('垃圾桶：碎纸机没满')
        break
      case 'boss':
        if (hand.current.kind === 'folder' && activeTasks().some((t) => t.kind === 'boss' && t.stage === 'work')) giveBoss()
        else collectBoss()
        break
      case 'red':
        takeFile('red')
        break
      case 'blue':
        takeFile('blue')
        break
      case 'table':
        folderTable()
        break
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        e.preventDefault()
        act()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* 主循环 */
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (overRef.current) return
      if (!startedRef.current) {
        raf = requestAnimationFrame(loop)
        return
      }

      // 移动
      const k = keys.current
      let dx = 0
      let dy = 0
      if (k['a'] || k['arrowleft']) dx -= 1
      if (k['d'] || k['arrowright']) dx += 1
      if (k['w'] || k['arrowup']) dy -= 1
      if (k['s'] || k['arrowdown']) dy += 1
      if (busy.current.kind === 'copy' || busy.current.kind === 'mail') {
        dx = 0
        dy = 0
      }
      const speed = SPEED * (k['shift'] ? SHIFT : 1)
      if (dx || dy) {
        const len = Math.hypot(dx, dy)
        const p = pos.current
        const nx = p.x + (dx / len) * speed * dt
        const ny = p.y + (dy / len) * speed * dt
        // 如果当前位置本来就不合法（比如被挤进家具），先允许移动，保证能走出来
        const stuck = !canStand(p.x, p.y)
        if (stuck || canStand(nx, p.y)) p.x = nx
        if (stuck || canStand(p.x, ny)) p.y = ny
        if (dx) faceLeft.current = dx < 0
        walkPhase.current += dt * 11
        walkBob.current += (Math.sin(walkPhase.current) * 1.6 - walkBob.current) * Math.min(1, dt * 12)
      } else {
        walkBob.current += (0 - walkBob.current) * Math.min(1, dt * 12)
      }

      // 计时
      timeR.current -= dt
      if (timeR.current <= 0) {
        timeR.current = 0
        overRef.current = true
        setOver(true)
        return
      }

      // 任务限时 / 卡到期 / 电话
      for (const t of activeTasks()) {
        if (t.stage === 'done') continue
        t.left -= dt
        if (t.left <= 0 && !t.expired) {
          // 超时即判失败：从任务栏移除，并响一次电话
          t.stage = 'done'
          t.expired = true
          statsR.current.failed += 1
          setStats({ ...statsR.current })
          if (!phoneOn.current) {
            phoneOn.current = true
            phoneT.current = PHONE_S
            sfx.hit('phone', 1800)
            showBanner('任务超时，判失败！电话在响')
          }
        }
      }

      if (phoneOn.current) {
        phoneT.current -= dt
        if (phoneT.current <= 0) {
          phoneOn.current = false
          timeR.current = Math.max(0, timeR.current - PHONE_PENALTY)
          showBanner(`漏接电话，扣 ${PHONE_PENALTY} 秒`)
          sfx.hit('chat')
        }
      }

      // 打印机清纸 / 倒垃圾 / 发邮件
      if (busy.current.kind) {
        busy.current.left -= dt
        if (busy.current.left <= 0) {
          const kind = busy.current.kind
          busy.current = { kind: null, left: 0 }
          if (kind === 'clear') {
            printerJam.current = false
            say('卡纸清掉了，可以打印了')
            sfx.hit('pickup')
          } else if (kind === 'empty') {
            shredUsed.current = 0
            say('废纸倒掉了，碎纸机恢复')
            sfx.hit('pickup')
          } else if (kind === 'copy') {
            const cp = copyPending.current
            copyPending.current = null
            if (cp) {
              hand.current = { kind: 'files', color: cp.color, count: cp.count, printed: true }
              sfx.hit('collect')
              say(`复印好了，${cp.count} 份已拿在手上`)
              showBanner(`复印完成：${cp.count} 份已入手`)
            }
          } else if (kind === 'mail') {
            const t = activeTasks().find((x) => x.kind === 'boss' && x.stage === 'boss-ok')
            if (t) {
              hand.current = { kind: 'empty' }
              finishTask(t)
              say('邮件发出去了')
            }
          }
        }
      }

      // 老板修改
      for (const t of activeTasks()) {
        if (t.kind !== 'boss' || t.stage !== 'boss-wait') continue
        t.bossLeft -= dt
        if (t.bossLeft <= 0) {
          const ok = Math.random() < BOSS_OK
          t.stage = ok ? 'boss-ok' : 'boss-bad'
          showBanner(ok ? '老板改好了：去取回并发邮件' : '老板改好了：去取回并销毁')
          sfx.hit('bell')
        }
      }

      // 任务生成
      spawnIn.current -= dt
      if (spawnIn.current <= 0) {
        spawnTask()
        const done = statsR.current.done
        spawnIn.current = Math.max(SPAWN_MIN, SPAWN_MAX - done * 0.6)
      }

      // 横幅
      if (bannerT.current > 0) {
        bannerT.current -= dt
        if (bannerT.current <= 0) setBanner('')
      }

      const sec = Math.ceil(timeR.current)
      if (sec !== statTick.current) {
        statTick.current = sec
        setTick(sec)
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* 绘制 */
  useEffect(() => {
    let raf = 0
    const draw = () => {
      const cv = canvasRef.current
      const ctx = cv?.getContext('2d')
      if (!cv || !ctx) {
        raf = requestAnimationFrame(draw)
        return
      }
      const t = performance.now()
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#0f1418'
      ctx.fillRect(0, 0, W, H)

      const bg = bgRef.current
      if (bg) ctx.drawImage(bg, 0, 0, W, H)

      const p = pos.current

      // 贴图 + 小人按 baseY 排序，做前后遮挡
      type Layer = { baseY: number; draw: () => void }
      const layers: Layer[] = []

      const addSprite = (img: HTMLImageElement | null, box: number[], baseY: number) => {
        if (!img) return
        const [x0, y0, x1, y1] = box
        const bw = x1 - x0
        const bh = y1 - y0
        const s = Math.min(bw / img.width, bh / img.height)
        const w = img.width * s
        const h = img.height * s
        const dx = (x0 + x1) / 2 - w / 2
        const dy = y1 - h
        layers.push({ baseY, draw: () => ctx.drawImage(img, dx, dy, w, h) })
      }

      addSprite(cabinetsRef.current, [415, 205, 565, 328], 328)
      addSprite(tableRef.current, [580, 246, 685, 333], 333)
      addSprite(bossRef.current, [400, 392, 620, 538], 538)

      const sp = spriteRef.current
      const s = scaleAt(p.y)
      const ph = PLAYER_H * s
      const pw = sp ? (sp.width / sp.height) * ph : 60
      layers.push({
        baseY: p.y,
        draw: () => {
          ctx.save()
          ctx.globalAlpha = 0.25
          ctx.fillStyle = '#000'
          ctx.beginPath()
          ctx.ellipse(p.x, p.y, pw * 0.3, pw * 0.12, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
          if (!sp) return
          ctx.save()
          if (faceLeft.current) {
            ctx.translate(p.x, 0)
            ctx.scale(-1, 1)
            ctx.translate(-p.x, 0)
          }
          ctx.drawImage(sp, p.x - pw / 2, p.y - ph + walkBob.current * s, pw, ph)
          ctx.restore()
        },
      })

      layers.sort((a, b) => a.baseY - b.baseY)
      layers.forEach((l) => l.draw())

      // 头顶状态：手上的东西（颜色点 + 张数）
      {
        const h = hand.current
        if (h.kind !== 'empty') {
          const top = p.y - PLAYER_H * scaleAt(p.y) - 16
          const isFolder = h.kind === 'folder'
          const dots = isFolder ? (['red', 'blue'] as Color[]).filter((c) => (c === 'red' ? h.red : h.blue) > 0) : [h.color]
          const n = isFolder ? h.red + h.blue : h.count
          const label = `${n}`
          ctx.save()
          ctx.font = 'bold 11px system-ui, sans-serif'
          const tw = ctx.measureText(label).width
          const icon = isFolder ? 20 : 0
          const w = icon + dots.length * 14 + tw + 16
          ctx.fillStyle = 'rgba(10,14,20,.78)'
          roundRect(ctx, p.x - w / 2, top - 18, w, 18, 9)
          ctx.fill()
          let cx = p.x - w / 2 + 9
          if (isFolder) {
            // 文件夹小图标
            ctx.fillStyle = '#ffd9a0'
            roundRect(ctx, cx - 2, top - 13, 15, 9, 2)
            ctx.fill()
            ctx.fillStyle = '#c8902f'
            roundRect(ctx, cx - 2, top - 15, 7, 4, 1.5)
            ctx.fill()
            cx += 18
          }
          for (const c of dots) {
            ctx.fillStyle = c === 'red' ? '#e8543f' : '#3f7fe8'
            ctx.beginPath()
            ctx.arc(cx, top - 9, 4.5, 0, Math.PI * 2)
            ctx.fill()
            cx += 14
          }
          ctx.fillStyle = '#f6efe2'
          ctx.textAlign = 'left'
          ctx.fillText(label, cx - 4, top - 5)
          ctx.restore()
        }
      }

      // 站名标注（常显）
      {
        const labelAt = (x: number, y: number, text: string) => {
          ctx.save()
          ctx.font = '10px system-ui, sans-serif'
          const tw = ctx.measureText(text).width
          ctx.fillStyle = 'rgba(10,14,20,.6)'
          roundRect(ctx, x - tw / 2 - 7, y - 9, tw + 14, 18, 9)
          ctx.fill()
          ctx.fillStyle = 'rgba(238,242,247,.92)'
          ctx.textAlign = 'center'
          ctx.fillText(text, x, y + 4)
          ctx.restore()
        }
        labelAt(360, 128, '工位')
        labelAt(455, 104, 'A')
        labelAt(565, 104, 'B')
        labelAt(670, 107, 'C')
        labelAt(185, 44, '打印机')
        labelAt(855, 178, '复印机')
        labelAt(886, 420, '碎纸机')
        labelAt(134, 300, '垃圾桶')
        labelAt(452, 196, '红柜')
        labelAt(532, 196, '蓝柜')
        labelAt(632, 206, '文件夹桌')
        labelAt(510, 378, '老板')
      }

      // 老板头顶气泡：修改中 / 改好了
      {
        const bt = activeTasks().find((x) => x.kind === 'boss')
        let text = ''
        let tone = '#ffd48a'
        if (bt && bt.stage === 'boss-wait') {
          text = `修改中 ${Math.max(0, bt.bossLeft).toFixed(1)}s`
          tone = '#ffd48a'
        } else if (bt && bt.stage === 'boss-ok') {
          text = '改好了 → 去工位发邮件'
          tone = '#8fe0a8'
        } else if (bt && bt.stage === 'boss-bad') {
          text = '不行 → 拿去碎纸机'
          tone = '#ff9a8a'
        }
        if (text) {
          const bob = Math.sin(t / 260) * 2
          const bx = 510
          const by = 352 + bob
          ctx.save()
          ctx.font = 'bold 12px system-ui, sans-serif'
          const tw = ctx.measureText(text).width + 26
          ctx.shadowColor = 'rgba(0,0,0,.45)'
          ctx.shadowBlur = 8
          ctx.fillStyle = 'rgba(16,20,26,.94)'
          roundRect(ctx, bx - tw / 2, by - 20, tw, 30, 15)
          ctx.fill()
          ctx.shadowBlur = 0
          ctx.strokeStyle = tone
          ctx.lineWidth = 2
          ctx.stroke()
          // 小尾巴
          ctx.beginPath()
          ctx.moveTo(bx - 7, by + 10)
          ctx.lineTo(bx, by + 22)
          ctx.lineTo(bx + 7, by + 10)
          ctx.closePath()
          ctx.fillStyle = 'rgba(16,20,26,.94)'
          ctx.fill()
          ctx.strokeStyle = tone
          ctx.lineWidth = 2
          ctx.stroke()
          ctx.fillStyle = tone
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(text, bx, by - 4)
          ctx.restore()
        }
      }

      // 文件夹桌：桌上文件夹里有什么（红/蓝点 + 张数）
      {
        const f = folderOnTable.current
        if (f.red + f.blue > 0) {
          const items: { c: Color; n: number }[] = []
          if (f.red > 0) items.push({ c: 'red', n: f.red })
          if (f.blue > 0) items.push({ c: 'blue', n: f.blue })
          ctx.save()
          ctx.font = 'bold 11px system-ui, sans-serif'
          let w = 18
          for (const it of items) w += 14 + ctx.measureText(String(it.n)).width + 4
          const x0 = 632 - w / 2
          const y0 = 228
          ctx.fillStyle = 'rgba(10,14,20,.8)'
          roundRect(ctx, x0, y0, w, 20, 10)
          ctx.fill()
          let cx = x0 + 10
          for (const it of items) {
            ctx.fillStyle = it.c === 'red' ? '#e8543f' : '#3f7fe8'
            ctx.beginPath()
            ctx.arc(cx, y0 + 10, 4.5, 0, Math.PI * 2)
            ctx.fill()
            cx += 14
            ctx.fillStyle = '#f6efe2'
            ctx.textAlign = 'left'
            ctx.fillText(String(it.n), cx - 4, y0 + 14)
            cx += ctx.measureText(String(it.n)).width + 4
          }
          ctx.restore()
        }
      }

      // 电话铃
      if (phoneOn.current) {
        const pulse = (Math.sin(t / 150) + 1) / 2
        ctx.save()
        ctx.globalAlpha = 0.35 + pulse * 0.4
        ctx.strokeStyle = '#ffcf7a'
        ctx.lineWidth = 2.5
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath()
          ctx.arc(PTS.desk.x, PTS.desk.y - 40, 12 + i * 9 + pulse * 4, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      }

      // 碎纸机容量
      ctx.save()
      ctx.font = 'bold 10px system-ui, sans-serif'
      ctx.fillStyle = shredUsed.current >= SHRED_CAP ? '#ff9a8a' : 'rgba(230,240,245,.75)'
      ctx.textAlign = 'center'
      ctx.fillText(
        shredUsed.current >= SHRED_CAP ? '已满' : `${shredUsed.current}/${SHRED_CAP}`,
        PTS.shredder.x,
        PTS.shredder.y - 58,
      )
      ctx.restore()

      // 任务目标提示
      const marked = new Set<string>()
      for (const task of activeTasks()) {
        if (task.stage !== 'work') continue
        const key = task.kind === 'boss' ? 'boss' : `m${task.mate}`
        if (marked.has(key)) continue
        marked.add(key)
        const target =
          task.kind === 'boss' ? PTS.boss : PTS.mates[task.mate]
        const cx = target.x
        const cy = task.kind === 'boss' ? target.y - 96 : target.y - 52
        const bob = Math.sin(t / 300) * 3
        const cols = task.color2 ? [task.color, task.color2] : [task.color]
        ctx.save()
        ctx.globalAlpha = 0.9
        cols.forEach((c, i) => {
          const dx = (i - (cols.length - 1) / 2) * 17
          ctx.fillStyle = c === 'red' ? '#e8543f' : '#3f7fe8'
          ctx.beginPath()
          ctx.arc(cx + dx, cy + bob, 7, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = 'rgba(255,255,255,.85)'
          ctx.lineWidth = 2
          ctx.stroke()
        })
        ctx.restore()
      }

      // 交互提示
      const hintAt = (x: number, y: number, text: string) => {
        ctx.save()
        ctx.font = 'bold 13px system-ui, sans-serif'
        const w = ctx.measureText(text).width + 26
        const h = 26
        ctx.shadowColor = 'rgba(0,0,0,.55)'
        ctx.shadowBlur = 10
        ctx.fillStyle = 'rgba(255,214,120,.96)'
        roundRect(ctx, x - w / 2, y - h, w, h, h / 2)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.strokeStyle = 'rgba(120,86,20,.55)'
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.fillStyle = '#211705'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, x, y - h / 2 + 1)
        ctx.restore()
      }
      const near = (pt: { x: number; y: number; r: number }) => dist(p, pt) < pt.r
      const headTip = (text: string) => hintAt(p.x, p.y - PLAYER_H * scaleAt(p.y) - 30, text)
      if (inZone(ZONES.red, p.x, p.y)) headTip('空格 取红色文件')
      if (inZone(ZONES.blue, p.x, p.y)) headTip('空格 取蓝色文件')
      if (inZone(ZONES.table, p.x, p.y)) {
        const h = hand.current
        headTip(h.kind === 'folder' ? '空格 放回文件夹' : h.kind === 'empty' ? '空格 取文件夹' : '空格 放入文件夹')
      }
      if (near(PTS.printer)) hintAt(PTS.printer.x, PTS.printer.y - 74, printerJam.current ? '空格 清纸' : '空格 打印')
      if (near(PTS.copier))
        hintAt(PTS.copier.x, PTS.copier.y - 70, busy.current.kind === 'copy' ? '复印中…' : '空格 复印')
      if (near(PTS.shredder)) hintAt(PTS.shredder.x, PTS.shredder.y - 74, '空格 销毁')
      if (near(PTS.trash)) hintAt(PTS.trash.x, PTS.trash.y - 66, '空格 倒废纸')
      if (near(PTS.desk)) hintAt(PTS.desk.x, PTS.desk.y - 62, phoneOn.current ? '空格 接电话' : '空格 发邮件')
      PTS.mates.forEach((m) => {
        if (!near(m)) return
        hintAt(m.x, m.y - 58, hand.current.kind === 'files' ? '需要先装进文件夹' : '空格 交付')
      })
      if (dist(p, PTS.boss) < PTS.boss.r)
        hintAt(
          PTS.boss.x,
          PTS.boss.y - 108,
          hand.current.kind === 'files' ? '需要先装进文件夹' : '空格 交/取',
        )

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = tasks.current.filter((t) => t.stage !== 'done').slice(0, 2)
  const queueCount = Math.max(0, tasks.current.filter((t) => t.stage !== 'done').length - 2)

  return (
    <div className={`ow${started ? '' : ' minigame-awaiting-start'}`} onClick={(e) => e.stopPropagation()} style={{ background: '#0b1014' }}>
      <div
        className="ow__hud" data-paper-hud="pill"
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 6,
          padding: '6px 14px',
          borderRadius: 999,
          background: 'rgba(10,14,20,.72)',
          border: '1px solid rgba(159,230,205,.18)',
        }}
      >
        <span className={tick <= 20 ? 'is-urgent' : ''}>还剩 {tick} 秒</span>
        <span>完成 {stats.done}</span>
        <span>失败 {stats.failed}</span>
        <span className="ow__miss">送错 {stats.wrong}</span>
        <span style={{ color: 'var(--game-paper-olive)' }}>
          碎纸机 {shredUsed.current}/{SHRED_CAP}
        </span>
      </div>

      <div
        className="ow__room"
        style={{
          width: `min(100vw, calc(100vh * ${W} / ${H}))`,
          height: `min(100vh, calc(100vw * ${H} / ${W}))`,
          maxHeight: 'none',
          borderRadius: 0,
        }}
      >
        <canvas ref={canvasRef} width={W} height={H} className="ow__canvas" />

        {/* 任务面板：左下角 */}
        <div data-paper-hud=""
          style={{
            position: 'absolute',
            left: '2%',
            bottom: '4%',
            width: '26%',
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(10,14,20,.82)',
            border: '1px solid rgba(255,225,170,.28)',
            fontFamily: 'var(--sans)',
            color: '#f2ede2',
            fontSize: 12,
            lineHeight: 1.5,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: 10, letterSpacing: '.18em', color: 'var(--game-paper-muted)' }}>任务</div>
          {shown.length === 0 && <div style={{ color: 'var(--game-paper-muted)' }}>暂无</div>}
          {shown.map((t) => (
            <div key={t.id} style={{ marginTop: 6, opacity: t.expired ? 0.45 : 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <i
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    background: t.color === 'red' ? '#e8543f' : '#3f7fe8',
                    display: 'inline-block',
                  }}
                />
                {t.color2 && (
                  <i
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      background: t.color2 === 'red' ? '#e8543f' : '#3f7fe8',
                      display: 'inline-block',
                      marginLeft: -2,
                    }}
                  />
                )}
                <span>
                  {t.kind === 'boss' ? '老板' : `同事${'ABC'[t.mate]}`} · {t.color === 'red' ? '红' : '蓝'}
                  {t.count}
                  {t.color2 ? ` + ${t.color2 === 'red' ? '红' : '蓝'}${t.count2}` : ''} 份
                </span>
              </div>
              <div style={{ fontSize: 10, color: 'var(--game-paper-muted)' }}>
                {t.stage === 'work' ? '备件并装订后交付' : t.stage === 'boss-wait' ? '等老板修改' : '去取回'}
              </div>
              <div style={{ height: 3, marginTop: 4, background: 'rgba(255,255,255,.12)', borderRadius: 2 }}>
                <i
                  style={{
                    display: 'block',
                    height: 3,
                    borderRadius: 2,
                    width: `${Math.max(0, Math.min(100, (t.left / t.total) * 100))}%`,
                    background: t.expired ? '#f0908a' : 'linear-gradient(90deg,#7fdcc0,#ffe2a0)',
                  }}
                />
              </div>
            </div>
          ))}
          {queueCount > 0 && (
            <div style={{ marginTop: 6, fontSize: 10, color: 'var(--game-paper-muted)' }}>还有 {queueCount} 条</div>
          )}
        </div>

        {/* 横幅 */}
        {banner && (
          <div data-paper-hud="pill"
            style={{
              position: 'absolute',
              left: '50%',
              top: '6%',
              transform: 'translateX(-50%)',
              padding: '8px 18px',
              borderRadius: 999,
              background: 'rgba(10,14,20,.85)',
              border: '1px solid rgba(255,225,170,.4)',
              color: '#ffe1ad',
              fontSize: 13,
              whiteSpace: 'nowrap',
            }}
          >
            {banner}
          </div>
        )}

        {/* 复印数量选择 */}
        {copyOpen && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              background: 'rgba(6,9,13,.62)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 14,
                background: 'rgba(24,24,30,.97)',
                border: '1px solid rgba(255,214,150,.3)',
                textAlign: 'center',
                color: '#f6efe2',
              }}
            >
              <div style={{ fontSize: 13, marginBottom: 12 }}>要复印几份？（总份数）</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {Array.from({ length: COPY_MAX }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="btn"
                    style={{ minWidth: 44 }}
                    onClick={() => startCopy(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn"
                style={{ marginTop: 12, width: '100%' }}
                onClick={() => setCopyOpen(false)}
              >
                取消
              </button>
            </div>
          </div>
        )}

        {!started && (
          <GameIntro game="office"
            onStart={() => {
              startedRef.current = true
              setStarted(true)
              spawnIn.current = 3
              sfx.hit('collect')
            }}
          />
        )}
      </div>

      <div
        className="ow__hint-pill" data-paper-hud="pill"
        style={{
          position: 'absolute',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 6,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          maxWidth: 'min(760px, 88vw)',
          padding: '9px 20px',
          borderRadius: 999,
          background: 'linear-gradient(180deg, rgba(18,24,32,.94), rgba(10,14,20,.94))',
          border: '1px solid rgba(255,225,170,.45)',
          boxShadow: '0 6px 22px rgba(0,0,0,.5), inset 0 0 18px rgba(255,214,138,.10)',
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: '.03em',
          lineHeight: 1.4,
          color: '#ffe7b8',
          textShadow: '0 1px 2px rgba(0,0,0,.6)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          pointerEvents: 'none',
        }}
      >
        <span style={{ color: 'var(--game-paper-muted)', fontSize: 13 }}>▸</span>
        {tip || 'WASD / 方向键 走动 · Shift 加速 · 空格 互动'}
      </div>

      {over && (
        <MiniResult game="office"
          stats={[`完成 ${stats.done} 件`, `失败 ${stats.failed} 件`, `送错 ${stats.wrong} 件`]}
          onReplay={onRestart} onContinue={onDone}
        />
      )}
    </div>
  )
}
