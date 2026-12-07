import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'

/* 第四关的三个小游戏：打气球、UNO、夜市跑腿 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/* ================= 4.2 打气球 ================= */

const SHOTS = 10

export function ShootingGallery({ onDone }: { onDone: (hits: number) => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    aim: 0.5,
    dir: 1,
    speed: 0.9,
    shots: 0,
    hits: 0,
    flash: 0,
    done: false,
    fired: false,
  })

  const shoot = () => {
    const st = s.current
    if (st.fired || st.shots >= SHOTS) return
    st.shots += 1
    // 直接量屏幕上的位置来判定：眼睛看到压线了，就算打中
    const aimEl = document.querySelector('.shoot__aim')
    const zoneEl = document.querySelector('.shoot__target')
    let hit: boolean
    if (aimEl && zoneEl) {
      const a = aimEl.getBoundingClientRect()
      const z = zoneEl.getBoundingClientRect()
      const center = a.left + a.width / 2
      hit = center >= z.left && center <= z.right
    } else {
      hit = Math.abs(st.aim - 0.5) < 0.085
    }
    if (hit) {
      st.hits += 1
      st.flash = 1
      sound.play('chime')
    } else {
      st.flash = -1
      sound.play('soft')
    }
    st.speed = Math.min(1.5, st.speed + 0.06) // 越打越快
    if (st.shots >= SHOTS) {
      st.done = true
      st.fired = true
      const hits = st.hits
      window.setTimeout(() => onDone(hits), 1000)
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
      st.aim += st.dir * st.speed * dt
      if (st.aim >= 1) {
        st.aim = 1
        st.dir = -1
      } else if (st.aim <= 0) {
        st.aim = 0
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
      shoot()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current

  return (
    <div
      className="game game--shoot"
      onClick={(e) => {
        e.stopPropagation()
        shoot()
      }}
    >
      <img className="game__bg" src="/assets/ch4/4.2-shooting.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="shoot">
        <p className="shoot__hud">
          第 <b>{Math.min(st.shots + (st.done ? 0 : 1), SHOTS)}</b> / {SHOTS} 发 · 命中 <b>{st.hits}</b>
        </p>
        <div className="shoot__track">
          <div className="shoot__target" />
          <div className="shoot__aim" style={{ left: `${st.aim * 100}%` }} />
        </div>
        <p className={`shoot__judge${st.flash > 0 ? ' is-ok' : st.flash < 0 ? ' is-bad' : ''}`}>
          {st.flash > 0 ? '打中了！' : st.flash < 0 ? '打偏了' : '准星进红心时按空格'}
        </p>
      </div>

      <p className="game__hint">按空格 / 点击画面开枪 · 一共十发</p>
      {st.done && <div className="game__done">十发打完</div>}
    </div>
  )
}

/* ================= 4.4 UNO ================= */

type Card = { color: number; num: number }

const COLORS = ['#d94f4f', '#e0b93f', '#4fa86b', '#4f74c9']
const DECK: Card[] = []
for (let c = 0; c < 4; c += 1) for (let num2 = 0; num2 <= 9; num2 += 1) DECK.push({ color: c, num: num2 })

const draw = (): Card => DECK[Math.floor(Math.random() * DECK.length)]

export function Uno({ onDone }: { onDone: () => void }) {
  const [hand, setHand] = useState<Card[]>(() => Array.from({ length: 5 }, draw))
  const [top, setTop] = useState<Card>(draw)
  const [rivals, setRivals] = useState([5, 5, 5])
  const [msg, setMsg] = useState('出一张同色或同数字的牌')
  const [over, setOver] = useState(false)
  const fired = useRef(false)

  const playable = (c: Card) => c.color === top.color || c.num === top.num

  const tick = (r: number[]) => {
    // 对手随机进展，谁先出完谁赢
    const next = r.map((n2) => Math.max(0, n2 - (Math.random() < 0.45 ? 1 : 0)))
    setRivals(next)
    if (next.some((v) => v <= 0) && !fired.current) {
      fired.current = true
      setOver(true)
      setMsg('有人出完了')
      sound.play('soft')
      window.setTimeout(onDone, 1200)
    }
  }

  useEffect(() => {
    if (over) return
    const t = window.setInterval(() => {
      setRivals((r) => {
        const next = r.map((n2) => Math.max(0, n2 - (Math.random() < 0.4 ? 1 : 0)))
        if (next.some((v) => v <= 0) && !fired.current) {
          fired.current = true
          setOver(true)
          setMsg('有人出完了')
          window.setTimeout(onDone, 1200)
        }
        return next
      })
    }, 1500)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  const play = (i: number) => {
    if (over) return
    const c = hand[i]
    if (!playable(c)) {
      setMsg('只能出同色或同数字')
      sound.play('soft')
      return
    }
    const next = hand.filter((_, k) => k !== i)
    setHand(next)
    setTop(c)
    setMsg('出得漂亮')
    sound.play('soft')
    if (next.length === 0) {
      fired.current = true
      setOver(true)
      setMsg('你先出完了！')
      window.setTimeout(onDone, 1200)
      return
    }
    tick(rivals)
  }

  return (
    <div className="game game--uno" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch4/4.3-cards.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="uno">
        <div className="uno__rivals">
          {rivals.map((r, i) => (
            <span key={i} className="uno__rival">
              同事{'ABC'[i]} · {r} 张
            </span>
          ))}
        </div>

        <div className="uno__table">
          <div className="uno__card" style={{ background: COLORS[top.color] }}>
            <span>{top.num}</span>
          </div>
        </div>

        <p className="uno__msg">{msg}</p>

        {!hand.some(playable) && !over && (
          <button
            type="button"
            className="uno__draw"
            onClick={() => {
              setHand((h) => [...h, draw()])
              setMsg('手上没有能出的，抽一张')
              sound.play('soft')
            }}
          >
            抽一张
          </button>
        )}

        <div className="uno__hand">
          {hand.map((c, i) => (
            <button
              key={`${c.color}-${c.num}-${i}`}
              type="button"
              className={`uno__card uno__card--btn${playable(c) ? ' is-ok' : ''}`}
              style={{ background: COLORS[c.color] }}
              onClick={() => play(i)}
            >
              <span>{c.num}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="game__hint">点一张能出的牌（同色或同数字）· 先出完的赢</p>
      {over && <div className="game__done">{msg}</div>}
    </div>
  )
}

/* ================= 4.5 夜市跑腿 ================= */

const STALLS = ['烤串', '奶茶', '章鱼烧', '糖葫芦', '炒面']

export function FoodRun({ onDone }: { onDone: () => void }) {
  const [order, setOrder] = useState<string[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [timeLeft, setTimeLeft] = useState(30)
  const [msg, setMsg] = useState('按单子上的顺序买')
  const fired = useRef(false)

  useEffect(() => {
    const want: string[] = []
    while (want.length < 3) {
      const s = STALLS[Math.floor(Math.random() * STALLS.length)]
      if (!want.includes(s)) want.push(s)
    }
    setOrder(want)
  }, [])

  useEffect(() => {
    if (fired.current) return
    const t = window.setInterval(() => {
      setTimeLeft((v) => {
        if (v <= 1) {
          window.clearInterval(t)
          return 0
        }
        return v - 1
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [])

  useEffect(() => {
    if (fired.current) return
    if (picked.length === order.length && order.length > 0) {
      fired.current = true
      sound.play('chime')
      window.setTimeout(onDone, 900)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, order])

  useEffect(() => {
    if (timeLeft === 0 && !fired.current) {
      fired.current = true
      window.setTimeout(onDone, 900)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft])

  const pick = (s: string) => {
    if (fired.current) return
    if (order[picked.length] === s) {
      setPicked((p) => [...p, s])
      setMsg('对了，下一家')
      sound.play('soft')
    } else {
      setPicked([])
      setMsg('买错了，重新来')
      sound.play('flash')
    }
  }

  return (
    <div className="game game--food" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch4/4.5-street.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="food">
        <p className="food__timer">还剩 {timeLeft} 秒</p>
        <p className="food__order">
          单子：{order.map((o, i) => (
            <span key={o} className={i < picked.length ? 'is-done' : ''}>
              {o}
            </span>
          ))}
        </p>
        <p className="food__msg">{msg}</p>
        <div className="food__stalls">
          {STALLS.map((s) => (
            <button key={s} type="button" className="food__stall" onClick={() => pick(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="game__hint">照着单子依次点摊位 · 点错要从头来</p>
      {picked.length === order.length && order.length > 0 && (
        <div className="game__done">买齐了</div>
      )}
    </div>
  )
}
