import { useStore } from '../store.ts'
import { useResolvedTheme } from '../hooks/useTheme.ts'
import { MoonIcon, SunIcon } from './Icons.tsx'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useResolvedTheme()
  const setTheme = useStore((s) => s.setTheme)
  const dark = theme === 'dark'
  return (
    <button
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={`key key-sm grid h-10 w-10 place-items-center rounded-full text-accent ${className}`}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
