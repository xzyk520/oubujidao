/* 《偶布吉岛》数据结构
   玩家扮演昏迷中的小吉，在梦里以第三人称旁观自己的记忆。 */

export type SfxName = 'whoosh' | 'flash' | 'chime' | 'soft' | 'ring'
export type LoopName = 'ecg' | 'tick'

/** 镜头机位：scale 是缩放，x/y 是相对画面中心的百分比偏移 */
export interface Cam {
  scale: number
  x: number
  y: number
}

export interface ChapterCard {
  index: string
  title: string
  en: string
  note?: string
  /** 卡片上的按钮文案，默认「返回标题」 */
  cta?: string
  /** 卡片上的副文案 */
  hint?: string
}

/**
 * 一个演出步。
 * 有 text 就是台词步（等点击或按 auto 自动推进）；
 * 没有 text 就是纯画面步，按 wait 自动推进。
 */
/** 一个选项：选完之后插入几句台词，走完自动回到主线 */
export interface ChoiceOption {
  label: string
  lines?: Step[]
}

export interface Step {
  /** 背景图路径，或 'black' / 'white' */
  bg: string
  cam?: { from: Cam; to: Cam; dur: number }
  /** 入场时盖一层纯色再淡出，用来做黑场/白场过渡 */
  fadeIn?: 'black' | 'white'
  fadeMs?: number
  skipDip?: boolean
  letterbox?: boolean
  /** 特殊演出层 */
  fx?: 'waveform' | 'outlines' | 'split' | 'breakdown' | 'dim' | 'rage' | 'ending'
  /** 说话时的表情，对应立绘文件名，缺省走「基础」 */
  mood?: string
  /**
   * 小岛在这一步换成哪个形态（'calm' 等），从这一步起一直沿用到下一次声明。
   * 不要按步号判断——中间插旁白也不会让立绘提前/延后变形。
   */
  xiaodao?: string
  sfx?: SfxName
  /** 进入该步后切换的环境音循环；null 表示停止 */
  loop?: LoopName | null
  /**
   * 环境音（雨、夜市、篝火…）就写在这一步上；null 表示停掉。
   * 注意：只认「步」不认「步号」——中间插旁白/删镜头都不会让音效错位。
   */
  amb?: import('./sfx').AmbName | null
  /** 把当前环境音淡出，毫秒（幻影那段的 14 秒渐弱） */
  fadeAmb?: number
  /** 从这一步开始铺一条 BGM（比如序章的开场曲），会一直循环到本章结束 */
  bgm?: string
  /** 这条 BGM 淡入多少毫秒 */
  bgmFade?: number
  /** 延迟多少毫秒再开始淡出（配合 fadeAmb，用来「先响一会儿再渐弱」） */
  fadeAmbStart?: number
  /** 进这一步时放的一次性音效（脚步、消息、打字…） */
  hit?: import('./sfx').HitName
  /** 一次性音效最多播多久（毫秒）。铃声这种长素材用它截成「响一遍」 */
  hitMs?: number
  /** 这一段不要 BGM（比如夜市只留环境音），直到下一步显式写回 false */
  noBgm?: boolean
  /** 同一步再叠一层一次性音效（比如台词音效 + 环境垫音） */
  hit2?: import('./sfx').HitName
  /** 第二层音效最多播多久（毫秒） */
  hit2Ms?: number
  /** 到这一步把本章 BGM 直接掐掉（不淡出） */
  /** 手机浮层里演一段「打字又删掉」 */
  insertTyping?: boolean
  who?: string
  tag?: string
  text?: string
  auto?: number
  wait?: number
  /** 这一步结束时展示章节卡 */
  chapter?: ChapterCard
  /** 剧本自带的叙述句（无人称），要显示在字幕上 */
  narration?: boolean
  /** 这一步属于哪个小节（0.2 / 1.3 …），跳过摘要按小节归拢 */
  sec?: string
  /**
   * 结尾独白：不走底部字幕条，而是居中、放大显示（还带一点上浮动画）。
   * 用在黑屏收尾那种整段独白上。
   */
  caption?: boolean
  /**
   * 旁白也能有声音：直接写配音表里的键（`说话人|去掉标点的台词`）。
   * 旁白没有 who，正常查表查不到，所以用这个指定。
   */
  voiceKey?: string
  /** 玩家选项 */
  choice?: { prompt?: string; options: ChoiceOption[] }
  /** 这一步播放一段视频转场，播完自动继续 */
  video?: string
  /** 视频播放到中段时叠上去的大字（3.10「凭什么」） */
  videoText?: string
  /** 视频播完后压一张红牌、把 videoText 再顶这么多毫秒（突出情绪） */
  endHold?: number
  /** 这一步在右侧浮一块手机屏幕（竖图） */
  insert?: string
  /** 这一步交给小游戏接管，玩完才继续 */
  minigame?: 'bike' | 'tiles' | 'chores' | 'boat' | 'rain' | 'packing' | 'office' | 'scooter' | 'slide' | 'shooting' | 'uno' | 'foodrun' | 'fishing' | 'marshmallow' | 'firefly' | 'window'
}

export type ActId = 'prologue' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6'

export type Phase = 'title' | 'story'

export interface SaveData {
  version: number
  phase: Phase
  act: ActId
  step: number
  updatedAt: number
}
