import type { ItemDef } from '../items'

interface Props {
  item: ItemDef
  onClose: () => void
}

/** 道具详情。3D 展厅与 2D 备用展厅共用同一块。 */
export function ExhibitDetail({ item, onClose }: Props) {
  return (
    <div className="detail" onClick={onClose}>
      <div className="detail__card" onClick={(e) => e.stopPropagation()}>
        <div className={`detail__mark detail__mark--${item.emotion}`}>{item.glyph}</div>
        <div className="detail__tag">{item.emotionLabel}</div>
        <h2 className="detail__name">{item.name}</h2>
        <p className="detail__desc">{item.desc}</p>
        <p className="detail__from">来自　{item.from}</p>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          放回去
        </button>
      </div>
    </div>
  )
}
