import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { sound } from '../audio'
import { minigameCards, type MinigameId } from './minigameCards'
import { MinigameTransition } from './MinigameTransition'

export function GameCardLabel({ game }: { game: MinigameId }) {
  const { number, name } = minigameCards[game]
  return (
    <h2 className="minigame-card-label">
      <span className="bike2__kicker">GAME {String(number).padStart(2, '0')} · </span>
      <span>{name}</span>
    </h2>
  )
}

export function GameIntro({
  game,
  onStart,
  ready = true,
  unavailable,
}: {
  game: MinigameId
  onStart: () => void
  ready?: boolean
  unavailable?: string
}) {
  const { opening, steps, note, accent } = minigameCards[game]
  const transition = useContext(MinigameTransition)
  return (
    <div className="bike2__intro minigame-card-overlay">
      <div className="bike2__card">
        <GameCardLabel game={game} />
        <p className="bike2__lead">{opening}</p>
        <ol className="minigame-card-rules minigame-card-steps">
          {steps.map(([head, body]) => (
            <li key={head}>
              <b style={{ color: accent }}>{head}</b> {body}
            </li>
          ))}
        </ol>
        <p className="bike2__foot">{note}</p>
        {unavailable && <p className="bike2__foot" role="status">{unavailable}</p>}
        <button
          type="button"
          className="bike2__start"
          disabled={!ready}
          onClick={() => {
            sound.play('chime')
            transition(onStart)
          }}
        >
          {unavailable ? '暂时无法开始' : ready ? '开始游戏' : '正在准备画面…'}
        </button>
      </div>
    </div>
  )
}


export function MinigameGate({
  game: gameId,
  prewarm = false,
  children,
}: {
  game: MinigameId
  prewarm?: boolean
  children: React.ReactNode
}) {
  const [started, setStarted] = useState(false)
  const [ready, setReady] = useState(false)
  const game = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)

  function startFrame(frame: HTMLIFrameElement) {
    frame.contentWindow?.postMessage({ type: 'story-minigame:start' }, window.location.origin)
    requestAnimationFrame(() => {
      if (frame.isConnected) frame.contentWindow?.focus()
    })
  }

  useLayoutEffect(() => {
    if (!prewarm) return
    function receiveReady(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.data?.type !== 'story-minigame:ready') return
      const frame = game.current?.querySelector('iframe')
      if (!frame || event.source !== frame.contentWindow) return
      setReady(true)
      if (startedRef.current) startFrame(frame)
    }
    window.addEventListener('message', receiveReady)
    return () => window.removeEventListener('message', receiveReady)
  }, [prewarm])

  function start() {
    startedRef.current = true
    setStarted(true)
    const frame = game.current?.querySelector('iframe')
    if (frame) startFrame(frame)
  }

  return (
    <>
      {prewarm ? (
        <div ref={game} inert={!started} className={started ? undefined : 'minigame-awaiting-start'}>
          {children}
        </div>
      ) : started ? children : null}
      {!started && (
        <div className="mgate">
          <GameIntro game={gameId} ready={!prewarm || ready} onStart={start} />
        </div>
      )}
    </>
  )
}
