import type { Emotion } from './types'

export interface ItemDef {
  id: string
  name: string
  /** 占位图形：正式美术接入前用字形代替剪影 */
  glyph: string
  emotion: Exclude<Emotion, 'prologue' | 'dawn'> | 'prologue' | 'dawn'
  emotionLabel: string
  desc: string
  from: string
}

export const ITEMS: ItemDef[] = [
  {
    id: 'key_blank',
    name: '无齿钥匙',
    glyph: '✦',
    emotion: 'prologue',
    emotionLabel: '序章',
    desc: '没有齿。插进空气里，能听见一声很轻的“咔哒”。',
    from: '病房 · 床头柜',
  },
  {
    id: 'bottle_cap',
    name: '蝉鸣汽水瓶盖',
    glyph: '❖\uFE0E',
    emotion: 'joy',
    emotionLabel: '快乐',
    desc: '锈了一圈，边缘有被咬过的牙印。那年夏天只剩最后一瓶汽水，他让给了你。',
    from: '第一章 · 夏日的屋顶',
  },
  {
    id: 'ticket',
    name: '褪色的票根',
    glyph: '≡',
    emotion: 'sorrow',
    emotionLabel: '忧伤',
    desc: '字迹淡得看不清片名。背面用铅笔写着两个座位号，都是同一个人的笔迹。',
    from: '第二章 · 散场的影院',
  },
  {
    id: 'nightlight',
    name: '夜灯底座',
    glyph: '☾\uFE0E',
    emotion: 'fear',
    emotionLabel: '害怕',
    desc: '灯泡早就烧了。插头还连着，像是随时准备再亮一次。',
    from: '第三章 · 没有灯的走廊',
  },
  {
    id: 'pencil',
    name: '半截铅笔',
    glyph: '✎\uFE0E',
    emotion: 'anger',
    emotionLabel: '愤怒',
    desc: '笔尖断了。纸上写着一个“对”字，后面什么都没有。',
    from: '第四章 · 没寄出的信',
  },
  {
    id: 'note',
    name: '病房便签',
    glyph: '✉\uFE0E',
    emotion: 'dawn',
    emotionLabel: '醒来',
    desc: '医生查房时留下的便签。上面写着：他今天，睁眼了。',
    from: '结局 · 三月三十一日',
  },
]

export const ITEM_MAP = new Map(ITEMS.map((i) => [i.id, i]))

export function getItem(id: string): ItemDef | undefined {
  return ITEM_MAP.get(id)
}
