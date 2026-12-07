import { useEffect, useRef, useState } from 'react'
import type { MinigameProps } from './registry'

const GLYPHS = ['✦', '❖\uFE0E', '☾\uFE0E', '✎\uFE0E', '✉\uFE0E', '☂\uFE0E']

interface Card {
  id: number
  g: string
  matched: boolean
}

function makeCards(): Card[] {
  const deck: Card[] = GLYPHS.flatMap((g, i) => [
    { id: i * 2, g, matched: false },
    { id: i * 2 + 1, g, matched: false },
  ])
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = deck[i]
    deck[i] = deck[j]
    deck[j] = t
  }
  return deck
}

export function Memory({ onWin }: MinigameProps) {
  const [cards, setCards] = useState<Card[]>(() => makeCards())
  const [open, setOpen] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const lock = useRef(false)
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current) return
    if (cards.length > 0 && cards.every((c) => c.matched)) {
      fired.current = true
      const t = window.setTimeout(onWin, 520)
      return () => window.clearTimeout(t)
    }
    return undefined
  }, [cards, onWin])

  function click(i: number) {
    if (lock.current) return
    if (open.includes(i)) return
    if (cards[i].matched) return

    const next = [...open, i]
    setOpen(next)

    if (next.length < 2) return

    const [a, b] = next
    setMoves((m) => m + 1)
    lock.current = true

    if (cards[a].g === cards[b].g) {
      window.setTimeout(() => {
        setCards((cs) => cs.map((c, idx) => (idx === a || idx === b ? { ...c, matched: true } : c)))
        setOpen([])
        lock.current = false
      }, 380)
    } else {
      window.setTimeout(() => {
        setOpen([])
        lock.current = false
      }, 760)
    }
  }

  const found = cards.filter((c) => c.matched).length / 2

  return (
    <div className="mem">
      <div className="mem__hud">
        <span>
          已配成 <b>{found}</b> / {GLYPHS.length} 对
        </span>
        <span>
          翻动 <b>{moves}</b> 次
        </span>
      </div>

      <div className="mem__grid">
        {cards.map((card, i) => {
          const shown = card.matched || open.includes(i)
          return (
            <button
              key={card.id}
              type="button"
              className={[
                'mem__card',
                shown ? 'is-open' : '',
                card.matched ? 'is-matched' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => click(i)}
              aria-label={shown ? '已翻开' : '未翻开'}
            >
              <span className="mem__face">{shown ? card.g : ''}</span>
            </button>
          )
        })}
      </div>

      <p className="mg__hint">记住每一张脸的位置。它们都长得像他，但只有成对的才是真的。</p>
    </div>
  )
}
