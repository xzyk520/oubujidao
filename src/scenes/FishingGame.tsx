import { useEffect, useRef, useState } from 'react'
import { MiniResult } from './MiniResult'

/* 第六章 · 露营垂钓
   内部是 public/minigames/fishing.html：选饵 → 抛竿 → 等口 → 收线。
   开场与结算都走游戏统一卡片，HTML 只负责玩法并把成绩回传。 */

interface FishResult {
  caught: number
  species: number
}

export function FishingGame({ onDone }: { onDone: (user?: boolean) => void }) {
  const [result, setResult] = useState<FishResult | null>(null)
  const [round, setRound] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const doneRef = useRef(false)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const d = e.data
      if (d?.source !== 'xiaoji-fishing') return
      if (d.type === 'fishing-exit') {
        if (doneRef.current) return
        doneRef.current = true
        onDone(true)
        return
      }
      if (d.type !== 'fishing-done' || doneRef.current) return
      setResult({
        caught: Number(d.caught) || 0,
        species: Number(d.species) || 0,
      })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [onDone])

  return (
    <div className="hm">
      <iframe
        key={round}
        ref={frame}
        tabIndex={0}
        className="hm__frame"
        src="/minigames/fishing.html?story-preview"
        title="露营垂钓"
      />
      {result && (
        <MiniResult game="fishing"
          stats={[`钓到 ${result.caught} 条鱼`, `鱼篓已收集 ${result.species} 种鱼`]}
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
