import { useEffect, useState } from 'react'
import { useStore } from '../store.ts'

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

/** Resolved theme ('light' | 'dark'), applied to <html data-theme>. */
export function useApplyTheme() {
  const pref = useStore((s) => s.theme)
  const [system, setSystem] = useState<'light' | 'dark'>(() => (media().matches ? 'dark' : 'light'))

  useEffect(() => {
    const m = media()
    const on = () => setSystem(m.matches ? 'dark' : 'light')
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  const theme = pref === 'system' ? system : pref
  useEffect(() => {
    const root = document.documentElement
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d080b' : '#fff6f3')
    if (root.dataset.theme === theme) return
    // Switch instantly instead of cross-fading every color.
    root.classList.add('theme-switching')
    root.dataset.theme = theme
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
  }, [theme])
  return theme
}

export function useResolvedTheme(): 'light' | 'dark' {
  const pref = useStore((s) => s.theme)
  if (pref !== 'system') return pref
  return media().matches ? 'dark' : 'light'
}
