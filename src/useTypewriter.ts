import { useEffect, useRef, useState } from 'react'

/**
 * 逐字显示。点击可立即显示全文。
 * 依赖 text 变化自动重播。
 */
export function useTypewriter(text: string, speed = 15) {
  const [shown, setShown] = useState('')
  const [done, setDone] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    setShown('')
    setDone(false)
    let i = 0
    timer.current = window.setInterval(() => {
      i += 1
      setShown(text.slice(0, i))
      if (i >= text.length) {
        if (timer.current !== null) window.clearInterval(timer.current)
        timer.current = null
        setDone(true)
      }
    }, speed)

    return () => {
      if (timer.current !== null) {
        window.clearInterval(timer.current)
        timer.current = null
      }
    }
  }, [text, speed])

  const skip = () => {
    if (timer.current !== null) {
      window.clearInterval(timer.current)
      timer.current = null
    }
    setShown(text)
    setDone(true)
  }

  return { shown, done, skip }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}
