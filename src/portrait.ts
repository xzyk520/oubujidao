/** 说话人立绘：中文情绪名 -> 素材文件后缀 */
const MOOD_KEY: Record<string, Record<string, string>> = {
  小吉: {
    基础: 'base',
    喜悦: 'joy',
    嫉妒: 'envy',
    平静: 'calm',
    悲伤: 'sorrow',
    惊喜: 'surprise',
    愤怒: 'anger',
    麻木: 'numb',
  },
  小偶: { 基础: 'base', 开心: 'happy', 悲伤共情: 'empathy', 疑惑: 'puzzled' },
  小布: { 基础: 'base', 严肃: 'serious' },
  小岛: {
    基础: 'base',
    喜悦: 'joy',
    嫉妒: 'envy',
    平静: 'calm',
    悲伤: 'sorrow',
    惊喜: 'surprise',
    愤怒: 'anger',
  },
}

const SLUG: Record<string, string> = {
  小吉: 'xiaoji',
  小偶: 'xiaoou',
  小布: 'xiaobu',
  小岛: 'xiaodao',
}

/** 玩家版小吉（当面说话时那张，不走情绪差分）。
 *  前三章用早期那张，第四~六章换成平静版；改哪一章用哪张就改这张表。 */
const XIAOJI_PLAYER_BY_ACT: Record<string, string> = {
  prologue: 'xiaoji-player',
  ch1: 'xiaoji-player',
  ch2: 'xiaoji-player',
  ch3: 'xiaoji-player',
  ch4: 'xiaoji-player-late',
  ch5: 'xiaoji-player-late',
  ch6: 'xiaoji-player-late',
}

/** 小岛的形态：每收一颗水晶就多一层颜色。
 *  序章 / 第一关 = 透明本体，之后按关数依次变成 绿 → 蓝 → 红 → 彩 → 满彩 */
const XIAODAO_BY_ACT: Record<string, string> = {
  prologue: 'base',
  ch1: 'base',
  ch2: 'envy',
  ch3: 'sorrow',
  ch4: 'anger',
  ch5: 'joy',
  ch6: 'surprise',
}

/** 第六章收满六种情绪之后，小岛变成平静的满彩形态。
 *  这一步的形态写在剧情步的 `xiaodao` 上（ch6 的 6.5 第一句），不再按步号判断 */
export function xiaodaoFormAt(steps: { xiaodao?: string }[], index: number): string | undefined {
  for (let i = Math.min(index, steps.length - 1); i >= 0; i -= 1) {
    const form = steps[i].xiaodao
    if (form) return form
  }
  return undefined
}

export function xiaodaoForm(act?: string): string {
  return XIAODAO_BY_ACT[act ?? ''] ?? 'base'
}

/**
 * 谁在说话，就用谁的半身立绘；表情按 mood 取，没给就走「基础」。
 * 没有说话人就返回 null（纯旁白不挂立绘）。
 * 小岛不看表情，看当前形态（form 或按关卡默认）。
 */
export function portraitOf(
  who?: string,
  mood?: string,
  tag?: string,
  act?: string,
  form?: string,
): string | null {
  if (!who) return null
  if (who === '小岛') return `/assets/portraits/xiaodao-${form ?? xiaodaoForm(act)}.webp`
  // 小吉分两个人：
  //   记忆 / 内心独白 → 用记忆版立绘（有表情差分，按情绪取）
  //   其余（当面说话） → 用玩家版那张病号服，按章节换图
  const memoryLike = tag === '记忆' || tag === '内心' || tag === '自言自语'
  if (who === '小吉' && !memoryLike) {
    const file = XIAOJI_PLAYER_BY_ACT[act ?? ''] ?? 'xiaoji-player'
    return `/assets/portraits/${file}.webp`
  }
  const slug = SLUG[who]
  const table = MOOD_KEY[who]
  if (!slug || !table) return null
  const key = (mood && table[mood]) || table['基础']
  return `/assets/portraits/${slug}-${key}.webp`
}
