import { useCallback, useEffect, useState, type RefObject } from 'react'

export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false)
  const supported = typeof document !== 'undefined' && !!document.fullscreenEnabled

  useEffect(() => {
    const onChange = () => setActive(document.fullscreenElement === ref.current && !!ref.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [ref])

  // Leave full screen when the player unmounts.
  useEffect(() => () => void (document.fullscreenElement && document.exitFullscreen().catch(() => {})), [])

  const toggle = useCallback(() => {
    if (!supported) return
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else ref.current?.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
  }, [ref, supported])

  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  return { active, supported, toggle, exit }
}
