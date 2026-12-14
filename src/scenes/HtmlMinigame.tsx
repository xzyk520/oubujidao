import { useEffect, useRef, useState } from 'react'
import { MiniResult } from './MiniResult'
import { minigameCards } from './minigameCards'

export function HtmlMinigame({ game, src, onDone, onRestart }: {
  src: string
  game: 'chores' | 'rain'
  onDone: (user?: boolean) => void
  onRestart: () => void
}) {
  const title = minigameCards[game].name
  const frame = useRef<HTMLIFrameElement>(null)
  const [result, setResult] = useState<{ title: string; lines: string[] } | null>(null)

  useEffect(() => {
    function receiveResult(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow) return
      const data = event.data
      if (data?.source !== 'oubujidao-minigame' || data.type !== 'round-result') return
      setResult({
        title: typeof data.title === 'string' ? data.title : '游戏结束',
        lines: Array.isArray(data.lines) ? data.lines.filter((line: unknown) => typeof line === 'string') : [],
      })
    }
    window.addEventListener('message', receiveResult)
    return () => window.removeEventListener('message', receiveResult)
  }, [])

  return (
    <div className={src === '/minigames/overcooked.html' ? 'hm hm--paper' : 'hm'}>
      <iframe ref={frame} className="hm__frame" src={`${src}?story-preview`} title={title}
      />
      <div className="hm__bar" data-paper-hud="edge">
        <span>{title}</span>
        <button type="button" className="btn btn--primary" onClick={() => onDone(true)}>跳过</button>
      </div>
      {result && (
        <MiniResult game={game} stats={[result.title, ...result.lines]}
          onReplay={onRestart} onContinue={() => onDone(true)}
        />
      )}
    </div>
  )
}
