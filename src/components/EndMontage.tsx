import { useEffect, useRef, useState } from 'react'
import { sfx } from '../sfx'

/* 第六章结尾：视频之后白光一闪，六张「收集水晶」的画面逐张屏闪；
   闪的过程中逐字打出最后那段话（字偏暗）；
   最后一张闪完直接切全黑，字也随之变亮到最清晰，停住等玩家点一下。 */

const IMAGES = [
  '/assets/ch6/ep-1.jpg',
  '/assets/ch6/ep-2.jpg',
  '/assets/ch6/ep-3.jpg',
  '/assets/ch6/ep-4.jpg',
  '/assets/ch6/ep-5.jpg',
  '/assets/ch6/ep-6.jpg',
]

const TEXT = '他醒了。你也要回到自己的生活里去了。不管发生过什么，希望你还愿意往前走。'
/** 每张停留多久 / 中间黑一下多久（比之前慢一档） */
const ON_MS = 900
const OFF_MS = 450
/** 第一张之前留一点白光的余韵 */
const LEAD_MS = 900
/** 逐字：开始时间 / 每字间隔 */
const TYPE_START = 800
const TYPE_MS = 200

const TOTAL = LEAD_MS + IMAGES.length * (ON_MS + OFF_MS)
/** 全黑之后到可以点击之间留一点余韵 */
const HOLD_MS = 900

export function EndMontage({ onDone }: { onDone: () => void }) {
  const [lit, setLit] = useState(-1)
  const [chars, setChars] = useState(0)
  const [black, setBlack] = useState(false)
  const [ready, setReady] = useState(false)
  const flickRef = useRef<HTMLDivElement | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    sfx.startClock()
    const t0 = performance.now()
    let raf = 0
    let stoppedClock = false

    const tick = () => {
      const el = performance.now() - t0
      const flashDone = el >= TOTAL

      // 闪烁中的画面
      const cycle = ON_MS + OFF_MS
      const idx = Math.floor((el - LEAD_MS) / cycle)
      const inOn = el >= LEAD_MS && (el - LEAD_MS) % cycle < ON_MS
      const cur = !flashDone && idx >= 0 && idx < IMAGES.length && inOn ? idx : -1
      setLit((v) => (v === cur ? v : cur))

      // 白光褪去
      if (flickRef.current) flickRef.current.style.opacity = String(Math.max(0, 1 - el / 700))

      // 逐字打出
      const n = Math.min(TEXT.length, Math.max(0, Math.floor((el - TYPE_START) / TYPE_MS)))
      setChars((v) => (v === n ? v : n))

      if (flashDone && !stoppedClock) {
        stoppedClock = true
        sfx.stopClock()
        setBlack(true) // 闪完直接切全黑（不做渐暗）
      }
      if (el >= TOTAL + HOLD_MS) {
        setReady(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      sfx.stopClock()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={`endmo${black ? ' is-black' : ''}${ready ? ' is-ready' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        if (!ready || fired.current) return
        fired.current = true
        onDone()
      }}
    >
      {IMAGES.map((src, i) => (
        <img
          key={src}
          className={`endmo__img${lit === i ? ' is-on' : ''}`}
          src={src}
          alt=""
          draggable={false}
        />
      ))}
      <div className="endmo__flash" ref={flickRef} />

      <p className="endmo__text">
        {TEXT.slice(0, chars)}
      </p>

      {ready && <span className="endmo__next">▼</span>}
    </div>
  )
}
