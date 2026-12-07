import { useRef, useState } from 'react'
import type { MinigameProps } from './registry'
import { sleep } from '../useTypewriter'

const SIZE = 8
const COLORS = 4
const TARGET_COLOR = 2
const TARGET_COUNT = 12
const MOVE_LIMIT = 18

type Board = number[][]

const randColor = () => Math.floor(Math.random() * COLORS)
const k = (r: number, c: number) => `${r},${c}`

function findMatches(b: Board): Set<string> {
  const out = new Set<string>()

  for (let r = 0; r < SIZE; r++) {
    let run = 1
    for (let c = 1; c <= SIZE; c++) {
      const same = c < SIZE && b[r][c] === b[r][c - 1]
      if (same) {
        run += 1
      } else {
        if (run >= 3) for (let i = c - run; i < c; i++) out.add(k(r, i))
        run = 1
      }
    }
  }

  for (let c = 0; c < SIZE; c++) {
    let run = 1
    for (let r = 1; r <= SIZE; r++) {
      const same = r < SIZE && b[r][c] === b[r - 1][c]
      if (same) {
        run += 1
      } else {
        if (run >= 3) for (let i = r - run; i < r; i++) out.add(k(i, c))
        run = 1
      }
    }
  }

  return out
}

function swapCells(b: Board, r1: number, c1: number, r2: number, c2: number): void {
  const t = b[r1][c1]
  b[r1][c1] = b[r2][c2]
  b[r2][c2] = t
}

function collapse(b: Board, removed: Set<string>): Board {
  const nb: Board = Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(0))
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1
    for (let r = SIZE - 1; r >= 0; r--) {
      if (!removed.has(k(r, c))) {
        nb[write][c] = b[r][c]
        write -= 1
      }
    }
    for (let r = write; r >= 0; r--) nb[r][c] = randColor()
  }
  return nb
}

function hasMove(b: Board): boolean {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (c + 1 < SIZE) {
        swapCells(b, r, c, r, c + 1)
        const ok = findMatches(b).size > 0
        swapCells(b, r, c, r, c + 1)
        if (ok) return true
      }
      if (r + 1 < SIZE) {
        swapCells(b, r, c, r + 1, c)
        const ok = findMatches(b).size > 0
        swapCells(b, r, c, r + 1, c)
        if (ok) return true
      }
    }
  }
  return false
}

function initBoard(): Board {
  for (let attempt = 0; attempt < 80; attempt++) {
    const b: Board = Array.from({ length: SIZE }, () =>
      Array.from({ length: SIZE }, () => randColor()),
    )
    if (findMatches(b).size === 0 && hasMove(b)) return b
  }
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => randColor()),
  )
}

export function Match3({ onWin, onLose }: MinigameProps) {
  const [board, setBoard] = useState<Board>(() => initBoard())
  const [moves, setMoves] = useState(MOVE_LIMIT)
  const [got, setGot] = useState(0)
  const [sel, setSel] = useState<{ r: number; c: number } | null>(null)
  const [popping, setPopping] = useState<Set<string>>(new Set())
  const [hint, setHint] = useState('交换相邻的两颗弹珠，凑成三颗同色')

  const boardRef = useRef(board)
  const movesRef = useRef(MOVE_LIMIT)
  const gotRef = useRef(0)
  const busy = useRef(false)
  const over = useRef(false)

  const commit = (b: Board) => {
    boardRef.current = b
    setBoard(b)
  }

  async function attemptSwap(a: { r: number; c: number }, b: { r: number; c: number }) {
    busy.current = true
    let cur: Board = boardRef.current.map((row) => row.slice())
    swapCells(cur, a.r, a.c, b.r, b.c)

    if (findMatches(cur).size === 0) {
      setHint('这样换不出三连')
      busy.current = false
      return
    }

    commit(cur)
    movesRef.current -= 1
    setMoves(movesRef.current)

    let gained = 0
    let guard = 0
    while (guard < 40) {
      guard += 1
      const m = findMatches(cur)
      if (m.size === 0) break

      m.forEach((key) => {
        const [r, c] = key.split(',').map(Number)
        if (cur[r][c] === TARGET_COLOR) gained += 1
      })

      setPopping(new Set(m))
      await sleep(140)

      cur = collapse(cur, m)
      commit(cur)
      setPopping(new Set())
      await sleep(110)
    }

    if (gained > 0) {
      gotRef.current += gained
      setGot(gotRef.current)
      setHint(`这次捡到 ${gained} 颗青碧`)
    }

    if (gotRef.current >= TARGET_COUNT) {
      over.current = true
      await sleep(320)
      onWin()
      return
    }

    if (movesRef.current <= 0) {
      over.current = true
      await sleep(320)
      onLose()
      return
    }

    if (!hasMove(cur)) {
      cur = initBoard()
      commit(cur)
      setHint('弹珠重新滚了一遍')
    }

    busy.current = false
  }

  function handleCell(r: number, c: number) {
    if (busy.current || over.current) return
    if (!sel) {
      setSel({ r, c })
      return
    }
    if (sel.r === r && sel.c === c) {
      setSel(null)
      return
    }
    if (Math.abs(sel.r - r) + Math.abs(sel.c - c) !== 1) {
      setSel({ r, c })
      return
    }
    const a = sel
    setSel(null)
    void attemptSwap(a, { r, c })
  }

  const pct = Math.min(100, (got / TARGET_COUNT) * 100)

  return (
    <div className="m3">
      <div className="m3__hud">
        <div className="m3__stat">
          <span>剩余步数</span>
          <b>{moves}</b>
        </div>
        <div className="m3__target">
          <div className="m3__target-row">
            <span className="m3__swatch m3__swatch--c2" />
            <span>
              青碧 <b>{got}</b> / {TARGET_COUNT}
            </span>
          </div>
          <div className="m3__bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="m3__board">
        {board.map((row, r) =>
          row.map((v, c) => {
            const isSel = sel?.r === r && sel?.c === c
            return (
              <button
                key={k(r, c)}
                type="button"
                className={[
                  'm3__cell',
                  `m3__cell--c${v}`,
                  isSel ? 'is-sel' : '',
                  popping.has(k(r, c)) ? 'is-pop' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleCell(r, c)}
                aria-label="弹珠"
              />
            )
          }),
        )}
      </div>

      <p className="mg__hint">{hint}</p>
    </div>
  )
}
