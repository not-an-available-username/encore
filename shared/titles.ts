/**
 * Helpers for turning messy YouTube video titles into a clean
 * "artist / track" pair. Shared by the server (lyrics matching)
 * and the client (display).
 */

const NOISE_WORDS = [
  'official',
  'video',
  'audio',
  'music video',
  'lyric',
  'lyrics',
  'karaoke',
  'instrumental',
  'visualizer',
  'visualiser',
  'hd',
  'hq',
  '4k',
  'mv',
  'm/v',
  'remaster',
  'remastered',
  'explicit',
  'clean',
  'color coded',
  'with lyrics',
  'sing along',
  'sing-along',
  'version',
  'performance',
]

const BRACKETS = /[([{【「『]([^)\]}】」』]*)[)\]}】」』]/g

/** Remove "(Official Video)", "[Lyrics]", "| Vevo" style noise. */
export function stripNoise(title: string): string {
  let t = title
  // Bracketed segments that contain noise words are dropped entirely.
  t = t.replace(BRACKETS, (whole, inner: string) => {
    const lower = inner.toLowerCase()
    return NOISE_WORDS.some((w) => lower.includes(w)) ? ' ' : whole
  })
  // Anything after a pipe or bullet is almost always channel branding.
  t = t.split(/\s[|•·]\s/)[0]
  // Trailing unbracketed noise: "Song - Lyrics", "Song Official Audio"
  t = t.replace(
    /\s[-–—]?\s*(official\s+)?(music\s+)?(lyric(s)?|audio|video|visuali[sz]er|karaoke( version)?)(\s+video)?\s*$/i,
    '',
  )
  t = t.replace(/\s+/g, ' ').trim()
  return t
}

/** Remove "(feat. X)" / "ft. X" so matching works across catalogs. */
export function stripFeat(s: string): string {
  return s
    .replace(/[([](feat\.?|ft\.?|featuring|with)\s[^)\]]*[)\]]/gi, '')
    .replace(/\s(feat\.?|ft\.?|featuring)\s.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function cleanChannel(channel: string): string {
  return channel
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s*(official|music|records|tv)$/i, '')
    .trim()
}

export interface ParsedTitle {
  artist: string | null
  track: string
}

/**
 * Best-effort parse of "Artist - Track (Official Video)".
 * Falls back to the channel name as the artist (works well for
 * auto-generated "Artist - Topic" channels).
 */
export function parseVideoTitle(title: string, channel?: string): ParsedTitle {
  const cleaned = stripNoise(decodeEntities(title))
  const parts = cleaned.split(/\s+[-–—~]\s+|\s*[-–—]\s+|\s+[-–—]\s*/)
  if (parts.length >= 2) {
    const artist = parts[0].trim()
    const track = parts.slice(1).join(' - ').trim()
    if (artist && track) return { artist, track: track.replace(/^["“']|["”']$/g, '') }
  }
  // "Track" by Artist
  const by = cleaned.match(/^["“](.+)["”]\s+by\s+(.+)$/i)
  if (by) return { artist: by[2].trim(), track: by[1].trim() }
  return {
    artist: channel ? cleanChannel(decodeEntities(channel)) || null : null,
    track: cleaned.replace(/^["“']|["”']$/g, ''),
  }
}

export function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

/** Lowercase, strip accents and punctuation for fuzzy comparison. */
export function normalize(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Token overlap (0..1) of `a` against `b`. */
export function similarity(a: string, b: string): number {
  const ta = new Set(normalize(a).split(' ').filter(Boolean))
  const tb = new Set(normalize(b).split(' ').filter(Boolean))
  if (!ta.size || !tb.size) return 0
  let hit = 0
  for (const t of ta) if (tb.has(t)) hit++
  return hit / Math.max(ta.size, tb.size)
}
