import { useEffect, useRef } from 'react'

export function EpilogueGame({ onDone }: { onDone: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const finished = useRef(false)

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin) return
      if (event.data?.type !== 'epilogue:complete' || finished.current) return
      finished.current = true
      onDone()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onDone])

  return (
    <div className="hm">
      <iframe
        ref={frame}
        className="hm__frame"
        src="/minigames/epilogue.html"
        title="尾声"
        onLoad={() => frame.current?.contentWindow?.focus()}
      />
    </div>
  )
}
