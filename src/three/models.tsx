import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeElements, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { domeProfile, heartShape, puffy, roundedRect, roundedRingProfile, starShape, traceRoundedRect, triangleShape } from './geometry.ts'
import { PALETTE, acrylic, fabric, iridescent, lacquer, metal, plastic, silicone } from './materials.ts'
import { createScreen, drawScreen, type ScreenState } from './screen.ts'

type GroupProps = ThreeElements['group']

const damp = THREE.MathUtils.damp

/* ------------------------------------------------------------------ */
/*  The hero: a chunky chibi MP3 player                                 */
/* ------------------------------------------------------------------ */

// Body: an extruded rounded rectangle with a deep bevel, so the front is
// flat (room for the screen and wheel) while every edge is pillowy.
const CORE_W = 1.62
const CORE_H = 2.62
const BEVEL = 0.15
const CORE_D = 0.46
const FRONT = CORE_D / 2 + BEVEL // z of the front face
const TOP = CORE_H / 2 + BEVEL // y of the top face
const SIDE = CORE_W / 2 + BEVEL
const SCREEN_Y = 0.64
const WHEEL_Y = -0.52

type Zone = 'none' | 'top' | 'right' | 'bottom' | 'left' | 'center'

interface PlayerProps extends GroupProps {
  /** Animate the screen and respond to pointer / clicks */
  live?: boolean
  /** Casing colour */
  color?: string
}

