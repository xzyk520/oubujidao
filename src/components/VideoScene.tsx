import { useEffect, useRef, useState } from 'react'

/* 视频转场：水晶收集 / 分屏 / 凭什么爆发。
   进出都带淡入淡出，避免和前后画面硬切；
   播完停在最后一帧上，再渐黑交给下一句。 */

const FADE_IN = 420
const FADE_OUT = 700
const HOUSE_ZOOM_MS = 900

export function VideoScene({
  src,
  text,
  endHold = 0,
  rate = 1,
  onDone,
}: {
  src: string
  text?: string
  /** 播完之后压一张红牌、把大字再顶几秒（3.10「凭什么」） */
  endHold?: number
  /** 播放倍速（水晶收集那段用 0.8 放慢） */
  rate?: number
  onDone: () => void
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [fadeOut, setFadeOut] = useState(false)
  const [showText, setShowText] = useState(false)
  const [holdCard, setHoldCard] = useState(false)
  const [needTap, setNeedTap] = useState(false)
  const [ready, setReady] = useState(false)
  const [zooming, setZooming] = useState(false)
  const zoomToHouse = src === '/assets/video/0.1-transition.mp4'
  const doneRef = useRef(false)
  /** 这一步里排的所有定时器：卸载时全清掉，别让迟到的回调把剧情推走 */
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
    return id
  }

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    setFadeOut(true)
    later(onDone, FADE_OUT)
  }

  /** 视频播完（或快播完）：要么进红牌，要么直接收尾 */
  const enterEnding = () => {
    if (doneRef.current) return
    if (zoomToHouse) {
      doneRef.current = true
      setZooming(true)
      later(onDone, HOUSE_ZOOM_MS)
      return
    }
    if (endHold > 0) {
      if (holdCard) return
      setHoldCard(true)
      setShowText(false)
      later(finish, endHold)
      return
    }
    finish()
  }

  useEffect(() => {
    const v = ref.current
    if (!v) return
    let active = true
    v.volume = 1
    v.muted = false
    v.playbackRate = rate
    // 浏览器可能拦截「带声音的自动播放」，被拦了就静音播，并提示点一下开声
    v.play().catch((error) => {
      if (!active) return
      if (error.name !== 'NotAllowedError') {
        setFailed(true)
        return
      }
      v.muted = true
      setNeedTap(true)
      v.play().catch(() => { if (active) setFailed(true) })
    })
    const onMeta = () => {
      v.playbackRate = rate
      // 时间轴按倍速换算：0.8 倍速时实际播放时长 = duration / 0.8
      const d = (v.duration || 4) / rate
      if (zoomToHouse) return
      // 有 endHold 的时候，大字只在结尾的红牌上出现，不再抢在视频中段
      if (text && endHold <= 0) {
        const at = Math.max(1.2, d * 0.42)
        later(() => setShowText(true), at * 1000)
      }
      if (endHold > 0) {
        // 播完进红牌，多顶几秒；这里只做一个更宽裕的兜底
        later(() => {
          if (!doneRef.current && !holdCard) enterEnding()
        }, d * 1000 + 400)
        return
      }
      // 不管 onEnded 有没有准时来，都提前 0.7 秒开始淡出，保证衔接
      later(() => {
        if (!doneRef.current) setFadeOut(true)
      }, Math.max(300, (d - 0.7) * 1000))
      later(() => {
        if (!doneRef.current) {
          doneRef.current = true
          onDone()
        }
      }, d * 1000 + 120)
    }
    v.addEventListener('loadedmetadata', onMeta)
    if (v.duration) onMeta()
    return () => {
      active = false
      v.removeEventListener('loadedmetadata', onMeta)
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  // 兜底：万一 onEnded 没触发，按视频时长自己收尾（时长未知时按 22 秒）
  useEffect(() => {
    const v = ref.current
    if (!v) return
    // 开场按实际进度判断卡顿，避免把加载和缓冲时间算进片长。
    if (zoomToHouse) {
      let lastTime = v.currentTime
      let timeout = window.setTimeout(() => setFailed(true), 10000)
      const progress = () => {
        if (v.currentTime <= lastTime) return
        lastTime = v.currentTime
        window.clearTimeout(timeout)
        timeout = window.setTimeout(() => setFailed(true), 10000)
      }
      v.addEventListener('timeupdate', progress)
      if (v.error) setFailed(true)
      return () => {
        window.clearTimeout(timeout)
        v.removeEventListener('timeupdate', progress)
      }
    }
    let timer = window.setTimeout(finish, 22000)
    const rearm = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(finish, ((v.duration || 22) / rate) * 1000 + 2500)
    }
    if (v.duration) rearm()
    v.addEventListener('loadedmetadata', rearm)
    return () => {
      window.clearTimeout(timer)
      v.removeEventListener('loadedmetadata', rearm)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  useEffect(() => {
    if (!failed || doneRef.current) return
    if (zoomToHouse && attempt === 0) {
      setReady(false)
      setNeedTap(false)
      setFailed(false)
      setAttempt(1)
      return
    }
    finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed])

  return (
    <div
      className="cutscene"
      onClick={(e) => {
        e.stopPropagation()
        if (needTap) {
          const v = ref.current
          if (v) {
            v.muted = false
            v.volume = 1
            void v.play().catch(() => {})
          }
          setNeedTap(false)
          return
        }
        finish()
      }}
    >
      <video
        key={attempt}
        ref={ref}
        className={`cutscene__video${zooming ? ' cutscene__video--house' : ''}`}
        style={{ opacity: ready ? 1 : 0 }}
        src={src}
        autoPlay
        preload="auto"
        playsInline
        onEnded={enterEnding}
        onLoadedData={() => setReady(true)}
        onPlaying={() => setReady(true)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget
          if (!zoomToHouse && !doneRef.current && !holdCard && v.duration && v.currentTime > v.duration - 0.8) {
            if (endHold > 0) enterEnding()
            else setFadeOut(true)
          }
        }}
        onError={() => setFailed(true)}
      />
      {text && showText && <div className="cutscene__text">{text}</div>}
      {holdCard && text && (
        <div className="cutscene__card">
          <p className="cutscene__card-text">{text}</p>
        </div>
      )}
      {fadeOut && (
        <div className="cutscene__veil is-out" style={{ animationDuration: `${FADE_OUT}ms` }} />
      )}
      <span className="cutscene__skip" style={{ opacity: fadeOut ? 0 : 1 }}>
        {needTap ? '点击开启声音' : '点击跳过'}
      </span>
    </div>
  )
}
