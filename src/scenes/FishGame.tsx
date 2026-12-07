import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'

/* 5.2 钓鱼（星露谷式）
   抛竿 → 等鱼咬钩（出现 !）→ 空格提竿 → 进入拉锯：
   按住空格让绿色滑块上浮，松手下沉，把鱼保持在绿块里，进度攒满即钓上。 */

type Phase = 'idle' | 'cast' | 'wait' | 'bite' | 'fight' | 'done' | 'lost'

const BAR = 100 // 竖条高度百分比
const GREEN = 26 // 绿块高度
const NEED = 100

export function FishGame({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [fishY, setFishY] = useState(50)
  const [greenY, setGreenY] = useState(60)
  const [progress, setProgress] = useState(30)
  const [msg, setMsg] = useState('按空格抛竿')

  const fishR = useRef(50)
  const greenR = useRef(60)
  const velR = useRef(0)
  const progR = useRef(30)
  const holdR = useRef(false)
  const phaseR = useRef<Phase>('idle')
  const timerR = useRef(0)
  const fired = useRef(false)

  const set = (p: Phase) => {
    phaseR.current = p
    setPhase(p)
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key !== ' ') return
      e.preventDefault()
      holdR.current = true
      const p = phaseR.current
      if (p === 'idle') {
        set('cast')
        setMsg('抛竿…')
        sound.play('soft')
        window.setTimeout(() => {
          if (phaseR.current !== 'cast') return
          set('wait')
          timerR.current = 1.2 + Math.random() * 1.8
          setMsg('水面很静，等鱼咬钩…')
        }, 900)
      } else if (p === 'bite') {
        set('fight')
        fishR.current = 50
        greenR.current = 55
        setMsg('按住空格让它往上')
        sound.play('chime')
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ') holdR.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let wob = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const p = phaseR.current

      if (p === 'wait') {
        timerR.current -= dt
        if (timerR.current <= 0) {
          set('bite')
          timerR.current = 1.9
          setMsg('有东西在拉扯…')
          sound.play('ring')
          window.setTimeout(() => {
            if (phaseR.current === 'bite') setMsg('咬钩了！按空格提竿')
          }, 700)
        }
      } else if (p === 'bite') {
        timerR.current -= dt
        if (timerR.current < -1.6) {
          set('idle')
          setMsg('鱼跑了…按空格重新抛竿')
        }
      } else if (p === 'fight') {
        // 鱼：随机游动
        wob += dt
        fishR.current += Math.sin(wob * 2.2) * 26 * dt + (Math.random() - 0.5) * 28 * dt
        fishR.current = Math.max(2, Math.min(BAR - 2, fishR.current))
        setFishY(fishR.current)

        // 绿块：按住上浮，松开下沉
        velR.current += (holdR.current ? -460 : 620) * dt
        velR.current *= 0.9
        greenR.current = Math.max(0, Math.min(BAR - GREEN, greenR.current + velR.current * dt))
        setGreenY(greenR.current)

        const inside = fishR.current >= greenR.current - 2 && fishR.current <= greenR.current + GREEN + 2
        progR.current = Math.max(0, Math.min(NEED, progR.current + (inside ? 7 : -20) * dt))
        setProgress(progR.current)

        if (progR.current >= NEED) {
          set('done')
          setMsg('钓到了！')
          sound.play('chime')
          window.setTimeout(onDone, 1300)
        } else if (progR.current <= 0) {
          set('lost')
          setMsg('线断了…')
          window.setTimeout(() => {
            if (fired.current) return
            set('idle')
            progR.current = 30
            setProgress(30)
            setMsg('按空格再试一次')
          }, 900)
        }
      }

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="fish" onClick={(e) => e.stopPropagation()}>
      <div className="fish__hud">
        <span>{msg}</span>
      </div>

      <div className={`fish__stage is-${phase}`}>
        <div className="fish__lake" />
        <div className="fish__shore" />

        {/* 湖里游动的鱼，越靠近浮标说明快咬钩了 */}
        {(phase === 'wait' || phase === 'bite') && (
          <div className={`fish__swim${phase === 'bite' ? ' is-near' : ''}`}>🐟</div>
        )}

        {/* 抛竿动画：鱼竿 + 鱼线 + 浮标 */}
        {(phase === 'cast' || phase === 'wait' || phase === 'bite') && (
          <>
            <div className="fish__rod" />
            <svg className="fish__line" viewBox="0 0 260 420" preserveAspectRatio="none">
              <path d="M 34 300 Q 120 210 178 262" />
            </svg>
            <div className={`fish__bobber${phase === 'bite' ? ' is-bite' : ''}`}>
              {phase === 'bite' && <i className="fish__bang">!</i>}
            </div>
          </>
        )}

        <div className={`fish__bar${phase === 'fight' ? '' : ' is-hidden'}`}>
          <div className="fish__green" style={{ bottom: `${greenY}%`, height: `${GREEN}%` }} />
          <div className="fish__fish" style={{ bottom: `${fishY}%` }}>
            🐟
          </div>
          <div className="fish__prog" style={{ height: `${progress}%` }} />
        </div>
      </div>

      <p className="fish__hint">
        {phase === 'idle' && '空格 抛竿'}
        {phase === 'wait' && '等鱼咬钩…'}
        {phase === 'bite' && '！ 空格提竿'}
        {phase === 'fight' && '按住空格上浮 · 松手下沉 · 把鱼保持在绿块里'}
        {phase === 'done' && '钓到了'}
        {phase === 'lost' && '跑了，再试一次'}
      </p>
    </div>
  )
}