export function Mp3Player({ live = false, color = PALETTE.strawberry, ...props }: PlayerProps) {
  const geo = useMemo(() => {
    const body = puffy(roundedRect(CORE_W, CORE_H, 0.34), CORE_D, BEVEL, 12, 48)
    const frameShape = roundedRect(1.46, 1.1, 0.2)
    frameShape.holes.push(traceRoundedRect(new THREE.Path(), 1.26, 0.9, 0.1))
    const frame = puffy(frameShape, 0.012, 0.018, 6, 40)
    const screen = new THREE.ShapeGeometry(roundedRect(1.27, 0.91, 0.1), 24)
    // Map UVs of the screen shape to 0..1
    const pos = screen.attributes.position
    const uv = new Float32Array(pos.count * 2)
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / 1.27 + 0.5
      uv[i * 2 + 1] = pos.getY(i) / 0.91 + 0.5
    }
    screen.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    const wheel = new THREE.LatheGeometry(roundedRingProfile(0.235, 0.6, 0.06, 0.03, 12), 96)
    const wheelHit = new THREE.RingGeometry(0.235, 0.6, 48)
    const center = new THREE.LatheGeometry(domeProfile(0.2, 0.065), 64)
    const heart = puffy(heartShape(0.11), 0.006, 0.008, 4, 24)
    const tri = puffy(triangleShape(0.07, 0.075), 0.006, 0.008, 4, 12)
    const bar = puffy(roundedRect(0.022, 0.075, 0.011), 0.006, 0.008, 4, 12)
    const grille = new THREE.CylinderGeometry(0.02, 0.02, 0.02, 20)
    const jack = new THREE.CylinderGeometry(0.078, 0.082, 0.05, 40)
    const jackHole = new THREE.CylinderGeometry(0.04, 0.04, 0.052, 32)
    const slot = puffy(roundedRect(0.34, 0.11, 0.055), 0.02, 0.01, 4, 24)
    const knob = new THREE.CapsuleGeometry(0.045, 0.08, 8, 20)
    const sideBtn = new THREE.CapsuleGeometry(0.05, 0.17, 8, 24)
    const ring = new THREE.TorusGeometry(0.085, 0.022, 16, 48)
    const smallRing = new THREE.TorusGeometry(0.05, 0.014, 12, 32)
    const charm = puffy(heartShape(0.34), 0.06, 0.07, 10, 40)
    const nub = new THREE.SphereGeometry(0.06, 24, 16)
    return { body, frame, screen, wheel, wheelHit, center, heart, tri, bar, grille, jack, jackHole, slot, knob, sideBtn, ring, smallRing, charm, nub }
  }, [])

  const screenTex = useMemo(() => createScreen(), [])
  const state = useRef<ScreenState>({ playing: true, track: 0, heartAge: Infinity, trackAge: 9 })
  const hover = useRef<Zone>('none')
  const pressed = useRef<Zone>('none')
  const wheelRef = useRef<THREE.Group>(null)
  const centerRef = useRef<THREE.Mesh>(null)
  const charmRef = useRef<THREE.Group>(null)
  const lastDraw = useRef(-1)

  const screenMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: screenTex.texture,
        emissiveMap: screenTex.texture,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.55,
        roughness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      }),
    [screenTex],
  )

  useEffect(() => {
    drawScreen(screenTex.ctx, 0.6, state.current)
    screenTex.texture.needsUpdate = true
    // Fonts may arrive after the first draw.
    document.fonts?.ready.then(() => {
      drawScreen(screenTex.ctx, 0.6, state.current)
      screenTex.texture.needsUpdate = true
    })
    return () => {
      screenTex.texture.dispose()
      screenMat.dispose()
      Object.values(geo).forEach((g) => g.dispose())
    }
  }, [geo, screenMat, screenTex])

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime
    const s = state.current
    s.heartAge += dt
    s.trackAge += dt
    if (live && t - lastDraw.current > 1 / 30) {
      lastDraw.current = t
      drawScreen(screenTex.ctx, t, s)
      screenTex.texture.needsUpdate = true
    }
    // Click wheel tilts toward the pressed / hovered side, like a real rocker.
    const w = wheelRef.current
    if (w) {
      const z = pressed.current !== 'none' ? pressed.current : hover.current
      const k = pressed.current !== 'none' ? 0.09 : 0.03
      const tx = z === 'top' ? -k : z === 'bottom' ? k : 0
      const ty = z === 'left' ? -k : z === 'right' ? k : 0
      w.rotation.x = damp(w.rotation.x, tx, 18, dt)
      w.rotation.y = damp(w.rotation.y, ty, 18, dt)
      w.position.z = damp(w.position.z, pressed.current !== 'none' && pressed.current !== 'center' ? -0.012 : 0, 18, dt)
    }
    const c = centerRef.current
    if (c) {
      const target = pressed.current === 'center' ? -0.03 : hover.current === 'center' ? -0.008 : 0
      c.position.z = damp(c.position.z, target, 20, dt)
    }
    const ch = charmRef.current
    if (ch) {
      ch.rotation.z = Math.sin(t * 1.7) * 0.12 + Math.sin(t * 0.6) * 0.05
      ch.rotation.x = Math.sin(t * 1.3 + 1) * 0.08
    }
  })

  const zoneFromEvent = (e: ThreeEvent<PointerEvent>): Zone => {
    const p = e.object.worldToLocal(e.point.clone())
    const a = Math.atan2(p.y, p.x)
    if (a > Math.PI / 4 && a < (3 * Math.PI) / 4) return 'top'
    if (a < -Math.PI / 4 && a > (-3 * Math.PI) / 4) return 'bottom'
    return Math.abs(a) <= Math.PI / 4 ? 'right' : 'left'
  }
  const act = (z: Zone) => {
    const s = state.current
    if (z === 'center' || z === 'bottom') s.playing = !s.playing
    else if (z === 'right') (s.track++, (s.trackAge = 0))
    else if (z === 'left') (s.track--, (s.trackAge = 0))
    else if (z === 'top') s.heartAge = 0
  }
  const setCursor = (on: boolean) => {
    if (live) document.body.style.cursor = on ? 'pointer' : ''
  }
  const release = () => {
    pressed.current = 'none'
  }

  const deep = plastic(PALETTE.strawberryDeep, 0.3)
  const iconMat = plastic(PALETTE.strawberryDeep, 0.4)

  return (
    <group {...props}>
      {/* Casing */}
      <mesh geometry={geo.body} material={plastic(color)} castShadow receiveShadow />

      {/* Screen in a glossy bezel */}
      <group position={[0, SCREEN_Y, FRONT]}>
        <mesh geometry={geo.frame} material={lacquer(PALETTE.plum)} position-z={0.012} />
        <mesh
          geometry={geo.screen}
          material={screenMat}
          position-z={0.004}
          onClick={live ? (e) => (e.stopPropagation(), act('top')) : undefined}
        />
      </group>

      {/* Click wheel: soft silicone ring with printed icons + glossy centre button */}
      <group position={[0, WHEEL_Y, FRONT]}>
        <group ref={wheelRef}>
          <mesh geometry={geo.wheel} material={silicone(PALETTE.cream)} rotation-x={Math.PI / 2} />
          <group position-z={0.064}>
            <mesh geometry={geo.heart} material={iconMat} position={[0, 0.42, 0]} />
            <group position={[0, -0.42, 0]}>
              <mesh geometry={geo.tri} material={iconMat} position-x={-0.03} />
              <mesh geometry={geo.bar} material={iconMat} position-x={0.035} />
              <mesh geometry={geo.bar} material={iconMat} position-x={0.07} />
            </group>
            <group position={[0.42, 0, 0]}>
              <mesh geometry={geo.tri} material={iconMat} position-x={-0.025} />
              <mesh geometry={geo.tri} material={iconMat} position-x={0.025} />
              <mesh geometry={geo.bar} material={iconMat} position-x={0.07} />
            </group>
            <group position={[-0.42, 0, 0]} rotation-z={Math.PI}>
              <mesh geometry={geo.tri} material={iconMat} position-x={-0.025} />
              <mesh geometry={geo.tri} material={iconMat} position-x={0.025} />
              <mesh geometry={geo.bar} material={iconMat} position-x={0.07} />
            </group>
          </group>
          {live && (
            <mesh
              geometry={geo.wheelHit}
              position-z={0.07}
              visible={false}
              onPointerMove={(e) => {
                e.stopPropagation()
                hover.current = zoneFromEvent(e)
                setCursor(true)
              }}
              onPointerOut={() => {
                hover.current = 'none'
                release()
                setCursor(false)
              }}
              onPointerDown={(e) => {
                e.stopPropagation()
                pressed.current = zoneFromEvent(e)
              }}
              onPointerUp={(e) => {
                e.stopPropagation()
                if (pressed.current !== 'none') act(pressed.current)
                release()
              }}
            />
          )}
        </group>
        <mesh
          ref={centerRef}
          geometry={geo.center}
          material={deep}
          rotation-x={Math.PI / 2}
          position-z={0}
          onPointerOver={
            live
              ? (e) => {
                  e.stopPropagation()
                  hover.current = 'center'
                  setCursor(true)
                }
              : undefined
          }
          onPointerOut={
            live
              ? () => {
                  hover.current = 'none'
                  release()
                  setCursor(false)
                }
              : undefined
          }
          onPointerDown={live ? (e) => (e.stopPropagation(), (pressed.current = 'center')) : undefined}
          onPointerUp={live ? (e) => (e.stopPropagation(), pressed.current === 'center' && act('center'), release()) : undefined}
        />
      </group>

      {/* Speaker grille */}
      <group position={[0, -1.255, FRONT - 0.006]}>
        {[-2, -1, 0, 1, 2].map((i) => (
          <mesh key={i} geometry={geo.grille} material={lacquer(PALETTE.plum)} position-x={i * 0.085} rotation-x={Math.PI / 2} />
        ))}
      </group>

      {/* Top: headphone jack + hold switch */}
      <group position={[0.46, TOP + 0.012, 0]}>
        <mesh geometry={geo.jack} material={metal()} />
        <mesh geometry={geo.jackHole} material={lacquer()} />
      </group>
      <group position={[-0.36, TOP, 0]} rotation-x={Math.PI / 2}>
        <mesh geometry={geo.slot} material={lacquer(PALETTE.plum)} position-z={-0.006} />
        <mesh geometry={geo.knob} material={plastic(PALETTE.butter, 0.3)} position={[0.07, 0, -0.04]} rotation-z={Math.PI / 2} />
      </group>

      {/* Side buttons */}
      {[0.52, 0.22].map((y) => (
        <mesh key={y} geometry={geo.sideBtn} material={plastic(PALETTE.lavender, 0.32)} position={[SIDE - 0.015, y, 0]} />
      ))}

      {/* Keyring + dangling heart charm */}
      <group position={[-0.86, 1.36, 0]}>
        <mesh geometry={geo.nub} material={plastic(color)} position={[0.05, -0.05, 0]} />
        <mesh geometry={geo.ring} material={metal()} rotation={[0, Math.PI / 2, Math.PI / 4]} position={[-0.04, 0.04, 0]} />
        <group ref={charmRef} position={[-0.1, 0.02, 0]}>
          <mesh geometry={geo.smallRing} material={metal()} position={[0, -0.06, 0]} rotation-y={Math.PI / 2} />
          <mesh geometry={geo.charm} material={acrylic('#ff9cc6')} position={[0, -0.26, 0]} rotation-z={-0.08} />
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Accessories (shared by the hero scene and the pre-rendered assets) */
/* ------------------------------------------------------------------ */

export function Headphones({ color = PALETTE.strawberry, cup = PALETTE.cream, ...props }: GroupProps & { color?: string; cup?: string }) {
  const g = useMemo(() => {
    const arc = (r: number, a0: number, a1: number) =>
      new THREE.CatmullRomCurve3(
        Array.from({ length: 24 }, (_, i) => {
          const a = a0 + ((a1 - a0) * i) / 23
          return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)
        }),
      )
    return {
      band: new THREE.TubeGeometry(arc(0.66, -0.05, Math.PI + 0.05), 96, 0.06, 20),
      pad: new THREE.TubeGeometry(arc(0.585, 0.55, Math.PI - 0.55), 64, 0.055, 20),
      slider: new THREE.CylinderGeometry(0.03, 0.03, 0.3, 20),
      cup: new THREE.LatheGeometry(domeProfile(0.29, 0.17), 64),
      cushion: new THREE.TorusGeometry(0.22, 0.085, 24, 64),
      heart: puffy(heartShape(0.24), 0.02, 0.035, 6, 32),
    }
  }, [])
  return (
    <group {...props}>
      <mesh geometry={g.band} material={plastic(color)} />
      <mesh geometry={g.pad} material={fabric(PALETTE.cream)} position-z={0} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.66, -0.36, 0]}>
          <mesh geometry={g.slider} material={metal()} position-y={0.22} />
          <mesh geometry={g.cup} material={plastic(cup, 0.32)} rotation-z={(-side * Math.PI) / 2} position-x={side * 0.02} />
          <mesh geometry={g.cushion} material={fabric(color)} rotation-y={Math.PI / 2} position-x={-side * 0.02} />
          <mesh geometry={g.heart} material={acrylic(PALETTE.strawberryDeep)} position-x={side * 0.205} rotation-y={(side * Math.PI) / 2} />
        </group>
      ))}
    </group>
  )
}

