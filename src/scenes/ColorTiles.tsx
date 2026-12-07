import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'

/* 1.5 Color Tiles —— 按开源实现 weizixiao/color-tiles 的规则重写：
   1. 方块每次只移动一格（不是滑到底）
   2. 每种颜色恰好 4 块，所以整盘一定可以消干净
   3. 关卡倒推生成：先摆 2×2，再随机打散，保证开局无解、但下一步就有解
   4. 只有真的推动了才扣步数；每消一组返还 1 步 */

const N = 4
const COLORS = 3
/** 起始步数；清完一关会补回这个数 */
const START_MOVES = 8


type Dir = 'up' | 'down' | 'left' | 'right'

interface Tile {
  id: number
  color: number
  row: number
  col: number
  blocker: boolean
  clearing: boolean
}

let nextId = 1
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
const DIRS: Dir[] = ['up', 'down', 'left', 'right']
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }

const idx = (r: number, c: number) => r * N + c
const at = (tiles: Tile[]) => {
  const g = new Map<number, Tile>()
  for (const t of tiles) if (!t.clearing) g.set(idx(t.row, t.col), t)
  return g
}

/** 一次移动：每块最多走一格；返回是否有块真的动了 */
function slideOnce(tiles: Tile[], dir: Dir): { tiles: Tile[]; moved: boolean } {
  const next = tiles.map((t) => ({ ...t }))
  const occ = at(next)
  let moved = false

  const rows = [...Array(N).keys()]
  const cols = [...Array(N).keys()]
  // 从"运动方向的那一头"开始扫，才不会自己挡自己
  const rowOrder = dir === 'down' ? [...rows].reverse() : rows
  const colOrder = dir === 'right' ? [...cols].reverse() : cols

  for (const r of rowOrder) {
    for (const c of colOrder) {
      const t = occ.get(idx(r, c))
      if (!t || t.blocker) continue
      const nr = r + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0)
      const nc = c + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0)
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue
      if (occ.has(idx(nr, nc))) continue
      occ.delete(idx(r, c))
      t.row = nr
      t.col = nc
      occ.set(idx(nr, nc), t)
      moved = true
    }
  }
  return { tiles: next, moved }
}

function groupsOf(tiles: Tile[]): Tile[][] {
  const occ = at(tiles)
  const seen = new Set<number>()
  const out: Tile[][] = []
  for (const t of tiles) {
    if (t.blocker || t.clearing) continue
    const key = idx(t.row, t.col)
    if (seen.has(key)) continue
    const stack = [t]
    const found: Tile[] = []
    seen.add(key)
    while (stack.length) {
      const cur = stack.pop()!
      found.push(cur)
      for (const [dr, dc] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nb = occ.get(idx(cur.row + dr, cur.col + dc))
        if (!nb || nb.blocker || seen.has(idx(nb.row, nb.col))) continue
        if (nb.color !== t.color) continue
        seen.add(idx(nb.row, nb.col))
        stack.push(nb)
      }
    }
    if (found.length >= 4) out.push(found)
  }
  return out
}

/** 走一步之后能不能消 */
function moveResolves(tiles: Tile[], dir: Dir): boolean {
  return groupsOf(slideOnce(tiles, dir).tiles).length > 0
}

/** 从一个摆好的盘面开始，随机滑到「开局没有任何四连」为止 */
function scatter(start: Tile[]): Tile[] {
  let tiles = start
  for (let i = 0; i < 400; i += 1) {
    if (groupsOf(tiles).length === 0 && DIRS.some((d) => slideOnce(tiles, d).moved)) {
      return tiles
    }
    const dir = DIRS[Math.floor(Math.random() * 4)]
    const stepped = slideOnce(tiles, dir)
    if (stepped.moved) tiles = stepped.tiles
  }
  return tiles
}

/** 按关卡摆一张"已分组"的盘面；摆不下就返回 null */
function buildLayout(level: number): Tile[] | null {
  const blockers = Math.min(3, Math.floor(level / 2))
  const cells: (Tile | null)[] = Array(N * N).fill(null)
  const freeCells = () => [...Array(N * N).keys()].filter((i) => !cells[i])

  for (let color = 1; color <= COLORS; color += 1) {
    const starts = freeCells().filter((i) => {
      const r = Math.floor(i / N)
      const c = i % N
      return (
        r + 1 < N &&
        c + 1 < N &&
        [idx(r, c), idx(r, c + 1), idx(r + 1, c), idx(r + 1, c + 1)].every((k) => !cells[k])
      )
    })
    if (starts.length === 0) return null
    const s0 = starts[Math.floor(Math.random() * starts.length)]
    const r = Math.floor(s0 / N)
    const c = s0 % N
    for (const k of [idx(r, c), idx(r, c + 1), idx(r + 1, c), idx(r + 1, c + 1)]) {
      cells[k] = {
        id: nextId++,
        color,
        row: Math.floor(k / N),
        col: k % N,
        blocker: false,
        clearing: false,
      }
    }
  }

  const holes = cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
  holes.sort(() => Math.random() - 0.5)
  for (const slot of holes.slice(0, blockers)) {
    cells[slot] = {
      id: nextId++,
      color: 0,
      row: Math.floor(slot / N),
      col: slot % N,
      blocker: true,
      clearing: false,
    }
  }

  return cells.filter(Boolean) as Tile[]
}

