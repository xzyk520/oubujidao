interface DialogueProps {
  who?: string
  tag?: string
  text: string
  shown: string
  done: boolean
  /** 有电影黑边时，字幕要抬到黑边之上 */
  letterbox?: boolean
  /** 结尾独白：居中放大，不做底部字幕条 */
  caption?: boolean
}

/** 纯展示。逐字与推进逻辑都在 StoryPlayer 里，便于统一处理点击。 */
export function Dialogue({ who, tag, text, shown, done, letterbox, caption }: DialogueProps) {
  const narration = !who

  const className = [
    'dialogue',
    narration ? 'dialogue--narration' : '',
    letterbox ? 'dialogue--lb' : '',
    caption ? 'dialogue--caption' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <div className="dialogue__inner">
        {who && (
          <div className="dialogue__name">
            <span className="dialogue__who">{who}</span>
            {tag && <span className="dialogue__tag">{tag}</span>}
          </div>
        )}
        <p className="dialogue__text">
          {shown}
          {!done && <span className="caret" />}
        </p>
        <span className={done ? 'dialogue__next is-on' : 'dialogue__next'}>▼</span>
      </div>
      <span className="sr-only">{text}</span>
    </div>
  )
}
