import type { Step } from '../types'

/* 第五关 · 惊喜：5.1 出发露营 → 5.2 钓鱼 → 5.3 篝火 →
   5.4 烤棉花糖 → 5.5 萤火虫 → 5.6 小岛 → 5.7 紫色水晶 */

const C = '/assets/ch5/'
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

export const CHAPTER_5: Step[] = [
  /* ================= 5.1 ================= */

  { bg: img('5.1-dorm.jpg'), sec: '5.1', fadeIn: 'white', fadeMs: 1000, wait: 2400, amb: null },
  d('5.1-dorm.jpg', '室友B', '这个必须带。露营可以没有别的，但不能没有零食。'),
  d('5.1-dorm.jpg', '室友C', '我们就去一天，你带这么多够吃一星期了。'),
  d('5.1-dorm.jpg', '室友B', '你不懂，这叫有备无患。'),
  d('5.1-dorm.jpg', '室友A', '小吉说他两分钟就下来。'),
  d('5.1-dorm.jpg', '室友C', '他两分钟的意思是二十分钟。'),

  // 到了营地、开始搭帐篷：森林环境音放这里（必发朋友圈，不再给分支）
  { bg: img('5.1-tent.jpg'), amb: 'forest' },
  {
    bg: img('5.1-tent.jpg'),
    text: '你拍了一张照，发了一条朋友圈。文案：「上次露营还是高中的时候。」',
    narration: true,
  },
  { bg: img('5.1-tent.jpg'), text: '一秒钟不到，就有一个人点了赞。', narration: true },

  /* ================= 5.2 钓鱼 ================= */

  d('5.1-tent.jpg', '室友A', '搭好了我们就去钓鱼吧', { sec: '5.2' }),
  d('5.1-tent.jpg', '小吉', '钓鱼？能钓到吗，就我们这几个人？连帐篷都搭了这么久。'),
  d('5.1-tent.jpg', '室友A', '来都来了，走吧。'),
  { bg: img('5.2-fishing.jpg'), sec: '5.2', minigame: 'fishing', amb: null },

  // 钓完鱼：鱼跑了
  d('5.2-fishing.jpg', '小吉', '小心！', { tag: '记忆' }),
  { bg: img('5.2-fishing.jpg'), text: '扑通一声，刚钓到的鱼跟随着被踢翻的水桶回到了河里。', narration: true },
  d(
    '5.2-fishing.jpg',
    '小吉',
    '当时我只顾着那条好不容易钓到又没了的鱼。现在回头看，能钓到它本身就是个奇迹。',
    { tag: '玩家内心' },
  ),

  /* ================= 5.3 篝火 ================= */

  { bg: img('5.3-camp.jpg'), sec: '5.3', wait: 2400, amb: 'campfire' },
  d('5.3-camp.jpg', '室友B', '好了！最重要的东西终于登场了。'),
  { bg: img('5.3-camp.jpg'), text: '室友B举起棉花糖袋子。', narration: true },
  d('5.3-camp.jpg', '室友A', '你到底带了多少？'),
  d('5.3-camp.jpg', '室友B', '够我们吃到明天早上。'),
  d('5.3-camp.jpg', '室友C', '我开始怀疑你来露营的目的了。'),
  d('5.3-camp.jpg', '室友A', '不要离火太近，不然一下就烧焦了。'),
  d('5.3-camp.jpg', '小吉', '知道了。', { tag: '记忆' }),
  { bg: img('5.3-camp.jpg'), text: '室友B把自己的棉花糖直接放到火焰上。几秒后，棉花糖表面迅速变黑。', narration: true },
  d('5.3-camp.jpg', '室友C', '你的已经可以扔掉了。'),
  d('5.3-camp.jpg', '室友B', '这叫焦糖风味。'),
  d('5.3-camp.jpg', '室友A', '你确定不是烧焦风味？'),

  /* ================= 5.4 烤棉花糖 ================= */

  { bg: img('5.3-camp.jpg'), sec: '5.4', minigame: 'marshmallow' },
  d('5.3-camp.jpg', '室友A', '要不我们去附近走走？刚才过来的时候，我好像看到那边有条小路。'),
  d('5.3-camp.jpg', '室友C', '现在？'),
  d('5.3-camp.jpg', '室友A', '就走一小段，不远。'),
  d('5.3-camp.jpg', '室友B', '走吧，顺便消消食。'),
  d('5.3-camp.jpg', '小吉', '好啊。', { tag: '记忆', mood: '惊喜' }),

  /* ================= 5.5 萤火虫 ================= */

  // 走进树林：先放脚步声空镜
  { bg: img('5.5-forest.jpg'), sec: '5.5', wait: 2400, amb: 'balcony', hit: 'forestSteps' },
  { bg: img('5.5-forest.jpg'), text: '几个人拿起手电筒，沿着营地旁的小路走进树林。', narration: true },
  { bg: img('5.5-forest.jpg'), text: '三十分钟后', narration: true },
  d('5.5-forest.jpg', '室友C', '你不是说你知道怎么走吗？'),
  d('5.5-forest.jpg', '室友A', '我有说吗？没有吧。'),
  d('5.5-forest.jpg', '小吉', '等一下，你们看！', { tag: '记忆' }),
  d('5.5-forest.jpg', '室友B', '哇……'),
  d('5.5-forest.jpg', '室友A', '是萤火虫！'),
  d('5.5-forest.jpg', '室友C', '这里居然有这么多。'),
  d('5.5-forest.jpg', '室友A', '你看，要是我们没有迷路，今天也看不到这些。'),
  { bg: img('5.5-forest.jpg'), text: '室友B从背包里拿出一个透明玻璃罐。', narration: true },
  d('5.5-forest.jpg', '室友B', '要不要试试抓几只？等一下再放回去。'),

  { bg: img('5.5-forest.jpg'), minigame: 'firefly' },

  d('5.5-release.jpg', '小吉', '太漂亮了。', { tag: '记忆', mood: '惊喜' }),

  /* ================= 5.6 小岛 ================= */

  // 夜里湖边不要森林音（鸟叫太诡异），沿用前面的安静环境
  { bg: img('5.6-night.jpg'), sec: '5.6' },
  d('5.6-night.jpg', '小岛', '你们看到萤火虫了！'),
  d('5.6-night.jpg', '小吉', '是呀，我都快忘了。当时一路上都在吵架，不过看到萤火虫时，觉得迷路也没什么。', {
    tag: '玩家内心',
  }),
  d('5.6-night.jpg', '小岛', '所以有些时候，不能只记得那些不如意的事，偶尔也可以回头看看，那些藏在其中的小惊喜。'),

  /* ================= 5.7 ================= */

  { bg: img('5.7-crystal.jpg'), sec: '5.7', fadeIn: 'white', fadeMs: 1000, wait: 2400, amb: null },
  { bg: 'black', video: '/assets/video/5.7-crystal.mp4' },

  {
    bg: 'black',
    chapter: {
      index: '第五关',
      title: '惊喜',
      en: 'SURPRISE',
      note: '获得水晶 · 紫色',
      cta: '进入第六关',
      hint: '接下来 · 第六关 平静',
    },
  },
]