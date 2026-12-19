import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { Cd, Headphones, Mp3Player, Note, PuffyHeart, Star } from './models.tsx'
import { StudioLights } from './Studio.tsx'

const damp = THREE.MathUtils.damp

export const HERO_CAMERA = { position: [0, 0, 8.4] as [number, number, number], fov: 28 }

/** Pointer position over the whole window, -1..1, shared by the scene. */
const pointer = { x: 0, y: 0 }

function Floater({
  children,
  phase = 0,
  amp = 0.08,
  speed = 0.9,
  depth = 1,
  spin = 0.15,
  still,
}: {
  children: ReactNode
  phase?: number
  amp?: number
  speed?: number
  depth?: number
  spin?: number
  still: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((st, dt) => {
    const g = ref.current
    if (!g || still) return
    const t = st.clock.elapsedTime + phase
    g.position.y = Math.sin(t * speed) * amp
    g.rotation.z = Math.sin(t * speed * 0.7) * spin * 0.5
    g.rotation.y = Math.sin(t * speed * 0.5) * spin
    // Parallax: nearer objects drift a touch more with the cursor.
    g.position.x = damp(g.position.x, pointer.x * 0.08 * depth, 3, dt)
  })
  return <group ref={ref}>{children}</group>
}

function PlayerRig({ still }: { still: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const born = useRef<number | null>(null)
  useFrame((st, dt) => {
    const g = ref.current
    if (!g) return
    const t = st.clock.elapsedTime
    if (born.current === null) born.current = t
    // Gentle pop-in on first frames
    const age = Math.min(1, (t - born.current) / 0.9)
    const ease = 1 - Math.pow(1 - age, 3)
    g.scale.setScalar(still ? 1 : 0.86 + 0.14 * ease)
    if (still) return
    const idleY = Math.sin(t * 0.35) * 0.22
    g.rotation.y = damp(g.rotation.y, -0.3 + idleY + pointer.x * 0.35, 2.5, dt)
    g.rotation.x = damp(g.rotation.x, 0.06 - pointer.y * 0.16, 2.5, dt)
    g.rotation.z = Math.sin(t * 0.5) * 0.025
    g.position.y = Math.sin(t * 0.9) * 0.09 + 0.06
  })
  return (
    <group ref={ref} rotation={[0.06, -0.3, 0]}>
      <Mp3Player live />
    </group>
  )
}

/** Pull the camera back on narrow canvases so the floating toys stay in frame. */
function FitCamera() {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const halfW = 2.45 // world units that must fit on each side
    const need = halfW / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (size.width / size.height))
    cam.position.z = Math.max(HERO_CAMERA.position[2], need)
    cam.updateProjectionMatrix()
  }, [camera, size])
  return null
}

/** Everything inside the hero canvas (also used by the asset studio for previews). */
export function HeroContents({ dark, still }: { dark: boolean; still: boolean }) {
  return (
    <>
      <StudioLights dark={dark} />
      <PlayerRig still={still} />
      <group position={[0, 0, 0]}>
        <Floater still={still} phase={0.4} depth={-0.6}>
          <Headphones position={[-1.85, -0.95, -0.9]} rotation={[0.25, 0.55, 0.28]} scale={0.6} />
        </Floater>
        <Floater still={still} phase={1.8} amp={0.12} speed={1.1} depth={1.4}>
          <Note position={[1.62, 1.2, 0.4]} rotation={[0, -0.3, -0.18]} scale={0.52} />
        </Floater>
        <Floater still={still} phase={3.1} amp={0.1} depth={-0.4} spin={0.4}>
          <Star position={[-1.6, 1.32, -0.5]} rotation={[0.2, 0.3, 0.2]} scale={0.42} />
        </Floater>
        <Floater still={still} phase={2.4} amp={0.07} speed={0.7} depth={-0.8}>
          <Cd position={[1.7, -1.15, -0.8]} rotation={[0.35, -0.6, 0.2]} scale={0.72} />
        </Floater>
        <Floater still={still} phase={0.9} amp={0.1} speed={1.3} depth={1.8}>
          <PuffyHeart position={[1.3, 0.1, 0.9]} rotation={[0, -0.4, 0.25]} scale={0.26} />
        </Floater>
      </group>
      <ContactShadows
        position={[0, -1.72, 0]}
        opacity={dark ? 0.6 : 0.38}
        scale={7}
        blur={2.6}
        far={3.2}
        resolution={512}
        color={dark ? '#000000' : '#9c4a70'}
      />
    </>
  )
}

export default function HeroScene({ dark, onReady }: { dark: boolean; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && document.visibilityState === 'visible'))
    if (wrap.current) io.observe(wrap.current)
    const onVis = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('pointermove', onMove)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      document.body.style.cursor = ''
    }
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={!visible ? 'never' : still ? 'demand' : 'always'}
        dpr={[1, 1.75]}
        camera={{ position: HERO_CAMERA.position, fov: HERO_CAMERA.fov }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: dark ? 0.95 : 1.05 }}
        onCreated={() => onReady?.()}
        aria-label="A cute 3D MP3 player. Hover the click wheel and press its buttons."
      >
        <FitCamera />
        <HeroContents dark={dark} still={still} />
      </Canvas>
    </div>
  )
}
