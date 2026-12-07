import { useEffect, useRef, useState } from 'react'

/* 3.10 结尾：红底上「凭什么」炸一下，然后飞快闪过几帧旧画面，
   小吉一句一句问出来（
   录音 小吉-L3.16.wav，整段 19.39 秒，六句的时间点是按转写对齐出来的）。 */

const CLIP = '/voice-lines/xj-195.wav'
/** 录音里第一句从 0.55s 开始，前面那点空白不要 */
const START_AT = 0.5
/** 「凭什么」单独顶一下，再把台词接上 */
const CARD_MS = 1400
/** 闪帧间隔 */
const FLASH_MS = 820

const LINES = [
  { from: 0.55, to: 2.35, text: '凭什么哥哥要那么早离开家？' },
  { from: 2.35, to: 4.85, text: '凭什么哥哥必须放弃自己的梦想？' },
  { from: 4.85, to: 8.8, text: '凭什么哥哥明明那么努力，最后还是躺在病床上？' },
  { from: 8.8, to: 11.35, text: '凭什么自己必须承担所有事情？' },
  { from: 11.35, to: 15.05, text: '凭什么自己已经拼尽全力，却还是不够？' },
  { from: 15.05, to: 19.2, text: '凭什么连难过都要被认为是不负责任？' },
]

/** 闪回的画面：都是哥哥的旧画面 */
const IMAGES = [
  '/assets/ch1/1.3-luggage.jpg',
  '/assets/ch2/2.5-guitar.jpg',
  '/assets/ch2/2.6-gift.jpg',
  '/assets/ch2/2.2-ward.jpg',
  '/assets/ch1/1.2-sketchbook.jpg',
  '/assets/ch2/2.3-boat.jpg',
  '/assets/ch3/3.3-ward.jpg',
  '/assets/ch2/2.9-crystal-room.jpg',
]

/** 「凭什么」整段的总时长：红牌 + 录音 + 最后撑破屏幕的那口气 */
const CLIMAX_MS = 1600
const TOTAL_MS = CARD_MS + (19.2 - START_AT) * 1000 + CLIMAX_MS

export function RageMontage({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'card' | 'flash' | 'final'>('card')
  const [line, setLine] = useState(-1)
  const [frame, setFrame] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const burstRef = useRef<HTMLParagraphElement | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    const a = new Audio(CLIP)
    audioRef.current = a
    a.volume = 0.95
    a.preload = 'auto'

    const finish = () => {
      if (fired.current) return
      fired.current = true
      window.setTimeout(onDone, 500)
    }

    // 「凭什么」先炸一下，再进闪回
    const kick = window.setTimeout(() => {
      setPhase('flash')
      try {
        a.currentTime = START_AT
      } catch {
        /* 还没加载完就从头来 */
      }
      void a.play().catch(() => {
        window.setTimeout(finish, 1800)
      })
    }, CARD_MS)

    let raf = 0
    let lastLine = -2
    let lastFrame = -1
    const t0 = performance.now()
    const tick = () => {
      const t = a.currentTime
      const idx = LINES.findIndex((l) => t >= l.from && t < l.to)
      if (idx !== lastLine) {
        lastLine = idx
        setLine(idx)
      }
      const f = Math.floor(Math.max(0, t - START_AT) / (FLASH_MS / 1000)) % IMAGES.length
      if (f !== lastFrame) {
        lastFrame = f
        setFrame(f)
      }

      // 「凭什么」一直在：从虚影 → 实在 → 越来越重 → 最后撑破屏幕
      const el = burstRef.current
      if (el) {
        const p = Math.min(1, Math.max(0, (performance.now() - t0) / TOTAL_MS))
        const appear = Math.min(1, p / 0.3)
        const burst = Math.max(0, (p - 0.72) / 0.28)
        el.style.opacity = String(0.12 + 0.88 * appear)
        el.style.filter = `blur(${(11 * (1 - appear)).toFixed(1)}px)`
        el.style.fontWeight = String(Math.round(500 + 400 * appear))
        el.style.transform = `translate(-50%, -50%) scale(${(1 + 0.22 * p + 3.4 * burst * burst).toFixed(3)})`
        el.style.textShadow = `0 0 ${Math.round(70 + 90 * p)}px rgba(255,60,40,${(0.45 + 0.45 * p).toFixed(2)}), 0 0 24px rgba(255,140,110,${(0.3 + 0.6 * appear).toFixed(2)})`
      }

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    // 录音放完别急着走：给「凭什么」最后冲一下的时间
    const onEnded = () => {
      // 录音放完：停止闪回，红底压住画面，只留「凭什么」继续放大
      setPhase('final')
      window.setTimeout(finish, CLIMAX_MS)
    }
    a.addEventListener('ended', onEnded)
    const guard = window.setTimeout(finish, CARD_MS + 23000)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(kick)
      window.clearTimeout(guard)
      a.removeEventListener('ended', onEnded)
      a.pause()
      audioRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={`rage${phase === 'final' ? ' is-final' : ''}`}>
      {IMAGES.map((src, i) => (
        <img
          key={src}
          className={`rage__img${phase === 'flash' && i === frame ? ' is-on' : ''}`}
          src={src}
          alt=""
          draggable={false}
        />
      ))}
      <div className="rage__veil" />

      <p
        className="rage__burst"
        ref={burstRef}
        style={{
          opacity: 0.12,
          filter: 'blur(11px)',
          fontWeight: 500,
          transform: 'translate(-50%, -50%) scale(1)',
        }}
      >
        凭什么
      </p>

      {phase === 'flash' && line >= 0 && (
        <p className="rage__line" key={LINES[line].text}>
          {LINES[line].text}
        </p>
      )}
    </div>
  )
}
