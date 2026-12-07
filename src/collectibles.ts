/** 展览可收集物：素材总览里标注「XX 可点，展览收集」的那些 */

export interface Collectible {
  id: string
  name: string
  desc: string
  /** 出现在哪张背景上 */
  bg: string
  x: number
  y: number
}

export const COLLECTIBLES: Collectible[] = [
  { id: 'lamp', name: '台灯', desc: '灯罩上有一圈被手指蹭出的浅痕。', bg: '1.1-study.jpg', x: 27, y: 55 },
  { id: 'sketchbook', name: '画册', desc: '边角卷了，纸上还留着两个人的笔迹。', bg: '1.2-sketchbook.jpg', x: 50, y: 48 },
  { id: 'bike', name: '自行车', desc: '车筐里塞着一个塑料袋，还没扔。', bg: '1.8-tvoff.jpg', x: 78, y: 33 },
  { id: 'boat', name: '纸船', desc: '折得很仔细，船底已经泡软了。', bg: '2.2-ward.jpg', x: 3.4, y: 77 },
  { id: 'guitar', name: '吉他', desc: '琴弦松了，琴身上有一道浅浅的划痕。', bg: '2.5-room.jpg', x: 60, y: 60 },
  { id: 'card', name: '贺卡', desc: '「生日快乐」后面，落款只写了一个「哥」。', bg: '2.6-gift.jpg', x: 47, y: 82 },
  { id: 'badge', name: '工牌', desc: '照片是三年前拍的，那时候他还会笑。', bg: '3.2-desk.jpg', x: 69.7, y: 84 },
  { id: 'bill', name: '缴费单', desc: '一张纸，压得比什么都重。', bg: '3.3-bill.jpg', x: 62, y: 72 },
  { id: 'report', name: '报告', desc: '做了整整一夜，署名那一栏是空的。', bg: '3.7-report.jpg', x: 64, y: 45 },
  { id: 'doll', name: '玩偶', desc: '摊位上最大的那只，被同事抱了一路。', bg: '4.2-shooting.jpg', x: 72, y: 30 },
  { id: 'cards', name: '纸牌', desc: '输的人请喝奶茶，谁也没真的去算。', bg: '4.3-cards.jpg', x: 47, y: 48 },
  { id: 'lantern', name: '灯笼', desc: '一串暖黄，从夜市这头挂到那头。', bg: '4.3-market.jpg', x: 84, y: 20 },
  { id: 'snack', name: '零食袋', desc: '室友说，露营可以没有别的，但不能没有这个。', bg: '5.1-tent.jpg', x: 69, y: 73 },
  { id: 'marshmallow', name: '棉花糖', desc: '一半金黄，一半焦黑。', bg: '5.3-camp.jpg', x: 47, y: 63 },
  { id: 'jar', name: '玻璃罐', desc: '罐壁上还留着一点凉。', bg: '5.5-release.jpg', x: 49, y: 89 },
  { id: 'earphone', name: '耳机', desc: '车里很安静，他什么都没放。', bg: '6.1-bus.jpg', x: 75.9, y: 44.5 },
]

const KEY = 'oubujidao.codex.v1'

export function loadCollected(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function saveCollected(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    /* 无痕模式忽略 */
  }
}

/** 这一步的背景上有没有可收集物 */
export function collectibleOn(bg: string, collected: string[]): Collectible | null {
  const file = bg.split('/').pop()
  if (!file) return null
  const hit = COLLECTIBLES.find((c) => c.bg === file)
  if (!hit || collected.includes(hit.id)) return null
  return hit
}
