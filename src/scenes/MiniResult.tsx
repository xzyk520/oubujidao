import { useContext } from 'react'
import { GameCardLabel } from './GameIntro'
import { minigameCards, type MinigameId } from './minigameCards'
import { MinigameTransition } from './MinigameTransition'

interface MiniResultProps {
  game: MinigameId
  stats: string[]
  onReplay: () => void
  onContinue: () => void
}

export function MiniResult({
  game,
  stats,
  onReplay,
  onContinue,
}: MiniResultProps) {
  const transition = useContext(MinigameTransition)
  return (
    <div className="bike2__intro minigame-card-overlay minigame-card-overlay--result" onClick={(event) => event.stopPropagation()}>
      <div className="bike2__card">
        <GameCardLabel game={game} />
        <p className="bike2__lead">{minigameCards[game].ending}</p>
        <ul className="minigame-card-rules">
          {stats.map((stat) => <li key={stat}>{stat}</li>)}
        </ul>
        <div className="minigame-result-actions">
          <button type="button" className="bike2__start" autoFocus onClick={onContinue}>继续游戏</button>
          <button type="button" className="bike2__start minigame-result-retry" onClick={() => transition(onReplay)}>再玩一次</button>
        </div>
      </div>
    </div>
  )
}
