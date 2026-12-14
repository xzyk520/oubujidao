import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'
import { MiniResult } from './MiniResult'
import { GameIntro } from './GameIntro'

/* 4.2 打气球（夜市长枪摊）
   手绘摊位底图 + 气球贴图 + 前景的枪。
   按住拖动 = 转运枪口（准星跟着走，可移动范围很小），松手开枪。 */

const DARTS = 10
const TARGET = 10

const VW = 1000
const VH = 562

/** 气球墙范围 */
const AREA = { x0: 168, x1: 660, y0: 66, y1: 396 }
/** 准星可移动范围（比气球墙小一圈，所以更难） */
const AIM_AREA = { x0: 214, x1: 616, y0: 116, y1: 356 }
const AIM0 = { x: 470, y: 250 }
/** 拖动灵敏度 */
const AIM_GAIN = 2.0
/** 枪贴图：支点（枪托）、枪口位置，以及屏幕上的摆放 */
const GUN_PIVOT = { x: 948, y: 648 }
const GUN_W = 430
const GUN_PIVOT_F = { x: 0.88, y: 0.85 }
const GUN_MUZZLE_F = { x: 0.045, y: 0.18 }

const R = 26
const ROW_Y = [96, 150, 204, 258, 312]
const COL_STEP = 55
const KINDS = ['red', 'yellow', 'blue', 'white'] as const
type Kind = (typeof KINDS)[number]

const SPRITE_SRC: Record<Kind, string> = {
  red: '/assets/ch4/4.2-balloon-red.webp',
  yellow: '/assets/ch4/4.2-balloon-yellow.webp',
  blue: '/assets/ch4/4.2-balloon-blue.webp',
  white: '/assets/ch4/4.2-balloon-white.webp',
}

interface Balloon {
  x: number
  y: number
  kind: Kind
  alive: boolean
  phase: number
}

interface Shard {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}

interface Flight {
  x0: number
  y0: number
  x1: number
  y1: number
  t: number
}

/** 由枪贴图与准星位置算出枪口的世界坐标 */
function muzzleOf(g: HTMLImageElement | null, aim: { x: number; y: number }) {
  const w = GUN_W
  const h = g ? (g.height / g.width) * w : w * 0.658
  const spriteAng = Math.atan2(
    (GUN_MUZZLE_F.y - GUN_PIVOT_F.y) * h,
    (GUN_MUZZLE_F.x - GUN_PIVOT_F.x) * w,
  )
  const aimAng = Math.atan2(aim.y - GUN_PIVOT.y, aim.x - GUN_PIVOT.x)
  const rot = aimAng - spriteAng
  const lx = (GUN_MUZZLE_F.x - GUN_PIVOT_F.x) * w
  const ly = (GUN_MUZZLE_F.y - GUN_PIVOT_F.y) * h
  return {
    x: GUN_PIVOT.x + lx * Math.cos(rot) - ly * Math.sin(rot),
    y: GUN_PIVOT.y + lx * Math.sin(rot) + ly * Math.cos(rot),
  }
}

/** 手抖：准星与枪口都会缓慢漂移，增加瞄准难度 */
function swayAt(ms: number) {
  return {
    x: Math.sin(ms / 900) * 5.2 + Math.sin(ms / 233) * 1.6,
    y: Math.cos(ms / 1150) * 4.2 + Math.cos(ms / 331) * 1.3,
  }
}

/** 气球被风吹着轻轻晃：水平 ±5px、垂直 ±1.8px */
function swayX(b: { x: number; phase: number }, ms: number) {
  return Math.sin(ms / 1100 + b.phase * 1.7) * 5
}
function swayY(b: { phase: number }, ms: number) {
  return Math.sin(ms / 1000 + b.phase) * 1.8
}

function makeBalloons(): Balloon[] {
  const out: Balloon[] = []
  ROW_Y.forEach((cy, row) => {
    const count = row % 2 === 0 ? 9 : 8
    const startX = (AREA.x0 + AREA.x1) / 2 - ((count - 1) * COL_STEP) / 2
    for (let i = 0; i < count; i += 1) {
      out.push({
        x: startX + i * COL_STEP,
        y: cy,
        kind: KINDS[(row * 2 + i + Math.floor(i / 3)) % KINDS.length],
        alive: true,
        phase: Math.random() * Math.PI * 2,
      })
    }
  })
  return out
}

