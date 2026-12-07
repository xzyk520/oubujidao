import { useEffect, useReducer, useRef, useState } from 'react'
import { sound } from '../audio'

/* 3.4 Scooter Delivery
   俯视视角的外卖夜跑：三条车道，摩托自动往前开，A/D 换道。
   先骑到蓝色取餐点，再到绿色送达点交单；路上撞到车会扣时间。
   时间到之前，能送几单送几单算完成。 */

const LANES = [24, 50, 76]
const PLAYER_Y = 76
const TIME = 40

type Kind = 'pickup' | 'drop' | 'car'

interface Obj {
  id: number
  y: number
  lane: number
  kind: Kind
}

let oid = 1

export function ScooterRun({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [lane, setLane] = useState(1)
  const [time, setTime] = useState(TIME)
  const [delivered, setDelivered] = useState(0)
  const [stage, setStage] = useState<'pickup' | 'drop'>('pickup')
  const [over, setOver] = useState(false)
  const [shake, setShake] = useState(0)

  const laneR = useRef(1)
  const timeR = useRef(TIME)
  const objR = useRef<Obj[]>([])
  const stageR = useRef<'pickup' | 'drop'>('pickup')
  const delR = useRef(0)
  const fired = useRef(false)
  const spawnR = useRef(0.8)
  const carR = useRef(0.6)
  const scrollR = useRef(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'a' || k === 'arrowleft') {
        e.preventDefault()
        laneR.current = Math.max(0, laneR.current - 1)
        setLane(laneR.current)
      } else if (k === 'd' || k === 'arrowright') {
        e.preventDefault()
        laneR.current = Math.min(2, laneR.current + 1)
        setLane(laneR.current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (fired.current) return

      timeR.current -= dt
      if (timeR.current <= 0) {
        fired.current = true
        setOver(true)
        window.setTimeout(onDone, 1800)
        return
      }
      setTime(timeR.current)

      scrollR.current += dt * 62

      // 目标点：先取餐，再送达，交替出现
      spawnR.current -= dt
      if (spawnR.current <= 0) {
        spawnR.current = 1.5 + Math.random() * 0.7
        const lane = Math.floor(Math.random() * 3)
        objR.current.push({ id: oid++, y: -10, lane, kind: stageR.current })
      }

      // 车流单独按自己的节奏刷，节奏更快
      carR.current -= dt
      if (carR.current <= 0) {
        carR.current = 0.55 + Math.random() * 0.5
        const y = -6 - Math.random() * 18
        const lane = Math.floor(Math.random() * 3)
        const list = objR.current
        const sameLane = list.some((o) => o.lane === lane && Math.abs(o.y - y) < 18)
        const nearRows = list.filter((o) => o.kind === 'car' && Math.abs(o.y - y) < 16)
        const lanesUsed = new Set(nearRows.map((o) => o.lane))
        // 同一条线上最多两道有车，也绝不和已有物件叠在同一个位置
        if (!sameLane && lanesUsed.size < 2 && !lanesUsed.has(lane)) {
          list.push({ id: oid++, y, lane, kind: 'car' })
        }
      }

      const keep: Obj[] = []
      for (const o of objR.current) {
        o.y += dt * (o.kind === 'car' ? 78 : 62)
        const near = Math.abs(o.y - PLAYER_Y) < 6
        if (near && o.lane === laneR.current) {
          if (o.kind === 'car') {
            timeR.current = Math.max(0, timeR.current - 4)
            setShake((v) => v + 1)
            sound.play('soft')
            continue
          }
          if (o.kind === 'pickup' && stageR.current === 'pickup') {
            stageR.current = 'drop'
            setStage('drop')
            sound.play('chime')
            continue
          }
          if (o.kind === 'drop' && stageR.current === 'drop') {
            stageR.current = 'pickup'
            setStage('pickup')
            delR.current += 1
            setDelivered(delR.current)
            sound.play('chime')
            continue
          }
        }
        if (o.y < 118) keep.push(o)
      }
      objR.current = keep
      force()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const objs = objR.current
  const ts = Math.max(0, Math.ceil(time))

  return (
    <div className="sco" onClick={(e) => e.stopPropagation()}>
      <div className="sco__hud">
        <span className={ts <= 10 ? 'is-urgent' : ''}>还剩 {ts} 秒</span>
        <span>{stage === 'pickup' ? '去取餐' : '去送达'}</span>
        <span>已送 {delivered} 单</span>
      </div>

      <div className="sco__road">
        <div className="sco__lane" style={{ left: '37%' }} />
        <div className="sco__lane" style={{ left: '63%' }} />
        <div className="sco__dash" style={{ transform: `translateY(${scrollR.current % 40}px)` }} />

        {objs.map((o) => (
          <div
            key={o.id}
            className={`sco__obj is-${o.kind}`}
            style={{ left: `${LANES[o.lane]}%`, top: `${o.y}%` }}
          >
            {o.kind === 'car' ? '🚗' : o.kind === 'pickup' ? '🍜' : '🏠'}
          </div>
        ))}

        <div
          key={shake}
          className={`sco__me${shake ? ' is-hit' : ''}`}
          style={{ left: `${LANES[lane]}%` }}
        >
          🛵
        </div>
      </div>

      <p className="sco__hint">
        <b className="sco__tip">🍜 取餐</b> → <b className="sco__tip">🏠 送达</b> · 避开
        <b className="sco__tip is-danger">🚗</b> · A / D 换道 · 时间到之前，能送几单送几单
      </p>

      {over && (
        <div className="sco__result">
          <p>时间到了</p>
          <b>{delivered} 单</b>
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
