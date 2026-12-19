import { Component, Suspense, lazy, useState, type ReactNode } from 'react'
import { useResolvedTheme } from '../hooks/useTheme.ts'

const HeroScene = lazy(() => import('../three/HeroScene.tsx'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

class Fallback extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * The live 3D MP3 player. A pre-rendered still of the same model shows
 * instantly; the WebGL scene loads in the background and cross-fades in.
 * Without WebGL, the still simply stays.
 */
export function HeroPlayer() {
  const theme = useResolvedTheme()
  const [webgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const live = webgl && !failed

  return (
    <div className="relative h-full w-full">
      {/* soft spotlight on the "shelf" */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent-soft)_55%,transparent),transparent)] dark:bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_22%,transparent),transparent)]" />
      <img
        src="/assets/3d/player.webp"
        alt={live ? '' : 'A cute pink 3D MP3 player'}
        aria-hidden={live || undefined}
        draggable={false}
        className={`absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-700 ${ready && live ? 'opacity-0' : 'opacity-100'}`}
      />
      {live && (
        <Fallback onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
              <HeroScene dark={theme === 'dark'} onReady={() => window.setTimeout(() => setReady(true), 120)} />
            </div>
          </Suspense>
        </Fallback>
      )}
    </div>
  )
}
