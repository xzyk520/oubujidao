import { MiniResult } from './MiniResult'
import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'
import { sfx, type AmbName } from '../sfx'
import { voiceFor } from '../voice'
import { useTypewriter } from '../useTypewriter'

/* 第二关的三个小游戏：纸船比赛、雨中奔跑、打包旧物 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/* ---------------- 2.3 纸船比赛 ---------------- */

interface BoatProps {
  onDone: (user?: boolean) => void
}

export function BoatRace({ onDone }: BoatProps) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    t: 0,
    me: 0,
    rival: 0,
    combo: 0, // 下一次该按哪边：0 左，1 右；-1 表示随便
    last: -1,
    stones: [] as { id: number; x: number; y: number; hit: boolean }[],
    boostUntil: 0,
    bump: 0,
    spike: 0,
    done: false,
    fired: false,
  })

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let spawn = 0
    let sid = 1
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = s.current
      if (st.fired) return

      st.t += dt
      // 玩家：踩准左右交替才推得动
      // 匀速前进：刚划过是快档，停手就降到慢档，没有突兀的跳变
      const fast = performance.now() < st.boostUntil
      st.me = Math.min(99, st.me + (fast ? 6.4 : 1.25) * dt)
      // 小布稳定推进，整局约 22 秒到岸
      st.rival += (100 / 15) * dt

      st.bump = Math.max(0, st.bump - dt)
      st.spike = Math.max(0, st.spike - dt)

      // 小石子顺流飘过来
      spawn += dt
      if (spawn > 1.5) {
        spawn = 0
        st.stones.push({ id: sid++, x: 112, y: 34 + Math.random() * 40, hit: false })
      }
      const keep: typeof st.stones = []
      for (const o of st.stones) {
        o.x -= (26 + st.me * 0.5) * dt * 1.6
        if (o.x < 34 && o.x > 22 && !o.hit) {
          o.hit = true
          st.bump = 1
          st.spike = 1
          st.me = Math.max(0, st.me - 1.6)
          sound.play('soft')
        }
        if (o.x > -8) keep.push(o)
      }
      st.stones = keep

      // 小布先到，这一局无论如何都是他赢
      if (st.rival >= 100) {
        st.fired = true
        st.done = true
        window.setTimeout(onDone, 1600)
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
      const k = e.key.toLowerCase()
      let side: 0 | 1 | null = null
      if (k === 'a' || k === 'arrowleft') side = 0
      else if (k === 'd' || k === 'arrowright') side = 1
      if (side === null) return
      e.preventDefault()
      const st = s.current
      if (st.fired) return
      if (st.last !== side) {
        st.last = side
        st.combo = 1
        st.boostUntil = performance.now() + 1200
        sound.play('chime')
      } else {
        // 同一边连按，桨打空
        st.combo = -1
        sound.play('soft')
      }
      force()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const st = s.current
  const meLead = st.me - st.rival

  return (
    <div className="game game--boat" onClick={(e) => e.stopPropagation()}>
      <div className="bt2__bg" />

      <div className="bt2">
        <div className="bt2__hud">
          <div className="bt2__row">
            <span className="bt2__name">小吉</span>
            <div className="bt2__bar">
              <i style={{ width: `${clamp(st.me, 0, 100)}%` }} className="bt2__fill" />
            </div>
          </div>
          <div className="bt2__row">
            <span className="bt2__name">小布</span>
            <div className="bt2__bar">
              <i style={{ width: `${clamp(st.rival, 0, 100)}%` }} className="bt2__fill is-rival" />
            </div>
          </div>
          <p className="bt2__gap">
            {meLead >= 0 ? `领先 ${(meLead / 10).toFixed(1)} 米` : `落后 ${(-meLead / 10).toFixed(1)} 米`}
          </p>
        </div>

        <div className={`bt2__water${st.bump > 0 ? ' is-bump' : ''}`}>
          <div className="bt2__wave" />
          <div className="bt2__wave bt2__wave--b" />
          <i className="bt2__lane-rope" style={{ bottom: '17%' }} />
          <i className="bt2__lane-rope" style={{ bottom: '37%' }} />

          {st.stones.map((o) => (
            <span key={o.id} className="bt2__stone" style={{ left: `${o.x}%`, top: `${o.y}%` }} />
          ))}


          <div
            className="bt2__boat bt2__boat--me"
            style={{ bottom: '34%', left: `${8 + clamp(st.me, 0, 100) * 0.72}%` }}
          >
            <i className="bt2__wake" />
            <i className={`bt2__ring${performance.now() < st.boostUntil ? ' is-fast' : ''}`} />
            <b className="bt2__tag bt2__tag--me">小吉</b>
            <svg viewBox="0 0 120 70">
              <path d="M6 44 L114 44 L92 62 L28 62 Z" fill="#f4ead6" />
              <path d="M60 6 L60 44 L20 44 Z" fill="#fffaf0" />
              <path d="M60 12 L60 44 L98 44 Z" fill="#efe4cd" />
            </svg>
          </div>

          <div
            className="bt2__boat bt2__boat--rival"
            style={{ bottom: '14%', left: `${8 + clamp(st.rival, 0, 100) * 0.72}%` }}
          >
            <b className="bt2__tag bt2__tag--rival">小布</b>
            <svg viewBox="0 0 120 70">
              <path d="M6 44 L114 44 L92 62 L28 62 Z" fill="#e8eef0" />
              <path d="M60 6 L60 44 L20 44 Z" fill="#f7fbfc" />
              <path d="M60 12 L60 44 L98 44 Z" fill="#dde7ea" />
            </svg>
          </div>
        </div>

        <div className="bt2__keys">
          <button type="button" className={`bt2__key${st.last === 0 ? ' is-hot' : ''}`} onClick={() => {
            const cur = s.current
            if (cur.fired) return
            if (cur.last !== 0) { cur.last = 0; cur.combo = 1; cur.me += 0.55; sound.play('chime') }
            else { cur.combo = -1; sound.play('soft') }
            force()
          }}>A</button>
          <span className="bt2__sep">交替</span>
          <button type="button" className={`bt2__key${st.last === 1 ? ' is-hot' : ''}`} onClick={() => {
            const cur = s.current
            if (cur.fired) return
            if (cur.last !== 1) { cur.last = 1; cur.combo = 1; cur.me += 0.55; sound.play('chime') }
            else { cur.combo = -1; sound.play('soft') }
            force()
          }}>D</button>
        </div>

        <p className="game__hint" data-paper-hud="hint">A / D 交替划桨 · 别撞上水里的石子</p>
      </div>

      {st.done && (
        <div className="game__done">
          <span>小布先到了</span>
        </div>
      )}
    </div>
  )
}

