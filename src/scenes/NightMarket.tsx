import { useEffect, useRef, useState } from 'react'

/* 4.5 Night Market Food Run
   直接复用夜晚市集送餐的原型（public/minigames/night-market.html）：
   看手机订单 → 去摊位下单 → 等出餐 → 取餐 → 回休息区交货。
   游戏内部结束时用 postMessage 通知，这里再交回剧情。 */

export function NightMarket({ onDone }: { onDone: (user?: boolean) => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [finished, setFinished] = useState(false)
  const doneRef = useRef(false)
  /** 按钮点过没有——和「游戏自己演完」分开记，不然点按钮会被 doneRef 挡住 */
  const clickedRef = useRef(false)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'nm-done' || doneRef.current) return
      doneRef.current = true
      setFinished(true)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="nm">
      <iframe
        ref={frame}
        className="nm__frame"
        src="/minigames/night-market.html"
        title="Night Market Food Run"
      />
      <div className="nm__bar">
        <span>夜市跑腿 · 看手机订单 → 摊位下单 → 取餐 → 回休息区交货</span>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            if (clickedRef.current) return
            clickedRef.current = true
            onDone(true)
          }}
        >
          {finished ? '继续' : '跳过'}
        </button>
      </div>
    </div>
  )
}
