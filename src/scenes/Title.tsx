import { useState } from 'react'
import { CHAPTERS } from '../story'
import type { ActId } from '../types'

interface Props {
  hasSave: boolean
  onStart: () => void
  onContinue: () => void
  onPick: (act: ActId) => void
}

export function Title({ hasSave, onStart, onContinue, onPick }: Props) {
  const [picking, setPicking] = useState(false)

  return (
    <div className="title">
      <div className="title__bg">
        <img src="/assets/prologue/out_house.jpg" alt="" draggable={false} />
      </div>
      <div className="title__veil" />

      <div className="title__inner">
        <p className="title__kicker">A DREAM IN SIX ROOMS</p>
        <h1 className="title__name">偶布吉岛</h1>
        <div className="title__rule" />
        <p className="title__sub">{picking ? '章节选择' : '序章'}</p>

        {picking ? (
          <>
            <ul className="chapters">
              {CHAPTERS.map((c) => (
                <li key={`${c.act}-${c.index}`}>
                  <button
                    type="button"
                    className="chapter-item"
                    disabled={!c.ready}
                    onClick={() => c.ready && onPick(c.act)}
                  >
                    <span className="chapter-item__index">{c.index}</span>
                    <span className="chapter-item__title">{c.title}</span>
                    <span className="chapter-item__note">{c.note}</span>
                  </button>
                </li>
              ))}
            </ul>
            <nav className="title__menu">
              <button type="button" className="btn" onClick={() => setPicking(false)}>
                返回
              </button>
            </nav>
          </>
        ) : (
          <>
            <nav className="title__menu">
              {hasSave && (
                <button type="button" className="btn btn--primary" onClick={onContinue}>
                  继续
                </button>
              )}
              <button
                type="button"
                className={hasSave ? 'btn' : 'btn btn--primary'}
                onClick={onStart}
              >
                {hasSave ? '从头开始' : '进入梦境'}
              </button>
              <button type="button" className="btn" onClick={() => setPicking(true)}>
                章节选择
              </button>
            </nav>
            <p className="title__tip">建议戴耳机 · 点击画面或按空格推进 · 右上角可跳过</p>
          </>
        )}
      </div>
    </div>
  )
}
