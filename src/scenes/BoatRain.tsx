import { useEffect, useReducer, useRef } from 'react'
import { sound } from '../audio'

/* 2.4 雨中奔跑
   人在左边跑，水洼从右边过来。按空格起跳，跳过水洼。
   判定只看「水洼经过时，脚有没有离地」——不看高度，玩家不用掐毫秒。 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const RUNNER_X = 20 // 人在屏幕上的横向位置（%）
const GROUND = 21 // 地面高度（%）
const JUMP_V = 96 // 起跳初速度（%/秒）
const GRAVITY = 200

export function RainRun({ onDone }: { onDone: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    t: 0,
    pos: 0,
    y: 0,
    vy: 0,
    jumping: false,
    buffer: 0, // 落地前按的键，留到落地那一刻生效
    obs: [] as { id: number; x: number; hit: boolean; cleared: boolean }[],
    nextObs: 1.3,
    nextId: 1,
    hitFlash: 0,
    splash: 0,
    passT: 0,
    passId: 0,
    everJumped: false,
    done: false,
    fired: false,
  })

  const doJump = () => {
    const st = s.current
    if (st.fired) return
    if (st.y > 0.5) {
      // 还在空中：记下来，落地立刻起跳，不会吞输入
      st.buffer = 0.18
      return
    }
    st.vy = JUMP_V
    st.y = 1
    st.jumping = true
    st.buffer = 0
    st.everJumped = true
    sound.play('soft')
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
      st.hitFlash = Math.max(0, st.hitFlash - dt * 2.4)
      st.splash = Math.max(0, st.splash - dt * 2.2)
      st.passT = Math.max(0, st.passT - dt)
      st.buffer = Math.max(0, st.buffer - dt)

      // 起跳积分
      st.vy -= GRAVITY * dt
      st.y += st.vy * dt
      if (st.y <= 0) {
        st.y = 0
        st.vy = 0
        st.jumping = false
        if (st.buffer > 0) {
          st.vy = JUMP_V
          st.y = 1
          st.jumping = true
          st.buffer = 0
        }
      }

      // 生成水洼
      st.nextObs -= dt
      if (st.nextObs <= 0) {
        st.nextObs = 1.0 + Math.random() * 0.45
        st.obs.push({ id: st.nextId++, x: 108, hit: false, cleared: false })
      }

      for (const o of st.obs) {
        o.x -= 40 * dt
        // 水洼压到脚下这一下：看脚有没有离地
        if (!o.hit && !o.cleared && Math.abs(o.x - RUNNER_X) < 5) {
          if (st.y > 6) {
            o.cleared = true
            st.splash = 1
            st.passT = 0.8
            st.passId += 1
            st.pos = Math.min(100, st.pos + 20)
          } else {
            o.hit = true
            st.pos = Math.max(0, st.pos - 20)
            st.hitFlash = 1
            sound.play('soft')
          }
        }
      }
      st.obs = st.obs.filter((o) => o.x > -8)

      if (st.pos >= 100) {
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
      doJump()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current
  const airborne = st.y > 1

  return (
    <div
      className="game game--rain"
      onClick={(e) => {
        e.stopPropagation()
        doJump()
      }}
    >
      <img className="game__bg" src="/assets/ch2/2.4-street.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="rain">
        {/* 地面线：人和水洼都踩在这条线上 */}
        <div className="rain__ground" style={{ bottom: `${GROUND}%` }} />

        {st.obs.map((o) => (
          <i
            key={o.id}
            className={`rain__puddle${o.hit ? ' is-hit' : ''}${o.cleared ? ' is-cleared' : ''}`}
            style={{ left: `${o.x}%`, bottom: `${GROUND}%` }}
          />
        ))}

        <div
          className={`runner${airborne ? ' is-air' : ''}${st.hitFlash > 0.5 ? ' is-stumble' : ''}`}
          style={{ left: `${RUNNER_X}%`, bottom: `${GROUND + st.y}%` }}
        >
          <span className="runner__shadow" style={{ transform: `scaleX(${1 - st.y / 30})` }} />
          <svg viewBox="0 0 56 96" className="runner__svg" aria-hidden>
            <circle cx="30" cy="14" r="9" fill="currentColor" />
            <path
              d="M30 24 L30 52 M30 52 L18 76 M30 52 L44 74 M30 30 L14 42 M30 30 L46 40"
              stroke="currentColor"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>

        {st.splash > 0.3 && (
          <div className="rain__splash" style={{ left: `${RUNNER_X}%`, bottom: `${GROUND}%` }} />
        )}

        {st.passT > 0 && (
          <span
            key={st.passId}
            className="rain__pass"
            style={{ left: `${RUNNER_X + 5}%`, bottom: `${GROUND + st.y + 16}%` }}
          >
            PASS
          </span>
        )}

        <div className="rain__bar">
          <span className="rain__bar-label">小吉</span>
          <div className="rain__bar-track">
            <i style={{ width: `${clamp(st.pos, 0, 100)}%` }} />
          </div>
          <span className="rain__bar-label">小布家</span>
        </div>
      </div>

      <p className="game__hint">按空格起跳 · 跳过水洼 +20%，踩到 -20%，满 100% 就算跑到</p>
      {st.done && <div className="game__done">到了</div>}
    </div>
  )
}
