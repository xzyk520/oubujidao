import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'

/* 3.2 Office Overcooked
   三个工位同时开工：打印机 / 复印机 / 电话。
   任务会不断压过来，先点开工位开始处理，处理完再点一次交掉。
   超时没交就扣一次，扣满三次结束；撑满 45 秒过关。 */

const DURATION = 45
const PROCESS = 1.9
const PATIENCE = 4.2
const STATIONS = [
  { id: 'print', name: '打印机', icon: '🖨️' },
  { id: 'copy', name: '复印机', icon: '📄' },
  { id: 'phone', name: '电话', icon: '☎️' },
]

type Phase = 'idle' | 'working' | 'ready'

interface Slot {
  phase: Phase
  left: number // 当前阶段剩余时间
  until: number // 交稿倒计时
}

const blank = (): Slot => ({ phase: 'idle', left: 0, until: 0 })

export function StationRush({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [slots, setSlots] = useState<Slot[]>(() => STATIONS.map(blank))
  const [time, setTime] = useState(DURATION)
  const [lives, setLives] = useState(3)
  const [done, setDone] = useState(0)
  const [over, setOver] = useState<'win' | 'lose' | null>(null)

  const slotsR = useRef<Slot[]>(STATIONS.map(blank))
  const livesR = useRef(3)
  const doneR = useRef(0)
  const timeR = useRef(DURATION)
  const spawnR = useRef(0)
  const fired = useRef(false)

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
        setOver('win')
        window.setTimeout(onDone, 1400)
        return
      }
      setTime(timeR.current)

      // 新任务压过来
      spawnR.current -= dt
      if (spawnR.current <= 0) {
        spawnR.current = 1.7 + Math.random() * 1.3
        const idle = slotsR.current.map((s, i) => (s.phase === 'idle' ? i : -1)).filter((i) => i >= 0)
        if (idle.length) {
          const pick = idle[Math.floor(Math.random() * idle.length)]
          slotsR.current[pick] = { phase: 'ready', left: 0, until: PATIENCE }
          sound.play('soft')
        }
      }

      // 推进各工位
      for (let i = 0; i < slotsR.current.length; i += 1) {
        const s = slotsR.current[i]
        if (s.phase === 'working') {
          s.left -= dt
          if (s.left <= 0) {
            s.phase = 'ready'
            s.until = PATIENCE
            sound.play('chime')
          }
        } else if (s.phase === 'ready') {
          s.until -= dt
          if (s.until <= 0) {
            s.phase = 'idle'
            livesR.current -= 1
            setLives(livesR.current)
            sound.play('soft')
            if (livesR.current <= 0) {
              fired.current = true
              setOver('lose')
              return
            }
          }
        }
      }
      setSlots(slotsR.current.map((s) => ({ ...s })))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hit = (i: number) => {
    const s = slotsR.current[i]
    if (fired.current || s.phase === 'idle') return
    if (s.phase === 'ready') {
      s.phase = 'working'
      s.left = PROCESS
      s.until = 0
      sound.play('soft')
    } else if (s.phase === 'working' && s.left <= 0.001) {
      // 理论上不会走到这里
      s.phase = 'idle'
    }
    setSlots(slotsR.current.map((x) => ({ ...x })))
  }

  const deliver = (i: number) => {
    const s = slotsR.current[i]
    if (fired.current || s.phase !== 'working') return
    // 只有做完的才能交：working 且快结束
    if (s.left <= 0.05) {
      s.phase = 'idle'
      doneR.current += 1
      setDone(doneR.current)
      sound.play('chime')
      setSlots(slotsR.current.map((x) => ({ ...x })))
    }
  }

  return (
    <div className="rush" onClick={(e) => e.stopPropagation()}>
      <div className="rush__hud">
        <span>还剩 {Math.max(0, Math.ceil(time))} 秒</span>
        <span>交掉 {done}</span>
        <span className="rush__lives">{'●'.repeat(Math.max(0, lives))}{'○'.repeat(Math.max(0, 3 - lives))}</span>
      </div>

      <div className="rush__row">
        {STATIONS.map((st, i) => {
          const s = slots[i]
          const pct =
            s.phase === 'working'
              ? Math.min(100, ((PROCESS - s.left) / PROCESS) * 100)
              : s.phase === 'ready'
                ? 100
                : 0
          const urgent = s.phase === 'ready' && s.until < 1.6
          return (
            <button
              key={st.id}
              type="button"
              className={`rush__station is-${s.phase}${urgent ? ' is-urgent' : ''}`}
              onClick={() => (s.phase === 'ready' ? hit(i) : deliver(i))}
            >
              <span className="rush__icon">{st.icon}</span>
              <span className="rush__name">{st.name}</span>
              <span className="rush__bar">
                <i style={{ width: `${pct}%` }} />
              </span>
              <span className="rush__state">
                {s.phase === 'idle'
                  ? '空闲'
                  : s.phase === 'working'
                    ? '处理中…'
                    : '点一下开工'}
              </span>
              {s.phase === 'ready' && (
                <span className="rush__timer" style={{ width: `${(s.until / PATIENCE) * 100}%` }} />
              )}
            </button>
          )
        })}
      </div>

      <p className="rush__hint">任务来了先点工位开工，做完再点一次交掉 · 别让它超时</p>

      {over && (
        <div className="rush__result">
          <p>{over === 'win' ? '下班了' : '被老板叫去谈话'}</p>
          <b>{over === 'win' ? `交掉 ${done} 件` : '撑不住了'}</b>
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
