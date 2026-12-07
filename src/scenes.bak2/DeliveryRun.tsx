import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'

/* 3.4 Scooter Delivery（路网版）
   外卖不再自由走动，而是沿着路走：路口由玩家决定方向，直路自动前进。
   走错方向自动掉头。共 10 单，每单 15 秒，超时即作废。 */

const LIMIT = 20
const TOTAL = 10
const SPEED = 230
const NAMES = ['A', 'B', 'C']

/* 9 个路点：上排商家，中排路口，下排顾客 */
const NODES = [
  { x: 170, y: 95, kind: 'shop' as const, i: 0 }, // 0 商家A
  { x: 500, y: 80, kind: 'shop' as const, i: 1 }, // 1 商家B
  { x: 830, y: 95, kind: 'shop' as const, i: 2 }, // 2 商家C
  { x: 170, y: 285, kind: 'hub' as const, i: 0 }, // 3 路口A
  { x: 500, y: 285, kind: 'hub' as const, i: 1 }, // 4 路口B
  { x: 830, y: 285, kind: 'hub' as const, i: 2 }, // 5 路口C
  { x: 170, y: 470, kind: 'guest' as const, i: 0 }, // 6 顾客A
  { x: 500, y: 470, kind: 'guest' as const, i: 1 }, // 7 顾客B
  { x: 830, y: 470, kind: 'guest' as const, i: 2 }, // 8 顾客C
]

const EDGES: [number, number][] = [
  [0, 3], [1, 4], [2, 5],
  [3, 4], [4, 5],
  [3, 6], [4, 7], [5, 8],
]

const adj = (n: number) => EDGES.filter((e) => e[0] === n || e[1] === n).map((e) => (e[0] === n ? e[1] : e[0]))

interface Order {
  id: number
  shop: number
  guest: number
  t: number
  picked: boolean
}

let oid = 1

