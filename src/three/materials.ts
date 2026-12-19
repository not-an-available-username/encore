import * as THREE from 'three'

/**
 * The toy universe's material library. Every 3D object (the live hero
 * player and the pre-rendered accessories) draws from these, so they look
 * like they came out of the same factory.
 */
export const PALETTE = {
  strawberry: '#ffb1cd', // primary casing
  strawberryDeep: '#f27aa9',
  cream: '#fff6ec',
  butter: '#ffe08f',
  lavender: '#cdbdff',
  sky: '#b5dcff',
  mint: '#bdeed6',
  plum: '#4a2238',
  ink: '#2a1420',
  chrome: '#f4dce6',
}

const cache = new Map<string, THREE.Material>()
function memo<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined
  if (!m) {
    m = make()
    cache.set(key, m)
  }
  return m
}

/** Glossy pastel ABS plastic with a light clear coat. */
export const plastic = (color: string, rough = 0.36) =>
  memo(`plastic-${color}-${rough}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      clearcoat: 0.75,
      clearcoatRoughness: 0.2,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  )

/** Matte soft-touch silicone (no clear coat, broad sheen). */
export const silicone = (color: string) =>
  memo(`silicone-${color}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.68,
      sheen: 0.8,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  )

/** Translucent candy acrylic. */
export const acrylic = (color: string, opacity = 1) =>
  memo(`acrylic-${color}-${opacity}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.12,
      transmission: 0.72,
      thickness: 0.6,
      ior: 1.45,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      attenuationColor: new THREE.Color(color),
      attenuationDistance: 0.8,
      transparent: opacity < 1,
      opacity,
    }),
  )

/** Brushed rose-gold metal. */
export const metal = (color: string = PALETTE.chrome, rough = 0.3) =>
  memo(`metal-${color}-${rough}`, () =>
    new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, clearcoat: 0.3 }),
  )

/** Glossy dark lacquer for bezels, holes and grilles. */
export const lacquer = (color: string = PALETTE.ink) =>
  memo(`lacquer-${color}`, () =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  )

/** Rainbow-sheen disc surface. */
export const iridescent = () =>
  memo('iridescent', () =>
    new THREE.MeshPhysicalMaterial({
      color: '#f3eeff',
      metalness: 0.85,
      roughness: 0.16,
      iridescence: 1,
      iridescenceIOR: 1.6,
      iridescenceThicknessRange: [180, 820],
      clearcoat: 1,
    }),
  )

/** Woven fabric (headphone cushions, straps). */
export const fabric = (color: string) =>
  memo(`fabric-${color}`, () =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.92,
      sheen: 1,
      sheenRoughness: 0.3,
      sheenColor: new THREE.Color('#fff4fa'),
    }),
  )