/* ---------------- 2.4 雨中奔跑 ---------------- */

export function RainRun({ onDone }: BoatProps) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const s = useRef({
    t: 0,
    pos: 0,
    y: 0,
    vy: 0,
    obs: [] as { id: number; x: number; hit: boolean }[],
    nextObs: 1.2,
    nextId: 1,
    done: false,
    fired: false,
  })

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = s.current
      if (st.fired) return

      st.t += dt
      st.pos += 9 * dt
      st.vy -= 34 * dt
      st.y = Math.max(0, st.y + st.vy * dt)
      if (st.y === 0) st.vy = 0

      st.nextObs -= dt
      if (st.nextObs <= 0) {
        st.nextObs = 0.85 + Math.random() * 0.5
        st.obs.push({ id: st.nextId++, x: 108, hit: false })
      }
      for (const o of st.obs) {
        o.x -= 40 * dt
        if (!o.hit && o.x < 26 && o.x > 12 && st.y < 5) {
          o.hit = true
          st.pos = Math.max(0, st.pos - 4)
          sound.play('soft')
        }
      }
      st.obs = st.obs.filter((o) => o.x > -10)

      if (st.pos >= 100 || st.t > 24) {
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
    const jump = (e: KeyboardEvent) => {
      if (e.key !== ' ') return
      e.preventDefault()
      const st = s.current
      if (st.fired || st.y > 0) return
      st.vy = 13
      st.y = 0.1
      sound.play('soft')
    }
    window.addEventListener('keydown', jump)
    return () => window.removeEventListener('keydown', jump)
  }, [])

  const st = s.current

  return (
    <div
      className="game game--rain"
      onClick={(e) => {
        e.stopPropagation()
        const c = s.current
        if (!c.fired && c.y === 0) {
          c.vy = 13
          c.y = 0.1
        }
      }}
    >
      <img className="game__bg" src="/assets/ch2/2.4-street.jpg" alt="" draggable={false} />
      <div className="game__veil" />
      <div className="rain">
        {st.obs.map((o) => (
          <i key={o.id} className="rain__puddle" style={{ left: `${o.x}%` }} />
        ))}
        <div className="rain__runner" style={{ bottom: `${18 + st.y * 2.2}%` }}>
          <i className="rain__leg" />
          <i className="rain__body" />
        </div>
        <div className="rain__bar">
          <i style={{ width: `${clamp(st.pos, 0, 100)}%` }} />
        </div>
      </div>
      <p className="game__hint" data-paper-hud="hint">空格或点击 跳过水洼 · 踩到会慢下来</p>
      {st.done && <div className="game__done">到了</div>}
    </div>
  )
}

/* ---------------- 2.5 打包旧物 ---------------- */

const ITEMS = [
  {
    id: 'guitar',
    label: '吉他',
    image: '/assets/ch2/2.5-guitar.jpg',
    x: 58,
    y: 52,
    lines: [
      ['小吉', '哥，你在弹什么？'],
      ['小布', '我自己写的，好听吗？'],
      ['小吉', '还行吧。'],
      ['小布', '那我再写一首更好听的。'],
    ],
  },
  {
    id: 'bill',
    label: '旧账',
    image: '/assets/ch2/2.5-bill.jpg',
    x: 22,
    y: 74,
    lines: [
      ['母亲', '家里这个月的生活费少一些。', 'msg'],
      ['', '小布转账，放下手机。'],
    ],
  },
  {
    id: 'pc',
    label: '抽屉里的电脑',
    image: '/assets/ch2/2.5-computer.jpg',
    x: 32,
    y: 86,
    lines: [
      ['', '音乐学院的报名页面。'],
      ['', '收到家里的转账提醒，小布默默退出了报名界面。', 'msg'],
    ],
  },
  {
    id: 'keys',
    label: '车钥匙',
    image: '/assets/ch2/2.5-keys.jpg',
    x: 40,
    y: 78,
    lines: [
      ['小吉', '哥，你什么时候回来？'],
      ['小布', '很快。'],
      ['小吉', '真的吗？'],
      ['小布', '嗯。你要听话。'],
    ],
  },
]

