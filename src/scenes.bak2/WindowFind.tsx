import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'

/* 6.2 公交车窗外找东西（静态找茬）
   车窗定格一帧，画面里藏着 8 个小物件。按清单把它们一个个点出来。
   90 秒内全找到就算完成；时间到则直接结束。 */

const LIMIT = 60

interface Item {
  id: string
  name: string
  emoji: string
  x: number
  y: number
  scale?: number
  rot?: number
}

/* 坐标按背景图（16:9）的百分比摆放，尽量贴着画面里的真实位置 */
const ITEMS: Item[] = [
  { id: 'lamp', name: '街灯', emoji: '💡', x: 21, y: 23 },
  { id: 'car', name: '白色轿车', emoji: '🚙', x: 29.5, y: 57 },
  { id: 'sign', name: '黄招牌', emoji: '🪧', x: 64, y: 42 },
  { id: 'bus', name: '公交车', emoji: '🚌', x: 24, y: 53 },
  { id: 'light', name: '红绿灯', emoji: '🚦', x: 43, y: 44 },
  { id: 'scooter', name: '摩托车', emoji: '🛵', x: 68, y: 58 },
  { id: 'umbrella', name: '撑伞的人', emoji: '☂️', x: 44, y: 57 },
  { id: 'tree', name: '行道树', emoji: '🌳', x: 79, y: 27 },
]

export function WindowFind({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [found, setFound] = useState<string[]>([])
  const [time, setTime] = useState(LIMIT)
  const [over, setOver] = useState(false)
  const fired = useRef(false)
  const timeR = useRef(LIMIT)

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (fired.current) return
      timeR.current -= dt
      setTime(timeR.current)
      if (timeR.current <= 0) {
        fired.current = true
        setOver(true)
        window.setTimeout(onDone, 1500)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const hit = (it: Item) => {
    if (fired.current || found.includes(it.id)) return
    const next = [...found, it.id]
    setFound(next)
    sound.play('chime')
    if (next.length === ITEMS.length) {
      fired.current = true
      window.setTimeout(() => {
        setOver(true)
        window.setTimeout(onDone, 1400)
      }, 600)
    }
  }

  const ts = Math.max(0, Math.ceil(time))

  return (
    <div className="wf" onClick={(e) => e.stopPropagation()}>
      <div className="wf__hud">
        <span className={ts <= 15 ? 'is-urgent' : ''}>还剩 {ts} 秒</span>
        <span>找到 {found.length} / {ITEMS.length}</span>
      </div>

      <div className="wf__scene">
        <img className="wf__bg" src="/assets/ch6/6.2-window.jpg" alt="" draggable={false} />
        <div className="wf__glass" />

        {ITEMS.map((it) => {
          const has = found.includes(it.id)
          return (
            <button
              key={it.id}
              type="button"
              className={`wf__item${has ? ' is-found' : ''}`}
              style={{
                left: `${it.x}%`,
                top: `${it.y}%`,
                transform: `translate(-50%, -50%) scale(${(it.scale ?? 1) * (has ? 0.7 : 1)}) rotate(${it.rot ?? 0}deg)`,
              }}
              onClick={(e) => {
                e.stopPropagation()
                hit(it)
              }}
              aria-label={it.name}
            >
              <i className="wf__ring" />
            </button>
          )
        })}
      </div>

      <div className="wf__list">
        {ITEMS.map((it) => (
          <span key={it.id} className={found.includes(it.id) ? 'is-done' : ''}>
            {it.emoji} {it.name}
          </span>
        ))}
      </div>

      <p className="wf__hint">车窗定住的那一帧里藏着 8 样东西 · 按下面的清单把它们点出来</p>

      {over && (
        <div className="wf__result">
          <p>{found.length === ITEMS.length ? '全找到了' : '时间到'}</p>
          <b>{found.length} / {ITEMS.length}</b>
          {onRestart && (
            <button type="button" className="btn" onClick={onRestart}>
              再来一次
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={onDone}>
            继续
          </button>
        </div>
      )}
    </div>
  )
}
