import { useEffect, useRef, useState } from 'react'
import { MiniResult } from './MiniResult'

/* 4.5 Night Market Food Run
   内部是一个独立的 HTML 小游戏（public/minigames/night-market.html）：
   看手机订单 → 去摊位下单 → 等出餐 → 取餐 → 回休息区交货。
   开场与结算都改成游戏自己的样式：HTML 只负责玩法，结束后把成绩回传。 */

interface NmResult {
  win: boolean
  done: number
  total: number
  bad: number
  left: number
  score: number
}

export function NightMarket({ onDone }: { onDone: (user?: boolean) => void }) {
  const [result, setResult] = useState<NmResult | null>(null)
  const [round, setRound] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || typeof d !== 'object' || d.type !== 'nm-done') return
      setResult({
        win: !!d.win,
        done: Number(d.done) || 0,
        total: Number(d.total) || 0,
        bad: Number(d.bad) || 0,
        left: Number(d.left) || 0,
        score: Number(d.score) || 0,
      })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  return (
    <div className="nm">
      <iframe
        key={round}
        ref={frame}
        tabIndex={0}
        className="nm__frame"
        src="/minigames/night-market.html?story-preview"
        title="Night Market Food Run"
      />

      {result && (
        <MiniResult game="foodrun"
          stats={[result.win ? '全部送达' : '时间到', `送达 ${result.done} / ${result.total} 份`, `点错 ${result.bad} 次 · 剩余 ${result.left} 秒`]}
          onReplay={() => {
            setResult(null)
            setRound((r) => r + 1)
          }}
          onContinue={() => onDone(true)}
        />
      )}
    </div>
  )
}
