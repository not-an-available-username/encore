import * as THREE from 'three'

/** What the little LCD on the player is showing. Mutated in place, read every frame. */
export interface ScreenState {
  playing: boolean
  track: number
  /** seconds since a heart was pressed (Infinity = none) */
  heartAge: number
  /** seconds since the last track change */
  trackAge: number
}

export const SCREEN_W = 640
export const SCREEN_H = 456

const FONT = "'Fredoka', 'Nunito', ui-rounded, sans-serif"

export function createScreen() {
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN_W
  canvas.height = SCREEN_H
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { canvas, texture, ctx: canvas.getContext('2d')! }
}

function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.42)
  ctx.bezierCurveTo(x - s * 0.08, y + s * 0.33, x - s * 0.5, y + s * 0.08, x - s * 0.5, y - s * 0.17)
  ctx.bezierCurveTo(x - s * 0.5, y - s * 0.38, x - s * 0.33, y - s * 0.48, x - s * 0.24, y - s * 0.48)
  ctx.bezierCurveTo(x - s * 0.1, y - s * 0.48, x - s * 0.02, y - s * 0.4, x, y - s * 0.3)
  ctx.bezierCurveTo(x + s * 0.02, y - s * 0.4, x + s * 0.1, y - s * 0.48, x + s * 0.24, y - s * 0.48)
  ctx.bezierCurveTo(x + s * 0.33, y - s * 0.48, x + s * 0.5, y - s * 0.38, x + s * 0.5, y - s * 0.17)
  ctx.bezierCurveTo(x + s * 0.5, y + s * 0.08, x + s * 0.08, y + s * 0.33, x, y + s * 0.42)
  ctx.closePath()
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

const PLUM = '#5b2a45'
const PINK = '#f06aa5'
const SCREEN_TINTS: [string, string][] = [
  ['#fff4f9', '#ffd6e8'],
  ['#fffaf0', '#ffe7b8'],
  ['#f8f4ff', '#dfd3ff'],
  ['#f1f9ff', '#cfe6ff'],
  ['#f2fff8', '#cdf1df'],
]

