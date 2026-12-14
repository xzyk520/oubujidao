import type { Step } from '../types'

/* 第六关 · 平静：6.1 公交车 → 6.2 窗外找东西 → 6.3 车上的人们 →
   6.4 慢慢来吧 → 6.5 回家 → 6.7 平静水晶 → 6.8 六颗水晶 → 6.9 醒来 */

const C = '/assets/ch6/'
const img = (n: string) => `${C}${n}`

const n = (bg: string, text: string, extra: Partial<Step> = {}): Step => ({
  bg: img(bg),
  text,
  ...extra,
})

const d = (
  bg: string,
  who: string,
  text: string,
  extra: Partial<Step> = {},
): Step => ({ bg: img(bg), who, text, ...extra })

export const CHAPTER_6: Step[] = [
  /* ================= 6.1 ================= */

  // 进关先站一下：公交站的空镜，没有字，停一拍再上车
  { bg: img('6.0-station.jpg'), sec: '6.1', fadeIn: 'white', fadeMs: 1200, wait: 2600, amb: 'bus' },

  { bg: img('6.1-bus.jpg'), sec: '6.1', fadeIn: 'black', fadeMs: 600, wait: 2600, amb: 'bus' },

  /* ================= 6.2 ================= */

  { bg: img('6.2-window.jpg'), sec: '6.2', minigame: 'window' },

  // 车窗小游戏之后：路人下车的过场
  { bg: 'black', sec: '6.2', video: '/assets/video/6.2-passenger.mp4' },

  /* ================= 6.3 ================= */

  { bg: img('6.3-empty.jpg'), sec: '6.3', wait: 2400, amb: 'bus' },

  /* ================= 6.4 ================= */

  d('6.3-empty.jpg', '小吉', '车在往前开，人生也在往前走。大家都有自己的路要走。', {
    sec: '6.4',
    tag: '玩家内心',
    mood: '平静',
  }),
  // 剧本：选项 · 单选下面一句台词「慢慢来吧。」
  {
    bg: img('6.3-empty.jpg'),
    choice: {
      prompt: '（心里轻轻地，对自己说）',
      options: [
        {
          label: '慢慢来吧。',
          lines: [d('6.3-empty.jpg', '小吉', '慢慢来吧。', { tag: '玩家内心', mood: '平静' })],
        },
      ],
    },
  },

  /* ================= 6.5 回家 ================= */


  /* ================= 6.7 ================= */

  d('6.5-home.jpg', '小岛', '你已经找到了六种情绪。', { amb: null, xiaodao: 'calm' }),
  d('6.5-home.jpg', '小吉', '六种？', { mood: '平静' }),
  d('6.5-home.jpg', '小岛', '平静。'),

  /* ================= 6.8 ================= */

  d('6.8-all.jpg', '小吉', '所以……这就是全部了吗？', { mood: '平静', tag: '玩家内心' }),
  d('6.8-all.jpg', '小岛', '嗯。'),
  n('6.8-all.jpg', '小吉看着面前的水晶。', { narration: true }),
  d('6.8-all.jpg', '小吉', '嫉妒、悲伤、生气、开心、惊喜，还有平静……', { tag: '玩家内心' }),
  d('6.8-all.jpg', '小吉', '原来我经历过这么多事情。', { tag: '玩家内心' }),
  d('6.8-all.jpg', '小岛', '对呀。'),
  d(
    '6.8-all.jpg',
    '小吉',
    '我一直认为，难过就应该忘掉，生气就不应该表现出来，嫉妒也不是什么好事。好像只有开心的时候，才算是真正过好了生活。',
    { tag: '玩家内心' },
  ),
  d(
    '6.8-all.jpg',
    '小吉',
    '可是现在想想，如果没有那些难过的日子，也不会有后来让我开心的事情。所以，我要谢谢你。',
    { tag: '玩家内心' },
  ),
  d('6.8-all.jpg', '小岛', '谢我什么？'),
  d('6.8-all.jpg', '小吉', '这一路上，你一直陪着我。', { tag: '玩家内心' }),
  d('6.8-all.jpg', '小岛', '我想，我一直都是你吧，那个一直不想就这么睡过去的你。'),

  /* ================= 6.9 醒来 ================= */

  // 合体视频之后进入可玩的尾声。
  { bg: 'black', video: '/assets/video/6.8-merge.mp4' },

  { bg: 'black', sec: '6.9', fx: 'ending', bgm: 'ending', bgmFade: 2200, amb: null },

  /* ---------- 收尾 ---------- */

  {
    bg: 'black',
    sec: '6.9',
    amb: null,
    chapter: {
      index: '第六关',
      title: '平静',
      en: 'CALM',
      note: '六颗水晶 · 已集齐',
      cta: '返回标题',
      hint: '全剧终 · 感谢你陪他走完这一程',
    },
  },
]
