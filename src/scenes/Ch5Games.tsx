import { MiniResult } from './MiniResult'
import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'
import { sfx } from '../sfx'

/* 第五关的三个小游戏：钓鱼、烤棉花糖、抓萤火虫 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/* ================= 5.2 钓鱼 ================= */

const FISH_NEEDED = 3

export function Fishing({ onDone }: { onDone: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    t: 0,
    marker: 0,
    dir: 1,
    speed: 0.95,
    zone: 0.5,
    got: 0,
    miss: 0,
    flash: 0,
    done: false,
    fired: false,
  })

  const pull = () => {
    const st = s.current
    if (st.fired) return
    if (Math.abs(st.marker - st.zone) < 0.09) {
      st.got += 1
      st.flash = 1
      sound.play('chime')
    } else {
      st.miss += 1
      st.flash = -1
      sound.play('soft')
    }
    st.zone = 0.2 + Math.random() * 0.6
    st.speed = Math.min(1.7, st.speed + 0.08)
    if (st.got >= FISH_NEEDED) {
      st.done = true
      st.fired = true
      window.setTimeout(onDone, 1000)
    }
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
      st.flash = st.flash > 0 ? Math.max(0, st.flash - dt * 2.4) : Math.min(0, st.flash + dt * 2.4)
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
      pull()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current

  return (
    <div className="game" onClick={(e) => { e.stopPropagation(); pull() }}>
      <img className="game__bg" src="/assets/ch5/5.2-fishing.jpg" alt="" draggable={false} />
      <div className="game__veil" />
      <div className="mini">
        <p className="mini__hud">
          钓到 <b>{st.got}</b> / {FISH_NEEDED} 条
        </p>
        <div className="mini__track">
          <div className="mini__zone" style={{ left: `${st.zone * 100}%` }} />
          <div className="mini__marker" style={{ left: `${st.marker * 100}%` }} />
        </div>
        <p className={`mini__judge${st.flash > 0 ? ' is-ok' : st.flash < 0 ? ' is-bad' : ''}`}>
          {st.flash > 0 ? '上钩了！' : st.flash < 0 ? '鱼跑了' : '浮标沉下去的时候按空格'}
        </p>
      </div>
      <p className="game__hint" data-paper-hud="hint">按空格 / 点击画面提竿</p>
      {st.done && <div className="game__done">够了</div>}
    </div>
  )
}

/* ================= 5.4 烤棉花糖 ================= */

const MARSH_NEEDED = 3

