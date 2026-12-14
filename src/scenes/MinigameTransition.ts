import { createContext, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

export const MinigameTransition = createContext<(swap: () => void) => void>((swap) => swap())
export const MINIGAME_REVEAL_MS = 120

export function useMinigameTransition() {
  const curtain = useRef<HTMLDivElement>(null)
  const active = useRef<Animation | null>(null)

  useLayoutEffect(() => () => {
    active.current?.cancel()
    active.current = null
  }, [])

  function transition(swap: () => void) {
    if (active.current) return
    const element = curtain.current
    if (!element || !element.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      swap()
      return
    }

    element.style.pointerEvents = 'auto'
    const cover = element.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 85,
      easing: 'ease-in',
      fill: 'forwards',
    })
    active.current = cover

    const clear = (animation: Animation) => {
      if (active.current !== animation) return
      active.current = null
      animation.cancel()
      element.style.pointerEvents = ''
    }

    void cover.finished.then(() => {
      if (active.current !== cover) return
      try {
        flushSync(swap)
      } catch (error) {
        clear(cover)
        throw error
      }
      if (!element.isConnected) return
      const reveal = element.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: MINIGAME_REVEAL_MS,
        easing: 'ease-out',
        fill: 'both',
      })
      active.current = reveal
      cover.cancel()
      void reveal.finished.then(() => clear(reveal), () => clear(reveal))
    }, () => clear(cover))
  }

  return { curtain, transition }
}
