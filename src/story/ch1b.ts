import type { Step } from '../types'

/* 第一关下半段：1.4 宿舍 → 1.5 Color Tiles → 1.6 排行榜与朋友圈 →
   1.7 出租屋 → 1.8 电视新闻 → 1.9 记忆回溯（分屏）→ 1.10 水晶 → 1.11 出口 */

const C = '/assets/ch1/'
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

export const CHAPTER_1B: Step[] = [
  /* ================= 1.4 宿舍：旧游戏 ================= */

  n('1.4-dorm.jpg', '你一个人在大学宿舍里，把小时候的游戏又玩了一遍。', {
    narration: true,
    sec: '1.4',
    amb: null,
  }),

  /* ================= 1.5 Color Tiles ================= */

  { bg: img('1.4-dorm.jpg'), sec: '1.5', minigame: 'tiles' },

  /* ================= 1.6 排行榜与朋友圈 ================= */

  d('1.4-dorm.jpg', '小吉', '以前玩这个游戏就没有赢过他', {
    sec: '1.6',
    tag: '内心',
    mood: '悲伤',
    insert: img('phone-rank-ch1.jpg'),
  }),
  // 先给一句旁白，点明这是小偶的朋友圈
  {
    bg: img('1.4-dorm.jpg'),
    text: '小偶的朋友圈',
    narration: true,
    insert: img('phone-moments.jpg'),
  },
  d('1.4-dorm.jpg', '小偶', '你暑假要不要来找我玩呀？', {
    tag: '消息',
    mood: '开心',
    insert: img('phone-chat.jpg'),
    hit: 'message',
  }),
  {
    bg: img('1.4-dorm.jpg'),
    text: '你输入了几个字，又全部删除，看着消息，最后退出了聊天界面。',
    narration: true,
    insert: img('phone-letter.jpg'),
    insertTyping: true,
  },
  d('1.4-dorm.jpg', '小吉', '他好像还是跟以前一样。', { tag: '内心', mood: '平静' }),

  /* ================= 1.7 出租屋 ================= */

  // 手机屏幕暗下去，再亮起来就是出租屋
  { bg: 'black', sec: '1.7', fadeIn: 'black', fadeMs: 1100, wait: 1000, hit: 'transition' },
  {
    bg: img('1.7-room.jpg'),
    text: '工作后，小吉的出租屋',
    narration: true,
    fadeIn: 'black',
    fadeMs: 1200,
  },

  { bg: img('1.7-room.jpg'), sec: '1.7', minigame: 'chores' },

  /* ================= 1.8 电视新闻 ================= */

  { bg: img('1.8-interview.jpg'), text: '晚上，你在看新闻。', narration: true, sec: '1.8' },
  d('1.8-interview.jpg', '新闻主持人', '恭喜获得本届国际青年建筑设计竞赛的获奖者设计师小偶……', {
    tag: '电视',
  }),
  d('1.8-interview.jpg', '新闻主持人', '听说这个设计的灵感来自你小时候的经历？', { tag: '电视' }),
  d(
    '1.8-interview.jpg',
    '小偶',
    '是的。我小时候就很喜欢画房子，经常和一个朋友一起画。那时候我们还说过，长大以后要把画上的房子真的建出来。',
    { tag: '电视', mood: '平静' },
  ),
  d(
    '1.8-interview.jpg',
    '新闻主持人',
    '那么，这个作品从最初的构思到最终完成，都是你独立完成的吗？',
    { tag: '电视' },
  ),
  d('1.8-interview.jpg', '小偶', '是的，主要是我自己完成的。', { tag: '电视', mood: '平静' }),
  d('1.8-interview.jpg', '小吉', '那是我们的设计。他凭什么说是自己一个人做的？', {
    tag: '内心',
    mood: '愤怒',
  }),

  // 转场：关上电视
  d('1.8-tvoff.jpg', '小吉', '曾经我们一起梦想过那样的生活。可现在，却只留下了你的名字。', {
    tag: '内心',
    mood: '愤怒',
    amb: 'balcony',
  }),
  d(
    '1.8-tvoff.jpg',
    '小吉',
    '对于他来说，好像所有事情都这么容易，什么都能得到。真不公平。',
    { tag: '内心', mood: '愤怒' },
  ),

  d('1.8-tvoff.jpg', '小岛', '你很生气。'),
  d('1.8-tvoff.jpg', '小吉', '废话。', { mood: '愤怒' }),
  d('1.8-tvoff.jpg', '小岛', '因为他得奖了？'),
  d(
    '1.8-tvoff.jpg',
    '小吉',
    '他知道的。他明明知道。小时候我们一起画，一起改的。可是站在那的只有他一个人。他拿走了本来应该属于我们的东西。',
    { mood: '愤怒' },
  ),
  d('1.8-tvoff.jpg', '小岛', '你觉得他过上了你想要的生活？'),
  d(
    '1.8-tvoff.jpg',
    '小吉',
    '你看看他。好学校，好工作，得奖，接受采访。他好像从来不需要担心有的没的。我每天忙得连吃饭都没时间，更别说做梦了。他却能把小时候随手画的东西拿出来，变成一个获奖作品。',
    // 台词里改了个字（跟→更），配音沿用原录音，直接指定 voiceKey
    { mood: '愤怒', voiceKey: '小吉|你看看他好学校好工作得奖接受采访他好像从来不需要担心有的没的我每天忙得连吃饭都没时间跟别说做梦了他却能把小时候随手画的东西拿出来变成一个获奖作品' },
  ),
  d('1.8-tvoff.jpg', '小岛', '那你为什么不去问他？'),
  d('1.8-tvoff.jpg', '小吉', '有什么好问的。反正他已经得奖了。', { mood: '愤怒' }),
  d('1.8-tvoff.jpg', '小岛', '你很久没有联系他了。'),
  d('1.8-tvoff.jpg', '小吉', '你到底想说什么？', { mood: '愤怒' }),
  d('1.8-tvoff.jpg', '小岛', '所以他为什么要提交那个设计？'),
  d('1.8-tvoff.jpg', '小吉', '什么意思？'),
  d('1.8-tvoff.jpg', '小岛', '要不要去看看？'),

  /* ================= 1.9 记忆回溯 ================= */

  {
    bg: img('1.9-dorm.jpg'),
    sec: '1.9',
    text: '深夜，小偶坐在宿舍的桌前。',
    narration: true,
    fadeIn: 'white',
    fadeMs: 1200,
    amb: null,
  },
  d('1.9-dorm.jpg', '同学', '明天早上之前一定要交。', { tag: '消息', hit: 'message' }),
  d('1.9-dorm.jpg', '同学', '老师说这个版本还是不行。', { tag: '消息', hit: 'message' }),
  n('1.9-dorm.jpg', '小偶盯着电脑里的童年设计图纸看了很久，默默的完成了它。', {
    narration: true,
  }),
  d('1.9-dorm.jpg', '同学', '你那个设计弄完了吗？', { tag: '消息', hit: 'message' }),
  // 这条是小偶自己回消息：手机打字音，响 1.5 秒就停
  d('1.9-dorm.jpg', '小偶', '差不多了。', { tag: '消息', hit: 'typingPhone', hitMs: 1500, mood: '平静' }),
  n('1.9-dorm.jpg', '小偶看着竞赛报名页面，再看看旧图纸。', { narration: true }),
  d('1.9-dorm.jpg', '小偶', '反正也不一定能选上。', { tag: '自言自语', mood: '平静' }),

  // 小偶拿起手机翻到和小吉的聊天，再进左右分屏
  {
    bg: img('1.9-moments.jpg'),
    sec: '1.9',
    text: '小偶拿起手机，点开和小吉的聊天界面。',
    narration: true,
    fadeIn: 'black',
    fadeMs: 700,
  },

  // 转场：左右屏，未发出的消息。演完（打字 → 停住 → 删掉）再留一拍才切走
  { bg: 'black', fx: 'split', wait: 6800 },
  // 分屏演完直接白光接 1.10（原来的 1.9 转场视频已删）

  /* ================= 1.10 回到梦境 ================= */

  {
    bg: img('1.10-crystal.jpg'),
    fadeIn: 'white',
    fadeMs: 900,
    sec: '1.10',
    // 从这一拍起，小岛换成绿色（嫉妒）形态，一直用到本章结束
    xiaodao: 'envy',
    choice: {
      prompt: '你想先问哪一句？',
      options: [
        {
          label: '他为什么不告诉我？',
          lines: [
            d('1.10-crystal.jpg', '小吉', '他为什么不告诉我？', { mood: '悲伤' }),
            d('1.10-crystal.jpg', '小岛', '我不知道。但他好像一直在等你的消息。'),
            d('1.10-crystal.jpg', '小岛', '他好像也不知道该怎么找你。'),
            d('1.10-crystal.jpg', '小吉', '那又怎么样？他还是拿走了我们的设计。', { mood: '愤怒' }),
          ],
        },
        {
          label: '那又怎么样？他还是拿走了我们的设计。',
          lines: [
            d('1.10-crystal.jpg', '小吉', '那又怎么样？他还是拿走了我们的设计。', { mood: '愤怒' }),
            // 录音里没有「但」这个字，直接指向那条已录好的（xd-199）
            d('1.10-crystal.jpg', '小岛', '但他好像也不知道该怎么找你。', { voiceKey: '小岛|他好像也不知道该怎么找你' }),
          ],
        },
      ],
    },
  },
  d('1.10-crystal.jpg', '小吉', '我只是……我也想成为那样的人。', { mood: '悲伤' }),
  d(
    '1.10-crystal.jpg',
    '小吉',
    '我也想有自己的作品。我也想有一天，别人看到我的设计，会记住我的名字。可是我现在每天只是在改别人的图纸，处理别人不想做的事情。而他已经做到了。',
    { mood: '悲伤' },
  ),

  d('1.10-crystal.jpg', '小岛', '你找到了一些东西。'),
  { bg: 'black', video: '/assets/video/1.10-crystal.mp4' },

  /* ================= 1.11 出口 ================= */

  // 章节收尾：黑屏画外音（居中放大）
  {
    bg: 'black',
    text: '我不恨你过得好。我恨我自己，竟然在某个瞬间希望你失败，好让我能自欺欺人地觉得，我们依然存在于同一个世界里。',
    narration: true,
    caption: true,
  },
  {
    bg: 'black',
    chapter: {
      index: '第一关',
      title: '嫉妒',
      en: 'ENVY',
      note: '获得水晶 · 绿色',
      cta: '进入第二关',
      hint: '接下来 · 第二关 悲伤',
    },
  },
]