export function Marshmallow({ onDone }: { onDone: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({ heat: 0, roasting: false, good: 0, burnt: 0, flash: 0, done: false, fired: false, zone: 0.6, t: 0 })

  const start = () => {
    const st = s.current
    if (st.fired || st.roasting) return
    st.roasting = true
    st.heat = 0
    force()
  }

  const stop = () => {
    const st = s.current
    if (!st.roasting) return
    st.roasting = false
    if (st.heat >= st.zone && st.heat <= st.zone + 0.07) {
      st.good += 1
      st.flash = 1
      sound.play('chime')
    } else {
      st.burnt += 1
      st.flash = -1
      sound.play('soft')
    }
    st.heat = 0
    if (st.good >= MARSH_NEEDED) {
      st.done = true
      st.fired = true
      window.setTimeout(onDone, 1000)
    }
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
      // 金黄的区间自己在晃，不能凭记忆按时间松手
      st.zone = 0.5 + Math.sin(st.t * 2.1) * 0.30
      if (st.roasting) st.heat = clamp(st.heat + dt * 1.05, 0, 1.25)
      st.flash = st.flash > 0 ? Math.max(0, st.flash - dt * 2.4) : Math.min(0, st.flash + dt * 2.4)
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 空格按住 = 烤，松开 = 起
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.repeat) return
      e.preventDefault()
      start()
    }
    const up = (e: KeyboardEvent) => {
      if (e.key !== ' ') return
      e.preventDefault()
      stop()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current

  return (
    <div className="game" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch5/5.3-camp.jpg" alt="" draggable={false} />
      <div className="game__veil" />
      <div className="mini">
        <p className="mini__hud">
          烤好 <b>{st.good}</b> / {MARSH_NEEDED} 个 · 糊了 {st.burnt} 个
        </p>
        <div className="marsh">
          <div className="marsh__bar">
            <i className="marsh__gold" style={{ left: `${st.zone * 100}%` }} />
            <i className="marsh__fill" style={{ width: `${Math.min(st.heat, 1) * 100}%` }} />
          </div>
          <div
            className={`marsh__ball${
              st.heat > st.zone + 0.07 ? ' is-burnt' : st.heat >= st.zone ? ' is-gold' : ''
            }`}
            style={{ background: `rgb(${240 - st.heat * 90}, ${230 - st.heat * 130}, ${200 - st.heat * 150})` }}
          />
        </div>
        <p className={`mini__judge${st.flash > 0 ? ' is-ok' : st.flash < 0 ? ' is-bad' : ''}`}>
          {st.flash > 0 ? '刚好，金黄' : st.flash < 0 ? '糊了' : st.roasting ? '按住别停，到金黄色就松手' : '按住空格开始烤'}
        </p>
        <button
          type="button"
          className="mini__btn"
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
        >
          按住烤
        </button>
      </div>
      <p className="game__hint" data-paper-hud="hint">按住空格烤，金黄就松手，烤过头会焦</p>
      {st.done && <div className="game__done">都烤好了</div>}
    </div>
  )
}

/* ================= 5.5 抓萤火虫 ================= */

const FLY_NEEDED = 6

interface Fly {
  id: number
  x: number
  y: number
  vx: number
  vy: number
}

export function Firefly({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [flies, setFlies] = useState<Fly[]>([])
  const got = useRef(0)
  const fired = useRef(false)
  const nextId = useRef(1)

  useEffect(() => {
    setFlies(
      Array.from({ length: 9 }, () => ({
        id: nextId.current++,
        x: 10 + Math.random() * 80,
        y: 20 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 26,
        vy: (Math.random() - 0.5) * 22,
      })),
    )
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (fired.current) return
      setFlies((prev) =>
        prev.map((f) => {
          let { x, y, vx, vy } = f
          x += vx * dt
          y += vy * dt
          if (x < 6 || x > 94) vx = -vx
          if (y < 12 || y > 84) vy = -vy
          vx += (Math.random() - 0.5) * 14 * dt
          vy += (Math.random() - 0.5) * 14 * dt
          vx = clamp(vx, -34, 34)
          vy = clamp(vy, -30, 30)
          return { ...f, x: clamp(x, 6, 94), y: clamp(y, 12, 84), vx, vy }
        }),
      )
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const catchFly = (id: number) => {
    if (fired.current) return
    got.current += 1
    sfx.hit('collect')
    setFlies((prev) => prev.filter((f) => f.id !== id))
    if (got.current >= FLY_NEEDED) {
      fired.current = true
    }
  }

  return (
    <div className="game" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch5/5.5-forest.jpg" alt="" draggable={false} />
      <div className="game__veil" />
      <div className="fly__hud" data-paper-hud="pill">
        抓到 {got.current} / {FLY_NEEDED} 只
      </div>
      {flies.map((f) => (
        <button
          key={f.id}
          type="button"
          className="fly"
          style={{ left: `${f.x}%`, top: `${f.y}%` }}
          onClick={() => catchFly(f.id)}
          aria-label="萤火虫"
        />
      ))}
      <p className="game__hint" data-paper-hud="hint">点那些飘着的光点 · 抓够了就放它们回去</p>
      {fired.current && (
        <MiniResult game="firefly" stats={[`抓到 ${got.current} / ${FLY_NEEDED} 只萤火虫`]}
          onReplay={onRestart} onContinue={onDone}
        />
      )}
    </div>
  )
}