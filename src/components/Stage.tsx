import { useEffect, useMemo, useRef, useState } from 'react'
import type { Cam, Step } from '../types'

const P = '/assets/prologue/'

const toCss = (cam: Cam) => `translate(${cam.x}%, ${cam.y}%) scale(${cam.scale})`

/* ---------------- 背景层 ---------------- */

function BgLayer({ src, fresh }: { src: string; fresh: boolean }) {
  if (src === 'black' || src === 'white') {
    return <div className={`layer layer--${src}`} />
  }
  return (
    <img
      className={fresh ? 'layer is-fresh' : 'layer'}
      src={src}
      alt=""
      draggable={false}
    />
  )
}

/* ---------------- 光线：心电波形延伸 ---------------- */

const WAVE_D =
  'M -60 450 L 286 450 L 318 332 L 350 604 L 376 450 L 560 450 ' +
  'C 640 450 660 382 740 382 C 820 382 830 468 910 468 ' +
  'C 990 468 1000 358 1080 358 C 1160 358 1180 440 1270 430 ' +
  'C 1360 420 1400 318 1500 300 C 1560 288 1600 280 1668 268'

function WaveformFX() {
  return (
    <svg className="wave" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <path className="wave__glow" d={WAVE_D} pathLength={1000} />
      <path className="wave__core" d={WAVE_D} pathLength={1000} />
    </svg>
  )
}

/* ---------------- 轮廓序列：光线勾出的物件 ---------------- */

const OUTLINES = ['out_bus', 'out_tent', 'out_skewer', 'out_computer', 'out_boat', 'out_house']

function OutlinesFX({ slot = 1250 }: { slot?: number }) {
  return (
    <div className="outlines">
      {OUTLINES.map((name, i) => (
        <img
          key={name}
          className="outlines__item"
          src={`${P}${name}.jpg`}
          alt=""
          draggable={false}
          style={{
            animationDuration: `${slot}ms`,
            animationDelay: `${i * slot}ms`,
          }}
        />
      ))}
    </div>
  )
}

/* ---------------- 黑边 ---------------- */

function Letterbox() {
  return (
    <>
      <div className="letterbox letterbox--top" />
      <div className="letterbox letterbox--bottom" />
    </>
  )
}

/* ---------------- 舞台 ---------------- */

interface StageProps {
  step: Step
  index: number
  skipDip?: boolean
}

export function Stage({ step, index, skipDip = false }: StageProps) {
  const [dip, setDip] = useState(0)
  const prevBg = useRef<string | null>(null)
  const [transform, setTransform] = useState('translate(0%, 0%) scale(1)')
  const [duration, setDuration] = useState(0)

  // 镜头推拉：先落到 from，再在下一帧过渡到 to
  const cam = step.cam
  const camKey = cam ? index : -1
  useEffect(() => {
    if (!cam) return
    setDuration(0)
    setTransform(toCss(cam.from))
    const timer = window.setTimeout(() => {
      setDuration(cam.dur)
      setTransform(toCss(cam.to))
    }, 40)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camKey])

  // 换景：先压黑一帧，再淡入新画面，避免生硬的瞬切
  useEffect(() => {
    if (prevBg.current === null) {
      prevBg.current = step.bg
      return
    }
    if (prevBg.current === step.bg) return
    prevBg.current = step.bg
    setDip(1)
    const t = window.setTimeout(() => setDip(0), 30)
    return () => window.clearTimeout(t)
  }, [step.bg])

  // 硬切：任何背景变化都只渲染当前这一张，上一张直接消失
  const shownLayers = [{ src: step.bg, key: step.bg }]

  const fadeStyle = useMemo(() => {
    if (!step.fadeIn) return null
    return {
      background: step.fadeIn === 'white' ? '#ffffff' : '#000000',
      animationDuration: `${step.fadeMs ?? 700}ms`,
    }
  }, [step.fadeIn, step.fadeMs, index])

  return (
    <div className="stage">
      <div
        className="stage__frame"
        style={{ transform, transitionDuration: `${duration}ms` }}
      >
        {shownLayers.map((layer, i) => (
          <BgLayer
            key={layer.key}
            src={layer.src}
            fresh={false}
          />
        ))}
      </div>

      {step.fx === 'waveform' && <WaveformFX />}
      {step.fx === 'outlines' && <OutlinesFX />}

      {/* 粒子/暗角，让静帧有呼吸感 */}
      <div className="stage__grain" />
      <div className="stage__vignette" />

      {!skipDip && <div key={step.bg} className="stage__dip" />}

      {fadeStyle && <div key={`fade-${index}`} className="stage__fade" style={fadeStyle} />}
      {step.letterbox && <Letterbox />}
    </div>
  )
}
