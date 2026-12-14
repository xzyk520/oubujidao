import { useEffect, useRef, useState } from 'react'
import { voiceFor } from '../voice'
import { MiniResult } from './MiniResult'

/* 2.3 纸船：外部 HTML 小游戏 + 剧情台词插入。
   剧本里「我的跑得比较快！」以后有四句台词，原本是点击推进的分镜；
   现在改成：开局放前两句、小船撞上岸放后两句，都只放字幕不挡操作，
   最后一句放完再等 0.5 秒，才把小游戏交给结算。 */

type Line = { who: string; text: string }

const OPENING: Line[] = [
  { who: '小吉', text: '我的跑得比较快！' },
  { who: '小布', text: '你那只明明快翻了！' },
]

const STUCK: Line[] = [
  { who: '小吉', text: '等一下！它只是卡住了！' },
  { who: '小布', text: '那你快点救它啊！' },
]

/** 两句之间的停顿 */
const GAP = 500
/** 开局再等半拍，让纸船先漂起来 */
const OPEN_DELAY = 500

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

export function BoatGame({ onDone, onRestart, voiceOn }: {
  onDone: (user?: boolean) => void
  onRestart: () => void
  voiceOn: boolean
}) {
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [sub, setSub] = useState<Line | null>(null)
  const [result, setResult] = useState<{ score: number; hits: number } | null>(null)
  const doneRef = useRef(false)
  const openedRef = useRef(false)
  const stuckRef = useRef(false)
  /** 每次重开一段台词序列就 +1，旧序列看到号变了就自己停 */
  const seqRef = useRef(0)
  const voiceRef = useRef(voiceOn)
  voiceRef.current = voiceOn

  function finish() {
    if (doneRef.current) return
    doneRef.current = true
    seqRef.current += 1
    setSub(null)
    audioRef.current?.pause()
    onDone(true)
  }

  /** 放一句：显示字幕 + 播配音；关掉语音开关时只留字幕 */
  function speak(line: Line) {
    return new Promise<void>((resolve) => {
      setSub(line)
      const clip = voiceRef.current ? voiceFor(line.who, line.text) : null
      if (!clip) {
        window.setTimeout(resolve, 1500)
        return
      }
      const a = new Audio(clip.src)
      a.volume = 0.92
      audioRef.current = a
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        resolve()
      }
      const timer = window.setTimeout(done, Math.max(400, (clip.e - clip.t) * 1000) + 250)
      a.addEventListener('ended', done)
      try {
        a.currentTime = clip.t
      } catch {
        /* 还没加载完就从头播 */
      }
      void a.play().catch(done)
    })
  }

  async function runLines(lines: Line[], run: number) {
    for (let i = 0; i < lines.length; i += 1) {
      await speak(lines[i])
      if (seqRef.current !== run) return false
      if (i < lines.length - 1) {
        await wait(GAP)
        if (seqRef.current !== run) return false
      }
    }
    setSub(null)
    return seqRef.current === run
  }

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (e.source !== frameRef.current?.contentWindow) return
      if (!d || typeof d !== 'object') return
      if (d.source !== 'xiaoji-paperboat') return

      // 开局：纸船刚下水
      if (d.type === 'xiaoji-paperboat:start') {
        if (openedRef.current) return
        openedRef.current = true
        const run = (seqRef.current += 1)
        window.setTimeout(() => {
          if (seqRef.current !== run) return
          void runLines(OPENING, run)
        }, OPEN_DELAY)
      }

      // 撞上左岸：画面已经定格，放最后两句，放完再放开小游戏
      if (d.type === 'xiaoji-paperboat:stuck') {
        if (stuckRef.current) return
        stuckRef.current = true
        const run = (seqRef.current += 1)
        void (async () => {
          const ok = await runLines(STUCK, run)
          if (!ok) return
          await wait(GAP)
          if (seqRef.current !== run) return
          frameRef.current?.contentWindow?.postMessage(
            { source: 'oubujidao-story', type: 'resume' },
            '*',
          )
        })()
      }

      if (d.type === 'xiaoji-paperboat:result') {
        setResult({ score: Number(d.detail?.score) || 0, hits: Number(d.detail?.hits) || 0 })
      }
    }

    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(
    () => () => {
      seqRef.current += 1
      audioRef.current?.pause()
    },
    [],
  )

  return (
    <div className="hm hm--boat">
      <iframe ref={frameRef} className="hm__frame" src="/minigames/boat.html?story-preview" title="纸船"
      />
      {sub && (
        <div className="hm__sub" data-paper-hud="pill" aria-live="polite">
          <b>{sub.who}</b>
          <span>{sub.text}</span>
        </div>
      )}
      {result && (
        <MiniResult game="boat"
          stats={[`得分 ${result.score}`, `碰撞 ${result.hits} 次`]}
          onReplay={onRestart} onContinue={finish}
        />
      )}
    </div>
  )
}