export function Cd(props: GroupProps) {
  const g = useMemo(
    () => ({
      disc: new THREE.LatheGeometry(roundedRingProfile(0.1, 0.62, 0.03, 0.012, 6), 128),
      label: new THREE.LatheGeometry(roundedRingProfile(0.1, 0.27, 0.036, 0.01, 6), 96),
      hub: new THREE.LatheGeometry(roundedRingProfile(0.06, 0.14, 0.044, 0.012, 6), 64),
    }),
    [],
  )
  return (
    <group {...props}>
      <group rotation-x={Math.PI / 2}>
        <mesh geometry={g.disc} material={iridescent()} />
        <mesh geometry={g.label} material={plastic(PALETTE.strawberry, 0.4)} />
        <mesh geometry={g.hub} material={acrylic(PALETTE.lavender)} />
      </group>
    </group>
  )
}

export function Cassette({ shell = PALETTE.lavender, ...props }: GroupProps & { shell?: string }) {
  const g = useMemo(() => {
    const trap = new THREE.Shape()
    trap.moveTo(-0.62, -0.18)
    trap.lineTo(0.62, -0.18)
    trap.lineTo(0.5, 0.12)
    trap.lineTo(-0.5, 0.12)
    trap.closePath()
    return {
      shell: new RoundedBoxGeometry(1.72, 1.1, 0.22, 6, 0.09),
      label: puffy(roundedRect(1.44, 0.62, 0.07), 0.004, 0.006, 4, 24),
      window: puffy(roundedRect(0.86, 0.26, 0.13), 0.004, 0.006, 4, 32),
      stripe: puffy(roundedRect(1.2, 0.05, 0.025), 0.002, 0.004, 3, 16),
      reel: new THREE.LatheGeometry(roundedRingProfile(0.035, 0.1, 0.02, 0.008, 6), 48),
      tooth: new THREE.BoxGeometry(0.018, 0.04, 0.02),
      trap: puffy(trap, 0.02, 0.012, 4, 8),
      hole: new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20),
      screw: new THREE.SphereGeometry(0.032, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    }
  }, [])
  const front = 0.11
  return (
    <group {...props}>
      <mesh geometry={g.shell} material={plastic(shell, 0.3)} />
      <mesh geometry={g.label} material={plastic(PALETTE.cream, 0.5)} position={[0, 0.13, front]} />
      <mesh geometry={g.stripe} material={plastic(PALETTE.strawberryDeep, 0.4)} position={[0, 0.37, front + 0.01]} />
      <mesh geometry={g.stripe} material={plastic(PALETTE.butter, 0.4)} position={[0, 0.3, front + 0.01]} />
      <mesh geometry={g.window} material={lacquer(PALETTE.plum)} position={[0, 0.08, front + 0.012]} />
      {[-0.27, 0.27].map((x) => (
        <group key={x} position={[x, 0.08, front + 0.02]}>
          <mesh geometry={g.reel} material={plastic('#ffffff', 0.3)} rotation-x={Math.PI / 2} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              geometry={g.tooth}
              material={plastic('#ffffff', 0.3)}
              position={[Math.cos((i / 6) * Math.PI * 2) * 0.03, Math.sin((i / 6) * Math.PI * 2) * 0.03, 0]}
              rotation-z={(i / 6) * Math.PI * 2}
            />
          ))}
        </group>
      ))}
      <mesh geometry={g.trap} material={plastic(shell, 0.4)} position={[0, -0.37, front]} />
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} geometry={g.hole} material={lacquer()} position={[x, -0.42, front + 0.02]} rotation-x={Math.PI / 2} />
      ))}
      {[
        [-0.76, 0.46],
        [0.76, 0.46],
        [-0.76, -0.46],
        [0.76, -0.46],
        [0, -0.46],
      ].map(([x, y]) => (
        <mesh key={`${x}${y}`} geometry={g.screw} material={metal()} position={[x, y, front - 0.002]} rotation-x={Math.PI / 2} />
      ))}
    </group>
  )
}

