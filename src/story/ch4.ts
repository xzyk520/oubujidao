import type { Step } from '../types'

/* 第四关 · 喜悦：4.1 项目完成 → 4.2 射击摊 → 4.3 逛吃打牌 → 4.4 UNO →
   4.5 夜市跑腿 → 4.6 深夜路边 → 4.7 小岛 → 4.8 金色水晶 */

const C = '/assets/ch4/'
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

export const CHAPTER_4: Step[] = [
  /* ================= 4.1 ================= */

  d('4.1-done.jpg', '同事A', '终于弄完了！', { amb: null }),
  d('4.1-done.jpg', '同事B', '好了好了，今天谁都不许再碰电脑了。'),
  d('4.1-done.jpg', '同事C', '我已经关机了。'),
  d('4.1-done.jpg', '同事B', '这么积极？'),
  d('4.1-done.jpg', '同事C', '怕老板突然反悔。'),
  {
    bg: img('4.1-done.jpg'),
    text: '几个人笑了起来。同事A伸了个懒腰。',
    narration: true,
    voiceKey: '旁白|几个人笑了起来同事A伸了个懒腰',
  },
  d('4.1-done.jpg', '同事A', '走吧，今天去吃点好的。'),
  d('4.1-done.jpg', '小吉', '去哪？', { tag: '记忆' }),
  d('4.1-done.jpg', '同事B', '夜市！'),
  d('4.1-done.jpg', '同事C', '你上周不是刚去过吗？'),
  d('4.1-done.jpg', '同事B', '那又怎么样？我上周没吃到那家烤串。'),
  { bg: img('4.1-done.jpg'), text: '你笑了笑，收拾好桌面。', narration: true },
  d('4.1-done.jpg', '同事A', '小吉，走不走？'),
  d('4.1-done.jpg', '小吉', '走。', { tag: '记忆', mood: '喜悦' }),

  /* ================= 4.2 ================= */

  // 夜市这一段只留环境音，不放 BGM
  d('4.2-shooting.jpg', '同事B', '等一下！这里！', { sec: '4.2', amb: 'market', noBgm: true }),
  d('4.2-shooting.jpg', '同事A', '你又要买什么？'),
  d('4.2-shooting.jpg', '同事B', '不是买东西，是赢东西。'),
  d('4.2-shooting.jpg', '同事B', '我要那个！'),
  d('4.2-shooting.jpg', '小吉', '你确定？', { tag: '记忆' }),
  d('4.2-shooting.jpg', '同事A', '你上次打了二十发，一个都没中。'),
  d('4.2-shooting.jpg', '同事B', '那是上次！'),
  d('4.2-shooting.jpg', '同事C', '所以这次准备打几个？'),
  d('4.2-shooting.jpg', '同事B', '十个！'),
  d('4.2-shooting.jpg', '同事A', '你还是先把枪拿稳吧。'),

  { bg: img('4.2-shooting.jpg'), minigame: 'shooting' },

  d('4.2-shooting.jpg', '摊主', '恭喜。'),
  d('4.2-shooting.jpg', '同事B', '小吉你太厉害了！'),
  {
    bg: img('4.2-shooting.jpg'),
    choice: {
      prompt: '那只玩偶，你要吗？',
      options: [
        {
          label: '送给你了',
          lines: [
            d('4.2-shooting.jpg', '小吉', '送你了。', { tag: '记忆' }),
            d('4.2-shooting.jpg', '同事B', '以后就放在公司里，当我们的吉祥物。'),
          ],
        },
        {
          label: '我先抱着',
          lines: [
            d('4.2-shooting.jpg', '小吉', '今天先让你抱着，明天我要拿到公司当我们的吉祥物！', {
              tag: '记忆',
              mood: '喜悦',
            }),
          ],
        },
      ],
    },
  },

  /* ================= 4.3 ================= */

  d('4.3-market.jpg', '同事B', '那个看起来好吃！'),
  d('4.3-market.jpg', '同事A', '你手里的还没吃完呢？'),
  d('4.3-market.jpg', '同事B', '所以我有两只手呀。'),
  d('4.3-market.jpg', '同事C', '你是不是每走三米就饿一次？'),
  d('4.3-market.jpg', '同事B', '你不懂。'),
  d('4.3-market.jpg', '同事C', '坐一会儿吧。'),

  d('4.3-cards.jpg', '同事B', '来来来，打牌！', { sec: '4.3b', hit: 'transition' }),
  d('4.3-cards.jpg', '同事A', '输的人怎么办？'),
  d('4.3-cards.jpg', '同事B', '请喝奶茶！'),
  d('4.3-cards.jpg', '小吉', '你不是已经喝了一杯了吗？', { tag: '记忆' }),
  d('4.3-cards.jpg', '同事B', '谁规定不能喝两杯了？'),
  {
    bg: img('4.3-cards.jpg'),
    text: '同事B把毛绒玩具放在旁边的椅子上。同事C看了一眼。',
    narration: true,
  },
  d('4.3-cards.jpg', '同事C', '它也要参加吗？'),
  d('4.3-cards.jpg', '同事B', '它负责监督你们。'),
  d('4.3-cards.jpg', '小吉', '那我压力很大了。', { tag: '记忆' }),

  /* ================= 4.4 ================= */

  { bg: img('4.3-cards.jpg'), sec: '4.4', minigame: 'uno' },
  d('4.3-cards.jpg', '小吉', '你们先玩，我再去买点吃的。', { tag: '记忆' }),
  d('4.3-cards.jpg', '同事A', '我陪你吧，刚好我也想买点别的。'),
  d('4.3-cards.jpg', '同事B', '刚好，你们帮我买点吧。'),
  d('4.3-cards.jpg', '同事C', '也帮帮我吧。'),

  /* ================= 4.5 ================= */

  // 离开夜市，BGM 恢复
  // 夜市跑腿：这里不要马路车流声
  { bg: img('4.5-street.jpg'), sec: '4.5', minigame: 'foodrun', amb: null, noBgm: false },

  /* ================= 4.6 ================= */

  d('4.6-road.jpg', '同事B', '我吃不下了。'),
  d('4.6-road.jpg', '同事A', '你刚才不是还说要再买一份吗？'),
  d('4.6-road.jpg', '同事B', '那是刚才的我。'),
  d('4.6-road.jpg', '同事C', '现在的你呢？'),
  d('4.6-road.jpg', '同事B', '现在的我需要休息。'),
  d('4.6-road.jpg', '同事A', '说起来，我们好像很久没有这样出来过了。'),
  d('4.6-road.jpg', '同事C', '上次是什么时候？'),
  d('4.6-road.jpg', '同事A', '不知道。上次项目结束的时候？'),
  d('4.6-road.jpg', '同事B', '那都多久以前了。'),
  d('4.6-road.jpg', '同事C', '你当时也吃了这么多。'),
  d('4.6-road.jpg', '同事B', '你能不能不要记得这种事情？'),
  d('4.6-road.jpg', '同事A', '其实这样挺好的。'),
  d('4.6-road.jpg', '小吉', '什么？', { tag: '记忆' }),
  d('4.6-road.jpg', '同事A', '偶尔出来吃吃东西，不用想工作，也不用想明天要交什么。'),
  d('4.6-road.jpg', '同事C', '是啊。'),
  d('4.6-road.jpg', '同事B', '那我们以后多出来几次？'),
  d('4.6-road.jpg', '同事A', '可以啊。下次换个地方。'),

  {
    bg: img('4.6-road.jpg'),
    text: '手机消息铃声。',
    narration: true,
    insert: '/assets/ch4/4.6-message.png',
    hit: 'message',
  },
  d('4.6-road.jpg', '小布', '最近过得怎么样，工作还顺利吗。有时间吗，我请你吃顿饭吧。', {
    tag: '消息',
    insert: '/assets/ch4/4.6-message.png',
  }),
  {
    bg: img('4.6-road.jpg'),
    insert: '/assets/ch4/4.6-message.png',
    choice: {
      prompt: '要回吗？',
      options: [
        {
          label: '回他',
          lines: [
            // 回「好」：手机打字声，响 1 秒
            d('4.6-road.jpg', '小吉', '好', { tag: '消息', hit: 'typingPhone', hitMs: 1000, mood: '喜悦', insert: '/assets/ch4/4.6-message.png' as never }),
            d('4.6-road.jpg', '小吉', '哥，我今天挺开心的。等见到你，再跟你说吧。', {
              tag: '内心',
              mood: '喜悦',
            }),
          ],
        },
        {
          label: '把手机放下',
          lines: [
            { bg: img('4.6-road.jpg'), text: '你看着那条消息，看了很久。', narration: true, insert: '/assets/ch4/4.6-message.png' },
            d('4.6-road.jpg', '小吉', '哥，我今天挺开心的。等见到你，再跟你说吧。', {
              tag: '内心',
              mood: '喜悦',
            }),
          ],
        },
      ],
    },
  },

  /* ================= 4.7 ================= */

  // 从这句起，小岛的立绘换成喜悦形态，一直用到本章结束
  d('4.7-crystal-room.jpg', '小岛', '看起来真快乐。', { sec: '4.7', amb: null, xiaodao: 'joy' }),
  d('4.7-crystal-room.jpg', '小吉', '是啊。'),
  d('4.7-crystal-room.jpg', '小岛', '那你为什么以前很少想起这些事情？'),
  d(
    '4.7-crystal-room.jpg',
    '小吉',
    '不知道。可能因为这些事情都太普通了吧。工作完成了，吃了顿饭，和朋友聊了聊天……我以前总觉得，要做成什么事情，才能算过得好。要有好工作，要有自己的作品，要有一个像样的家。好像只有做到这些，才有资格觉得自己过得不错。可是那天……',
  ),

  // 剧本：选项 · 单选下一句台词「那天什么都…」
  {
    bg: img('4.7-crystal-room.jpg'),
    choice: {
      prompt: '那天……',
      options: [
        {
          label: '那天什么都没发生。但我真的很开心。',
          lines: [
            d('4.7-crystal-room.jpg', '小吉', '那天什么都没发生。但我真的很开心。', { mood: '喜悦' }),
          ],
        },
      ],
    },
  },
  d('4.7-crystal-room.jpg', '小岛', '那不就很好吗？'),
  d('4.7-crystal-room.jpg', '小岛', '我觉得，快乐好像一直都在这些小事情里面。'),
  d('4.7-crystal-room.jpg', '小吉', '也许吧。'),

  /* ================= 4.8 ================= */

  { bg: img('4.7-crystal.jpg'), sec: '4.8', fadeIn: 'white', fadeMs: 1000, wait: 1400, amb: null },
  { bg: 'black', video: '/assets/video/4.8-crystal.mp4' },

  // 章节收尾：黑屏画外音，点一下才过
  {
    bg: 'black',
    chapter: {
      index: '第四关',
      title: '喜悦',
      en: 'JOY',
      note: '获得水晶 · 金色',
      cta: '进入第五关',
      hint: '接下来 · 第五关 惊喜',
    },
  },
]