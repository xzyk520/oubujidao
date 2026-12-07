import { Fragment, useEffect, useRef, useState } from 'react'
import { Stage } from '../components/Stage'
import { Dialogue } from '../components/Dialogue'
import { ChapterCard } from './ChapterCard'
import { BikeGame } from './BikeGame'
import { ColorTiles } from './ColorTiles'
import { Chores } from './Chores'
import { RainRun } from './BoatRain'
import { BoatGame } from './BoatGame'
import { HtmlMinigame } from './HtmlMinigame'
import { MinigameGate } from './GameIntro'
import { SmoresGame } from './SmoresGame'
import { Packing } from './Ch2Games'
import { SlidePuzzle } from './Ch3Games'
import { DeliveryRun } from './DeliveryRun'
import { OfficeWalk } from './OfficeWalk'
import { NightMarket } from './NightMarket'
import { BalloonAim } from './BalloonAim'
import { Uno } from './Uno'
import { Firefly } from './Ch5Games'
import { FishGame } from './FishGame'
import { WindowFind } from './WindowFind'
import { SplitScene } from '../components/SplitScene'
import { RageMontage } from '../components/RageMontage'
import { EndMontage } from '../components/EndMontage'
import { PhoneInsert } from '../components/PhoneInsert'
import { BreakFx } from '../components/BreakFx'
import { VideoScene } from '../components/VideoScene'
import { portraitOf, xiaodaoFormAt } from '../portrait'
import { summarize, summarizeChapter } from '../story/summaries'
import { COLLECTIBLES, collectibleOn, loadCollected, saveCollected } from '../collectibles'
import { VOICE, voiceFor } from '../voice'
import { sfx } from '../sfx'
import type { AmbName } from '../sfx'
import { sound } from '../audio'
import { useTypewriter } from '../useTypewriter'
import type { ChoiceOption, Step } from '../types'

const AUTO_MS = 1500
/** 换背景后先把画面摆出来，过这么久再出台词。
 *  黑场压暗是 460ms，这里多留一拍，保证「画面先、台词后」 */
const BG_SETTLE_MS = 680

/** 这一步有没有配音：台词按「说话人 + 去标点的台词」查；
 *  旁白没有说话人，可以用 step.voiceKey 直接指到配音表里的一条 */
function voiceClipOf(step: Step) {
  // 手机消息 / 邮件只出字幕，不出人声
  if (step.tag === '消息' || step.tag === '邮件') return null
  if (step.voiceKey) return VOICE[step.voiceKey] ?? null
  return voiceFor(step.who, step.text)
}

/** 各章 BGM 的额外增益：素材本身响度不一，第六章（平静）平均比别的章小 4 dB 左右 */
const BGM_GAIN: Record<string, number> = {
  // 第一～五章的 BGM 整体压一档（约 -2.9 dB），第六章（平静）单独抬过，不动
  ch1: 0.72,
  ch2: 0.72,
  ch3: 0.72,
  ch4: 0.72,
  ch5: 0.50, // 第五章 BGM 再压一档
  angerWard: 2.4, // 病房这段单独抬两档（比章节默认 +8.5 dB 左右）
  ch6: 2.6,
}
/** 剧情步直接指定 BGM 时用的文件表 */
const BGM_FILES: Record<string, string> = {
  opening: '/bgm/opening.mp3',
  ending: '/bgm/ending.mp3',
  angerWard: '/bgm/anger-ward.mp3',
}
const bgmGain = (key: string | null) => (key ? BGM_GAIN[key] ?? 1 : 1)

interface Props {
  steps: Step[]
  startAt: number
  /** 当前章节 id（音效用），缺省时按背景图推断 */
  act?: string
  onPersist: (step: number) => void
  onComplete: () => void
  onExit: () => void
  /** 换场景时先撤掉台词，等画面切完再出字 */
  settleBg?: boolean
}

