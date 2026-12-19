import { useEffect, useRef } from 'react'
import type { PlayerControls } from './useYouTubePlayer.ts'

interface Opts {
  controls: PlayerControls
  getTime: () => number
  volume: number
  toggleFullscreen: () => void
  next: () => void
  nudgeOffset: (delta: number) => void
  toggleVideo: () => void
  disabled?: boolean
}

/**
 * Space/K play-pause · ←/→ seek · ↑/↓ volume · F full screen · M mute ·
 * N next · [ ] lyric timing · V video size. Esc leaves full screen natively.
 */
export function usePlayerShortcuts(opts: Opts) {
  const ref = useRef(opts)
  ref.current = opts

  useEffect(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.isContentEditable ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLInputElement && t.type !== 'range' && t.type !== 'checkbox'))

    const onKeyDown = (e: KeyboardEvent) => {
      const o = ref.current
      if (o.disabled || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      const onRange = e.target instanceof HTMLInputElement && e.target.type === 'range'
      const key = e.key
      let handled = true
      switch (key) {
        case ' ':
        case 'k':
        case 'K':
          if (e.repeat) break
          o.controls.toggle()
          break
        case 'ArrowLeft':
          if (onRange) return
          o.controls.seekBy(e.shiftKey ? -10 : -5)
          break
        case 'ArrowRight':
          if (onRange) return
          o.controls.seekBy(e.shiftKey ? 10 : 5)
          break
        case 'ArrowUp':
          if (onRange) return
          o.controls.setVolume(o.volume + 5)
          break
        case 'ArrowDown':
          if (onRange) return
          o.controls.setVolume(o.volume - 5)
          break
        case 'f':
        case 'F':
          o.toggleFullscreen()
          break
        case 'm':
        case 'M':
          o.controls.toggleMute()
          break
        case 'n':
        case 'N':
          o.next()
          break
        case '[':
          o.nudgeOffset(-0.5)
          break
        case ']':
          o.nudgeOffset(0.5)
          break
        case 'v':
        case 'V':
          o.toggleVideo()
          break
        default:
          handled = false
      }
      if (handled) e.preventDefault()
    }
    // A focused button would otherwise also "click" on Space key-up.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && e.target instanceof HTMLButtonElement && !ref.current.disabled) e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])
}
