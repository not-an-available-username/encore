import * as THREE from 'three'

/** Traces a rounded rectangle centred on (cx, cy) into a Shape or Path. */
export function traceRoundedRect<T extends THREE.Path>(p: T, w: number, h: number, r: number, cx = 0, cy = 0): T {
  r = Math.min(r, w / 2, h / 2)
  const x = cx - w / 2
  const y = cy - h / 2
  p.moveTo(x + r, y)
  p.lineTo(x + w - r, y)
  p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  p.lineTo(x + w, y + h - r)
  p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  p.lineTo(x + r, y + h)
  p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  p.lineTo(x, y + r)
  p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return p
}

export const roundedRect = (w: number, h: number, r: number) => traceRoundedRect(new THREE.Shape(), w, h, r)

/** Classic heart, roughly 1 unit wide, centred. */
export function heartShape(size = 1) {
  const s = new THREE.Shape()
  const k = size / 1.0
  s.moveTo(0, -0.42 * k)
  s.bezierCurveTo(-0.08 * k, -0.33 * k, -0.5 * k, -0.08 * k, -0.5 * k, 0.17 * k)
  s.bezierCurveTo(-0.5 * k, 0.38 * k, -0.33 * k, 0.48 * k, -0.24 * k, 0.48 * k)
  s.bezierCurveTo(-0.1 * k, 0.48 * k, -0.02 * k, 0.4 * k, 0, 0.3 * k)
  s.bezierCurveTo(0.02 * k, 0.4 * k, 0.1 * k, 0.48 * k, 0.24 * k, 0.48 * k)
  s.bezierCurveTo(0.33 * k, 0.48 * k, 0.5 * k, 0.38 * k, 0.5 * k, 0.17 * k)
  s.bezierCurveTo(0.5 * k, -0.08 * k, 0.08 * k, -0.33 * k, 0, -0.42 * k)
  return s
}

/** Five-point star with softly rounded tips. */
export function starShape(outer = 0.5, inner = 0.24, points = 5) {
  const s = new THREE.Shape()
  const n = points * 2
  const pts: THREE.Vector2[] = []
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (i / n) * Math.PI * 2
    const r = i % 2 === 0 ? outer : inner
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r))
  }
  // Round each corner with a quadratic curve between edge midpoints.
  const mid = (a: THREE.Vector2, b: THREE.Vector2, t = 0.5) => a.clone().lerp(b, t)
  const start = mid(pts[n - 1], pts[0], 0.75)
  s.moveTo(start.x, start.y)
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const nx = pts[(i + 1) % n]
    const prev = pts[(i - 1 + n) % n]
    const a = mid(prev, p, i % 2 === 0 ? 0.78 : 0.7)
    const b = mid(p, nx, i % 2 === 0 ? 0.22 : 0.3)
    s.lineTo(a.x, a.y)
    s.quadraticCurveTo(p.x, p.y, b.x, b.y)
  }
  return s
}

export function triangleShape(w: number, h: number, r = 0.012) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2, -r / 2)
  s.quadraticCurveTo(w / 2 + r, 0, w / 2, r / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  return s
}

/**
 * Extrude a shape with a soft bevel, centred on z = 0. The front face sits
 * at z = depth / 2 + bevel.
 */
export function puffy(shape: THREE.Shape | THREE.Shape[], depth: number, bevel: number, segments = 8, curveSegments = 40) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    curveSegments,
  })
  g.translate(0, 0, -depth / 2)
  g.computeVertexNormals()
  return g
}

/**
 * Lathe profile (x = radius, y = height) for a ring or disc with rounded
 * top edges. ri = 0 gives a solid button.
 */
export function roundedRingProfile(ri: number, ro: number, h: number, r: number, segs = 10) {
  const pts: THREE.Vector2[] = []
  if (ri > 0) {
    pts.push(new THREE.Vector2(ri, -0.01))
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI - (i / segs) * (Math.PI / 2)
      pts.push(new THREE.Vector2(ri + r + Math.cos(a) * r, h - r + Math.sin(a) * r))
    }
  } else {
    pts.push(new THREE.Vector2(0.0001, h))
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI / 2 - (i / segs) * (Math.PI / 2)
    pts.push(new THREE.Vector2(ro - r + Math.cos(a) * r, h - r + Math.sin(a) * r))
  }
  pts.push(new THREE.Vector2(ro, -0.01))
  // Lathe faces point outward when the profile runs bottom-outside → top → inside.
  return pts.reverse()
}

/** A domed cap: flat-ish top that rolls over into the side. */
export function domeProfile(radius: number, height: number, skirt = 0.02, segs = 16) {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2)
    // Superellipse quarter gives a pillowy, button-like silhouette.
    const x = radius * Math.pow(Math.sin(a), 0.55)
    const y = height * Math.pow(Math.cos(a), 0.55)
    pts.push(new THREE.Vector2(Math.max(x, 0.0001), y))
  }
  pts.push(new THREE.Vector2(radius, -skirt))
  return pts.reverse()
}

/** A capsule-shaped extrusion (pill), centred, lying along x. */
export function pillShape(len: number, thick: number) {
  return roundedRect(len, thick, thick / 2)
}
