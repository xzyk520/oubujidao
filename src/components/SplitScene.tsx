import { useEffect, useRef, useState } from 'react'
import { sfx } from '../sfx'

/* 1.9 分屏对照：左（现在，打了字又删掉）× 右（过去，发出去没有回音）
   两屏同时演，中间是一道柔光缝，而不是一刀切。 */

const LEFT_TEXT = '小时候我们画的那栋房子，我拿来做了一个设计。'
const RIGHT_TEXT = '你暑假要不要来找我玩呀？'

const TYPE_MS = 76

export function SplitScene() {
  const [typed, setTyped] = useState(0)
  const [phase, setPhase] = useState<'typing' | 'holding' | 'deleting' | 'empty'>('typing')
  const [bleed, setBleed] = useState(0)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

    const run = async () => {
      await wait(400)
      // 和画面同步：真正开始逐字输入才响打字声
      sfx.startTyping()
      for (let i = 1; i <= LEFT_TEXT.length; i += 1) {
        if (cancelled) return
        setTyped(i)
        await wait(TYPE_MS)
      }
      if (cancelled) return
      // 打完停住：画面不动了，敲键声也停
      sfx.stopTyping()
      setPhase('holding')
      await wait(2600)
      if (cancelled) return
      setPhase('deleting')
      for (let i = LEFT_TEXT.length; i >= 0; i -= 1) {
        if (cancelled) return
        setTyped(i)
        await wait(TYPE_MS * 0.8)
      }
      if (cancelled) return
      setPhase('empty')
    }

    void run()

    // 接缝随时间慢慢化开
    const bleedTimer = window.setInterval(() => {
      setBleed((b) => Math.min(1, b + 0.08))
    }, 700)

    return () => {
      cancelled = true
      sfx.stopTyping()
      if (timer.current) window.clearTimeout(timer.current)
      window.clearInterval(bleedTimer)
    }
  }, [])

  return (
    <div className="split" aria-hidden>
      <div className="split__panel split__panel--left">
        <img src="/assets/ch1/1.9-left.jpg" alt="" draggable={false} />
        <span className="split__tag">现在</span>
        <div className="split__chat">
          <div className="split__bubble">
            {LEFT_TEXT.slice(0, typed)}
            {phase !== 'empty' && <span className="split__caret" />}
          </div>
          <div className="split__send">
            {phase === 'empty' ? '已删除' : phase === 'holding' ? '光标停在发送键上' : ''}
          </div>
        </div>
      </div>

      <div className="split__panel split__panel--right">
        <img src="/assets/ch1/1.9-right.jpg" alt="" draggable={false} />
        <span className="split__tag">几年前</span>
        <div className="split__chat">
          <div className="split__bubble split__bubble--sent">{RIGHT_TEXT}</div>
          <div className="split__send split__send--empty">没有回复</div>
        </div>
      </div>

      {/* 中间的柔光缝 */}
      <div
        className="split__seam"
        style={{ transform: `scaleX(${1 + bleed * 2.4})`, opacity: 0.55 + bleed * 0.35 }}
      />
    </div>
  )
}