import type { Step } from '../types'

/* 序章分镜。
   0.1 医院：纯演出，自动推进，加电影黑边。
   0.2 入梦：去掉黑边，改为点击推进，玩家开始有控制权。
   0.3 向导：小岛出场，对白。
   结尾转第三视角，进第一关章节卡。 */

const P = '/assets/prologue/'
const img = (name: string) => `${P}${name}`

/** 让长镜头步写起来短一点 */
const shot = (
  bg: string,
  wait: number,
  extra: Partial<Step> = {},
): Step => ({ bg: bg.includes('.') ? img(bg) : bg, wait, ...extra })

const say = (bg: string, text: string, extra: Partial<Step> = {}): Step => ({
  bg: img(bg),
  text,
  ...extra,
})

export const PROLOGUE: Step[] = [
  /* ========== 0.1 医院 ========== */

  // 黑屏。只有监护仪在响。
  { ...shot('black', 2600), letterbox: true, amb: 'heart' },

  // 从模糊的白光里，先看见天花板和灯管。
  shot('ceiling.jpg', 5600, {
    cam: { from: { scale: 1.16, x: 0, y: 0 }, to: { scale: 1.0, x: 0, y: 0 }, dur: 12000 },
    fadeIn: 'white',
    fadeMs: 1600,
    letterbox: true,
  }),

  // 镜头向下：输液管。
  shot('iv.jpg', 3600, {
    cam: { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.1, x: 0, y: -2 }, dur: 4200 },
    letterbox: true,
  }),

  // 病房全景。小吉躺在那里，没有任何反应。
  shot('ward.jpg', 2800, {
    cam: { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: -1, y: 1 }, dur: 14000 },
    letterbox: true,
  }),

  // 镜头靠近监护仪。绿色的波形一下一下地跳。
  shot('monitor.jpg', 5000, {
    cam: { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.42, x: 0, y: 3 }, dur: 5600 },
    letterbox: true,
  }),

  // 心电图切到转场动画的这一刻：心跳淡出、开场 BGM 淡入，之后整个序章循环这条 BGM
  {
    bg: 'black',
    video: '/assets/video/0.1-transition.mp4',
    fadeAmb: 2400,
    bgm: 'opening',
    bgmFade: 2600,
  },

  // 白光一转，画外音直接在房间里响起来（镜头归位，免得继承前面的推进）
  shot('study.jpg', 3200, {
    cam: { from: { scale: 1.14, x: 0, y: 0 }, to: { scale: 1.0, x: 0, y: 0 }, dur: 9000 },
    letterbox: true,
    amb: null,
    fadeIn: 'black',
    fadeMs: 1000,
    text: '你还要睡多久？',
    who: '？？？',
    tag: '画外音',
  }),

  /* ========== 0.3 向导 ========== */

  // 直接接上，不做白光转场
  say('study.jpg', '这里是什么地方？', { who: '小吉', sec: '0.3' }),
  say('study.jpg', '你的梦。', { who: '小岛' }),
  say('study.jpg', '你是谁？', { who: '小吉' }),
  say('study.jpg', '我也不知道，但我好像一直在等你。', { who: '小岛' }),
  say('study.jpg', '等我做什么？', { who: '小吉' }),
  say('study.jpg', '不知道。只是觉得，这里有很多东西被你藏起来了。', { who: '小岛' }),
  say('study.jpg', '什么东西？', { who: '小吉' }),
  say('study.jpg', '你的情绪。', { who: '小岛' }),
  say('study.jpg', '我的情绪？那有什么好找的。像我刚刚那样一直躺下去，什么都感受不到，挺好的。', {
    who: '小吉',
  }),
  say('study.jpg', '如果你真的甘愿躺在那里，就不会出现在这里了。', { who: '小岛' }),
  say('study.jpg', '我们去看看吧。', { who: '小岛' }),

  // 视角切换：从房间里，变成从窗外看进去。
  say('third.jpg', '视角一变——你站在窗外，看进这间房间。', {
    cam: { from: { scale: 1.12, x: 0, y: 0 }, to: { scale: 1.0, x: 0, y: 0 }, dur: 11000 },
  }),

  // 章节卡（视角切换的过场音就挂在这一步上）
  {
    bg: img('third.jpg'),
    cam: { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.04, x: 0, y: 0 }, dur: 9000 },
    hit: 'transition',
    chapter: {
      index: '序章 · 完',
      title: '入梦',
      en: 'PROLOGUE',
      note: '',
      cta: '进入第一关',
      hint: '接下来 · 第一关 嫉妒',
    },
  },
]

/** 序章里 0.1 的演出段，用于「跳过」按钮定位 */
export const FIRST_DIALOGUE_STEP = PROLOGUE.findIndex((s) => s.text !== undefined)