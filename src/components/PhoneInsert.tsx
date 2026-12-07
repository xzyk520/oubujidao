import { useEffect, useState } from 'react'
import { sfx } from '../sfx'

/* 手机浮层 + 「打字又删掉」的动画。
   图是静态的，输入框里的字由这里自己打，删完只剩一个闪的光标。 */

const TEXT = '你最近还好吗，我……'
const TYPE_MS = 150
const HOLD_MS = 1100
const DEL_MS = 90

export function PhoneInsert({ src, typing }: { src: string; typing?: boolean }) {
  const [shown, setShown] = useState(typing ? 0 : TEXT.length)
  const [phase, setPhase] = useState<'typing' | 'holding' | 'deleting' | 'empty'>(
    typing ? 'typing' : 'empty',
  )

  useEffect(() => {
    if (!typing) return
    let cancelled = false
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
    const run = async () => {
      await wait(420)
      // 画面真正开始打字才出声（和输入框逐字同步）
      sfx.startTyping()
      for (let i = 1; i <= TEXT.length; i += 1) {
        if (cancelled) return
        setShown(i)
        await wait(TYPE_MS)
      }
      if (cancelled) return
      // 打完就停：画面停住的时候不再有敲键声
      sfx.stopTyping()
      setPhase('holding')
      await wait(HOLD_MS)
      if (cancelled) return
      setPhase('deleting')
      for (let i = TEXT.length; i >= 0; i -= 1) {
        if (cancelled) return
        setShown(i)
        await wait(DEL_MS)
      }
      if (cancelled) return
      setPhase('empty')
    }
    void run()
    return () => {
      cancelled = true
      sfx.stopTyping()
    }
  }, [typing])

  return (
    <div className="phone-insert" aria-hidden>
      <img src={src} alt="" draggable={false} />
      {typing && (
        <div className="phone-insert__typing">
          <span className="phone-insert__text">{TEXT.slice(0, shown)}</span>
          {phase !== 'empty' && <i className="phone-insert__caret" />}
        </div>
      )}
    </div>
  )
}