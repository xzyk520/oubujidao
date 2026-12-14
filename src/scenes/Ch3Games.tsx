import { MiniResult } from './MiniResult'
﻿import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'

/* 第三关的三个小游戏：办公室杂事、送外卖、通宵拼报告 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

/* ================= 3.2 办公室杂事 ================= */

type OfficeState = 'idle' | 'running' | 'ready' | 'done'

interface OfficeTask {
  id: string
  label: string
  hint: string
  x: number
  y: number
  dur: number
}

const OFFICE: OfficeTask[] = [
  { id: 'print', label: '打印', hint: '图纸还没打', x: 18, y: 58, dur: 5 },
  { id: 'meet', label: '会议', hint: '资料要装袋', x: 40, y: 70, dur: 6 },
  { id: 'mail', label: '邮件', hint: '未读 37 封', x: 63, y: 54, dur: 7 },
  { id: 'draw', label: '改图', hint: '老板要的版本', x: 82, y: 68, dur: 8 },
  { id: 'coffee', label: '咖啡', hint: '撑不住了', x: 30, y: 48, dur: 3 },
]

export function OfficeChores({ onDone }: { onDone: () => void }) {
  const cells = useRef<Record<string, { state: OfficeState; left: number; total: number }>>(
    Object.fromEntries(OFFICE.map((t) => [t.id, { state: 'idle', left: t.dur, total: t.dur }])),
  )
  const timeLeft = useRef(40)
  const finished = useRef(false)
  const [, force] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!finished.current) {
        timeLeft.current = Math.max(0, timeLeft.current - dt)
        for (const t of OFFICE) {
          const c = cells.current[t.id]
          if (c.state !== 'running') continue
          c.left -= dt
          if (c.left <= 0) {
            c.left = 0
            c.state = 'ready'
            sound.play('chime')
          }
        }
        const allDone = OFFICE.every((t) => cells.current[t.id].state === 'done')
        if (allDone || timeLeft.current <= 0) {
          finished.current = true
          for (const t of OFFICE) cells.current[t.id].state = 'done'
          force()
          window.setTimeout(onDone, 800)
          return
        }
      }
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (t: OfficeTask) => {
    const c = cells.current[t.id]
    if (c.state === 'done') return
    if (c.state === 'ready') {
      c.state = 'done'
      sound.play('flash')
      force()
      return
    }
    if (c.state === 'idle') {
      const running = OFFICE.filter((x) => cells.current[x.id].state === 'running').length
      if (running >= 2) return
      c.state = 'running'
      c.left = c.total
      sound.play('soft')
      force()
    }
  }

  const done = OFFICE.filter((t) => cells.current[t.id].state === 'done').length

  return (
    <div className="chores" onClick={(e) => e.stopPropagation()}>
      <img className="chores__bg" src="/assets/ch3/3.2-office.jpg" alt="" draggable={false} />
      <div className="chores__veil" />
      <div className="chores__hud">
        <div className="chores__timer">
          <span>还剩</span>
          <b>{Math.ceil(timeLeft.current)}</b>
          <span>秒</span>
          <div className="chores__bar">
            <i style={{ width: `${(timeLeft.current / 40) * 100}%` }} />
          </div>
        </div>
        <div className="chores__count">
          办完 <b>{done}</b> / {OFFICE.length}
        </div>
      </div>

      {OFFICE.map((t) => {
        const c = cells.current[t.id]
        const p = c.state === 'running' ? 1 - c.left / c.total : c.state === 'done' ? 1 : 0
        return (
          <button
            key={t.id}
            type="button"
            className={`chore chore--${c.state}`}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            onClick={() => tap(t)}
          >
            <span className="chore__ring" style={{ ['--p' as string]: `${p * 100}%` }} />
            <span className="chore__label">
              {c.state === 'done' ? '✓' : c.state === 'ready' ? '收' : t.label}
            </span>
            <span className="chore__hint">{c.state === 'ready' ? '可以交了' : t.hint}</span>
          </button>
        )
      })}

      <p className="chores__tip">同时最多做两件事 · 做完了要回来点一下才算完成</p>
    </div>
  )
}

/* ================= 3.4 送外卖 ================= */

const ORDERS = 5

