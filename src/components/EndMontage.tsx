import { useEffect, useRef, useState } from 'react'

const MEMORIES = [
  '/assets/ch1/1.2-bike.jpg',
  '/assets/ch2/2.3-boat.jpg',
  '/assets/ch3/3.4-delivery.jpg',
  '/assets/ch4/4.3-cards.jpg',
  '/assets/ch5/5.5-release.jpg',
  '/assets/ch6/6.1-bus.jpg',
]

const LINES = [
  '他醒了。',
  '你也要回到自己的生活里去了。',
  '不管发生过什么，希望你还愿意往前走。',
]
const TEXT = LINES.join('')
const LINE_ENDS = [LINES[0].length, LINES[0].length + LINES[1].length]

export function EndMontage({ onDone }: { onDone: () => void }) {
  const [chars, setChars] = useState(0)
  const [ready, setReady] = useState(false)
  const fired = useRef(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setChars(TEXT.length)
      setReady(true)
      return
    }

    let index = 0
    let timer = window.setTimeout(write, 750)
    function write() {
      index += 1
      setChars(index)
      if (index === TEXT.length) {
        timer = window.setTimeout(() => setReady(true), 1000)
        return
      }
      const delay = LINE_ENDS.includes(index) ? 520 : TEXT[index - 1] === '，' ? 320 : 145
      timer = window.setTimeout(write, delay)
    }
    return () => window.clearTimeout(timer)
  }, [])

  function continueStory() {
    if (!ready || fired.current) return
    fired.current = true
    onDone()
  }

  let offset = 0
  return (
    <div
      className={`endmo${ready ? ' is-ready' : ''}`}
      onClick={(event) => {
        event.stopPropagation()
        continueStory()
      }}
    >
      <div className="endmo__memories" aria-hidden="true">
        {MEMORIES.map((src) => (
          <figure key={src} className="endmo__memory">
            <img src={src} alt="" draggable={false} />
            <img className="endmo__memory-color" src={src} alt="" draggable={false} />
          </figure>
        ))}
      </div>

      <p className="endmo__text" aria-label={TEXT}>
        {LINES.map((line) => {
          const visible = Math.max(0, Math.min(line.length, chars - offset))
          offset += line.length
          return (
            <span className="endmo__line" key={line} aria-hidden="true">
              {line.slice(0, visible)}
              <span className="endmo__unwritten">{line.slice(visible)}</span>
            </span>
          )
        })}
      </p>

      {ready && (
        <button type="button" className="endmo__next" aria-label="继续" autoFocus onClick={continueStory}>
          <span aria-hidden="true">↓</span>
        </button>
      )}
    </div>
  )
}
