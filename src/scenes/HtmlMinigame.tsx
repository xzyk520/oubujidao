import { useEffect, useRef, useState } from 'react'

/* 外部小游戏外壳：用 iframe 装单文件 HTML 小游戏。
   游戏结束画面出现时，页面里注入的脚本会 postMessage 过来，这里只切到「继续」，
   点按钮才回剧情——绝不自动跳。 */
export function HtmlMinigame({
  src,
  title,
  hint,
  onDone,
  onEnd,
  ownResult,
}: {
  src: string
  title: string
  hint?: string
  onDone: (user?: boolean) => void
  /** 游戏自己的结算画面出现时回调（外层可以自己决定收尾方式） */
  onEnd?: () => void
  /** 游戏本身自带结算画面：不再弹统一弹窗，只把底部按钮切成「继续」 */
  ownResult?: boolean
}) {
  const doneRef = useRef(false)
  /** 按钮点过没有——和「游戏自己演完了」分开记，不然点按钮会被 doneRef 挡住 */
  const clickedRef = useRef(false)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return
      doneRef.current = true
      setFinished(true)
    }
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || typeof d !== 'object') return
      // 结算画面出现：交给外层决定（比如"再来一次 / 完成烤制"）
      if (d.type === 'end' && d.source === 'oubujidao-minigame') {
        onEnd?.()
        return
      }
      // 游戏自己点「继续」：直接把剧情推进一步
      if (d.type === 'advance' && d.source === 'oubujidao-minigame') {
        onDone(true)
        return
      }
      // 我们注入的通用结束信号
      if (d.type === 'done' && d.source === 'oubujidao-minigame') {
        finish()
        // 自带结算画面的游戏不弹统一弹窗
        if (!ownResult) onDone()
      }
      // 钓鱼自带的消息
      if (d.source === 'xiaoji-fishing' && d.type === 'finish') finish()
      // 纸船自带的消息
      if (d.source === 'xiaoji-paperboat' && (d.type === 'finish' || d.type === 'ending')) finish()
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="hm">
      <iframe className="hm__frame" src={src} title={title} />
      <div className="hm__bar">
        <span>{hint ?? title}</span>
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