export function Scooter({ onDone }: { onDone: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    t: 0,
    marker: 0, // 0..1 来回跑
    dir: 1,
    zone: 0.5,
    speed: 0.55,
    served: 0,
    missed: 0,
    flash: 0,
    done: false,
    fired: false,
  })

  const deliver = () => {
    const st = s.current
    if (st.fired) return
    const hit = Math.abs(st.marker - st.zone) < 0.1
    if (hit) {
      st.served += 1
      st.flash = 1
      sound.play('chime')
    } else {
      st.missed += 1
      st.flash = -1
      sound.play('soft')
    }
    st.zone = 0.2 + Math.random() * 0.6
    st.speed = Math.min(1.1, st.speed + 0.08)
    force()
  }

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = s.current
      if (st.fired) return
      st.t += dt
      st.marker += st.dir * st.speed * dt
      if (st.marker >= 1) {
        st.marker = 1
        st.dir = -1
      } else if (st.marker <= 0) {
        st.marker = 0
        st.dir = 1
      }
      st.flash = st.flash > 0 ? Math.max(0, st.flash - dt * 2) : Math.min(0, st.flash + dt * 2)
      if (st.served >= ORDERS) {
        st.done = true
        st.fired = true
        window.setTimeout(onDone, 900)
      }
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ') return
      e.preventDefault()
      deliver()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current

  return (
    <div
      className="game game--scooter"
      onClick={(e) => {
        e.stopPropagation()
        deliver()
      }}
    >
      <img className="game__bg" src="/assets/ch3/3.4-delivery.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="scoot">
        <p className="scoot__title">送达 {st.served} / {ORDERS}</p>
        <div className="scoot__track">
          <div className="scoot__zone" style={{ left: `${st.zone * 100}%` }} />
          <div className="scoot__marker" style={{ left: `${st.marker * 100}%` }} />
        </div>
        <p className={`scoot__judge${st.flash > 0 ? ' is-ok' : st.flash < 0 ? ' is-bad' : ''}`}>
          {st.flash > 0 ? '准时送达' : st.flash < 0 ? '送晚了' : '停在绿区就按空格'}
        </p>
      </div>

      <p className="game__hint" data-paper-hud="hint">按空格 / 点击画面，在指针走到绿区时送达</p>
      {st.done && <div className="game__done">收工</div>}
    </div>
  )
}

/* ================= 3.6 通宵拼报告（华容道式滑块） ================= */

const SIZE = 3
const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0]

/** 从已完成状态随机游走若干步——这样洗出来的盘面一定可解 */
function walk(steps: number): number[] {
  const g = [...SOLVED]
  for (let i = 0; i < steps; i += 1) {
    const z = g.indexOf(0)
    const r = Math.floor(z / SIZE)
    const c = z % SIZE
    const nb: number[] = []
    if (r > 0) nb.push(z - SIZE)
    if (r < SIZE - 1) nb.push(z + SIZE)
    if (c > 0) nb.push(z - 1)
    if (c < SIZE - 1) nb.push(z + 1)
    const pick = nb[Math.floor(Math.random() * nb.length)]
    ;[g[z], g[pick]] = [g[pick], g[z]]
  }
  return g
}

/** 每个方块离它该在的位置差几格，用来衡量难度 */
function manhattan(g: number[]): number {
  let d = 0
  for (let i = 0; i < g.length; i += 1) {
    const v = g[i]
    if (v === 0) continue
    const target = v - 1
    d +=
      Math.abs(Math.floor(i / SIZE) - Math.floor(target / SIZE)) +
      Math.abs((i % SIZE) - (target % SIZE))
  }
  return d
}

/*
 * 随机游走得到的盘面难度集中在中等，撞大运很难一次就洗得够乱。
 * 所以洗 18 次，挑离目标最远的那个当本局盘面——稳定落在"要动脑子但不至于卡死"的区间。
 */
const CANDIDATES = 18

function shuffle(): number[] {
  let best = walk(60)
  let bestD = manhattan(best)
  for (let i = 0; i < CANDIDATES; i += 1) {
    const g = walk(60)
    const d = manhattan(g)
    if (d > bestD) {
      best = g
      bestD = d
    }
  }
  return best
}

export function SlidePuzzle({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const [grid, setGrid] = useState<number[]>(shuffle)
  const [moves, setMoves] = useState(0)
  const solved = grid.every((v, i) => v === SOLVED[i])
  useEffect(() => {
    if (solved) sound.play('chime')
  }, [solved])

  const move = (i: number) => {
    if (solved) return
    const z = grid.indexOf(0)
    const same = (a: number, b: number) =>
      Math.floor(a / SIZE) === Math.floor(b / SIZE) && Math.abs((a % SIZE) - (b % SIZE)) === 1
    const sameCol = (a: number, b: number) =>
      (a % SIZE) === (b % SIZE) && Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) === 1
    if (!same(i, z) && !sameCol(i, z)) return
    const next = [...grid]
    ;[next[i], next[z]] = [next[z], next[i]]
    setGrid(next)
    setMoves((m) => m + 1)
    sound.play('soft')
  }

  return (
    <div className="game game--slide" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch3/3.6-overnight.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="slide">
        <p className="slide__title" data-paper-hud="hint">把报告的页码顺回 1–8</p>
        <div className="slide__board">
          {grid.map((v, i) => (
            <button
              key={i}
              type="button"
              className={`slide__tile${v === 0 ? ' is-blank' : ''}`}
              onClick={() => move(i)}
            >
              {v === 0 ? '' : v}
            </button>
          ))}
        </div>
        <p className="slide__moves" data-paper-hud="hint">
          {moves} 步 · 05:5{clamp(8 - Math.floor(moves / 6), 0, 9)}
        </p>
      </div>

      <p className="game__hint" data-paper-hud="hint">点空格旁边的方块，把它推过去</p>
      {solved && (
        <MiniResult game="slide" stats={['拼图完成', `一共用了 ${moves} 步`]}
          onReplay={onRestart} onContinue={onDone}
        />
      )}
    </div>
  )
}