/**
 * Draws the player's tiny UI: a status bar, a chibi face that sings along,
 * an equalizer, and a progress bar. Pure canvas, redrawn ~30 times a second.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, t: number, s: ScreenState) {
  const W = SCREEN_W
  const H = SCREEN_H
  const [top, bottom] = SCREEN_TINTS[((s.track % SCREEN_TINTS.length) + SCREEN_TINTS.length) % SCREEN_TINTS.length]
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // Status bar
  ctx.fillStyle = PINK
  heartPath(ctx, 44, 34, 30)
  ctx.fill()
  ctx.fillStyle = PLUM
  ctx.font = `600 30px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('encore', W / 2, 34)
  // battery
  ctx.strokeStyle = PLUM
  ctx.lineWidth = 4
  rr(ctx, W - 92, 20, 56, 28, 9)
  ctx.stroke()
  rr(ctx, W - 34, 28, 6, 12, 3)
  ctx.fillStyle = PLUM
  ctx.fill()
  ctx.fillStyle = '#5cc79a'
  for (let i = 0; i < 3; i++) {
    rr(ctx, W - 86 + i * 16, 26, 12, 16, 4)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(91,42,69,0.12)'
  ctx.fillRect(28, 62, W - 56, 3)

  // Face
  const beat = s.playing ? Math.abs(Math.sin(t * 4.2)) : 0
  const bob = s.playing ? Math.sin(t * 4.2) * 5 : Math.sin(t * 1.4) * 3
  const cx = W / 2
  const cy = 176 + bob
  const blink = !s.playing && t % 4.2 < 0.13
  ctx.strokeStyle = PLUM
  ctx.fillStyle = PLUM
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  for (const dx of [-62, 62]) {
    if (s.playing) {
      ctx.beginPath()
      ctx.arc(cx + dx, cy + 8, 17, Math.PI * 1.15, Math.PI * 1.85)
      ctx.stroke()
    } else if (blink) {
      ctx.beginPath()
      ctx.moveTo(cx + dx - 14, cy)
      ctx.lineTo(cx + dx + 14, cy)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.ellipse(cx + dx, cy, 13, 17, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(cx + dx + 4, cy - 6, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = PLUM
    }
  }
  // blush
  ctx.fillStyle = 'rgba(255,120,170,0.45)'
  for (const dx of [-96, 96]) {
    ctx.beginPath()
    ctx.ellipse(cx + dx, cy + 34, 24, 13, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  // mouth
  ctx.fillStyle = PLUM
  if (s.playing) {
    ctx.beginPath()
    ctx.ellipse(cx, cy + 40, 13, 8 + beat * 12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ff8fbd'
    ctx.beginPath()
    ctx.ellipse(cx, cy + 44 + beat * 6, 8, 3 + beat * 4, 0, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(cx - 11, cy + 32, 11, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.arc(cx + 11, cy + 32, 11, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  }

  // Notes drifting off the face while singing
  if (s.playing) {
    ctx.font = `700 34px ${FONT}`
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.45 + i / 3) % 1
      const x = cx + 150 + Math.sin(p * 6 + i) * 14 - i * 6
      const y = 210 - p * 140
      ctx.globalAlpha = Math.sin(p * Math.PI)
      ctx.fillStyle = i % 2 ? '#a58cf0' : PINK
      ctx.fillText(i % 2 ? '♫' : '♪', x, y)
    }
    ctx.globalAlpha = 1
  }

  // Heart burst
  if (s.heartAge < 1.2) {
    const p = s.heartAge / 1.2
    ctx.globalAlpha = 1 - p
    ctx.fillStyle = PINK
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      heartPath(ctx, cx + Math.cos(a) * (40 + p * 160), cy + Math.sin(a) * (30 + p * 90), 30 + (1 - p) * 10)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  // Equalizer
  const bars = 15
  const bw = 22
  const gap = 12
  const x0 = (W - (bars * bw + (bars - 1) * gap)) / 2
  const base = 350
  for (let i = 0; i < bars; i++) {
    const level = s.playing
      ? 0.25 + 0.75 * Math.abs(Math.sin(t * (2.2 + (i % 5) * 0.55) + i * 1.7)) * (0.6 + 0.4 * Math.sin(t * 1.3 + i))
      : 0.08 + 0.04 * Math.sin(t + i)
    const h = 12 + level * 58
    const bg = ctx.createLinearGradient(0, base - 70, 0, base)
    bg.addColorStop(0, '#b79cff')
    bg.addColorStop(1, PINK)
    ctx.fillStyle = bg
    rr(ctx, x0 + i * (bw + gap), base - h, bw, h, 8)
    ctx.fill()
  }

  // Track + progress
  const label = `Track ${String(((s.track % 99) + 99) % 99 + 1).padStart(2, '0')}`
  ctx.fillStyle = PLUM
  ctx.font = `600 26px ${FONT}`
  ctx.textAlign = 'left'
  const slide = Math.min(1, s.trackAge * 3)
  ctx.globalAlpha = slide
  ctx.fillText(label, 34 + (1 - slide) * 24, 386)
  ctx.globalAlpha = 1
  const prog = ((t * (s.playing ? 0.035 : 0)) + s.track * 0.17) % 1
  const secs = Math.floor(prog * 214)
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(91,42,69,0.7)'
  ctx.fillText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, W - 34, 386)
  ctx.fillStyle = 'rgba(91,42,69,0.16)'
  rr(ctx, 34, 414, W - 68, 12, 6)
  ctx.fill()
  ctx.fillStyle = PINK
  rr(ctx, 34, 414, Math.max(12, (W - 68) * prog), 12, 6)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = PINK
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(34 + Math.max(6, (W - 68) * prog), 420, 11, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // LCD pixel grid + vignette for a physical screen feel
  ctx.fillStyle = 'rgba(91,42,69,0.035)'
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1)
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(91,42,69,0.16)')
  ctx.fillStyle = v
  ctx.fillRect(0, 0, W, H)
}
