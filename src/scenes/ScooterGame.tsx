import { useEffect, useRef, useState } from 'react'
import { MiniResult } from './MiniResult'

/* 3.4 小吉速递（外卖）
   内部是 public/minigames/delivery.html：取餐 → 送达 → 保温计时，五单收工。
   开场与结算都走游戏统一卡片，HTML 只负责玩法并把成绩回传。 */

interface DLResult {
  done: number
  total: number
  money: number
  streak: number
  rating: string
  cold: boolean
  quote: string
}

export function ScooterGame({ onDone, musicOn }: { onDone: (user?: boolean) => void; musicOn: boolean }) {
  const [result, setResult] = useState<DLResult | null>(null)
  const [round, setRound] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const doneRef = useRef(false)

  function syncMusic() {
    frame.current?.contentWindow?.postMessage({ type: 'delivery:music', enabled: musicOn }, window.location.origin)
  }

  useEffect(syncMusic, [musicOn])

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || typeof d !== 'object' || d.type !== 'delivery-done') return
      setResult({
        done: Number(d.done) || 0,
        total: Number(d.total) || 0,
        money: Number(d.money) || 0,
        streak: Number(d.streak) || 0,
        rating: String(d.rating ?? '—'),
        cold: !!d.cold,
        quote: String(d.quote ?? ''),
      })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  return (
    <div className="nm" style={{ background: '#0b0d0f' }}>
      <iframe
        key={round}
        ref={frame}
        tabIndex={0}
        className="nm__frame"
        style={{ background: '#0b0d0f' }}
        src="/minigames/delivery.html?story-preview"
        title="小吉速递"
        onLoad={syncMusic}
      />

      {result && (
        <MiniResult game="scooter"
          stats={[
            `收入 ¥${result.money}`,
            `准时 ${result.done} / ${result.total} 单`,
            `最长连送 ${result.streak} 单 · 评级 ${result.rating}`,
            ...(result.cold ? ['最后一单送到时已经凉了'] : []),
          ]}
          onReplay={() => {
            setResult(null)
            setRound((r) => r + 1)
          }}
          onContinue={() => {
            if (doneRef.current) return
            doneRef.current = true
            onDone(true)
          }}
        />
      )}
    </div>
  )
}
