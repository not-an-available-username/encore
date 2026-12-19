/**
 * LRC parser. Supports:
 *  - line timestamps:            [mm:ss.xx] text
 *  - several stamps on one line: [00:12.00][01:30.00] chorus
 *  - global offset tag:          [offset:+250]  (milliseconds, positive = earlier)
 *  - enhanced word timestamps:   [00:12.00] <00:12.00>Hello <00:12.50>world
 */

export interface LyricWord {
  time: number
  text: string
}

export interface LyricLine {
  /** Seconds from the start of the track */
  time: number
  text: string
  /** Word-level timing, when the source provides it */
  words?: LyricWord[]
}

const STAMP = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g
const WORD_STAMP = /<(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)>/g

function toSeconds(min: string, sec: string): number {
  return Number(min) * 60 + Number(sec.replace(':', '.'))
}

export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = []
  let offset = 0
  for (const raw of lrc.split(/\r?\n/)) {
    const off = raw.match(/^\[offset:\s*([+-]?\d+)\s*\]/i)
    if (off) {
      offset = Number(off[1]) / 1000
      continue
    }
    const stamps: number[] = []
    STAMP.lastIndex = 0
    let m: RegExpExecArray | null
    let end = 0
    while ((m = STAMP.exec(raw)) && m.index === end) {
      stamps.push(toSeconds(m[1], m[2]))
      end = STAMP.lastIndex
    }
    if (!stamps.length) continue
    const body = raw.slice(end)
    let words: LyricWord[] | undefined
    if (WORD_STAMP.test(body)) {
      words = []
      const parts = body.split(WORD_STAMP)
      // split() with 2 capture groups yields [pre, min, sec, text, min, sec, text, ...]
      for (let i = 1; i + 2 < parts.length + 1; i += 3) {
        const text = parts[i + 2] ?? ''
        if (text.trim()) words.push({ time: toSeconds(parts[i], parts[i + 1]), text })
      }
      if (!words.length) words = undefined
    }
    WORD_STAMP.lastIndex = 0
    const text = body.replace(WORD_STAMP, '').replace(/\s+/g, ' ').trim()
    for (const t of stamps) lines.push({ time: t, text, words: words && stamps.length === 1 ? words : undefined })
  }
  lines.sort((a, b) => a.time - b.time)
  if (offset) for (const l of lines) l.time = Math.max(0, l.time - offset)
  return lines
}

export function plainToLines(plain: string): string[] {
  return plain
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
}

/** Index of the last line whose time is <= t (or -1 before the first line). */
export function activeIndex(lines: LyricLine[], t: number): number {
  let lo = 0
  let hi = lines.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].time <= t) {
      ans = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return ans
}

/** Serialize lines back into LRC (used to store tap-synced lyrics). */
export function toLrc(lines: LyricLine[]): string {
  return lines
    .map((l) => {
      const m = Math.floor(l.time / 60)
      const s = (l.time % 60).toFixed(2).padStart(5, '0')
      return `[${String(m).padStart(2, '0')}:${s}]${l.text}`
    })
    .join('\n')
}
