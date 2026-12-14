import { useEffect, useRef, useState } from 'react'
import { sound } from '../audio'
import { MiniResult } from './MiniResult'

/* 4.4 UNO（简化版）
   回合制：你 → 同事A → 同事B → 同事C → 你……
   轮到谁，谁出一张同色或同数字的牌；没有能出的就抽一张。
   谁先出完手上的牌谁赢。

   牌库是固定的一副：4 种颜色 × 数字 0–9 × 每种 4 张 = 160 张，
   开局洗一次，发牌和后面摸牌都从这一副里拿，不会凭空多出第 5 张。 */

const COLORS = ['#d94f4f', '#e0b93f', '#4fa86b', '#4f74c9']
const NAMES = ['你', '同事A', '同事B', '同事C']
const COPIES = 4
const HAND_SIZE = 5

type Card = { color: number; num: number }

/** 固定的整副牌：每种颜色、每个数字各 4 张 */
function makeDeck(): Card[] {
  const deck: Card[] = []
  for (let c = 0; c < COLORS.length; c += 1) {
    for (let n2 = 0; n2 <= 9; n2 += 1) {
      for (let k = 0; k < COPIES; k += 1) deck.push({ color: c, num: n2 })
    }
  }
  return deck
}

/** Fisher–Yates，洗一次就固定下来 */
function shuffle(cards: Card[]): Card[] {
  const a = cards.slice()
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 开局：洗牌 → 发一张桌面牌 → 每人 5 张，剩下的就是牌堆 */
function deal() {
  const pile = shuffle(makeDeck())
  const take = () => pile.pop() as Card
  const top = take()
  const hands = NAMES.map(() => Array.from({ length: HAND_SIZE }, take))
  return { pile, top, hands }
}

const fits = (c: Card, top: Card) => c.color === top.color || c.num === top.num

export function Uno({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const [start] = useState(deal)
  const pileRef = useRef(start.pile)

  const [top, setTop] = useState<Card>(start.top)
  const [myHand, setMyHand] = useState<Card[]>(start.hands[0])
  // 对手也是真实手牌（各 5 张），出牌要合法，没牌可出就摸一张
  const [rivalHands, setRivalHands] = useState<Card[][]>(start.hands.slice(1))
  const [turn, setTurn] = useState(0) // 0 = 你
  const [msg, setMsg] = useState('轮到你了：出一张同色或同数字的牌')
  const [winner, setWinner] = useState<number | null>(null)
  const fired = useRef(false)

  /** 从牌堆摸一张；真摸空了就把整副重新洗一遍（160 张，基本用不到） */
  const take = (): Card => {
    if (!pileRef.current.length) pileRef.current = shuffle(makeDeck())
    return pileRef.current.pop() as Card
  }

  const anyPlayable = myHand.some((c) => fits(c, top))

  // 对手的回合：停一下再自动出牌或摸牌
  useEffect(() => {
    if (winner !== null || turn === 0) return
    const t = window.setTimeout(() => {
      const idx = turn - 1
      setRivalHands((hands) => {
        const next = hands.map((h) => [...h])
        const hand = next[idx]
        const playable = hand.findIndex((c) => fits(c, top))
        if (playable >= 0) {
          const card = hand.splice(playable, 1)[0]
          setTop(card)
          setMsg(`${NAMES[turn]} 出了一张`)
          sound.play('soft')
          if (hand.length === 0) setWinner(turn)
        } else {
          hand.push(take())
          setMsg(`${NAMES[turn]} 没有能出的，摸了一张`)
        }
        return next
      })
      setTurn((v) => (v + 1) % 4)
    }, 700)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner])

  // 有人出完 → 结束
  useEffect(() => {
    if (winner === null || fired.current) return
    fired.current = true
    setMsg(winner === 0 ? '你先出完了！' : `${NAMES[winner]} 先出完了`)
    sound.play(winner === 0 ? 'chime' : 'soft')
  }, [winner])

  const play = (i: number) => {
    if (winner !== null || turn !== 0) return
    const c = myHand[i]
    if (!fits(c, top)) {
      setMsg('只能出同色或同数字的牌')
      sound.play('soft')
      return
    }
    const next = myHand.filter((_, k) => k !== i)
    setMyHand(next)
    setTop(c)
    sound.play('soft')
    if (next.length === 0) {
      setWinner(0)
      return
    }
    setMsg('出得不错，等他们')
    setTurn(1)
  }

  const drawCard = () => {
    if (winner !== null || turn !== 0) return
    setMyHand((h) => [...h, take()])
    setMsg('摸了一张，轮到下一位')
    sound.play('soft')
    setTurn(1)
  }

  return (
    <div className="game game--uno" onClick={(e) => e.stopPropagation()}>
      <img className="game__bg" src="/assets/ch4/4.3-cards.jpg" alt="" draggable={false} />
      <div className="game__veil" />

      <div className="uno">
        <p className="uno__turn" data-paper-hud="hint">
          {winner !== null ? '本局结束' : turn === 0 ? '● 轮到你' : `等待 ${NAMES[turn]}`}
        </p>

        <div className="uno__rivals" data-paper-hud="hint">
          {rivalHands.map((h, i) => (
            <span key={i} className={`uno__rival${turn === i + 1 ? ' is-turn' : ''}`}>
              {NAMES[i + 1]} · {h.length} 张
            </span>
          ))}
        </div>

        <div className="uno__table">
          <div className="uno__card" style={{ background: COLORS[top.color] }}>
            <span>{top.num}</span>
          </div>
        </div>

        <p className="uno__msg" data-paper-hud="hint">{msg}</p>

        {turn === 0 && winner === null && (
          <button type="button" className="uno__draw" data-paper-hud="pill" onClick={anyPlayable ? undefined : drawCard}>
            {anyPlayable ? '手上有能出的牌' : '抽一张'}
          </button>
        )}

        <div className="uno__hand">
          {myHand.map((c, i) => (
            <button
              key={`${c.color}-${c.num}-${i}`}
              type="button"
              className={`uno__card uno__card--btn${fits(c, top) && turn === 0 ? ' is-ok' : ''}`}
              style={{ background: COLORS[c.color] }}
              onClick={() => play(i)}
            >
              <span>{c.num}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="game__hint" data-paper-hud="hint">同色或同数字就能出 · 出不了的牌是暗的 · 先出完的人赢</p>
      {winner !== null && (
        <MiniResult game="uno"
          stats={[winner === 0 ? '你赢了' : `${NAMES[winner]} 赢了`, `剩余手牌 ${myHand.length} 张`]}
          onReplay={onRestart} onContinue={onDone}
        />
      )}
    </div>
  )
}