export function DeliveryRun({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [over, setOver] = useState(false)
  const [tip, setTip] = useState('')

  const nodeR = useRef(4) // 从中间路口出发
  const pos = useRef({ x: NODES[4].x, y: NODES[4].y })
  const targetR = useRef<number | null>(null)
  const waitR = useRef(true) // 停在路口等玩家选方向
  const ordersR = useRef<Order[]>([])
  const carryR = useRef<number | null>(null)
  const spawned = useRef(0)
  const delivered = useRef(0)
  const expired = useRef(0)
  const spawnT = useRef(1.2)
  const fired = useRef(false)
  const [facing, setFacing] = useState<{ dir: 'up' | 'down' | 'left' | 'right'; to: number }[]>([])

  const options = (n: number) => adj(n)

  const choose = (to: number) => {
    if (fired.current) return
    if (!options(nodeR.current).includes(to)) return
    targetR.current = to
    waitR.current = false
    setFacing([])
    sound.play('soft')
    force()
  }

  // 到达节点：如果是路口就等人选，否则自动继续
  const arrive = (n: number) => {
    nodeR.current = n
    const opts = options(n)
    const node = NODES[n]
    if (node.kind === 'hub') {
      // 路口：列出可选方向
      const list = opts.map((to) => {
        const dx = NODES[to].x - NODES[n].x
        const dy = NODES[to].y - NODES[n].y
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
        return { dir: dir as 'up' | 'down' | 'left' | 'right', to }
      })
      setFacing(list)
      waitR.current = true
      return
    }
    // 到了商家/顾客：停下来等玩家按空格，不能自己开走
    setFacing([])
    waitR.current = true
  }

  const act = () => {
    if (fired.current || !waitR.current) return
    const n = nodeR.current
    const node = NODES[n]
    const p = pos.current
    if (Math.hypot(p.x - node.x, p.y - node.y) > 30) return

    if (node.kind === 'shop') {
      if (carryR.current !== null) {
        setTip('手上还有一单没送')
        return
      }
      const o = ordersR.current.find((x) => x.shop === node.i && !x.picked)
      if (!o) {
        setTip(`商家 ${NAMES[node.i]} 没有要取的餐，掉头`)
        back()
        return
      }
      o.picked = true
      carryR.current = o.id
      sound.play('chime')
      setTip(`拿到商家 ${NAMES[node.i]} 的餐，送去顾客 ${NAMES[o.guest]}`)
      back()
      return
    }

    if (node.kind === 'guest') {
      const o = ordersR.current.find((x) => x.id === carryR.current)
      if (!o) {
        setTip('手上没有餐，掉头')
        back()
        return
      }
      if (o.guest !== node.i) {
        setTip(`这是顾客 ${NAMES[o.guest]} 的单，掉头`)
        back()
        return
      }
      ordersR.current = ordersR.current.filter((x) => x.id !== o.id)
      carryR.current = null
      delivered.current += 1
      sound.play('chime')
      setTip(`送达顾客 ${NAMES[node.i]}`)
      checkEnd()
      back()
      return
    }
  }

  // 掉头回去
  const back = () => {
    const opts = options(nodeR.current)
    if (opts.length) {
      targetR.current = opts[0]
      waitR.current = false
      setFacing([])
    }
  }

  const checkEnd = () => {
    if (delivered.current + expired.current >= TOTAL && ordersR.current.length === 0 && !fired.current) {
      fired.current = true
      window.setTimeout(() => {
        setOver(true)
        window.setTimeout(onDone, 1600)
      }, 500)
    }
  }

  // 开局就站在中间路口，先把三个方向亮出来
  useEffect(() => {
    arrive(4)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === ' ' || k === 'e') {
        e.preventDefault()
        act()
        return
      }
      const map: Record<string, string> = {
        w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down',
        a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
      }
      const dir = map[k]
      if (!dir) return
      e.preventDefault()
      const pick = facing.find((f) => f.dir === dir)
      if (pick) choose(pick.to)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (fired.current) return

      // 沿路前进
      const t = targetR.current
      if (t !== null) {
        const tn = NODES[t]
        const dx = tn.x - pos.current.x
        const dy = tn.y - pos.current.y
        const d = Math.hypot(dx, dy)
        if (d < 4) {
          pos.current = { x: tn.x, y: tn.y }
          targetR.current = null
          arrive(t)
        } else {
          pos.current.x += (dx / d) * SPEED * dt
          pos.current.y += (dy / d) * SPEED * dt
        }
      }

      // 生成订单
      if (spawned.current < TOTAL) {
        spawnT.current -= dt
        if (spawnT.current <= 0 && ordersR.current.length < 3) {
          spawnT.current = 4 + Math.random() * 2
          ordersR.current.push({
            id: oid++,
            shop: Math.floor(Math.random() * 3),
            guest: Math.floor(Math.random() * 3),
            t: LIMIT,
            picked: false,
          })
          spawned.current += 1
          sound.play('soft')
        }
      }

      // 倒计时
      const keep: Order[] = []
      for (const o of ordersR.current) {
        o.t -= dt
        if (o.t <= 0) {
          expired.current += 1
          if (carryR.current === o.id) carryR.current = null
          setTip(`订单超时了`)
          sound.play('soft')
          continue
        }
        keep.push(o)
      }
      ordersR.current = keep
      checkEnd()
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const p = pos.current
  const orders = ordersR.current

  return (
    <div className="ow" onClick={(e) => e.stopPropagation()}>
      <div className="ow__hud">
        <span>已送 {delivered.current}</span>
        <span>超时 {expired.current}</span>
        <span>订单 {spawned.current}/{TOTAL}</span>
        <span className="ow__miss">手上：{carryR.current ? '有餐' : '空'}</span>
      </div>

      <div className="ow__room" style={{ aspectRatio: '1000 / 560' }}>
        <div className="ow__floor" />

        {/* 路网 */}
        <svg className="dv__roads" viewBox="0 0 1000 560" preserveAspectRatio="none">
          {EDGES.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={NODES[a].x}
              y1={NODES[a].y}
              x2={NODES[b].x}
              y2={NODES[b].y}
              className="dv__road"
            />
          ))}
        </svg>

        {NODES.map((n, idx) =>
          n.kind === 'shop' ? (
            <div key={idx} className="ow__spot" style={{ left: `${n.x / 10}%`, top: `${n.y / 5.6}%` }}>
              🏪<i className="ow__ring">商家 {NAMES[n.i]}</i>
            </div>
          ) : n.kind === 'guest' ? (
            <div key={idx} className="ow__mate is-idle" style={{ left: `${n.x / 10}%`, top: `${n.y / 5.6}%` }}>
              🧑<i className="ow__ring">顾客 {NAMES[n.i]}</i>
            </div>
          ) : null,
        )}

        {/* 路口方向提示 */}
        {facing.map((f) => {
          const n = NODES[facing.length ? nodeR.current : nodeR.current]
          return (
            <div
              key={f.dir}
              className={`dv__arrow is-${f.dir}`}
              style={{ left: `${n.x / 10}%`, top: `${n.y / 5.6}%` }}
              onClick={(e) => {
                e.stopPropagation()
                choose(f.to)
              }}
            >
              {f.dir === 'up' ? '↑' : f.dir === 'down' ? '↓' : f.dir === 'left' ? '←' : '→'}
            </div>
          )
        })}

        <div className="ow__me" style={{ left: `${p.x / 10}%`, top: `${p.y / 5.6}%` }}>
          🛵
        </div>
      </div>

      <div className="dv__orders">
        {orders.length === 0 && <span className="dv__empty">等顾客下单…</span>}
        {orders.map((o) => (
          <div key={o.id} className={`dv__order${o.picked ? ' is-picked' : ''}`}>
            <b>商家 {NAMES[o.shop]}</b>
            <span>→</span>
            <b>顾客 {NAMES[o.guest]}</b>
            <i className={o.t < 5 ? 'is-urgent' : ''}>{o.t.toFixed(1)}s</i>
          </div>
        ))}
      </div>

      <p className="ow__hint">
        自动前进 · <b>路口按方向键选路</b> · <b>空格</b> 取餐 / 送达 · 走错自动掉头
      </p>
      <p className="ow__tip">{tip || '沿路开到商家，按空格取餐'}</p>

      {over && (
        <div className="ow__result">
          <p>收工</p>
          <b>送出 {delivered.current} 单</b>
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
