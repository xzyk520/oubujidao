/* 环境音与音效（文件版）。
   amb = 循环铺底的环境音，hit = 一次性音效。
   BGM 由 StoryPlayer 单独管理，这里只管音效素材。 */

export type AmbName =
  | 'rain'
  | 'market'
  | 'campfire'
  | 'bus'
  | 'traffic'
  | 'balcony'
  | 'guitar'
  | 'heart'
  | 'pulse'
  | 'flatline'
  | 'forest'

export type HitName =
  | 'phone'
  | 'message'
  | 'typing'
  | 'steps'
  | 'bell'
  | 'transition'
  | 'heartbeat'
  | 'pickup'
  | 'collect'
  | 'typingPhone'
  | 'heartTail'
  | 'chat'
  | 'printer'
  | 'ringCall'
  | 'trafficFlow'
  | 'forestSteps'

const AMB_SRC: Record<AmbName, string> = {
  rain: '/sfx/rain.mp3',
  market: '/sfx/market.mp3',
  campfire: '/sfx/campfire.mp3',
  bus: '/sfx/bus.mp3',
  traffic: '/sfx/traffic.mp3',
  forest: '/sfx/forest.mp3',
  balcony: '/sfx/balcony.mp3',
  guitar: '/sfx/guitar.mp3',
  heart: '/sfx/hospital-monitor-intro.wav',
  pulse: '/sfx/heart-beat-long.mp3',
  flatline: '/sfx/heart-flat.wav',
}

const HIT_SRC: Record<HitName, string> = {
  phone: '/sfx/phone.mp3',
  message: '/sfx/message.mp3',
  typing: '/sfx/typing.mp3',
  steps: '/sfx/steps.mp3',
  bell: '/sfx/bell.mp3',
  transition: '/sfx/transition.mp3',
  heartbeat: '/sfx/heart-beat.wav',
  pickup: '/sfx/pickup.mp3',
  collect: '/sfx/collect.mp3',
  typingPhone: '/sfx/typing-phone.mp3',
  heartTail: '/sfx/heart-tail.mp3',
  chat: '/sfx/office-chat.mp3',
  printer: '/sfx/printer.mp3',
  ringCall: '/sfx/phone-call.mp3',
  trafficFlow: '/sfx/traffic-flow.mp3',
  forestSteps: '/sfx/forest-steps.mp3',
}

/** 播放速率：心跳再慢一档，但保持音高（preservesPitch） */
const AMB_RATE: Partial<Record<AmbName, number>> = {
  heart: 0.8,
  pulse: 0.5,
  flatline: 1,
}

/** 各环境音的相对音量（素材本身响度不一，这里手动压平） */
const AMB_GAIN: Record<AmbName, number> = {
  rain: 0.12,
  market: 0.16,
  forest: 0.30,
  campfire: 0.30,
  bus: 0.22,
  traffic: 0.20,
  balcony: 0.20,
  guitar: 0.26,
  heart: 0.42,
  pulse: 0.9,
  flatline: 0.34,
}

class SfxEngine {
  /** 调试用：当前环境音名字、是否静音 */
  debug(): { amb: string | null; muted: boolean; volume: number; fading: number; rate: number } {
    return {
      rate: this.cur ? Number(this.cur.playbackRate.toFixed(2)) : 0,
      amb: this.curName,
      muted: this.muted,
      volume: this.cur ? Number(this.cur.volume.toFixed(2)) : 0,
      fading: this.fading,
    }
  }

  private cur: HTMLAudioElement | null = null
  private curName: AmbName | null = null
  private fadeTimer: number | null = null
  muted = false
  private ducked = false
  private fading = 0
  private fadeEl: HTMLAudioElement | null = null

  private make(src: string, loop: boolean): HTMLAudioElement {
    const a = new Audio(src)
    a.loop = loop
    a.preload = 'auto'
    return a
  }

  /** 总开关：关掉后环境音和音效都不出声（人声配音不受影响） */
  setMuted(m: boolean): void {
    this.muted = m
    if (m) {
      if (this.cur) {
        this.cur.pause()
        this.cur = null
        this.curName = null
      }
    }
  }

  /** 当前是否静音（切回来时用来恢复环境音） */
  get isMuted(): boolean {
    return this.muted
  }

  /** 把当前环境音在 ms 毫秒内淡出并停掉（用于"停跳声渐渐消失"） */
  fadeAmb(ms: number): void {
    const a = this.cur
    if (!a) return
    this.fadeEl = a
    const from = a.volume
    const steps = Math.max(1, Math.round(ms / 60))
    let i = 0
    this.cur = null
    this.curName = null
    this.fading = steps
    const id = window.setInterval(() => {
      i += 1
      a.volume = Math.max(0, from * (1 - i / steps))
      this.fading = steps - i
      if (i >= steps) {
        window.clearInterval(id)
        a.pause()
        this.fading = 0
        if (this.fadeEl === a) this.fadeEl = null
      }
    }, 60)
  }