export function PuffyHeart({ color = '#ff8dbd', glass = true, ...props }: GroupProps & { color?: string; glass?: boolean }) {
  const geo = useMemo(() => puffy(heartShape(1), 0.16, 0.17, 12, 64), [])
  return (
    <group {...props}>
      <mesh geometry={geo} material={glass ? acrylic(color) : plastic(color, 0.3)} />
    </group>
  )
}

export function Star({ color = PALETTE.butter, ...props }: GroupProps & { color?: string }) {
  const geo = useMemo(() => puffy(starShape(0.5, 0.27), 0.1, 0.12, 10, 24), [])
  return (
    <group {...props}>
      <mesh geometry={geo} material={plastic(color, 0.3)} />
    </group>
  )
}

export function Note({ color = PALETTE.strawberryDeep, ...props }: GroupProps & { color?: string }) {
  const g = useMemo(() => {
    const flag = new THREE.Shape()
    flag.moveTo(0, 0)
    flag.bezierCurveTo(0.06, -0.04, 0.3, -0.1, 0.24, -0.42)
    flag.bezierCurveTo(0.22, -0.24, 0.08, -0.2, 0, -0.18)
    flag.closePath()
    return {
      head: new THREE.SphereGeometry(0.2, 40, 24),
      stem: new THREE.CapsuleGeometry(0.038, 0.66, 8, 20),
      flag: puffy(flag, 0.03, 0.03, 6, 24),
    }
  }, [])
  const m = plastic(color, 0.3)
  return (
    <group {...props}>
      <mesh geometry={g.head} material={m} scale={[1, 0.76, 0.66]} rotation-z={0.42} />
      <mesh geometry={g.stem} material={m} position={[0.165, 0.4, 0]} />
      <mesh geometry={g.flag} material={m} position={[0.17, 0.76, 0]} />
    </group>
  )
}

