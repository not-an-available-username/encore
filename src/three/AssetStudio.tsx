/**
 * Dev-only "photo studio" that renders each 3D model to a transparent WebP
 * in public/assets/3d/. Open http://localhost:5173/assets-studio.html while
 * `npm run dev` runs, then click "Render all". The app itself only ships
 * the resulting images (plus the live hero player).
 */
import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { createRoot as createFiberRoot, extend, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Cassette, Cd, Headphones, Mic, Mp3Player, Note, PuffyHeart, Speaker, Star } from './models.tsx'
import { StudioLights } from './Studio.tsx'
import { HERO_CAMERA, HeroContents } from './HeroScene.tsx'
import { PALETTE } from './materials.ts'

interface Shot {
  name: string
  size: number
  node: ReactNode
  /** camera direction (normalised later) */
  dir?: [number, number, number]
  margin?: number
  /** keep this exact camera instead of auto-framing */
  fixed?: { position: [number, number, number]; fov: number }
  /** dev preview only: not one of the shipped assets */
  debug?: boolean
}

const SHOTS: Shot[] = [
  // Still of the hero scene: shown instantly, then cross-faded into the live canvas.
  { name: 'player', size: 900, fixed: HERO_CAMERA, node: <HeroContents dark={false} still /> },
  { name: 'logo', size: 192, node: <Mp3Player rotation={[0.05, -0.38, 0.12]} />, margin: 1.02 },
  { name: 'heart', size: 512, node: <PuffyHeart rotation={[0.1, -0.35, 0.12]} /> },
  { name: 'heart-solid', size: 256, node: <PuffyHeart glass={false} color={PALETTE.strawberryDeep} rotation={[0.1, -0.35, 0.12]} /> },
  { name: 'star', size: 384, node: <Star rotation={[0.2, -0.35, 0.15]} /> },
  { name: 'note', size: 384, node: <Note rotation={[0, -0.4, -0.12]} /> },
  { name: 'note-lavender', size: 384, node: <Note color={PALETTE.lavender} rotation={[0, 0.4, 0.12]} /> },
  { name: 'cd', size: 512, node: <Cd rotation={[0.5, -0.55, 0.15]} /> },
  { name: 'cassette', size: 512, node: <Cassette rotation={[0.18, -0.42, 0.06]} /> },
  { name: 'cassette-pink', size: 512, node: <Cassette shell={PALETTE.strawberry} rotation={[0.18, 0.42, -0.06]} /> },
  { name: 'headphones', size: 512, node: <Headphones rotation={[0.18, -0.5, 0.1]} /> },
  { name: 'mic', size: 512, node: <Mic rotation={[0.1, -0.4, -0.28]} /> },
  { name: 'speaker', size: 512, node: <Speaker rotation={[0.1, -0.45, 0]} /> },
]

const PREVIEWS: Shot[] = [
  { name: 'debug-hero', size: 640, fixed: HERO_CAMERA, debug: true, node: <HeroContents dark={false} still /> },
  { name: 'debug-hero-dark', size: 640, fixed: HERO_CAMERA, debug: true, node: <HeroContents dark still /> },
]

function Framer({ shot, onShot }: { shot: Shot; onShot: (data: string) => void }) {
  const group = useRef<THREE.Group>(null)
  const { camera, gl, advance } = useThree()
  useEffect(() => {
    const g = group.current!
    const cam = camera as THREE.PerspectiveCamera
    if (shot.fixed) {
      cam.fov = shot.fixed.fov
      cam.position.set(...shot.fixed.position)
      cam.lookAt(0, 0, 0)
      cam.updateProjectionMatrix()
    } else {
    const box = new THREE.Box3().setFromObject(g)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    g.position.sub(sphere.center)
    const fov = THREE.MathUtils.degToRad(cam.fov)
    const dist = (sphere.radius * (shot.margin ?? 1.06)) / Math.sin(fov / 2)
    cam.position.set(0, 0, dist)
    cam.near = dist / 20
    cam.far = dist * 4
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    }
    let n = 0
    const id = window.setInterval(() => {
      advance(performance.now())
      if (++n === 6) {
        window.clearInterval(id)
        onShot(gl.domElement.toDataURL('image/webp', 0.9))
      }
    }, 120)
    return () => window.clearInterval(id)
  }, [shot, camera, gl, advance, onShot])
  return <group ref={group}>{shot.node}</group>
}

/**
 * Renders one shot into a fresh canvas. Uses R3F's createRoot with an
 * explicit size, so it works even where ResizeObserver never fires
 * (background tabs, headless panes).
 */
// The bare createRoot API (unlike <Canvas>) needs the THREE catalogue registered.
extend(THREE as unknown as Parameters<typeof extend>[0])

function renderShot(shot: Shot) {
  return new Promise<string>((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = shot.size
    canvas.style.cssText = `width:${shot.size}px;height:${shot.size}px;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/20px 20px`
    document.getElementById('stage')!.replaceChildren(canvas)
    const root = createFiberRoot(canvas)
    root
      .configure({
        size: { width: shot.size, height: shot.size, top: 0, left: 0 },
        dpr: 1,
        frameloop: 'never',
        camera: { fov: 22, position: [0, 0, 8] },
        gl: { preserveDrawingBuffer: true, alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 },
      })
      .then(() => {
        root.render(
          <>
            {!shot.fixed && <StudioLights />}
            <Framer shot={shot} onShot={(d) => resolve(d)} />
          </>,
        )
      })
  })
}

function Studio() {
  const [status, setStatus] = useState('idle')
  const [log, setLog] = useState<string[]>([])

  const run = async (list: Shot[]) => {
    setLog([])
    for (const shot of list) {
      setStatus(`rendering ${shot.name}`)
      const data = await renderShot(shot)
      const name = `${shot.name}.webp`
      const r = await fetch('/__save-asset', { method: 'POST', body: JSON.stringify({ name, data }) })
      setLog((l) => [...l, `${name}: ${r.ok ? 'saved' : 'failed'} (${Math.round((data.length * 3) / 4 / 1024)} KB)`])
    }
    setStatus('done')
  }

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 16 }}>
      <button id="render-all" onClick={() => run(SHOTS)}>
        Render all
      </button>{' '}
      <button id="preview-hero" onClick={() => run(PREVIEWS)}>
        Preview hero scene
      </button>
      <span id="status" style={{ marginLeft: 12 }}>
        {status}
      </span>
      <pre>{log.join('\n')}</pre>
      <div id="stage" />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Studio />
  </StrictMode>,
)
