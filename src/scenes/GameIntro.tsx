import { useState } from 'react'
import { sound } from '../audio'

/* 小游戏统一的开场说明卡片（Office / Bike / 打气球 用的是同一套样式） */
export function GameIntro({
  kicker,
  title,
  lead,
  rules,
  foot,
  cta,
  onStart,
}: {
  kicker: string
  title: string
  lead: string
  rules: Array<[string, string]>
  foot?: string
  cta?: string
  onStart: () => void
}) {
  return (
    <div className="ow__intro">
      <div className="ow__card">
        <p className="ow__card-kicker">{kicker}</p>
        <h3 className="ow__card-title">{title}</h3>
        <p className="ow__card-lead">{lead}</p>
        <ul className="ow__rules">
          {rules.map(([head, body]) => (
            <li key={head}>
              <b>{head}</b> {body}
            </li>
          ))}
        </ul>
        {foot && <p className="ow__card-foot">{foot}</p>}
        <button
          type="button"
          className="btn btn--primary ow__start"
          onClick={() => {
            sound.play('chime')
            onStart()
          }}
        >
          {cta ?? '开始'}
        </button>
      </div>
    </div>
  )
}


/* 把"先看说明再开始"包起来：开始之前不挂载真正的游戏，计时/动画都不会空跑 */
export function MinigameGate({
  kicker,
  title,
  lead,
  rules,
  foot,
  cta,
  children,
}: {
  kicker: string
  title: string
  lead: string
  rules: Array<[string, string]>
  foot?: string
  cta?: string
  children: React.ReactNode
}) {
  const [started, setStarted] = useState(false)
  if (started) return <>{children}</>
  return (
    <div className="mgate">
      <GameIntro
        kicker={kicker}
        title={title}
        lead={lead}
        rules={rules}
        foot={foot}
        cta={cta}
        onStart={() => setStarted(true)}
      />
    </div>
  )
}
