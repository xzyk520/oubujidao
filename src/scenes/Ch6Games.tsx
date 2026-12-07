import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'

/* 6.2 窗外找东西
   车在开，窗外的东西一样样过去。按图标找，不是按文字找。 */

type Kind =
  | 'lamp'
  | 'mailbox'
  | 'cat'
  | 'bike'
  | 'clothes'
  | 'fruit'
  | 'door'
  | 'store'

const KINDS: Kind[] = ['lamp', 'mailbox', 'cat', 'bike', 'clothes', 'fruit', 'door', 'store']

function Icon({ kind }: { kind: Kind }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const }
  switch (kind) {
    case 'lamp':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 21V9" {...s} />
          <path d="M8 9h8l-2-5H10z" {...s} />
        </svg>
      )
    case 'mailbox':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M6 21V10a6 6 0 0 1 12 0v11z" {...s} />
          <path d="M9 13h6" {...s} />
        </svg>
      )
    case 'cat':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M5 10l1-5 4 3h4l4-3 1 5v6a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z" {...s} />
        </svg>
      )
    case 'bike':
      return (
        <svg viewBox="0 0 24 24">
          <circle cx="6" cy="16" r="4" {...s} />
          <circle cx="18" cy="16" r="4" {...s} />
          <path d="M6 16l5-7h4l3 7" {...s} />
        </svg>
      )
    case 'clothes':
      return (
        <svg viewBox="0 0 24 24">
          <path d="M8 4l4 2 4-2 4 4-3 3v9H7v-9L4 8z" {...s} />
        </svg>
      )
    case 'fruit':
      return (
        <svg viewBox="0 0 24 24">
          <circle cx="8" cy="15" r="4" {...s} />
          <circle cx="16" cy="15" r="4" {...s} />
          <circle cx="12" cy="8" r="4" {...s} />
        </svg>
      )
    case 'door':
      return (
        <svg viewBox="0 0 24 24">
          <rect x="6" y="3" width="12" height="18" rx="1" {...s} />
          <circle cx="15" cy="12" r="1" fill="currentColor" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24">
          <path d="M4 9h16v12H4z" {...s} />
          <path d="M3 9l2-5h14l2 5" {...s} />
        </svg>
      )
  }
}

interface Thing {
  id: number
  kind: Kind
  x: number
  y: number
}

export function WindowGame({ onDone }: { onDone: () => void }) {
  const [found, setFound] = useState<Kind[]>([])
  const [order, setOrder] = useState<Kind[]>([])
  const [pos, setPos] = useState<Thing[]>([])
  const idRef = useRef(1)
  const fired = useRef(false)

  useEffect(() => {
    const pool = [...KINDS].sort(() => Math.random() - 0.5)
    setOrder(pool.slice(0, 5))
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (fired.current) return
      setPos((prev) => {
        const moved = prev.map((p) => ({ ...p, x: p.x - 15 * dt })).filter((p) => p.x > -10)
        const onScreen = new Set(moved.map((p) => p.kind))
        const rightmost = moved.length ? Math.max(...moved.map((p) => p.x)) : -99
        if (rightmost < 86 && Math.random() < dt * 3) {
          const pool = KINDS.filter((k) => !onScreen.has(k))
          if (pool.length > 0) {
            const band = idRef.current % 3
            moved.push({
              id: idRef.current++,
              kind: pool[Math.floor(Math.random() * pool.length)],
              x: 108,
              y: 26 + band * 17 + Math.random() * 5,
            })
          }
        }
        return moved
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const click = (kind: Kind, id: number) => {
    if (fired.current) return
    if (!order.includes(kind) || found.includes(kind)) {
      sound.play('soft')
      return
    }
    const next = [...found, kind]
    setFound(next)
    setPos((prev) => prev.filter((p) => p.id !== id))
    sound.play('chime')
    if (next.length >= order.length && order.length > 0) {
      fired.current = true
      window.setTimeout(onDone, 900)
    }
  }

  return (
    <div className="game" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch6/6.2-window.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      {pos.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`win__thing${order.includes(p.kind) && !found.includes(p.kind) ? ' is-target' : ''}`}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
          onClick={() => click(p.kind, p.id)}
          aria-label="窗外的东西"
        >
          <Icon kind={p.kind} />
        </button>
      ))}

      <div className="win__hud">
        <span>要找：</span>
        {order.map((k) => (
          <span key={k} className={`win__slot${found.includes(k) ? ' is-done' : ''}`}>
            <Icon kind={k} />
          </span>
        ))}
      </div>

      <p className="game__hint">点窗外飘过的那些东西 · 找齐上面五个</p>
      {found.length >= order.length && order.length > 0 && (
        <div className="game__done">都看到了</div>
      )}
    </div>
  )
}