export function Packing({ onDone, onRestart }: BoatProps & { onRestart: () => void }) {
  const [opened, setOpened] = useState<string[]>([])
  const [viewing, setViewing] = useState<string | null>(null)
  const [lineIdx, setLineIdx] = useState(0)

  const open = (id: string) => {
    sound.play('soft')
    setViewing(id)
    setOpened((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const current = ITEMS.find((i) => i.id === viewing)
  const curLine = current ? current.lines[Math.min(lineIdx, current.lines.length - 1)] : ['', '']
  const { shown: typedLine, done: lineDone, skip: skipLine } = useTypewriter(curLine[1])

  function advanceMemory() {
    if (!current) return
    if (!lineDone) {
      skipLine()
    } else if (lineIdx + 1 < current.lines.length) {
      setLineIdx(lineIdx + 1)
    } else {
      setViewing(null)
      setLineIdx(0)
    }
  }

  useEffect(() => {
    if (!current) return
    function onKey(event: KeyboardEvent) {
      if (event.code !== 'Space') return
      event.preventDefault()
      if (!event.repeat) advanceMemory()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // 每一句都配一次音（旧物的回忆对白）
  useEffect(() => {
    if (!current) return
    const [who, text, cue] = curLine as [string, string, string?]
    // 手机消息/转账提醒：这一句配上提示音
    if (cue === 'msg') sfx.hit('message')
    const clip = who ? voiceFor(who, text) : null
    if (!clip) return
    const a = new Audio(clip.src)
    a.volume = 0.92
    try {
      a.currentTime = clip.t
    } catch {
      /* 还没加载完就从头播 */
    }
    void a.play().catch(() => {})
    const id = window.setTimeout(() => a.pause(), Math.max(400, (clip.e - clip.t) * 1000) + 200)
    return () => {
      window.clearTimeout(id)
      a.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewing, lineIdx])

  /** 看到「吉他」这件旧物时，铺上哥哥弹的那段吉他；关掉卡片就把原来的环境音还回去 */
  const ambBefore = useRef<string | null>(null)
  useEffect(() => {
    if (viewing !== 'guitar') return
    ambBefore.current = sfx.debug().amb
    sfx.setDuck(false)
    sfx.setAmb('guitar')
    return () => {
      // 先恢复小游戏里的压低，再换回原来的环境音（换进来的音量才按压低后的算）
      sfx.setDuck(true)
      sfx.setAmb((ambBefore.current ?? null) as AmbName | null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewing])

  return (
    <div className="game game--pack" onClick={(e) => e.stopPropagation()}>
      <img
        className="game__bg"
        src={viewing ? (ITEMS.find((i) => i.id === viewing)?.image ?? '/assets/ch2/2.5-room.jpg') : '/assets/ch2/2.5-room.jpg'}
        alt=""
        draggable={false}
      />
      <div className="game__veil" />

      {!viewing &&
        ITEMS.map((it) => (
          <button
            key={it.id}
            type="button"
            className={`pack__item${opened.includes(it.id) ? ' is-open' : ''}`}
            style={{ left: `${it.x}%`, top: `${it.y}%` }}
            onClick={() => open(it.id)}
          >
            {it.label}
          </button>
        ))}

      <div className="pack__count">
        {opened.length} / {ITEMS.length}
      </div>

      {current && (
        <div
          className="pack__card"
          onClick={advanceMemory}
        >
          {(() => {
            const who = curLine[0]
            return (
              <div className="dialogue dialogue--inline">
                <div className="dialogue__inner">
                  {who && (
                    <div className="dialogue__name">
                      <span className="dialogue__who">{who}</span>
                      <span className="dialogue__tag">{current.label}</span>
                    </div>
                  )}
                  <p className="dialogue__text">{typedLine}{!lineDone && <span className="caret" />}</p>
                  <span className="dialogue__more">
                    {lineIdx + 1 < current.lines.length ? '点击或按空格继续' : '点击或按空格收起'}
                  </span>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {!viewing && opened.length === ITEMS.length && (
        <MiniResult game="packing" stats={[`看完 ${opened.length} / ${ITEMS.length} 件旧物`]}
          onReplay={onRestart} onContinue={() => onDone(true)}
        />
      )}

      {!viewing && opened.length < ITEMS.length && (
        <p className="game__hint" data-paper-hud="hint">点开四件旧物，看看它们背后的事</p>
      )}
    </div>
  )
}
