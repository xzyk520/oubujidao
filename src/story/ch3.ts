import type { Step } from '../types'

/* 第三关 · 愤怒：3.1 普通的一天 → 3.2 办公室 → 3.3 账单 → 3.4 送外卖 →
   3.5 老板的消息 → 3.6 通宵 → 3.7 被抢走的功劳 → 3.8 哥哥的床 →
   3.9 迟到 → 3.10 爆发 → 3.11 病房 → 3.12 红色水晶 */

const C = '/assets/ch3/'
const img = (n: string) => `${C}${n}`


const d = (
  bg: string,
  who: string,
  text: string,
  extra: Partial<Step> = {},
): Step => ({ bg: img(bg), who, text, ...extra })

export const CHAPTER_3: Step[] = [
  /* ================= 3.1 ================= */

  { bg: img('3.2-office.jpg'), sec: '3.1', fadeIn: 'white', fadeMs: 1100 },
  d('3.2-office.jpg', '同事', '早上开会记得带昨天的图纸。', { tag: '消息', hit: 'message', amb: null }),
  d('3.2-office.jpg', '同事', '老板说今天要看修改版。', { tag: '消息', hit: 'message' }),
  d('3.2-office.jpg', '小吉', '又是普通的一天。', { tag: '内心', mood: '麻木' }),

  /* ================= 3.2 ================= */

  { bg: img('3.2-office.jpg'), sec: '3.2', minigame: 'office', hit: 'typing' },

  // 老板的邮件：只出字幕 + 消息提示音，不配音
  d('3.2-desk.jpg', '老板', '明天上午需要看到完整报告，具体要求稍后通知。', { tag: '邮件', hit: 'message' }),

  /* ================= 3.3 ================= */

  // 3.3 先接起那通电话，再切到病房
  // 3.3 先让手机响一阵，接起来（对话框出现）铃声就停
  { bg: img('3.2-call.jpg'), sec: '3.3', fadeIn: 'black', fadeMs: 800, wait: 2600, hit: 'ringCall' },
  d(
    '3.2-call.jpg',
    '医院工作人员',
    '您的哥哥今天出了交通事故，目前正在医院接受治疗。他现在处于昏迷状态。您是他的紧急联系人，请尽快来医院一趟。',
    { tag: '电话' },
  ),
  { bg: img('3.3-ward.jpg'), text: '你看着病床上的哥哥。', narration: true, fadeIn: 'black', fadeMs: 700 },
  d('3.3-ward.jpg', '医生', '目前病人还在昏迷，接下来需要进一步观察和治疗。'),
  d(
    '3.3-ward.jpg',
    '小吉',
    '六年没见了，你就以这副样子出现吗？你不是一直让我好好努力吗？你现在是想怎样？',
    { tag: '记忆', mood: '愤怒' },
  ),

  {
    bg: img('3.3-bill.jpg'),
    text: '你走到医院收费处，看着缴费单上的金额，手指停在付款界面上。手机银行里的余额远远不够。',
    narration: true,
  },
  { bg: img('3.3-bill.jpg'), text: '你坐在医院走廊的长椅上，打开招聘软件。', narration: true },
  { bg: img('3.3-bill.jpg'), text: '夜间外卖配送员，时间灵活，按单结算。', narration: true },
  {
    bg: img('3.3-bill.jpg'),
    choice: {
      prompt: '要申请吗？',
      options: [{ label: '申请。', lines: [] }],
    },
  },

  /* ================= 3.4 ================= */

  { bg: img('3.4-delivery.jpg'), sec: '3.4', minigame: 'scooter', amb: 'traffic' },
  // 手机订单：垫一层车流，和 3.4 的街道环境对得上
  d('3.4-delivery.jpg', '手机', '您有新的配送订单。', { tag: '语音', hit: 'trafficFlow' }),
  {
    bg: img('3.4-delivery.jpg'),
    text: '你打开银行软件，将一部分钱转入医院缴费账户。',
    narration: true,
    amb: null,
    hit: 'typing',
    // 同一个背景（配送街景）也垫一层车流
    hit2: 'trafficFlow',
  },

  /* ================= 3.5 ================= */

  d('3.5-message.jpg', '老板', '明天早上六点之前把项目报告发给我。', {
    sec: '3.5',
    tag: '消息',
    hit: 'message',
  }),

  {
    bg: img('3.5-message-room.jpg'),
    choice: {
      prompt: '你要怎么回？',
      options: [
        { label: '收到。', lines: [d('3.5-message-room.jpg', '小吉', '收到。', { tag: '消息', hit: 'typing', hitMs: 1000 })] },
        {
          label: '我需要请一天假',
          lines: [d('3.5-message-room.jpg', '小吉', '收到。', { tag: '消息', hit: 'typing', hitMs: 1000, mood: '麻木' })],
        },
      ],
    },
  },

  /* ================= 3.6 ================= */

  { bg: img('3.5-message-room.jpg'), sec: '3.6', minigame: 'slide', hit: 'typing' },

  /* ================= 3.7 ================= */

  d(
    '3.7-report.jpg',
    '老板',
    '这个方案主要是从整体空间规划和项目成本两方面进行优化……',
    { sec: '3.7', tag: '会议室' },
  ),
  {
    bg: img('3.7-report.jpg'),
    text: '你看向电脑屏幕。那正是你昨晚熬夜完成的报告。',
    narration: true,
  },
  { bg: img('3.7-report.jpg'), text: '会议结束，老板出来拍了拍你的肩膀。', narration: true },
  d('3.7-report.jpg', '老板', '干得不错。'),
  { bg: img('3.7-report.jpg'), text: '你没有回应。', narration: true },

  /* ================= 3.8 ================= */

  // 哥哥去世后的第二天（床上那张）
  { bg: img('3.8-home.jpg'), sec: '3.8', amb: 'balcony', text: '哥哥去世后的第二天。', narration: true },
  { bg: img('3.8-wake.jpg'), text: '窗外的光从白天变成夜晚，又从夜晚变成白天。', narration: true },
  { bg: img('3.8-wake.jpg'), text: '你起来的时候，已经是第二天下午。', narration: true },

  /* ================= 3.9 ================= */

  {
    bg: img('3.9-late.jpg'),
    sec: '3.9',
    text: '你推开办公室的门，已经过了上班时间很久。',
    narration: true,
  },
  d('3.9-late.jpg', '老板', '你还知道来上班？', { mood: '愤怒' }),

  {
    bg: img('3.9-late.jpg'),
    choice: {
      prompt: '你要解释吗？',
      options: [
        {
          label: '解释',
          lines: [
            d('3.9-late.jpg', '小吉', '对不起，我家里出了点事。', { tag: '记忆' }),
            d('3.9-late.jpg', '老板', '你知道现在项目到什么阶段了吗？你今天连人都不见了。'),
            d('3.9-late.jpg', '小吉', '我昨天——', { tag: '记忆' }),
          ],
        },
        {
          label: '不解释',
          lines: [],
        },
      ],
    },
  },
  d('3.9-late.jpg', '老板', '工作就是工作。你不能因为自己的私事就影响整个团队。'),
  d('3.9-late.jpg', '小吉', '我只是需要一点时间……', { tag: '记忆' }),
  d(
    '3.9-late.jpg',
    '老板',
    '所有人都很忙。没有人有义务等你。如果你连基本的工作纪律都做不到，那我不知道你还能不能胜任现在的岗位。',
  ),
  { bg: img('3.9-late.jpg'), text: '你的手慢慢攥紧。', narration: true },
  d('3.9-late.jpg', '老板', '听明白了吗？'),
  d('3.9-late.jpg', '老板', '你到底有没有在听我说话？', { tag: '失真', amb: null }),

  /* ================= 3.10 ================= */

  { bg: img('3.10-break.jpg'), sec: '3.10', fadeIn: 'white', fadeMs: 400, wait: 1200 },
  d(
    '3.10-break.jpg',
    '小吉',
    '我每天都在工作！没有时间过我的生活，没有时间去做梦，现在我的哥哥也没了！我最后的家人！连再见都没说一声。',
    { tag: '记忆', mood: '愤怒' },
  ),
  d('3.10-break.jpg', '小吉', '我已经很努力了！', { tag: '记忆', mood: '愤怒' }),
  d('3.10-break.jpg', '老板', '这不是理由。', { tag: '失真' }),

  // 剧本：红屏处叠「凭什么」，然后倒下，转白屏到医院。
  // 视频播完接一段「凭什么」闪回：红底大字 → 旧画面快闪 → 小吉六句质问（配音 xj-195）
  { bg: 'black', video: '/assets/video/3.10-breakdown.mp4' },
  { bg: 'black', sec: '3.10', fx: 'rage' },

  /* ================= 3.11 ================= */

  // 从愤怒的闪回里出来：先黑一下，再落到病房（BGM 不再停，一直放到章节结束）
  {
    bg: img('3.11-ward.jpg'),
    // 愤怒爆发之后回到病房：换成专门的 BGM，一直放到本章结束
    bgm: 'angerWard',
    bgmFade: 1800,
    sec: '3.11',
    wait: 2400,
    amb: null,
    fadeIn: 'black',
    fadeMs: 1100,
  },

  /* ================= 3.12 ================= */

  // 病房 → 水晶：走白屏，像被光晃了一下
  d(
    '3.12-crystal.jpg',
    '小吉',
    '所以，有什么用？这一切都有什么用，把这些一个个捡回来。嫉妒、悲伤、生气。捡回来又怎样？它们除了把我耗干，还能干什么？',
    { sec: '3.12', mood: '愤怒', fadeIn: 'white', fadeMs: 1200 },
  ),
  d(
    '3.12-crystal.jpg',
    '小岛',
    '它们确实让人难受。嫉妒、悲伤、生气……但是我觉得，如果你因为怕痛，就把门全锁上……那些开心的事，就找不到进来的路了。如果你什么都不想感受，那最后，就只剩一个空壳了。',
  ),
  d('3.12-crystal.jpg', '小吉', '……快乐？', { mood: '平静' }),
  d('3.12-crystal.jpg', '小岛', '对呀。你再仔细想想……哪怕只有一点点。那些让你觉得，活着快乐的瞬间。我们去那儿看看。', {
  }),
  { bg: img('3.12-crystal.jpg'), fadeIn: 'white', fadeMs: 1000, wait: 1400 },
  { bg: 'black', video: '/assets/video/3.12-crystal.mp4' },

  {
    bg: 'black',
    chapter: {
      index: '第三关',
      title: '愤怒',
      en: 'ANGER',
      note: '获得水晶 · 红色',
      cta: '进入第四关',
      hint: '接下来 · 第四关 喜悦',
    },
  },
]