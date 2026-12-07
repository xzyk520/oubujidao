import { useEffect, useReducer, useRef, useState } from 'react'
import { sfx } from '../sfx'

/* 3.2 办公室小游戏
   玩法与之前一致：问同事要什么 → 取纸 → 打印 → 送文件；期间还要接电话。
   画面改为 canvas 绘制的办公室：工位、显示器、打印机、饮水机、绿植、落地窗，
   角色用带光影的圆润小人，不再是 emoji。 */

const W = 1000
const H = 560
const SPEED = 210
const TIME = 95
const PHONE_LIMIT = 6

const DESK = { x: 190, y: 400 }
const PAPER = { x: 872, y: 430 }
const PRINT = { x: 690, y: 336 }
const MATES = [
  { x: 236, y: 258 },
  { x: 520, y: 240 },
  { x: 806, y: 258 },
]

type MateState = 'idle' | 'ordered' | 'done'
interface Mate {
  state: MateState
  need: number
  got: number
}

/* ---------------- 绘图小工具 ---------------- */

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

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.3) {
  ctx.save()
  ctx.globalAlpha = a
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** 一个带光影的小人（办公室同事 / 小吉） */
function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shirt: string,
  shirtDark: string,
  hair: string,
  glow?: string,
  label?: string,
  scale = 1,
  bob = 0,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  shadow(ctx, x, y + 2, 17, 6, 0.32)

  // 身体
  const bodyTop = y - 44 + bob
  const g = ctx.createLinearGradient(x - 14, bodyTop, x + 14, y)
  g.addColorStop(0, shirt)
  g.addColorStop(1, shirtDark)
  ctx.fillStyle = g
  roundRect(ctx, x - 13, bodyTop, 26, 34, 11)
  ctx.fill()

  // 衣领亮边
  ctx.strokeStyle = 'rgba(255,255,255,.22)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x - 8, bodyTop + 4)
  ctx.quadraticCurveTo(x, bodyTop + 12, x + 8, bodyTop + 4)
  ctx.stroke()

  // 手臂
  ctx.fillStyle = shirtDark
  roundRect(ctx, x - 18, bodyTop + 8, 7, 20, 3.5)
  ctx.fill()
  roundRect(ctx, x + 11, bodyTop + 8, 7, 20, 3.5)
  ctx.fill()

  // 头
  const headY = bodyTop - 12
  const hg = ctx.createRadialGradient(x - 4, headY - 4, 2, x, headY, 13)
  hg.addColorStop(0, '#f3d6bb')
  hg.addColorStop(1, '#d8ab8b')
  ctx.fillStyle = hg
  ctx.beginPath()
  ctx.arc(x, headY, 11.5, 0, Math.PI * 2)
  ctx.fill()

  // 头发
  ctx.fillStyle = hair
  ctx.beginPath()
  ctx.arc(x, headY - 1.5, 10.8, Math.PI * 1.08, Math.PI * 2.02)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(x - 8, headY - 2, 4.5, 6, -0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(x + 8, headY - 2, 4.5, 6, 0.3, 0, Math.PI * 2)
  ctx.fill()

  if (glow) {
    ctx.save()
    ctx.globalAlpha = 0.5
    ctx.strokeStyle = glow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(x, y + 2, 22, 9, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.font = '11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(label, x, bodyTop - 30)
  }
  ctx.restore()
}

/** 一张工位：桌面 + 显示器 + 键盘 + 杯子 */
function drawDesk(ctx: CanvasRenderingContext2D, x: number, y: number, screenGlow = '#7fb6cc') {
  // 桌面（轻微的透视）
  const g = ctx.createLinearGradient(x - 70, y - 26, x + 70, y + 18)
  g.addColorStop(0, '#c8b49a')
  g.addColorStop(1, '#a58f76')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x - 74, y - 14)
  ctx.lineTo(x + 66, y - 22)
  ctx.lineTo(x + 78, y + 10)
  ctx.lineTo(x - 62, y + 18)
  ctx.closePath()
  ctx.fill()

  // 桌腿
  ctx.fillStyle = '#6d5b49'
  ctx.fillRect(x - 56, y + 16, 7, 26)
  ctx.fillRect(x + 52, y + 10, 7, 30)

  shadow(ctx, x + 4, y + 44, 60, 9, 0.22)

  // 显示器
  const mx = x - 6
  const my = y - 58
  ctx.fillStyle = '#2b2f36'
  roundRect(ctx, mx - 34, my - 6, 68, 40, 4)
  ctx.fill()
  const sg = ctx.createLinearGradient(mx, my, mx, my + 28)
  sg.addColorStop(0, screenGlow)
  sg.addColorStop(1, '#2c4a58')
  ctx.fillStyle = sg
  roundRect(ctx, mx - 30, my - 2, 60, 32, 2)
  ctx.fill()
  // 屏幕上的“图表”
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.fillRect(mx - 24, my + 12, 44, 2)
  ctx.fillRect(mx - 24, my + 18, 30, 2)
  ctx.fillRect(mx - 6, my + 4, 18, 2)
  ctx.fillStyle = '#20242a'
  ctx.fillRect(mx - 6, my + 34, 12, 6)
  ctx.fillRect(mx - 16, my + 40, 32, 3)

  // 键盘
  ctx.fillStyle = '#3a3f47'
  roundRect(ctx, mx - 26, y - 20, 50, 9, 2)
  ctx.fill()

  // 马克杯
  ctx.fillStyle = '#e8e0d2'
  roundRect(ctx, x + 26, y - 34, 11, 12, 2)
  ctx.fill()
  ctx.strokeStyle = '#cfc6b6'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(x + 38, y - 28, 3.6, -Math.PI / 2, Math.PI / 2)
  ctx.stroke()
}

function drawPrinter(ctx: CanvasRenderingContext2D, x: number, y: number, pending: number, t: number) {
  shadow(ctx, x, y + 34, 44, 10, 0.3)

  // 机身
  const g = ctx.createLinearGradient(x - 40, y - 30, x + 40, y + 30)
  g.addColorStop(0, '#e8e6e2')
  g.addColorStop(1, '#b9b6b1')
  ctx.fillStyle = g
  roundRect(ctx, x - 42, y - 26, 84, 56, 8)
  ctx.fill()

  // 顶部出纸槽
  ctx.fillStyle = '#7d7a76'
  roundRect(ctx, x - 30, y - 20, 60, 7, 3)
  ctx.fill()

  // 屏幕
  ctx.fillStyle = '#243642'
  roundRect(ctx, x - 34, y + 2, 26, 14, 3)
  ctx.fill()
  ctx.fillStyle = 'rgba(140,220,190,.85)'
  ctx.fillRect(x - 30, y + 6, 18, 2)
  ctx.fillRect(x - 30, y + 11, 11, 2)

  // 指示灯（闪烁）
  const blink = pending > 0 ? (Math.sin(t / 180) > 0 ? 1 : 0.25) : 0.35
  ctx.save()
  ctx.globalAlpha = blink
  ctx.fillStyle = pending > 0 ? '#8fe0a8' : '#d8b06a'
  ctx.beginPath()
  ctx.arc(x + 26, y + 8, 3.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 出纸口
  ctx.fillStyle = '#4c4945'
  roundRect(ctx, x - 26, y + 20, 52, 6, 2)
  ctx.fill()

  // 待取的纸
  if (pending > 0) {
    ctx.fillStyle = '#f5f1e6'
    for (let i = 0; i < Math.min(pending, 3); i += 1) {
      roundRect(ctx, x - 16 + i * 2, y + 24 - i * 3, 32, 10, 1.5)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(120,110,95,.5)'
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

function drawPaperShelf(ctx: CanvasRenderingContext2D, x: number, y: number) {
  shadow(ctx, x, y + 30, 40, 9, 0.28)
  // 矮柜
  const g = ctx.createLinearGradient(x - 38, y - 26, x + 38, y + 30)
  g.addColorStop(0, '#cfc4b2')
  g.addColorStop(1, '#a99c86')
  ctx.fillStyle = g
  roundRect(ctx, x - 38, y - 20, 76, 50, 5)
  ctx.fill()
  // 柜门线
  ctx.strokeStyle = 'rgba(90,78,62,.5)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y - 16)
  ctx.lineTo(x, y + 26)
  ctx.stroke()
  // 上面摞着的纸
  ctx.fillStyle = '#f6f2e8'
  for (let i = 0; i < 4; i += 1) {
    roundRect(ctx, x - 22 + i, y - 34 - i * 2.5, 44, 8, 1.4)
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(150,140,120,.6)'
  ctx.stroke()
}

function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1) {
  shadow(ctx, x, y + 2, 16 * s, 5 * s, 0.25)
  ctx.fillStyle = '#b5714f'
  roundRect(ctx, x - 11 * s, y - 16 * s, 22 * s, 18 * s, 3)
  ctx.fill()
  const leaves = [
    [-9, -30, 7, 14, -0.5],
    [0, -36, 8, 17, 0],
    [9, -30, 7, 14, 0.5],
    [-5, -24, 6, 12, -0.2],
    [6, -25, 6, 12, 0.25],
  ]
  for (const [lx, ly, rx, ry, rot] of leaves) {
    const g = ctx.createLinearGradient(x, y - 40 * s, x, y)
    g.addColorStop(0, '#7fae6b')
    g.addColorStop(1, '#4d7a45')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(x + lx * s, y + ly * s, rx * s, ry * s, rot, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const sky = ctx.createLinearGradient(x, y, x, y + h)
  sky.addColorStop(0, '#6d86a8')
  sky.addColorStop(0.55, '#c9a68c')
  sky.addColorStop(1, '#e8c9a4')
  ctx.fillStyle = sky
  ctx.fillRect(x, y, w, h)

  // 远景楼群
  ctx.fillStyle = 'rgba(70,80,100,.45)'
  const blocks = [
    [0.02, 0.45, 0.16, 0.55],
    [0.2, 0.3, 0.12, 0.7],
    [0.34, 0.52, 0.14, 0.48],
    [0.5, 0.36, 0.1, 0.64],
    [0.62, 0.55, 0.16, 0.45],
    [0.8, 0.42, 0.16, 0.58],
  ]
  for (const [bx, by, bw, bh] of blocks) {
    ctx.fillRect(x + bx * w, y + by * h, bw * w, bh * h)
  }

  // 窗格
  ctx.strokeStyle = 'rgba(240,240,245,.75)'
  ctx.lineWidth = 3
  ctx.strokeRect(x, y, w, h)
  ctx.lineWidth = 2
  const cols = 4
  for (let i = 1; i < cols; i += 1) {
    ctx.beginPath()
    ctx.moveTo(x + (w / cols) * i, y)
    ctx.lineTo(x + (w / cols) * i, y + h)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(x, y + h * 0.55)
  ctx.lineTo(x + w, y + h * 0.55)
  ctx.stroke()

  // 玻璃反光
  ctx.save()
  ctx.globalAlpha = 0.12
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x + w * 0.45, y)
  ctx.lineTo(x + w * 0.62, y)
  ctx.lineTo(x + w * 0.17, y + h)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/* ---------------- 组件 ---------------- */

export function OfficeWalk({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [time, setTime] = useState(TIME)
  const [phone, setPhone] = useState(false)
  const [phoneLeft, setPhoneLeft] = useState(PHONE_LIMIT)
  const [misses, setMisses] = useState(0)
  const [paper, setPaper] = useState(0)
  const [printed, setPrinted] = useState(0)
  const [over, setOver] = useState(false)
  const [started, setStarted] = useState(false)
  const [tip, setTip] = useState('')

  const pos = useRef({ x: 500, y: 400 })
  const keys = useRef<Record<string, boolean>>({})
  const matesR = useRef<Mate[]>(MATES.map(() => ({ state: 'idle', need: 2, got: 0 })))
  const paperR = useRef(0)
  const printedR = useRef(0)
  const phoneR = useRef(false)
  const phoneT = useRef(0)
  const missR = useRef(0)
  const timeR = useRef(TIME)
  const ringR = useRef(9)
  const fired = useRef(false)
  const startedRef = useRef(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const walkPhase = useRef(0)
  const walkBob = useRef(0)
  const moving = useRef(false)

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const near = (p: { x: number; y: number }, q: { x: number; y: number }) =>
    Math.hypot(p.x - q.x, p.y - q.y) < 92

  const act = () => {
    if (fired.current || !startedRef.current) return
    const p = pos.current

    if (phoneR.current && near(p, DESK)) {
      phoneR.current = false
      setPhone(false)
      sfx.hit('chat')
      setTip('电话接了')
      force()
      return
    }
    if (near(p, PAPER)) {
      // 一次只拿一张：手里还有就别再拿
      if (paperR.current > 0) {
        setTip('手上已经有一张纸了，先去打印')
        sfx.hit('pickup')
        force()
        return
      }
      paperR.current = 1
      setPaper(paperR.current)
        sfx.hit('pickup')
      setTip('拿了一张纸')
      force()
      return
    }
    if (near(p, PRINT)) {
      if (printedR.current > 0) {
        setTip('手上已经有一份文件，先送过去')
        sfx.hit('chat')
        force()
        return
      }
      if (paperR.current <= 0) {
        setTip('打印机没纸了，去右边取纸')
        sfx.hit('chat')
        force()
        return
      }
      const pending = matesR.current.findIndex((m) => m.state === 'ordered')
      if (pending < 0) {
        setTip('还没有同事要文件')
        force()
        return
      }
      // 复印一份：一张纸进，一份文件出
      paperR.current -= 1
      printedR.current += 1
      setPaper(paperR.current)
      setPrinted(printedR.current)
      sfx.hit('printer')
      setTip('复印了一份，拿去交给同事')
      force()
      return
    }
    for (let i = 0; i < MATES.length; i += 1) {
      const m = matesR.current[i]
      if (!near(p, MATES[i]) || m.state === 'done') continue
      if (m.state === 'idle') {
        m.state = 'ordered'
        m.need = 2 + (i % 2)
        m.got = 0
        setTip(`同事要 ${m.need} 份文件`)
        sfx.hit('chat')
      } else if (printedR.current > 0) {
        printedR.current -= 1
        m.got += 1
        setPrinted(printedR.current)
        if (m.got >= m.need) {
          m.state = 'done'
          setTip('这一份交完了')
          sfx.hit('collect')
          if (matesR.current.every((x) => x.state === 'done')) {
            fired.current = true
            setTip('都交接完了，下班')
            window.setTimeout(() => {
              setOver(true)
            }, 550)
          }
        } else {
          setTip(`还差 ${m.need - m.got} 份`)
        }
      } else {
        setTip('手上没有打印好的文件')
      }
      force()
      return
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

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (fired.current) return
      if (!startedRef.current) {
        raf = requestAnimationFrame(tick)
        return
      }

      const k = keys.current
      let dx = 0
      let dy = 0
      if (k['a'] || k['arrowleft']) dx -= 1
      if (k['d'] || k['arrowright']) dx += 1
      if (k['w'] || k['arrowup']) dy -= 1
      if (k['s'] || k['arrowdown']) dy += 1
      if (dx || dy) {
        const len = Math.hypot(dx, dy)
        pos.current.x = Math.max(60, Math.min(W - 60, pos.current.x + (dx / len) * SPEED * dt))
        pos.current.y = Math.max(210, Math.min(H - 50, pos.current.y + (dy / len) * SPEED * dt))
        moving.current = true
        walkPhase.current += dt * 10
      } else {
        moving.current = false
      }
      // 走路时按步频上下起伏，停下后平滑归零，避免抖
      const target = moving.current ? Math.sin(walkPhase.current) * 1.6 : 0
      walkBob.current += (target - walkBob.current) * Math.min(1, dt * 12)

      timeR.current -= dt
      if (timeR.current <= 0) {
        fired.current = true
        setOver(true)
        return
      }
      setTime(timeR.current)

      if (!phoneR.current) {
        ringR.current -= dt
        if (ringR.current <= 0) {
          ringR.current = 11 + Math.random() * 6
          phoneR.current = true
          phoneT.current = PHONE_LIMIT
          setPhone(true)
          setPhoneLeft(PHONE_LIMIT)
          // 电话铃：响一段，接起来就停
          sfx.hit('phone', 2600)
        }
      } else {
        phoneT.current -= dt
        setPhoneLeft(phoneT.current)
        if (phoneT.current <= 0) {
          phoneR.current = false
          setPhone(false)
          missR.current += 1
          setMisses(missR.current)
          timeR.current = Math.max(0, timeR.current - 5)
        sfx.hit('chat')
        }
      }
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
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

      // 背景
      ctx.fillStyle = '#252a31'
      ctx.fillRect(0, 0, W, H)

      // 后墙
      const wall = ctx.createLinearGradient(0, 0, 0, 210)
      wall.addColorStop(0, '#3a4350')
      wall.addColorStop(1, '#4a5462')
      ctx.fillStyle = wall
      ctx.fillRect(0, 0, W, 210)

      // 落地窗
      drawWindow(ctx, 60, 26, 300, 150)
      drawWindow(ctx, 640, 26, 300, 150)

      // 天花板灯带
      for (const lx of [280, 720]) {
        const lg = ctx.createRadialGradient(lx, 8, 4, lx, 8, 180)
        lg.addColorStop(0, 'rgba(255,236,198,.28)')
        lg.addColorStop(1, 'rgba(255,236,198,0)')
        ctx.fillStyle = lg
        ctx.fillRect(lx - 180, 0, 360, 190)
        ctx.fillStyle = 'rgba(255,246,224,.85)'
        roundRect(ctx, lx - 46, 4, 92, 6, 3)
        ctx.fill()
      }

      // 地面
      const floor = ctx.createLinearGradient(0, 190, 0, H)
      floor.addColorStop(0, '#6c6257')
      floor.addColorStop(1, '#4c453d')
      ctx.fillStyle = floor
      ctx.fillRect(0, 190, W, H - 190)

      // 地板缝
      ctx.strokeStyle = 'rgba(0,0,0,.14)'
      ctx.lineWidth = 1
      for (let i = 1; i < 10; i += 1) {
        const y = 200 + i * 38
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y + (i % 2 ? 4 : 0))
        ctx.stroke()
      }
      for (let i = 0; i < 8; i += 1) {
        ctx.beginPath()
        ctx.moveTo(i * 140 + 40, 200)
        ctx.lineTo(i * 160 - 20, H)
        ctx.stroke()
      }

      // 地毯
      ctx.save()
      ctx.globalAlpha = 0.5
      ctx.fillStyle = '#5b6b74'
      ctx.beginPath()
      ctx.ellipse(500, 430, 300, 90, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // 家具（按 y 排序绘制）
      drawPlant(ctx, 40, 250, 1.1)
      drawPlant(ctx, 962, 300, 1)

      // 同事先画，再画他们面前的工位，形成"坐在桌后"的遮挡关系
      for (let i = 0; i < MATES.length; i += 1) {
        const m = matesR.current[i]
        const mx = MATES[i].x
        const my = MATES[i].y
        // 椅背
        ctx.fillStyle = '#4a4f57'
        roundRect(ctx, mx - 21, my - 44, 42, 30, 10)
        ctx.fill()
        ctx.fillStyle = '#3c4148'
        roundRect(ctx, mx - 17, my - 18, 34, 7, 3.5)
        ctx.fill()
        drawPerson(ctx, mx, my - 2, ['#7f93c9', '#8fb7a8', '#c99a7f'][i], '#4f5f86', '#2b2f3a', undefined, undefined, 1.25, Math.sin(t / 900 + i * 2) * 0.7)
        ctx.save()
        ctx.font = 'bold 10px system-ui, sans-serif'
        ctx.textAlign = 'center'
        if (m.state === 'idle') {
          ctx.fillStyle = 'rgba(255,255,255,.5)'
          ctx.fillText('…', mx, my - 74)
        } else if (m.state === 'ordered') {
          ctx.fillStyle = '#ffd48a'
          ctx.fillText(`${m.got}/${m.need}`, mx, my - 74)
        } else {
          ctx.fillStyle = '#8fe0a8'
          ctx.fillText('✓', mx, my - 74)
        }
        ctx.restore()
      }
      drawDesk(ctx, MATES[0].x - 8, MATES[0].y + 44)
      drawDesk(ctx, MATES[1].x - 8, MATES[1].y + 40, '#8fc8b8')
      drawDesk(ctx, MATES[2].x - 8, MATES[2].y + 44, '#c8a98f')

      drawPaperShelf(ctx, PAPER.x, PAPER.y)
      drawPrinter(ctx, PRINT.x, PRINT.y, printedR.current, t)

      // 小吉的工位（带电话）
      drawDesk(ctx, DESK.x + 10, DESK.y - 30, '#8fb0c8')
      // 电话
      ctx.fillStyle = '#3d3a38'
      roundRect(ctx, DESK.x + 34, DESK.y - 24, 22, 14, 4)
      ctx.fill()
      ctx.fillStyle = '#c9c4bd'
      roundRect(ctx, DESK.x + 38, DESK.y - 21, 14, 5, 2.5)
      ctx.fill()

      if (phoneR.current) {
        const pulse = (Math.sin(t / 160) + 1) / 2
        ctx.save()
        ctx.globalAlpha = 0.35 + pulse * 0.35
        ctx.strokeStyle = '#ffcf7a'
        ctx.lineWidth = 2
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath()
          ctx.arc(DESK.x + 45, DESK.y - 18, 12 + i * 9 + pulse * 4, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
        ctx.fillStyle = '#ffd88f'
        ctx.font = 'bold 13px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(`${Math.max(0, phoneT.current).toFixed(1)}s`, DESK.x + 45, DESK.y - 46)
      }

      // 可交互提示
      const p = pos.current
      const hintAt = (x: number, y: number, text: string, ok = true) => {
        if (!ok) return
        ctx.save()
        ctx.globalAlpha = 0.9
        ctx.fillStyle = 'rgba(12,14,18,.72)'
        const w = ctx.measureText(text).width + 18
        roundRect(ctx, x - w / 2, y - 16, w, 20, 10)
        ctx.fill()
        ctx.fillStyle = '#ffe1ad'
        ctx.font = '11px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(text, x, y - 2)
        ctx.restore()
      }
      ctx.textAlign = 'center'
      if (near(p, PAPER)) hintAt(PAPER.x, PAPER.y - 56, '空格 取纸')
      if (near(p, PRINT)) hintAt(PRINT.x, PRINT.y - 44, '空格 打印')
      if (near(p, DESK) && phoneR.current) hintAt(DESK.x + 30, DESK.y - 60, '空格 接电话')

      // 玩家
      drawPerson(ctx, p.x, p.y, '#f2ede2', '#cfc7b8', '#3a3229', 'rgba(255,225,170,.6)', '你', 1.25, walkBob.current)

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  const doneCount = matesR.current.filter((m) => m.state === 'done').length
  const ts = Math.max(0, Math.ceil(time))

  return (
    <div className="ow" onClick={(e) => e.stopPropagation()}>
      <div className="ow__hud">
        <span className={ts <= 15 ? 'is-urgent' : ''}>还剩 {ts} 秒</span>
        <span>纸 {paper}</span>
        <span>待交 {printed}</span>
        <span>
          完成 {doneCount}/{MATES.length}
        </span>
        <span className="ow__miss">误接 {misses}</span>
      </div>

      <div className="ow__room" style={{ aspectRatio: `${W} / ${H}` }}>
        <canvas ref={canvasRef} width={W} height={H} className="ow__canvas" />

        {!started && (
          <div className="ow__intro">
            <div className="ow__card">
              <p className="ow__card-kicker">GAME 1 · 办公室日常</p>
              <h3 className="ow__card-title">Office Overcooked</h3>
              <p className="ow__card-lead">
                晚上八点，办公室只剩最后一轮活。帮小吉把文件一份份送到同事手上，
                顺手把响个不停的电话接掉，别让这一天再拖下去。
              </p>
              <ul className="ow__rules">
                <li>
                  <b>① 问需求</b> 走到同事旁边按空格，他会说要几份文件。
                </li>
                <li>
                  <b>② 打文件</b> 一次只能拿一张纸：去右边矮柜取纸，到打印机按空格复印一份。
                </li>
                <li>
                  <b>③ 送过去</b> 手里只拿得下一份文件，送回同事那里按空格交付，再回来跑下一趟。
                </li>
                <li>
                  <b>④ 接电话</b> 座机响的时候走到自己工位按空格，漏接扣 5 秒。
                </li>
              </ul>
              <p className="ow__card-foot">三位同事都交完就下班 · 倒计时 95 秒</p>
              <button
                type="button"
                className="btn btn--primary ow__start"
                onClick={() => {
                  startedRef.current = true
                  setStarted(true)
          sfx.hit('collect')
                }}
              >
                开始上班
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="ow__hint">
        {tip || 'WASD / 方向键 走动 · 空格 互动（问同事 / 取纸 / 打印 / 交文件 / 接电话）'}
      </p>


      {/* 自带结算卡：下班了 + 完成/误接统计 */}
      {over && (
        <div className="ow__result">
          <p>下班了</p>
          <b>
            完成 {doneCount} / {MATES.length} · 误接 {misses}
          </b>
          <div className="ow__actions">
            {onRestart && (
              <button type="button" className="btn" onClick={onRestart}>
                再来一次
              </button>
            )}
            <button type="button" className="btn btn--primary" onClick={onDone}>
              继续
            </button>
          </div>
        </div>
      )}
    </div>
  )
}