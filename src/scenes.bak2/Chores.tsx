import { useEffect, useReducer, useRef } from 'react'
import { sound } from '../audio'

/* 1.7 Game 3：Overcooked at Home（轻松版）
   点击屋子里的东西开始做，最多同时做两件事；做完了要回来收一下。
   这一段要传达的是"下班回家还要处理一堆琐事"，不是考验手速。 */

const TOTAL_TIME = 40
const MAX_PARALLEL = 2

type State = 'idle' | 'running' | 'ready' | 'done'

interface Task {
  id: string
  label: string
  hint: string
  x: number
  y: number
  dur: number
  needs?: string
}

const TASKS: Task[] = [
  { id: 'water', label: '烧水', hint: '按下开关', x: 15, y: 60, dur: 7 },
  { id: 'noodle', label: '泡面', hint: '等水开', x: 38, y: 70, dur: 5, needs: 'water' },
  { id: 'mail', label: '邮件', hint: '工作邮箱', x: 71, y: 55, dur: 6 },
  { id: 'desk', label: '文件', hint: '地上也是', x: 50, y: 66, dur: 5 },
  { id: 'cups', label: '洗杯', hint: '沙发边两个', x: 89, y: 56, dur: 4 },
  { id: 'msg', label: '消息', hint: '手机在响', x: 30, y: 80, dur: 3 },
]

interface Cell {
  state: State
  left: number
  total: number
}

type Cells = Record<string, Cell>

function init(): Cells {
  const c: Cells = {}
  for (const t of TASKS) c[t.id] = { state: 'idle', left: t.dur, total: t.dur }
  return c
}

interface Props {
  onDone: () => void
}

export function Chores({ onDone }: Props) {
  const cells = useRef<Cells>(init())
  const timeLeft = useRef(TOTAL_TIME)
  const finished = useRef(false)
  const [, force] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    let raf = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      if (!finished.current) {
        timeLeft.current = Math.max(0, timeLeft.current - dt)

        for (const t of TASKS) {
          const c = cells.current[t.id]
          if (c.state !== 'running') continue
          c.left -= dt
          if (c.left <= 0) {
            c.left = 0
            c.state = 'ready'
            sound.play('chime')
          }
        }

        const allDone = TASKS.every((t) => cells.current[t.id].state === 'done')
        if (allDone || timeLeft.current <= 0) {
          finished.current = true
          // 时间到了没做完的，算勉强收尾，不让玩家卡在这里
          for (const t of TASKS) {
            const c = cells.current[t.id]
            if (c.state !== 'done') c.state = 'done'
          }
          force()
          window.setTimeout(onDone, 900)
          return
        }
      }

      force()
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function tap(task: Task) {
    const c = cells.current[task.id]
    if (c.state === 'done') return

    if (c.state === 'ready') {
      c.state = 'done'
      sound.play('flash')
      force()
      return
    }

    if (c.state === 'idle') {
      if (task.needs && cells.current[task.needs].state !== 'done') {
        sound.play('soft')
        return
      }
      const running = TASKS.filter((t) => cells.current[t.id].state === 'running').length
      if (running >= MAX_PARALLEL) return
      c.state = 'running'
      c.left = c.total
      sound.play('soft')
      force()
    }
  }

  const doneCount = TASKS.filter((t) => cells.current[t.id].state === 'done').length
  const ratio = timeLeft.current / TOTAL_TIME

  return (
    <div className="chores" onClick={(e) => e.stopPropagation()}>
      <img className="chores__bg" src="/assets/ch1/1.7-room.jpg" alt="" draggable={false} />
      <div className="chores__veil" />

      <div className="chores__hud">
        <div className="chores__timer">
          <span>还剩</span>
          <b>{Math.ceil(timeLeft.current)}</b>
          <span>秒</span>
          <div className="chores__bar">
            <i style={{ width: `${ratio * 100}%` }} />
          </div>
        </div>
        <div className="chores__count">
          办完 <b>{doneCount}</b> / {TASKS.length}
        </div>
      </div>

      {TASKS.map((t) => {
        const c = cells.current[t.id]
        const progress = c.state === 'running' ? 1 - c.left / c.total : c.state === 'done' ? 1 : 0
        return (
          <button
            key={t.id}
            type="button"
            className={`chore chore--${c.state}`}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            onClick={() => tap(t)}
          >
            <span className="chore__ring" style={{ ['--p' as string]: `${progress * 100}%` }} />
            <span className="chore__label">
              {c.state === 'done' ? '✓' : c.state === 'ready' ? '收' : t.label}
            </span>
            <span className="chore__hint">{c.state === 'ready' ? '可以收了' : t.hint}</span>
          </button>
        )
      })}

      <p className="chores__tip">
        同时最多做两件事 · 做完了要回来点一下才算完成
      </p>
    </div>
  )
}