/** 倒推生成：摆好 2×2 → 随机打散，保证开局没有可以消的组 */
function generateLevel(level: number): Tile[] {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const base = buildLayout(level)
    if (!base) continue
    const tiles = scatter(base)
    if (groupsOf(tiles).length === 0) return tiles
  }

  // 极端兜底：从 0 障碍的盘子不停滑，直到没有任何四连
  let tiles = buildLayout(0) ?? []
  for (let i = 0; i < 4000 && groupsOf(tiles).length > 0; i += 1) {
    const stepped = slideOnce(tiles, DIRS[i % 4])
    if (stepped.moved) tiles = stepped.tiles
  }
  return tiles
}

interface Props {
  onDone: () => void
  onRestart?: () => void
}

export function ColorTiles({ onDone, onRestart }: Props) {
  const [level, setLevel] = useState(0)
  const [tiles, setTiles] = useState<Tile[]>(() => generateLevel(0))
  const [moves, setMoves] = useState(START_MOVES)
  const [score, setScore] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'slide' | 'clear'>('idle')
  const [over, setOver] = useState(false)
  const busy = useRef(false)
  const overRef = useRef(false)
  const tilesRef = useRef(tiles)
  tilesRef.current = tiles
  const movesRef = useRef(moves)
  movesRef.current = moves

  async function play(dir: Dir) {
    if (busy.current || overRef.current) return

    const first = slideOnce(tilesRef.current, dir)
    if (!first.moved) return // 没推动，不算一步

    busy.current = true
    let current = first.tiles
    let gained = 0
    let removed = 0

    setPhase('slide')
    setTiles([...current])
    await wait(200)

    for (let round = 0; round < 6; round += 1) {
      const groups = groupsOf(current)
      if (groups.length === 0) break

      setPhase('clear')
      const ids = new Set(groups.flat().map((t) => t.id))
      current = current.map((t) => (ids.has(t.id) ? { ...t, clearing: true } : t))
      setTiles([...current])
      gained += groups.length
      removed += ids.size
      sound.play('soft')
      await wait(300)

      current = current.filter((t) => !t.clearing)
      setTiles([...current])
      await wait(80)

      // 消完之后继续滑一格，看有没有连锁
      const again = slideOnce(current, dir)
      if (again.moved) {
        current = again.tiles
        setPhase('slide')
        setTiles([...current])
        await wait(170)
      } else break
    }

    setPhase('idle')
    const nextMoves = movesRef.current - 1 + gained
    setMoves(nextMoves)
    setScore((s) => s + removed * 10)
    busy.current = false

    // 清空就换下一关，没有上限；换关把步数补回起始值
    const left = current.filter((t) => !t.blocker).length
    if (left === 0) {
      sound.play('chime')
      setLevel((v) => v + 1)
      setTiles(generateLevel(level + 1))
      setMoves(START_MOVES)
      return
    }
    if (nextMoves <= 0) {
      overRef.current = true
      setOver(true)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      }
      const dir = map[e.key] ?? map[e.key.toLowerCase()]
      if (dir) {
        e.preventDefault()
        void play(dir)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  void OPPOSITE
  const left = tiles.filter((t) => !t.blocker).length

  return (
    <div className="tiles" onClick={(e) => e.stopPropagation()}>
      <div className="tiles__phone">
        <div className="tiles__status">
          <span>22:47</span>
          <span className="tiles__battery">▮▮▮</span>
        </div>

        <div className="tiles__hud">
          <div>
            <b>{moves}</b>
            <span>步数</span>
          </div>
          <div>
            <b>{score}</b>
            <span>得分</span>
          </div>
          <div>
            <b>{level + 1}</b>
            <span>关卡</span>
          </div>
        </div>

        <div className={`tiles__board is-${phase}`}>
          {Array.from({ length: N * N }, (_, i) => (
            <div
              key={i}
              className="tiles__slot"
              style={{ gridRow: Math.floor(i / N) + 1, gridColumn: (i % N) + 1 }}
            />
          ))}

          {tiles.map((t) => (
            <div
              key={t.id}
              className={`ctile${t.blocker ? ' is-fixed' : ''}${t.clearing ? ' is-clearing' : ''}`}
              style={{
                transform: `translate(calc(${t.col} * (100% + 8px)), calc(${t.row} * (100% + 8px)))`,
              }}
            >
              <i className={`ctile__face${t.blocker ? ' c-block' : ` c${t.color}`}`} />
            </div>
          ))}
        </div>

        <div className="tiles__foot">
          <span className="tiles__foot-tag">每日挑战</span>
          <span className="tiles__foot-tip">
            按 W A S D 或方向键移动 · 方块每次走一格 · 四个同色相邻即消
          </span>
        </div>

        <p className="tiles__hint">用 W A S D（或方向键）朝四个方向划 · 还剩 {left} 块</p>

      {/* 自带结算卡：分数 + 通关数 */}
      {over && (
        <div className="tiles__result">
          <p className="tiles__result-label">本局结束</p>
          <p className="tiles__result-score">{score}</p>
          <p className="tiles__result-sub">清完了 {level} 关</p>
          <div className="ow__actions">
            {onRestart && (
              <button type="button" className="btn" onClick={onRestart}>
                再来一次
              </button>
            )}
            <button type="button" className="btn btn--primary" onClick={() => onDone()}>
              继续
            </button>
          </div>
        </div>
      )}

      </div>
    </div>
  )
}