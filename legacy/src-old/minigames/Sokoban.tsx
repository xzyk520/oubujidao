import { useEffect, useMemo, useRef, useState } from 'react'
import type { MinigameProps } from './registry'

const LEVEL = [
  '#########',
  '#       #',
  '#  .$   #',
  '#   @   #',
  '#  .$   #',
  '#       #',
  '#########',
]

interface LState {
  player: { r: number; c: number }
  boxes: string[]
}

interface Level {
  walls: Set<string>
  targets: Set<string>
  boxes: string[]
  player: { r: number; c: number }
  rows: number
  cols: number
}

function parseLevel(rows: string[]): Level {
  const walls = new Set<string>()
  const targets = new Set<string>()
  const boxes: string[] = []
  let player = { r: 0, c: 0 }

  rows.forEach((row, r) => {
    row.split('').forEach((ch, c) => {
      const key = `${r},${c}`
      if (ch === '#') walls.add(key)
      if (ch === '.' || ch === '*' || ch === '+') targets.add(key)
      if (ch === '$' || ch === '*') boxes.push(key)
      if (ch === '@' || ch === '+') player = { r, c }
    })
  })

  return { walls, targets, boxes, player, rows: rows.length, cols: rows[0].length }
}

interface Session extends LState {
  steps: number
  history: LState[]
}

export function Sokoban({ onWin }: MinigameProps) {
  const level = useMemo(() => parseLevel(LEVEL), [])
  const initial: Session = {
    player: level.player,
    boxes: level.boxes,
    steps: 0,
    history: [],
  }

  const [s, setS] = useState<Session>(initial)
  const sRef = useRef<Session>(initial)
  const done = useRef(false)

  const commit = (n: Session) => {
    sRef.current = n
    setS(n)
  }

  function move(dr: number, dc: number) {
    if (done.current) return
    const cur = sRef.current
    const nr = cur.player.r + dr
    const nc = cur.player.c + dc
    const nk = `${nr},${nc}`
    if (level.walls.has(nk)) return

    let boxes = cur.boxes
    if (boxes.includes(nk)) {
      const bk = `${nr + dr},${nc + dc}`
      if (level.walls.has(bk) || boxes.includes(bk)) return
      boxes = boxes.map((b) => (b === nk ? bk : b))
    }

    commit({
      player: { r: nr, c: nc },
      boxes,
      steps: cur.steps + 1,
      history: [...cur.history, { player: cur.player, boxes: cur.boxes }],
    })

    if (boxes.length === level.targets.size && boxes.every((b) => level.targets.has(b))) {
      done.current = true
      window.setTimeout(onWin, 360)
    }
  }

  function undo() {
    const cur = sRef.current
    if (!cur.history.length || done.current) return
    const prev = cur.history[cur.history.length - 1]
    commit({
      player: prev.player,
      boxes: prev.boxes,
      steps: Math.max(0, cur.steps - 1),
      history: cur.history.slice(0, -1),
    })
  }

  function reset() {
    done.current = false
    commit(initial)
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault()
          move(-1, 0)
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault()
          move(1, 0)
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault()
          move(0, -1)
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault()
          move(0, 1)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  const onTarget = new Set(s.boxes.filter((b) => level.targets.has(b)))
  const boxSet = new Set(s.boxes)

  return (
    <div className="sok">
      <div className="sok__board" style={{ gridTemplateColumns: `repeat(${level.cols}, 1fr)` }}>
        {Array.from({ length: level.rows }, (_, r) =>
          Array.from({ length: level.cols }, (_, c) => {
            const key = `${r},${c}`
            const isWall = level.walls.has(key)
            const isTarget = level.targets.has(key)
            const hasBox = boxSet.has(key)
            const isPlayer = s.player.r === r && s.player.c === c
            const cls = [
              'sok__cell',
              isWall ? 'is-wall' : 'is-floor',
              isTarget ? 'is-target' : '',
              hasBox ? (onTarget.has(key) ? 'is-box is-box--done' : 'is-box') : '',
              isPlayer ? 'is-player' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return <div key={key} className={cls} />
          }),
        )}
      </div>

      <div className="sok__side">
        <div className="sok__counts">
          <span>
            步数 <b>{s.steps}</b>
          </span>
          <span>
            归位 <b>{onTarget.size}</b> / {level.targets.size}
          </span>
        </div>
        <div className="pad">
          <button type="button" className="pad__btn pad__btn--up" onClick={() => move(-1, 0)} aria-label="上">
            ▲
          </button>
          <button type="button" className="pad__btn pad__btn--left" onClick={() => move(0, -1)} aria-label="左">
            ◀
          </button>
          <button type="button" className="pad__btn pad__btn--down" onClick={() => move(1, 0)} aria-label="下">
            ▼
          </button>
          <button type="button" className="pad__btn pad__btn--right" onClick={() => move(0, 1)} aria-label="右">
            ▶
          </button>
        </div>
        <div className="sok__actions">
          <button type="button" className="btn btn--ghost" onClick={undo} disabled={!s.history.length}>
            撤销
          </button>
          <button type="button" className="btn btn--ghost" onClick={reset}>
            重来
          </button>
        </div>
      </div>
    </div>
  )
}