export function Mic(props: GroupProps) {
  const g = useMemo(() => {
    // Dotted grille as a bump map on the mic head
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, 256, 256)
    x.fillStyle = '#000'
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 16; j++) {
        x.beginPath()
        x.arc(i * 8 + 4, j * 16 + 8 + (i % 2) * 4, 2.4, 0, Math.PI * 2)
        x.fill()
      }
    const bump = new THREE.CanvasTexture(c)
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping
    bump.repeat.set(3, 2)
    const handle = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0001, -0.74),
        new THREE.Vector2(0.07, -0.74),
        new THREE.Vector2(0.1, -0.7),
        new THREE.Vector2(0.12, -0.4),
        new THREE.Vector2(0.17, 0.18),
        new THREE.Vector2(0.2, 0.24),
        new THREE.Vector2(0.2, 0.28),
      ],
      64,
    )
    return {
      head: new THREE.SphereGeometry(0.31, 64, 48),
      band: new THREE.TorusGeometry(0.24, 0.045, 20, 64),
      handle,
      switch: puffy(roundedRect(0.07, 0.16, 0.035), 0.01, 0.015, 4, 16),
      headMat: new THREE.MeshPhysicalMaterial({ color: '#f6e3ec', metalness: 1, roughness: 0.38, bumpMap: bump, bumpScale: 2 }),
    }
  }, [])
  return (
    <group {...props}>
      <mesh geometry={g.head} material={g.headMat} position-y={0.52} />
      <mesh geometry={g.band} material={plastic(PALETTE.strawberry)} position-y={0.29} rotation-x={Math.PI / 2} />
      <mesh geometry={g.handle} material={plastic(PALETTE.cream, 0.32)} />
      <mesh geometry={g.switch} material={plastic(PALETTE.butter, 0.3)} position={[0, -0.12, 0.148]} rotation-x={-0.06} />
    </group>
  )
}

