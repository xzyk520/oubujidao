import { useEffect, useRef, useState } from 'react'
import { MiniResult } from './MiniResult'

/* 第六章 · 烤棉花糖
   内部是 public/minigames/smores.html：烤棉花糖 → 组装 S'mores → 出餐。
   开场与结算都走游戏统一卡片，HTML 只负责玩法并把成绩回传。 */

interface SmoresResult {
  served: number
  score: number
  tips: number
}

export function SmoresGame({ onDone }: { onDone: (user?: boolean) => void }) {
  const [result, setResult] = useState<SmoresResult | null>(null)
  const [round, setRound] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const doneRef = useRef(false)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || typeof d !== 'object' || d.type !== 'smores-done') return
      setResult({
        served: Number(d.served) || 0,
        score: Number(d.score) || 0,
        tips: Number(d.tips) || 0,
      })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  return (
    <div className="hm">
      <iframe
        key={round}
        ref={frame}
        tabIndex={0}
        className="hm__frame"
        src="/minigames/smores.html?story-preview"
        title="烤棉花糖"
      />
      <div className="hm__bar" data-paper-hud="edge">
        <span>烤棉花糖 · 烤 → 组装 S'mores → 出餐</span>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            if (doneRef.current) return
            doneRef.current = true
            onDone(true)
          }}
        >
          跳过
        </button>
      </div>

      {result && (
        <MiniResult game="marshmallow"
          stats={[`服务 ${result.served} 位客人`, `得分 ${result.score}`, `小费 $${result.tips.toFixed(2)}`]}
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
