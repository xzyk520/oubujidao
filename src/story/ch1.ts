import type { Step } from '../types'
import { CHAPTER_1B } from './ch1b'

/* 第一关 · 嫉妒（上半：1.1 → 1.3）
   这段本身是一条完整的情绪弧：隔壁的灯 → 一起画房子 → 车站送别。 */

const C = '/assets/ch1/'
const img = (name: string) => `${C}${name}`

const shot = (bg: string, wait: number, extra: Partial<Step> = {}): Step => ({
  bg: img(bg),
  wait,
  ...extra,
})

const say = (bg: string, text: string, extra: Partial<Step> = {}): Step => ({
  bg: img(bg),
  text,
  ...extra,
})

export const CHAPTER_1: Step[] = [
  /* ================= 1.1 开场：隔壁的灯 ================= */

  {
    bg: img('1.1-study.jpg'),
    text: '童年夜晚，你还在写作业，',
    narration: true,
    sec: '1.1',
    fadeIn: 'white',
    fadeMs: 1100,
    letterbox: true,
    amb: 'balcony',
  },
  // 先听见隔壁的争吵（还在这张"写作业"的画面里）
  say('1.1-study.jpg', '你到底还想怎么样？', { who: '母亲', tag: '画外音', letterbox: true }),
  say('1.1-study.jpg', '我已经说过了，这件事没什么好谈的。', {
    who: '父亲',
    tag: '画外音',
    letterbox: true,
  }),
  say('1.1-study.jpg', '那两个孩子怎么办？', { who: '母亲', tag: '画外音', letterbox: true }),
  {
    bg: img('1.1-study.jpg'),
    text: '你停下笔，看向隔壁的窗户，小偶朝你的方向看了一眼，你立刻低下头继续写。',
    narration: true,
    letterbox: true,
  },
  // 切到熄灯的画面
  {
    bg: img('1.1-lightsout.jpg'),
    text: '过了一会儿，隔壁的灯熄灭了。你看着窗外，迟迟没有继续写字。',
    narration: true,
    letterbox: true,
    fadeIn: 'black',
    fadeMs: 900,
  },

  /* ================= 1.2 自行车比赛 ================= */

  say('1.2-bike.jpg', '我怎么又到这儿了？刚才不是还在房间里吗？', {
    who: '小吉',
    sec: '1.2',
    fadeIn: 'white',
    fadeMs: 1000,
    amb: 'traffic',
  }),
  say('1.2-bike.jpg', '这是你记得的一天。', { who: '小岛' }),
  say('1.2-bike.jpg', '那我能做什么？', { who: '小吉' }),
  say('1.2-bike.jpg', '这里发生过的事，我可以让你短暂回到那一刻。', { who: '小岛' }),

  say('1.2-bike.jpg', '快点！你怎么这么慢！', { who: '小偶' }),
  say('1.2-bike.jpg', '你等一下！', { who: '小吉', tag: '记忆' }),
  say('1.2-bike.jpg', '那你追上我呀！', { who: '小偶' }),

  {
    bg: img('1.2-bike.jpg'),
    text: '小偶笑着加速，继续向前骑。',
    narration: true,
  },

  // 小游戏接管
  { bg: img('1.2-bike.jpg'), minigame: 'bike' },

  say('1.2-bike.jpg', '你又输了！', { who: '小偶' }),
  say('1.2-bike.jpg', '明天再比一次。', { who: '小吉', tag: '记忆' }),
  say('1.2-bike.jpg', '好啊，明天也不等你！', { who: '小偶' }),

  {
    bg: img('1.2-sketchbook.jpg'),
    text: '两人笑了起来。小偶把自行车停好，从书包里拿出一本画册。',
    narration: true,
  },
  say('1.2-sketchbook.jpg', '对了，我昨天又改了一下我们画的房子！', { who: '小偶' }),
  say('1.2-sketchbook.jpg', '这里…如果窗户放这里，阳光就能照进整个客厅了。', {
    who: '小吉',
    tag: '记忆',
  }),
  say('1.2-sketchbook.jpg', '以后就把它建出来。', { who: '小吉', tag: '记忆' }),
  say('1.2-sketchbook.jpg', '一言为定！', { who: '小偶' }),

  /* ================= 1.3 上大学：送行 ================= */

  {
    bg: img('1.3-luggage.jpg'),
    text: '小偶上大学，带上了那本画满房子设计图的画册。',
    narration: true,
    sec: '1.3',
    fadeIn: 'white',
    fadeMs: 1000,
    hit: 'steps',
  },
  {
    bg: img('1.3-luggage.jpg'),
    choice: {
      prompt: '那本画册，你要问一句吗？',
      options: [
        {
          label: '问：这个也带？',
          lines: [
            say('1.3-luggage.jpg', '这个也带？', { who: '小吉', tag: '记忆' }),
            say('1.3-luggage.jpg', '当然啊。', { who: '小偶' }),
            say('1.3-luggage.jpg', '这么旧了。', { who: '小吉', tag: '记忆' }),
            say('1.3-luggage.jpg', '又没坏。', { who: '小偶' }),
          ],
        },
        {
          // 剧本：否 → 直接跳到「你也要好好加油啊」
          label: '什么都不说，看着他收拾',
          lines: [],
        },
      ],
    },
  },
  say('1.3-luggage.jpg', '那我走了。', { who: '小偶' }),
  say('1.3-luggage.jpg', '嗯。', { who: '小吉', tag: '记忆' }),
  say('1.3-luggage.jpg', '你也要好好加油啊。以后说不定我们还能在一个城市工作呢。', { who: '小偶' }),
  say('1.3-farewell.jpg', '我为你高兴。', { who: '小吉', tag: '记忆' }),

  /* 1.4 之后见 ch1b.ts */
  ...CHAPTER_1B,
]

/* 说话时的表情。没写进这张表的台词走「基础」。 */
const MOODS: Record<string, string> = {
  '快点！你怎么这么慢！': '开心',
  '那你追上我呀！': '开心',
  '你又输了！': '开心',
  '好啊，明天也不等你！': '开心',
  '哪里？': '疑惑',
  '对了，我昨天又改了一下我们画的房子！': '开心',
  '一言为定！': '开心',
  '当然啊。': '开心',
  '又没坏。': '开心',
  '你也要好好加油啊。以后说不定我们还能在一个城市工作呢。': '开心',
  '明天再比一次。': '喜悦',
  '这里…如果窗户放这里，阳光就能照进整个客厅了。': '喜悦',
  '以后就把它建出来。': '喜悦',
  '知道了。': '平静',
  '嗯。': '平静',
  '我为你高兴。': '悲伤',
}

for (const step of CHAPTER_1) {
  if (step.text && MOODS[step.text]) step.mood = MOODS[step.text]
}
