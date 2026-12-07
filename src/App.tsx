import { useEffect, useState } from 'react'
import { Title } from './scenes/Title'
import { StoryPlayer } from './scenes/StoryPlayer'
import { ACTS, PRELOAD } from './story'
import { clearSave, loadSave, saveProgress } from './save'
import { sound } from './audio'
import type { ActId } from './types'

export default function App() {
  const [phase, setPhase] = useState<'title' | 'story'>('title')
  const [act, setAct] = useState<ActId>('prologue')
  const [step, setStep] = useState(0)
  const [resume, setResume] = useState<{ act: ActId; step: number } | null>(null)

  useEffect(() => {
    const saved = loadSave()
    if (saved && saved.phase === 'story') setResume({ act: saved.act, step: saved.step })
    // 标题页就把镜头全部拉进来，避免进演出时黑屏
    for (const src of PRELOAD) {
      const img = new Image()
      img.src = src
    }
  }, [])

  function begin(nextAct: ActId, nextStep: number) {
    sound.unlock()
    setAct(nextAct)
    setStep(nextStep)
    setPhase('story')
  }

  function finish() {
    if (act === 'prologue') {
      // 序章的章节卡之后直接进第一关
      begin('ch1', 0)
      saveProgress({ phase: 'story', act: 'ch1', step: 0 })
      setResume({ act: 'ch1', step: 0 })
      return
    }
    if (act === 'ch5') {
      begin('ch6', 0)
      saveProgress({ phase: 'story', act: 'ch6', step: 0 })
      setResume({ act: 'ch6', step: 0 })
      return
    }
    if (act === 'ch4') {
      begin('ch5', 0)
      saveProgress({ phase: 'story', act: 'ch5', step: 0 })
      setResume({ act: 'ch5', step: 0 })
      return
    }
    if (act === 'ch3') {
      begin('ch4', 0)
      saveProgress({ phase: 'story', act: 'ch4', step: 0 })
      setResume({ act: 'ch4', step: 0 })
      return
    }
    if (act === 'ch2') {
      begin('ch3', 0)
      saveProgress({ phase: 'story', act: 'ch3', step: 0 })
      setResume({ act: 'ch3', step: 0 })
      return
    }
    if (act === 'ch1') {
      // 第一关结算之后接着进第二关
      begin('ch2', 0)
      saveProgress({ phase: 'story', act: 'ch2', step: 0 })
      setResume({ act: 'ch2', step: 0 })
      return
    }
    clearSave()
    setResume(null)
    setStep(0)
    sound.stopAll()
    setPhase('title')
  }

  if (phase === 'title') {
    return (
      <div className="app">
        <Title
          hasSave={Boolean(resume)}
          onStart={() => {
            clearSave()
            setResume(null)
            begin('prologue', 0)
          }}
          onContinue={() => resume && begin(resume.act, resume.step)}
          onPick={(nextAct) => {
            clearSave()
            setResume(null)
            begin(nextAct, 0)
          }}
        />
      </div>
    )
  }

  return (
    <div className="app">
      <StoryPlayer
        key={act}
        steps={ACTS[act]}
        act={act}
        startAt={step}
        settleBg
        onPersist={(next) => {
          setStep(next)
          setResume({ act, step: next })
          saveProgress({ phase: 'story', act, step: next })
        }}
        onComplete={finish}
        onExit={() => {
          sound.stopAll()
          setResume({ act, step })
          setPhase('title')
        }}
      />
    </div>
  )
}