export function BalloonAim({ onDone }: { onDone: (hits: number) => void }) {
  const [hits, setHits] = useState(0)
  const [darts, setDarts] = useState(DARTS)
  const [over, setOver] = useState<null | 'pass' | 'fail'>(null)
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)

  const startedRef = useRef(false)
  const overRef = useRef(false)
  const hitsRef = useRef(0)
  const dartsRef = useRef(DARTS)
  const recoilRef = useRef(0)
  const gunRotRef = useRef<number | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bgRef = useRef<HTMLImageElement | null>(null)
  const spritesRef = useRef<Partial<Record<Kind, HTMLImageElement>>>({})
  const gunRef = useRef<HTMLImageElement | null>(null)
  const balloonsRef = useRef<Balloon[]>(makeBalloons())
  const shardsRef = useRef<Shard[]>([])
  const flightRef = useRef<Flight | null>(null)
  const aimRef = useRef({ ...AIM0 })
  const draggingRef = useRef(false)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const aimStartRef = useRef({ ...AIM0 })

  useEffect(() => {
    const bg = new Image()
    bg.src = '/assets/ch4/4.2-empty.webp'
    bg.onload = () => {
      bgRef.current = bg
    }
    const gun = new Image()
    gun.src = '/assets/ch4/4.2-gun.webp'
    gun.onload = () => {
      gunRef.current = gun
    }
    ;(Object.keys(SPRITE_SRC) as Kind[]).forEach((k) => {
      const img = new Image()
      img.src = SPRITE_SRC[k]
      img.onload = () => {
        spritesRef.current[k] = img
      }
    })
  }, [])

  /* 画布 + 主循环 */
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()
    const dpr = Math.min(2, window.devicePixelRatio || 1)

    const resize = () => {
      cv.width = Math.round(cv.clientWidth * dpr)
      cv.height = Math.round(cv.clientHeight * dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    /** 贴图自带的枪身角度（枪口→枪托） */
    const spriteAng = () => {
      const g = gunRef.current
      if (!g) return -2.66
      const w = GUN_W
      const h = (g.height / g.width) * w
      return Math.atan2((GUN_MUZZLE_F.y - GUN_PIVOT_F.y) * h, (GUN_MUZZLE_F.x - GUN_PIVOT_F.x) * w)
    }

    const aimAngle = () => {
      const a = aimRef.current
      const sw = swayAt(performance.now())
      return Math.atan2(a.y + sw.y - GUN_PIVOT.y, a.x + sw.x - GUN_PIVOT.x)
    }

    const drawGun = (recoil: number, dt: number) => {
      const g = gunRef.current
      if (!g) return
      const target = aimAngle() - spriteAng()
      // 枪有惯性：拖得越快，追得越慢
      if (gunRotRef.current === null) gunRotRef.current = target
      gunRotRef.current += (target - gunRotRef.current) * Math.min(1, dt * 9)
      const w = GUN_W
      const h = (g.height / g.width) * w
      const a = aimRef.current
      const px = Math.max(-22, Math.min(22, (a.x - 470) * 0.11))
      const py = Math.max(-10, Math.min(10, (a.y - 250) * 0.045))
      ctx.save()
      ctx.translate(GUN_PIVOT.x + px, GUN_PIVOT.y + py + recoil)
      ctx.rotate(gunRotRef.current)
      ctx.drawImage(g, -GUN_PIVOT_F.x * w, -GUN_PIVOT_F.y * h, w, h)
      ctx.restore()
    }

    /** 枪口在世界坐标里的位置 */
    const muzzlePos = () => {
      const g = gunRef.current
      if (!g) return { x: GUN_PIVOT.x - 300, y: GUN_PIVOT.y - 200 }
      const rot = aimAngle() - spriteAng()
      const w = GUN_W
      const h = (g.height / g.width) * w
      const lx = (GUN_MUZZLE_F.x - GUN_PIVOT_F.x) * w
      const ly = (GUN_MUZZLE_F.y - GUN_PIVOT_F.y) * h
      return {
        x: GUN_PIVOT.x + lx * Math.cos(rot) - ly * Math.sin(rot),
        y: GUN_PIVOT.y + lx * Math.sin(rot) + ly * Math.cos(rot),
      }
    }

    const drawBalloon = (b: Balloon, t: number) => {
      const bx = b.x + swayX(b, t)
      const cy = b.y + swayY(b, t)
      // 细绳
      ctx.strokeStyle = 'rgba(58,38,26,.42)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(bx, cy + R * 1.02)
      ctx.quadraticCurveTo(bx + 5, cy + R + 22, bx - 3, cy + R + 40)
      ctx.stroke()

      const sp = spritesRef.current[b.kind]
      const w = R * 2.06
      if (sp) {
        const h = (w * sp.height) / sp.width
        ctx.drawImage(sp, bx - w / 2, cy - h * 0.53, w, h)
      } else {
        ctx.beginPath()
        ctx.ellipse(bx, cy, R, R * 1.06, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#c33'
        ctx.fill()
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cw = cv.width
      const ch = cv.height
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cw, ch)
      ctx.fillStyle = '#0a0d10'
      ctx.fillRect(0, 0, cw, ch)

      const scale = Math.max(cw / VW, ch / VH)
      const ox = (cw - VW * scale) / 2
      const oy = (ch - VH * scale) / 2
      ctx.setTransform(scale, 0, 0, scale, ox, oy)

      const bg = bgRef.current
      if (bg) ctx.drawImage(bg, 0, 0, VW, VH)

      const t = now
      balloonsRef.current.forEach((b) => {
        if (b.alive) drawBalloon(b, t)
      })

      // 碎片
      shardsRef.current = shardsRef.current.filter((s) => s.life > 0)
      for (const s of shardsRef.current) {
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy += 420 * dt
        s.life -= dt
        ctx.globalAlpha = Math.max(0, s.life * 2)
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // 后坐力回弹
      recoilRef.current = Math.max(0, recoilRef.current - dt * 220)

      // 飞行中的飞镖
      const f = flightRef.current
      if (f) {
        f.t += dt / 0.22
        const k = Math.min(1, f.t)
        const x = f.x0 + (f.x1 - f.x0) * k
        const y = f.y0 + (f.y1 - f.y0) * k
        ctx.save()
        ctx.strokeStyle = 'rgba(255,240,200,.9)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - (f.x1 - f.x0) * 0.05, y - (f.y1 - f.y0) * 0.05)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 3.2, 0, Math.PI * 2)
        ctx.fillStyle = '#fff3cf'
        ctx.fill()
        ctx.restore()
        if (k >= 1) {
          flightRef.current = null
          resolveHit(f.x1, f.y1)
        }
      }

      // 兜底：镖用完、没有在飞的镖、也没打满 -> 判失败
      if (
        startedRef.current &&
        !overRef.current &&
        !flightRef.current &&
        dartsRef.current <= 0 &&
        hitsRef.current < TARGET
      ) {
        overRef.current = true
        setOver('fail')
      }

      // 枪（前景）
      if (startedRef.current) drawGun(recoilRef.current, dt)

      // 准星（小十字，带手抖）
      if (startedRef.current && !overRef.current) {
        const a = aimRef.current
        const sw = swayAt(t)
        const px = a.x + sw.x
        const py = a.y + sw.y
        const col = draggingRef.current ? 'rgba(255,224,150,.95)' : 'rgba(255,255,255,.9)'
        ctx.save()
        ctx.lineCap = 'round'
        for (const pass of [0, 1]) {
          ctx.strokeStyle = pass === 0 ? 'rgba(0,0,0,.65)' : col
          ctx.lineWidth = pass === 0 ? 2.6 : 1.2
          const L = pass === 0 ? 7.5 : 6.5
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            ctx.beginPath()
            ctx.moveTo(px + dx * 2, py + dy * 2)
            ctx.lineTo(px + dx * L, py + dy * L)
            ctx.stroke()
          }
        }
        ctx.beginPath()
        ctx.arc(px, py, 1.2, 0, Math.PI * 2)
        ctx.fillStyle = col
        ctx.fill()
        ctx.restore()
      }

      // 暗角
      const vg = ctx.createRadialGradient(VW / 2, VH * 0.45, 220, VW / 2, VH * 0.45, 700)
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, 'rgba(0,0,0,.4)')
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, VW, VH)

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  const resolveHit = (x: number, y: number) => {
    const now = performance.now()
    const b = balloonsRef.current.find((it) => {
      if (!it.alive) return false
      const bx = it.x + swayX(it, now)
      const by = it.y + swayY(it, now)
      return Math.hypot(bx - x, (by - y) * 0.94) < R * 0.9
    })
    if (b) {
      b.alive = false
      const shardColor: Record<Kind, string> = {
        red: '#d34a3a',
        yellow: '#e3bd48',
        blue: '#6ba6cf',
        white: '#f0e9dc',
      }
      for (let i = 0; i < 12; i += 1) {
        const a = Math.random() * Math.PI * 2
        const sp = 80 + Math.random() * 180
        shardsRef.current.push({
          x: b.x + swayX(b, now),
          y: b.y + swayY(b, now),
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          life: 0.5 + Math.random() * 0.35,
          color: shardColor[b.kind],
        })
      }
      hitsRef.current += 1
      setHits(hitsRef.current)
      sound.play('flash')
      if (hitsRef.current >= TARGET) {
        overRef.current = true
        setOver('pass')
      } else if (dartsRef.current <= 0) {
        overRef.current = true
        setOver('fail')
      }
      return
    }
    sound.play('soft')
    if (dartsRef.current <= 0) {
      overRef.current = true
      setOver('fail')
    }
  }

  const handleDown = (e: React.PointerEvent) => {
    if (!startedRef.current || overRef.current || flightRef.current) return
    if (dartsRef.current <= 0) return
    draggingRef.current = true
    dragStartRef.current = { x: e.clientX, y: e.clientY }
    aimStartRef.current = { ...aimRef.current }
  }

  const handleMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    const nx = Math.min(AIM_AREA.x1, Math.max(AIM_AREA.x0, aimStartRef.current.x + dx * AIM_GAIN))
    const ny = Math.min(AIM_AREA.y1, Math.max(AIM_AREA.y0, aimStartRef.current.y + dy * AIM_GAIN))
    aimRef.current = { x: nx, y: ny }
  }

  const handleUp = () => {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (!startedRef.current || overRef.current) return
    if (dartsRef.current <= 0 || flightRef.current) return
    const base = aimRef.current
    const sw = swayAt(performance.now())
    const a = { x: base.x + sw.x, y: base.y + sw.y }
    const m = muzzleOf(gunRef.current, a)
    const mx = m.x
    const my = m.y
    dartsRef.current -= 1
    setDarts(dartsRef.current)
    flightRef.current = { x0: mx, y0: my, x1: a.x, y1: a.y, t: 0 }
    recoilRef.current = 26
    sound.play('whoosh')
  }

  return (
    <div
      className={`sg3${started ? '' : ' minigame-awaiting-start'}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerLeave={handleUp}
    >
      <canvas
        ref={canvasRef}
        className="sg3__canvas"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />

      <div className="sg3__hud" data-paper-hud="pill">
        <span>
          打中 {hits} / {TARGET}
        </span>
        <span>飞镖 {darts}</span>
        <span className="sg3__tip">按住拖动瞄准 → 松手开枪</span>
      </div>

      {!started && (
        <GameIntro game="shooting"
          onStart={() => {
            startedRef.current = true
            setStarted(true)
          }}
        />
      )}

      {over && (
        <MiniResult game="shooting"
          stats={[over === 'pass' ? '全中' : '未打满', `命中 ${hits} / ${DARTS} 个气球`]}
          onReplay={() => {
            hitsRef.current = 0
            dartsRef.current = DARTS
            overRef.current = false
            balloonsRef.current = makeBalloons()
            shardsRef.current = []
            flightRef.current = null
            aimRef.current = { ...AIM0 }
            recoilRef.current = 0
            gunRotRef.current = null
            setHits(0)
            setDarts(DARTS)
            setOver(null)
            setRound((r) => r + 1)
          }}
          onContinue={() => onDone(hits)}
        />
      )}

    </div>
  )
}
