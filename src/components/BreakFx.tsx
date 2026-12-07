import { useEffect, useState } from 'react'
import { sound } from '../audio'

/* 3.10 爆发：屏幕中央砸下「凭什么」，一句句叠上去，最后只剩两个字 */

const LINES = [
  '凭什么哥哥要那么早离开家？',
  '凭什么哥哥必须放弃自己的梦想？',
  '凭什么哥哥明明那么努力，最后还是躺在病床上？',
  '凭什么自己必须承担所有事情？',
  '凭什么自己已经拼尽全力，却还是不够？',
  '凭什么连难过都要被认为是不负责任？',
]

// 每句叠上去时的偏移、旋转、缩放——故意错开，才有"糊在一起"的压迫感
const POS = [
  { x: -1.5, y: -15, r: -2.2, s: 0.94 },
  { x: 2.5, y: -8, r: 1.6, s: 1.0 },
  { x: -3, y: -1, r: -1.2, s: 1.06 },
  { x: 3, y: 6, r: 2, s: 1.0 },
  { x: -2, y: 13, r: -1.8, s: 0.96 },
  { x: 1.5, y: 20, r: 1.2, s: 0.9 },
]

export function BreakFx() {
  const [stage, setStage] = useState<'burst' | 'stack' | 'collapse' | 'final'>('burst')
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const timers: number[] = []
    sound.play('flash')
    setStage('burst')

    LINES.forEach((_, i) => {
      timers.push(
        window.setTimeout(() => {
          setStage('stack')
          setShown(i + 1)
          sound.play('soft')
        }, 1400 + i * 850),
      )
    })

    timers.push(window.setTimeout(() => setStage('collapse'), 6800))
    timers.push(window.setTimeout(() => setStage('final'), 7600))

    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [])

  return (
    <div className="break">
      <div className={`break__burst${stage === 'burst' ? ' is-live' : ''}`}>凭什么！！！！</div>

      {stage !== 'burst' && (
        <div className={`break__stack${stage === 'collapse' || stage === 'final' ? ' is-gone' : ''}`}>
          {LINES.slice(0, shown).map((line, i) => (
            <p
              key={line}
              className="break__line"
              style={{
                transform: `translate(calc(-50% + ${POS[i].x}vw), calc(-50% + ${POS[i].y}vh)) rotate(${POS[i].r}deg) scale(${POS[i].s})`,
                opacity: 1 - (shown - 1 - i) * 0.14,
                zIndex: i + 1,
              }}
            >
              {line}
            </p>
          ))}
        </div>
      )}

      {stage === 'final' && <div className="break__final">凭什么</div>}
    </div>
  )
}
