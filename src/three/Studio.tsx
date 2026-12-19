import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Warm, soft "product photo" lighting shared by every 3D object, so the
 * live hero and the pre-rendered assets match. All local: no HDR download.
 */
export function StudioLights({ dark = false }: { dark?: boolean }) {
  return (
    <>
      <ambientLight intensity={dark ? 0.25 : 0.35} color="#fff1f5" />
      <directionalLight position={[-3, 5, 4]} intensity={dark ? 1.1 : 1.35} color="#fff3e8" />
      <directionalLight position={[4, -1, 3]} intensity={0.35} color="#e8e6ff" />
      <Environment resolution={256} frames={1}>
        <mesh scale={30}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshBasicMaterial color={dark ? '#3a2530' : '#f6e4ec'} side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.2} position={[-6, 1, 3]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color="#fff0f6" />
        <Lightformer form="rect" intensity={1.4} position={[6, 0, 2]} rotation-y={-Math.PI / 2} scale={[4, 6, 1]} color="#ece9ff" />
        <Lightformer form="circle" intensity={2.5} position={[2, 3, 6]} scale={2.5} color="#fff6e0" />
        <Lightformer form="rect" intensity={0.8} position={[0, -5, 1]} rotation-x={-Math.PI / 2} scale={[10, 4, 1]} color="#ffd6e6" />
      </Environment>
    </>
  )
}