  /** 小游戏/视频里把环境音压低，别和游戏自己的声音打架 */
  setDuck(on: boolean): void {
    if (this.ducked === on) return
    this.ducked = on
    if (this.cur && this.curName) {
      this.cur.volume = AMB_GAIN[this.curName] * (on ? 0.35 : 1)
    }
  }

  /** 切换环境音；传 null 表示停下 */
  setAmb(name: AmbName | null): void {
    if (name === this.curName) return
    this.curName = name
    if (this.fadeTimer) {
      window.clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
    const old = this.cur
    this.cur = null
    if (old) this.fadeOut(old)

    if (!name || this.muted) return
    const a = this.make(AMB_SRC[name], true)
    a.preservesPitch = true
    a.playbackRate = AMB_RATE[name] ?? 1
    a.volume = 0
    void a.play().catch(() => {})
    this.cur = a
    // 小游戏/视频里切换环境音也要保持压低，否则淡入会把音量拉回满档
    const target = AMB_GAIN[name] * (this.ducked ? 0.35 : 1)
    this.fadeTimer = window.setInterval(() => {
      const v = Math.min(target, a.volume + 0.02)
      a.volume = v
      if (v >= target && this.fadeTimer) {
        window.clearInterval(this.fadeTimer)
        this.fadeTimer = null
      }
    }, 40)
  }

  private fadeOut(a: HTMLAudioElement): void {
    const id = window.setInterval(() => {
      if (a.volume > 0.03) {
        a.volume = Math.max(0, a.volume - 0.05)
      } else {
        a.volume = 0
        a.pause()
        window.clearInterval(id)
      }
    }, 40)
  }

  hit(name: HitName, maxMs?: number): void {
    if (this.muted) return
    const a = this.make(HIT_SRC[name], false)
    a.volume = name === 'typing' || name === 'steps' ? 0.5 : name === 'pickup' ? 0.62 : name === 'collect' ? 0.7 : name === 'typingPhone' ? 0.5 : name === 'heartTail' ? 0.55 : name === 'chat' ? 0.5 : name === 'printer' ? 0.55 : name === 'ringCall' ? 0.62 : name === 'trafficFlow' ? 0.55 : name === 'forestSteps' ? 0.5 : 0.6
    void a.play().catch(() => {})
    // 长素材（比如十秒的铃声、八秒的心跳尾巴）按需要截短，只响一遍
    const timer = maxMs && maxMs > 0 ? window.setTimeout(() => { a.pause(); a.currentTime = 0 }, maxMs) : 0
    this.hitEls.push({ name, el: a, timer })
  }

  /* ---------- 手机打字（跟着输入动画起停） ---------- */

  private typingEl: HTMLAudioElement | null = null

  /** 最近一次播放的一次性音效（用于「换步就停」的长音） */
  private hitEls: { name: HitName; el: HTMLAudioElement; timer: number }[] = []

  /** 停掉指定名字（或任意）的一次性长音 */
  stopHit(name?: HitName): void {
    if (!this.hitEls.length) return
    for (const h of this.hitEls) {
      if (name && h.name !== name) continue
      if (h.timer) window.clearTimeout(h.timer)
      try {
        h.el.pause()
      } catch {
        /* 忽略 */
      }
    }
    this.hitEls = name ? this.hitEls.filter((h) => h.name !== name) : []
  }

  startTyping(volume = 0.55): void {
    if (this.muted) return
    this.stopTyping()
    const a = this.make('/sfx/typing-phone.mp3', true)
    a.volume = volume
    void a.play().catch(() => {})
    this.typingEl = a
  }

  stopTyping(): void {
    if (this.typingEl) {
      this.typingEl.pause()
      this.typingEl = null
    }
  }

  /* ---------- 尾声：闪回里的时钟声 ---------- */

  private clock: HTMLAudioElement | null = null

  /** 闪回时的时钟声：循环着铺，闪回一结束就停 */
  startClock(volume = 0.34): void {
    if (this.muted) return
    this.stopClock()
    const a = this.make('/sfx/bell.mp3', true)
    a.volume = volume
    void a.play().catch(() => {})
    this.clock = a
  }

  stopClock(): void {
    if (this.clock) {
      this.clock.pause()
      this.clock = null
    }
  }

  stopAll(): void {
    if (this.cur) {
      this.cur.pause()
      this.cur = null
    }
    this.curName = null
    this.stopClock()
    this.stopTyping()
  }
}

export const sfx = new SfxEngine()

if (typeof window !== 'undefined') {
  ;(window as unknown as { __sfx?: SfxEngine }).__sfx = sfx
}
