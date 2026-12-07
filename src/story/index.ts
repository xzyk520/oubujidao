import type { ActId, Step } from '../types'
import { PROLOGUE } from './prologue'
import { CHAPTER_1 } from './ch1'
import { CHAPTER_2 } from './ch2'
import { CHAPTER_3 } from './ch3'
import { CHAPTER_4 } from './ch4'
import { CHAPTER_5 } from './ch5'
import { CHAPTER_6 } from './ch6'
import { assignSections } from './summaries'



/**
 * 剧本里没有的旁白一律不出现。
 * 没有 who 的台词行属于"画外描述"，删掉文字；如果这一句还承担了特效/音效，
 * 就保留这一步，给一个短停留当节拍，免得玩家要手动点。
 */
function stripNarration(steps: Step[]): Step[] {
  const out: Step[] = []
  for (const s of steps) {
    if (!s.text || s.who || s.narration) {
      out.push(s)
      continue
    }
    const next: Step = { ...s, text: undefined }
    // 文字删掉后这一步只剩画面：保留它来撑住镜头节奏
    if (!next.wait && !next.auto) next.wait = 700
    out.push(next)
  }

  // 纯空镜：既没字也没特效、背景还和上一拍一样 → 纯粹是白等，直接去掉
  const trimmed: Step[] = []
  for (const s of out) {
    const prev = trimmed[trimmed.length - 1]
    const idle =
      !s.text &&
      !s.insert &&
      !s.video &&
      !s.fx &&
      !s.sfx &&
      // 带着环境音/音效的步不能当空镜丢掉，否则音效会跟着那一帧一起消失
      s.amb === undefined &&
      !s.fadeAmb &&
      !s.hit &&
      s.loop === undefined &&
      !s.minigame &&
      !s.choice &&
      !s.chapter
    // 没有文字也没有任何效果的步骤 → 一律丢掉，否则就是一闪而过的画面
    // 例外：明确写了较长 wait 的，是特意留的场景拍（例如只有画面的空镜）
    if (idle && !(s.wait && s.wait >= 1000)) continue
    // 只为了发声/换背景而留下的步：补一个短节拍，否则会停在空画面上等玩家点
    const silent =
      !s.text &&
      !s.wait &&
      !s.auto &&
      !s.insert &&
      !s.video &&
      !s.fx &&
      !s.sfx &&
      !s.minigame &&
      !s.choice &&
      !s.chapter
    trimmed.push(silent ? { ...s, wait: 600 } : s)
  }
  return trimmed
}

export const ACTS: Record<ActId, Step[]> = {
  prologue: stripNarration(assignSections(PROLOGUE)),
  ch1: stripNarration(assignSections(CHAPTER_1)),
  ch2: stripNarration(assignSections(CHAPTER_2)),
  ch3: stripNarration(assignSections(CHAPTER_3)),
  ch4: stripNarration(assignSections(CHAPTER_4)),
  ch5: stripNarration(assignSections(CHAPTER_5)),
  ch6: stripNarration(assignSections(CHAPTER_6)),
}

export { PROLOGUE, CHAPTER_1, CHAPTER_2, CHAPTER_3, CHAPTER_4, CHAPTER_5, CHAPTER_6 }

const OUTLINE_FX = new Set(['outlines'])

/** 标题页就开始预加载，免得进演出时一片黑 */
export const PRELOAD: string[] = Array.from(
  new Set(
    [...PROLOGUE, ...CHAPTER_1, ...CHAPTER_2, ...CHAPTER_3, ...CHAPTER_4, ...CHAPTER_5, ...CHAPTER_6]
      .filter((step) => step.bg !== 'black' && step.bg !== 'white' && !OUTLINE_FX.has(step.fx ?? ''))
      .map((step) => step.bg)
      .concat(['/assets/prologue/xiaodao.png', '/assets/ch6/ep-1.jpg', '/assets/ch6/ep-2.jpg', '/assets/ch6/ep-3.jpg', '/assets/ch6/ep-4.jpg', '/assets/ch6/ep-5.jpg', '/assets/ch6/ep-6.jpg']),
  ),
)

/** 标题页的章节选择 */
export interface ChapterEntry {
  act: ActId
  index: string
  title: string
  note: string
  ready: boolean
}

export const CHAPTERS: ChapterEntry[] = [
  { act: 'prologue', index: '序章', title: '入梦', note: '病房 · 童年的房间', ready: true },
  { act: 'ch1', index: '第一关', title: '嫉妒', note: '绿色水晶 · 全 11 节', ready: true },
  { act: 'ch2', index: '第二关', title: '悲伤', note: '蓝色水晶 · 全 9 节', ready: true },
  { act: 'ch3', index: '第三关', title: '愤怒', note: '红色水晶 · 全 12 节', ready: true },
  { act: 'ch4', index: '第四关', title: '喜悦', note: '金色水晶 · 全 8 节', ready: true },
  { act: 'ch5', index: '第五关', title: '惊喜', note: '紫色水晶 · 全 7 节', ready: true },
  { act: 'ch6', index: '第六关', title: '平静', note: '六颗水晶 · 终章', ready: true },
]