export function StoryPlayer({ steps, startAt, act, onPersist, onComplete, onExit, settleBg }: Props) {
  const [index, setIndex] = useState(() => Math.min(Math.max(startAt, 0), steps.length - 1))
  /** 选项选完之后插入的几句台词，播完就回到主线 */
  const [branch, setBranch] = useState<Step[] | null>(null)
  const [skipOpen, setSkipOpen] = useState(false)
  /** 小游戏回传的成绩，用来拼台词（比如打气球的命中数） */
  const [result, setResult] = useState<number | null>(null)
  /** 小游戏演完了但玩家还没点「继续」：拦在这里，绝不自动跳下一幕 */
  const [gameAwaitsClick, setGameAwaitsClick] = useState(false)
  /** 小游戏重开计数：换 key 让游戏从头来过 */
  const [gameRun, setGameRun] = useState(0)
  const [collected, setCollected] = useState<string[]>(loadCollected)
  const [codexOpen, setCodexOpen] = useState(false)
  const [pop, setPop] = useState<{ name: string; x: number; y: number } | null>(null)
  const [settled, setSettled] = useState(true)
  const [voiceOn, setVoiceOn] = useState(() => {
    try {
      return localStorage.getItem('oubujidao.voice') !== 'off'
    } catch {
      return true
    }
  })
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const bgmRef = useRef<HTMLAudioElement | null>(null)
  const lastAmbRef = useRef<AmbName | null>(null)
  const [bgmOn, setBgmOn] = useState(() => {
    try {
      return localStorage.getItem('oubujidao.bgm') !== 'off'
    } catch {
      return true
    }
  })
  const prevBg = useRef<string | undefined>(undefined)
  const prevOverlay = useRef(false)
  const [auto, setAuto] = useState(() => {
    try {
      return localStorage.getItem('oubujidao.auto') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('oubujidao.auto', auto ? '1' : '0')
    } catch {
      /* 无痕模式忽略 */
    }
  }, [auto])
  const step = (branch && branch[0]) || steps[index]

  // 台词里的 {hits} 换成中文数字，方便小游戏把成绩说进剧情
  const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  const lineText = (step?.text ?? '').replace(/\{hits\}/g, CN[result ?? 10] ?? String(result))

  /** 新背景图真的解出来了没有——大图偶尔慢半拍，别让台词抢在画面之前 */
  const [bgOk, setBgOk] = useState(true)
  useEffect(() => {
    const src = step?.bg
    if (!src || src === 'black' || src === 'white') {
      setBgOk(true)
      return
    }
    let alive = true
    const img = new Image()
    setBgOk(false)
    img.onload = () => {
      if (alive) setBgOk(true)
    }
    img.onerror = () => {
      if (alive) setBgOk(true)
    }
    img.src = src
    if (img.complete) setBgOk(true)
    return () => {
      alive = false
      img.onload = null
      img.onerror = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.bg])

  const textReady = (!settleBg || settled) && bgOk

  // 跳过目标：下一个小游戏，或者本章结尾
  const nextMini = steps.findIndex((s, i) => i > index && Boolean(s.minigame))
  const skipToMini = nextMini > 0 ? nextMini : steps.length - 1
  const skipToEnd = steps.length - 1
  const indexRef = useRef(index)
  indexRef.current = index

  /** 刚换步时的点击会被忽略，避免一次点击连跳两屏 */
  const lastChange = useRef(0)
  /** 跳过演出能落到的第一步：第一句没有名字的旁白 */
  const cutsceneEnd = steps.findIndex((s) => Boolean(s.text) && !s.who)

  const { shown, done, skip } = useTypewriter(textReady ? lineText : '')

  function go(next: number) {
    if (next >= steps.length) {
      onComplete()
      return
    }
    setBranch(null)
    lastChange.current = performance.now()
    setGameAwaitsClick(false)
    setIndex(next)
    onPersist(next)
  }

  /** 小游戏结束的回调：
   *  - 玩家自己点了游戏里的按钮（传 true，或直接把事件传进来）→ 立刻回剧情
   *  - 游戏自己演完（倒计时/结算动画）→ 只弹一个「继续」，等玩家点
   */
  /** 玩家在结算框里点「再来一次」：把这个小游戏整块重挂 */
  function replayGame() {
    setGameAwaitsClick(false)
    setResult(null)
    setGameRun((n) => n + 1)
  }

  function minigameDone(user?: unknown) {
    const fromClick = user === true || (typeof user === 'object' && user !== null)
    if (!fromClick) {
      setGameAwaitsClick(true)
      return
    }
    setGameAwaitsClick(false)
    go(indexRef.current + 1)
  }

  // 从存档/跳关直接落到一章中间：把这一步之前最后一次设置的环境音补上，
  // 否则会一直安静到下一个 amb 步才响（第二章整章下雨尤其明显）
  useEffect(() => {
    bgmKeyRef.current = null // 换章重来：清掉上一章专用的 BGM 标记
    for (let i = Math.min(startAt, steps.length - 1); i >= 0; i -= 1) {
      const amb = steps[i].amb
      if (amb !== undefined) {
        lastAmbRef.current = amb
        sfx.setAmb(amb)
        break
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act])

  // 音效与环境音：全部写在剧情步自己身上，改剧情不会错位
  useEffect(() => {
    if (!step) return
    if (step.loop !== undefined) sound.setLoop(step.loop)
    if (step.sfx) sound.play(step.sfx)
    if (step.amb !== undefined) {
      lastAmbRef.current = step.amb
      sfx.setAmb(step.amb)
    }
    let fadeTimer: number | undefined
    if (step.fadeAmb) {
      // fadeAmbStart：先让它响一会儿，再开始淡出（心跳随转场视频渐弱用得上）
      if (step.fadeAmbStart) {
        const ms = step.fadeAmb
        fadeTimer = window.setTimeout(() => sfx.fadeAmb(ms), step.fadeAmbStart)
      } else {
        sfx.fadeAmb(step.fadeAmb)
      }
    }
    // 先停掉上一页还没响完的长音（心跳尾巴这类：玩家一点就断）
    sfx.stopHit()
    if (step.hit) sfx.hit(step.hit, step.hitMs)
    // 同一步可再叠一层（台词音效 + 环境垫音）
    if (step.hit2) sfx.hit(step.hit2, step.hit2Ms)
    // 每个带淡入淡出的转场都配一声转场音效（已经写了 hit 的那步不重复）
    if (step.fadeIn && !step.hit) sfx.hit('transition')
    return () => {
      if (fadeTimer) window.clearTimeout(fadeTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, step])

  // 自动推进（小游戏步不参与）
  // 开了自动后，台词打完字停 3 秒再走；剧本里写死 auto 的段落（画外音）仍按自己的节奏
  const voiceClip = step && !step.minigame && !step.video ? voiceClipOf(step) : null  // 有配音的台词：等配音播完再留 0.3 秒，然后自动下一句
  const voiceMs = voiceClip ? Math.max(400, (voiceClip.e - voiceClip.t) * 1000) + 300 : null

  const timerMs = !step || step.minigame || step.choice || step.video
    ? null
    : step.text
      ? // 自动模式：有配音就等配音，居中独白按字数多留一点阅读时间
        (step.auto ??
          (auto ? (voiceMs ?? (done ? (step.caption ? AUTO_MS + (step.text.length ?? 0) * 90 : AUTO_MS) : null)) : null))
      : (step.wait ?? null)

  const advanceRef = useRef(nextStep)
  advanceRef.current = nextStep

  useEffect(() => {
    // 台词还没出来（换景中）就别计时，否则自动播放会比配音先走
    if (!timerMs || !textReady) return
    const timer = window.setTimeout(() => advanceRef.current(true), timerMs)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, timerMs, branch?.length, textReady])

  useEffect(() => () => sound.setLoop(null), [])


  // 换背景的那一步：先把台词撤掉，等画面切完再放回来
  useEffect(() => {
    const bg = step?.bg
    // 小游戏/视频结束回到画面，也算一次"换场景"
    const wasOverlay = prevOverlay.current
    const isOverlay = Boolean(step?.minigame || step?.video)
    prevOverlay.current = isOverlay
    const bgChanged = prevBg.current !== undefined && prevBg.current !== bg
    prevBg.current = bg
    const changed = bgChanged || (wasOverlay && !isOverlay)
    if (!settleBg || !changed) {
      setSettled(true)
      return
    }
    setSettled(false)
    const t2 = window.setTimeout(() => setSettled(true), BG_SETTLE_MS)
    return () => window.clearTimeout(t2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, step?.bg, settleBg])

  function nextStep(force: boolean) {
    if (!step || step.chapter || step.minigame || step.choice || step.video) return
    if (!force && performance.now() - lastChange.current < 110) return
    if (!force && step.text && !done) {
      skip()
      return
    }
    // 选项分支里还有台词，先把分支走完
    if (branch) {
      const rest = branch.slice(1)
      if (rest.length) {
        lastChange.current = performance.now()
        setBranch(rest)
        return
      }
      setBranch(null)
    }
    go(indexRef.current + 1)
  }

  function advance() {
    nextStep(false)
  }

  const here = step && !step.insert ? collectibleOn(step.bg, collected) : null

  function grab(c: { id: string; name: string; x: number; y: number }) {
    if (collected.includes(c.id)) return
    const next = [...collected, c.id]
    setCollected(next)
    saveCollected(next)
    setPop({ name: c.name, x: c.x, y: c.y })
    sfx.hit('collect')
    window.setTimeout(() => setPop(null), 1900)
  }

  function pick(option: ChoiceOption) {
    sound.play('soft')
    if (option.lines?.length) {
      lastChange.current = performance.now()
      setBranch(option.lines)
    } else {
      go(indexRef.current + 1)
    }
  }


  // 开发期钩子：给截图脚本一个确定的分镜位置
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    if (!import.meta.env.DEV) return
    ;(window as unknown as Record<string, unknown>).__story = {
      go: (i: number) => goRef.current(i),
      index: () => indexRef.current,
      total: steps.length,
      goText: (sub: string) => {
        const i = steps.findIndex((s) => (s.text ?? '').includes(sub))
        if (i >= 0) goRef.current(i)
        return i
      },
      goMinigame: (id?: string) => {
        const i = steps.findIndex((s) => Boolean(s.minigame) && (!id || s.minigame === id))
        if (i >= 0) goRef.current(i)
        return i
      },
      /** 测试用：直接把「游戏结束」结算框弹出来 */
      hold: () => setGameAwaitsClick(true),
      goFx: (fx: string) => {
        const i = steps.findIndex((s) => s.fx === fx)
        if (i >= 0) goRef.current(i)
        return i
      },
    }
    return () => {
      delete (window as unknown as Record<string, unknown>).__story
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (step.choice) {
        const n = Number(e.key)
        if (n >= 1 && n <= step.choice.options.length) {
          e.preventDefault()
          pick(step.choice.options[n - 1])
          return
        }
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        advance()
      } else if (e.key === 'Escape') {
        go(cutsceneEnd)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  // 每一章一条 BGM，循环铺满整章
  const chapterKey = (() => {
    for (const st of steps) {
      const m = /\/assets\/(ch\d)/.exec(st.bg ?? '')
      if (m) return m[1]
    }
    return null
  })()

  /** 这一段是否关掉 BGM（夜市那种只留环境音的段落） */
  const noBgmRef = useRef(false)

  // 当前生效的 BGM 名（剧情步可以覆盖章节默认曲，后面的台词步沿用它）
  const bgmKeyRef = useRef<string | null>(null)

  // 剧情步自己挂的 BGM（序章没有章节号，用 step.bgm 指定开场曲）
  useEffect(() => {
    const el = bgmRef.current
    if (!el || !step?.bgm || !bgmOn) return
    bgmKeyRef.current = step.bgm
    const src = BGM_FILES[step.bgm] ?? `/bgm/${step.bgm}.mp3`
    if (!el.src.endsWith(src)) {
      el.src = src
      el.currentTime = 0
    }
    el.loop = true
    const target = 0.16 * bgmGain(step.bgm)
    const ms = step.bgmFade ?? 1600
    el.volume = 0
    void el.play().catch(() => {})
    const stepMs = 50
    const total = Math.max(1, Math.round(ms / stepMs))
    let i = 0
    const timer = window.setInterval(() => {
      i += 1
      el.volume = Math.min(target, (target * i) / total)
      if (i >= total) window.clearInterval(timer)
    }, stepMs)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, bgmOn])

  // 记下「这一段关不关 BGM」，后面的台词步沿用
  useEffect(() => {
    if (step?.noBgm !== undefined) noBgmRef.current = step.noBgm
  }, [index, step?.noBgm])

  useEffect(() => {
    const el = bgmRef.current
    if (!el) return
    // 剧情步自带 BGM 的段落（序章）由上面那条 effect 负责，这里不要抢
    if (step?.bgm) return
    if (!bgmOn) {
      el.pause()
      return
    }
    if (noBgmRef.current) {
      el.pause()
      return
    }
    // 这一章里已经用 step.bgm 换过专门的曲子（比如病房的 angerWard）：别再抢回章节默认曲
    if (bgmKeyRef.current) return
    if (!chapterKey) {
      el.pause()
      return
    }
    const src = `/bgm/${chapterKey}.mp3`
    if (!el.src.endsWith(src)) {
      el.src = src
      el.currentTime = 0
    }
    el.loop = true
    el.volume = 0.16 * bgmGain(chapterKey)
    void el.play().catch(() => {})
  }, [chapterKey, bgmOn, index, step?.noBgm])

  // 有台词配音时把 BGM 压低一点，避免盖住人声；过场/小游戏时也压
  useEffect(() => {
    const el = bgmRef.current
    // 起播那一步由淡入负责音量，这里别抢
    if (step?.bgm) return
    if (noBgmRef.current) return
    if (!el || (!chapterKey && !step?.bgm)) return
    const g = bgmGain(step?.bgm ?? bgmKeyRef.current ?? chapterKey)
    const ducked = Boolean(step?.minigame || step?.video)
    const target = (ducked ? 0.07 : step && voiceClipOf(step) ? 0.09 : 0.16) * g
    el.volume = target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, chapterKey, bgmOn])

  // 每句台词配一次音；换行或关掉语音就把上一句停掉。
  // 换景之后要等画面和字幕都就位（textReady）再出声，否则声音会抢在画面前面
  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.pause()
    if (!textReady || !voiceOn || !step || step.minigame || step.video) return
    const clip = voiceClipOf(step)
    if (!clip) return
    if (!el.src.endsWith(clip.src)) el.src = clip.src
    try {
      el.currentTime = clip.t
    } catch {
      return
    }
    el.volume = 0.92
    void el.play().catch(() => {})
    const timer = window.setTimeout(() => el.pause(), Math.max(400, (clip.e - clip.t) * 1000))
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, voiceOn, step?.text, step?.who, textReady])

  // 关掉「音乐」开关时，环境音也一起静掉；重新打开时把最后一次的环境音接回来
  useEffect(() => {
    sfx.setMuted(!bgmOn)
    if (bgmOn && lastAmbRef.current) sfx.setAmb(lastAmbRef.current)
  }, [bgmOn])

  // 小游戏/视频里把环境音压低，别和游戏自己的声音打架
  useEffect(() => {
    // 夜市这种没有 BGM 的段落，小游戏里就别再压环境音了
    sfx.setDuck(Boolean((step?.minigame || step?.video) && !noBgmRef.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  useEffect(() => () => sfx.stopAll(), [])

  if (!step) return null

  // 手机浮层已经占了右侧，这时不再叠立绘
  // 小岛形态取「这一步及之前最后一次声明」，不靠步号
  const portrait = step.insert
    ? null
    : portraitOf(step.who, step.mood, step.tag, act, xiaodaoFormAt(steps, index))

  return (
    <div className="prologue" onClick={advance}>
      <Stage step={step} index={index} />

      {portrait && textReady && (
        <img
          key={portrait}
          className={step.who === '小岛' ? 'portrait portrait--mini' : 'portrait'}
          src={portrait}
          alt=""
          draggable={false}
        />
      )}

      {step.text && textReady && (
        <Dialogue
          who={step.who}
          tag={step.tag}
          text={lineText}
          shown={shown}
          done={done}
          letterbox={step.letterbox}
          caption={step.caption}
        />
      )}

      {step.choice && (
        <div className="choice" onClick={(e) => e.stopPropagation()}>
          <div className="choice__list">
            {step.choice.options.map((o, i) => (
              <button key={o.label} type="button" className="choice__btn" onClick={() => pick(o)}>
                <span className="choice__idx">{i + 1}</span>
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="stage-pos">
        {here && (
          <button
            type="button"
            className="pickup"
            style={{ left: `${here.x}%`, top: `${here.y}%` }}
            onClick={(e) => {
              e.stopPropagation()
              grab(here)
            }}
            aria-label={here.name}
          >
            <i className="pickup__ring" />
          </button>
        )}
        {pop && (
          <div className="pop" style={{ left: `${pop.x}%`, top: `${pop.y}%` }}>
            <span className="pop__tail" />
            <b>已收集</b>
            <i>{pop.name}</i>
          </div>
        )}
      </div>

      <audio ref={audioRef} preload="auto" />
      <audio ref={bgmRef} preload="auto" loop />

      <div className="hud" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={bgmOn ? 'hud__btn is-on' : 'hud__btn'}
          onClick={() =>
            setBgmOn((v) => {
              try {
                localStorage.setItem('oubujidao.bgm', v ? 'off' : 'on')
              } catch {}
              return !v
            })
          }
          title="开关背景音乐"
        >
          {bgmOn ? '音乐 · 开' : '音乐 · 关'}
        </button>
        <button
          type="button"
          className={voiceOn ? 'hud__btn is-on' : 'hud__btn'}
          onClick={() =>
            setVoiceOn((v) => {
              try {
                localStorage.setItem('oubujidao.voice', v ? 'off' : 'on')
              } catch {}
              return !v
            })
          }
          title="开关台词配音"
        >
          {voiceOn ? '语音 · 开' : '语音 · 关'}
        </button>
        {!step.minigame && (
          <button
            type="button"
            className={auto ? 'hud__btn is-on' : 'hud__btn'}
            onClick={() => setAuto((v) => !v)}
            title="开启后：有配音的台词等配音播完 0.3 秒再走；没有配音的停 1.5 秒"
          >
            {auto ? '自动 · 开' : '自动 · 关'}
          </button>
        )}
        {step.minigame && (
          <button
            type="button"
            className="hud__btn"
            onClick={() => {
              // 跳过的玩家按满分算：打气球这关默认十发全中，摊主那句「十个！恭喜！」才说得通
              if (step.minigame === 'shooting') setResult(10)
              go(indexRef.current + 1)
            }}
            title="直接结束这个小游戏，继续剧情"
          >
            跳过小游戏
          </button>
        )}
        <button type="button" className="hud__btn" onClick={() => setCodexOpen(true)}>
          图鉴 {collected.length}/{COLLECTIBLES.length}
        </button>
        {!step.minigame && !step.chapter && (
          <button type="button" className="hud__btn" onClick={() => setSkipOpen(true)}>
            跳过
          </button>
        )}
        <button type="button" className="hud__btn" onClick={onExit}>
          退出
        </button>
      </div>

      {step.insert && <PhoneInsert key={step.insert + index} src={step.insert} typing={step.insertTyping} />}

      {step.fx === 'split' && <SplitScene key="split" />}
      {step.fx === 'ending' && <EndMontage key="ending" onDone={() => go(indexRef.current + 1)} />}
      {step.fx === 'rage' && (
        <RageMontage key="rage" onDone={() => go(indexRef.current + 1)} />
      )}
      {step.fx === 'breakdown' && <BreakFx key="breakdown" />}
      {step.fx === 'dim' && <div className="fx-dim" />}
      {step.video && (
        <VideoScene
          key={step.video}
          src={step.video}
          text={step.videoText}
          endHold={step.endHold}
          onDone={() => go(indexRef.current + 1)}
        />
      )}

      {/* 小游戏：gameRun 一变就整块重挂，用来「再来一次」 */}
      <Fragment key={gameRun}>
      {step.minigame === 'bike' && <BikeGame onDone={minigameDone} onRestart={replayGame} />}
      {step.minigame === 'tiles' && (
        <MinigameGate
          kicker="GAME 2 · COLOR TILES"
          title="四色方块"
          lead="宿舍的灯关了，只有手机屏幕还亮着。这是他玩了很久的那个小游戏。"
          rules={[
            ['① 滑动', 'WASD 或方向键，整盘方块会朝这个方向滑一格。'],
            ['② 消除', '四个同色挨在一起就成了，消掉之后会补新的。'],
            ['③ 步数', '起始 8 步，每消一组补 1 步；清完一关补回 8 步。'],
            ['④ 目标', '尽量多消几组，分数越高越好。'],
          ]}
          foot="步数用完这一局就结束"
          cta="开始"
        >
          <ColorTiles onDone={() => minigameDone(true)} onRestart={replayGame} />
        </MinigameGate>
      )}
      {step.minigame === 'chores' && (
          <HtmlMinigame src="/minigames/overcooked.html" title="下班后的厨房" hint="下班后的夜晚 · 把该收拾的都收拾掉" onDone={minigameDone} />
        )}
      {step.minigame === 'boat' && (
        <BoatGame onDone={minigameDone} voiceOn={voiceOn} />
      )}
      {step.minigame === 'rain' && (
          <HtmlMinigame src="/minigames/runner.html" title="雨夜归途" hint="雨夜奔跑 · 一路跑回哥哥家" onDone={minigameDone} ownResult />
        )}
      {step.minigame === 'packing' && (
        <MinigameGate
          kicker="GAME 3 · PACKING"
          title="收拾哥哥的房间"
          lead="雨声被关在门外。小布的房间还保持着他离开时的样子，桌上、抽屉里都是东西。"
          rules={[
            ['① 点开', '点房间里的物件，会看到它背后的一段回忆。'],
            ['② 看完', '四样东西都要看一遍。'],
            ['③ 不用急', '没有倒计时，慢慢来。'],
          ]}
          foot="四段回忆拼起来，才是他这六年"
          cta="开始收拾"
        >
          <Packing onDone={minigameDone} />
        </MinigameGate>
      )}
      {step.minigame === 'office' && <OfficeWalk onDone={minigameDone} onRestart={replayGame} />}
      {step.minigame === 'scooter' && (
          <HtmlMinigame src="/minigames/delivery.html" title="小吉速递" hint="深夜送外卖 · 在时限内送完最后一单" onDone={minigameDone} ownResult />
        )}
      {step.minigame === 'slide' && (
        <MinigameGate
          kicker="GAME 3 · SLIDE PUZZLE"
          title="拼回去的图"
          lead="凌晨两点，报告还差最后一点。屏幕上是他画过的那栋房子，被切成了几块。"
          rules={[
            ['① 移动', '点空格子旁边的方块，它会滑进空位。'],
            ['② 还原', '把方块按顺序拼回去。'],
            ['③ 计步', '步数会记着，但没有上限。'],
          ]}
          foot="拼完就下班"
          cta="开始拼图"
        >
          <SlidePuzzle onDone={minigameDone} />
        </MinigameGate>
      )}
      {step.minigame === 'shooting' && (
        <BalloonAim
          onDone={(hits) => {
            setResult(hits)
            minigameDone(true)
          }}
        />
      )}
      {step.minigame === 'uno' && (
        <MinigameGate
          kicker="GAME 2 · UNO"
          title="夜市打牌"
          lead="吃完摊子，几个人围着桌子摊开一副牌。输了的人请喝奶茶。"
          rules={[
            ['① 出牌', '打出一张和桌面同色或同数字的牌。'],
            ['② 摸牌', '手上没有能接的牌，就得摸一张。'],
            ['③ 输赢', '谁先把手上的牌出完，谁就赢。'],
            ['④ 牌库', '整副 4 种颜色 × 数字 0–9，每种 4 张，摸完为止。'],
            ['⑤ 对手', '三个同事都是真手牌，不会放水。'],
          ]}
          foot="输的人请奶茶"
          cta="开始打牌"
        >
          <Uno onDone={minigameDone} />
        </MinigameGate>
      )}
      {step.minigame === 'foodrun' && <NightMarket onDone={minigameDone} />}
      {step.minigame === 'fishing' && (
          <HtmlMinigame src="/minigames/fishing.html" title="暮色垂钓" hint="钓鱼 · 钓上三条就算过了，想再坐一会儿也可以" onDone={minigameDone} />
        )}
      {step.minigame === 'marshmallow' && <SmoresGame onDone={minigameDone} />}
      {step.minigame === 'firefly' && (
        <MinigameGate
          kicker="GAME 3 · FIREFLY CATCHING"
          title="抓萤火虫"
          lead="树林深处浮起一点一点的光。室友B掏出玻璃罐，说抓几只，待会儿再放回去。"
          rules={[
            ['① 点光点', '萤火虫飞得很快，光点飞到哪就点哪。'],
            ['② 抓够', '凑够数量就收手，把罐子打开放它们走。'],
            ['③ 不用急', '没有倒计时。'],
          ]}
          foot="抓够了就放它们回去"
          cta="开始"
        >
          <Firefly onDone={minigameDone} />
        </MinigameGate>
      )}
      {step.minigame === 'window' && (
        <MinigameGate
          kicker="GAME 1 · LOOK OUT THE WINDOW"
          title="车窗外的八样东西"
          lead="晚上八点的公交车，窗外一帧一帧地过去。这一次，他没什么事要做，只是看着。"
          rules={[
            ['① 找东西', '车窗定住的那一帧里藏着 8 样东西。'],
            ['② 对照清单', '按下面的清单把它们一个个点出来。'],
            ['③ 限时', '一共 60 秒。'],
          ]}
          foot="点错不扣时间，慢慢找"
          cta="开始找"
        >
          <WindowFind onDone={minigameDone} onRestart={replayGame} />
        </MinigameGate>
      )}

      </Fragment>

      {gameAwaitsClick && step.minigame && (
        <div className="mg-hold" onClick={(e) => e.stopPropagation()}>
          <div className="mg-hold__card">
            <p className="mg-hold__kicker">PAUSED</p>
            <p className="mg-hold__lead">游戏结束</p>
            <div className="mg-hold__actions">
              <button type="button" className="btn" onClick={replayGame}>
                再来一次
              </button>
              <button type="button" className="btn btn--primary" onClick={() => minigameDone(true)}>
                继续
              </button>
            </div>
          </div>
        </div>
      )}

      {skipOpen && (
        <div
          className="skip"
          onClick={(e) => {
            e.stopPropagation()
            setSkipOpen(false)
          }}
        >
          <div className="skip__panel" onClick={(e) => e.stopPropagation()}>
            <p className="skip__kicker">SKIP</p>
            <h2 className="skip__title">跳过这一段？</h2>
            <p className="skip__lead">跳过的剧情会在这里留一份摘要。</p>

            {nextMini > 0 && (
              <button
                type="button"
                className="skip__opt"
                onClick={() => {
                  setSkipOpen(false)
                  go(skipToMini)
                }}
              >
                <b>跳到下一个小游戏</b>
                <span>{summarize(steps, index, skipToMini)}</span>
              </button>
            )}

            <button
              type="button"
              className="skip__opt"
              onClick={() => {
                setSkipOpen(false)
                onComplete()
              }}
            >
              <b>直接跳过本章</b>
              <span>{summarizeChapter(steps, index, skipToEnd)}</span>
            </button>

            <button type="button" className="btn skip__back" onClick={() => setSkipOpen(false)}>
              继续观看
            </button>
          </div>
        </div>
      )}

      {codexOpen && (
        <div
          className="codex"
          onClick={(e) => {
            e.stopPropagation()
            setCodexOpen(false)
          }}
        >
          <div className="codex__panel" onClick={(e) => e.stopPropagation()}>
            <p className="codex__kicker">COLLECTION</p>
            <h2 className="codex__title">
              图鉴 <span>{collected.length}/{COLLECTIBLES.length}</span>
            </h2>
            <p className="codex__lead">在画面里看到发光的小点，点一下就能收进来。</p>
            <div className="codex__grid">
              {COLLECTIBLES.map((c) => {
                const has = collected.includes(c.id)
                return (
                  <div key={c.id} className={has ? 'codex__item is-has' : 'codex__item'}>
                    <b>{has ? c.name : '？？？'}</b>
                    <span>{has ? c.desc : '还没找到'}</span>
                  </div>
                )
              })}
            </div>
            <div className="codex__actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setCollected([])
                  saveCollected([])
                }}
                title="把已经收集到的展览物清空，重新开始找"
              >
                重置收集
              </button>
              <button type="button" className="btn btn--primary" onClick={() => setCodexOpen(false)}>
                继续观看
              </button>
            </div>
          </div>
        </div>
      )}

      {step.chapter && (
        <ChapterCard card={step.chapter} onDone={onComplete} />
      )}
    </div>
  )
}