export function Speaker({ color = PALETTE.mint, ...props }: GroupProps & { color?: string }) {
  const g = useMemo(
    () => ({
      box: new RoundedBoxGeometry(0.92, 1.3, 0.66, 8, 0.2),
      surround: new THREE.TorusGeometry(0.29, 0.04, 20, 64),
      cone: new THREE.LatheGeometry(
        [new THREE.Vector2(0.28, 0.0), new THREE.Vector2(0.09, -0.07), new THREE.Vector2(0.0001, -0.08)],
        64,
      ),
      cap: new THREE.SphereGeometry(0.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      tweeter: new THREE.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      tRing: new THREE.TorusGeometry(0.12, 0.025, 16, 48),
    }),
    [],
  )
  const front = 0.33
  return (
    <group {...props}>
      <mesh geometry={g.box} material={plastic(color, 0.34)} />
      <group position={[0, -0.18, front]}>
        <mesh geometry={g.surround} material={silicone(PALETTE.plum)} />
        <mesh geometry={g.cone} material={silicone('#6b3a55')} rotation-x={Math.PI / 2} />
        <mesh geometry={g.cap} material={plastic(PALETTE.strawberry)} rotation-x={Math.PI / 2} position-z={-0.04} />
      </group>
      <group position={[0, 0.36, front]}>
        <mesh geometry={g.tRing} material={metal()} />
        <mesh geometry={g.tweeter} material={metal('#f2e6ff', 0.2)} rotation-x={Math.PI / 2} scale-y={0.6} />
      </group>
    </group>
  )
}
