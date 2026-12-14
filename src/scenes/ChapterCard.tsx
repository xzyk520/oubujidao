import type { ChapterCard as CardData } from '../types'

interface Props {
  card: CardData
  onDone: () => void
  slowReveal?: boolean
}

export function ChapterCard({ card, onDone, slowReveal }: Props) {
  return (
    <div className="chapter" onClick={(e) => e.stopPropagation()}>
      <div className={slowReveal ? 'chapter__inner chapter__inner--slow-reveal' : 'chapter__inner'}>
        <p className="chapter__note">{card.note}</p>
        <p className="chapter__index">{card.index}</p>
        <h1 className="chapter__title">{card.title}</h1>
        <p className="chapter__en">{card.en}</p>
        <div className="chapter__rule" />
        {card.hint && <p className="chapter__hint">{card.hint}</p>}
        <button type="button" className="btn btn--primary" onClick={onDone}>
          {card.cta ?? '返回标题'}
        </button>
      </div>
    </div>
  )
}
