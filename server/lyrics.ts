/**
 * Lyrics come from LRCLIB (https://lrclib.net): a free, open, community
 * database of time-synced lyrics with a public API that requires no key.
 */
import type { LyricsRecord } from '../shared/types.ts'
import { normalize, parseVideoTitle, similarity, stripFeat, stripNoise } from '../shared/titles.ts'

const LRCLIB = 'https://lrclib.net/api'
const USER_AGENT = 'EncoreKaraoke/1.0 (open-source karaoke web app)'

interface LrclibRecord {
  id: number
  trackName: string
  artistName: string
  albumName: string | null
  duration: number | null
  instrumental: boolean
  syncedLyrics: string | null
  plainLyrics: string | null
}

function toRecord(r: LrclibRecord): LyricsRecord {
  return {
    id: r.id,
    trackName: r.trackName,
    artistName: r.artistName,
    albumName: r.albumName,
    duration: r.duration,
    instrumental: r.instrumental,
    syncedLyrics: r.syncedLyrics?.trim() || null,
    plainLyrics: r.plainLyrics?.trim() || null,
    source: 'lrclib',
  }
}

async function lrclib<T>(path: string, params: Record<string, string | number | undefined>): Promise<T | null> {
  const url = new URL(`${LRCLIB}${path}`)
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, String(v))
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Lrclib-Client': USER_AGENT },
    signal: AbortSignal.timeout(10_000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`LRCLIB error ${res.status}`)
  return (await res.json()) as T
}

export async function getLyricsById(id: number): Promise<LyricsRecord | null> {
  const r = await lrclib<LrclibRecord>(`/get/${id}`, {})
  return r ? toRecord(r) : null
}

export async function searchLyrics(q: string): Promise<LyricsRecord[]> {
  const list = (await lrclib<LrclibRecord[]>('/search', { q })) ?? []
  return list.filter((r) => r.syncedLyrics || r.plainLyrics || r.instrumental).slice(0, 20).map(toRecord)
}

function score(r: LrclibRecord, artist: string | null, track: string, duration?: number, rawTitle?: string): number {
  let s = 0
  const trackSim = Math.max(similarity(stripFeat(r.trackName), track), similarity(r.trackName, track))
  s += trackSim * 6
  if (artist) {
    s += similarity(r.artistName, artist) * 4
    // Artist sometimes ends up in the track field ("Song - Artist" titles)
    if (similarity(r.artistName, track) > 0.6 && similarity(r.trackName, artist) > 0.6) s += 8
  }
  if (rawTitle) {
    const nt = normalize(rawTitle)
    if (nt.includes(normalize(r.trackName))) s += 1.5
    if (nt.includes(normalize(r.artistName))) s += 1.5
  }
  if (r.syncedLyrics) s += 3
  else if (r.plainLyrics) s += 0.5
  if (duration && r.duration) {
    const diff = Math.abs(r.duration - duration)
    if (diff <= 2) s += 4
    else if (diff <= 6) s += 2
    else if (diff <= 15) s += 0
    else if (diff <= 40) s -= 3
    else s -= 8
  }
  return s
}

/**
 * Find the best lyrics for a YouTube video. Tries an exact lookup first,
 * then fuzzy searches, and scores candidates by name similarity, whether
 * they are time-synced, and how close the duration is to the video's.
 */
export async function findLyrics(opts: {
  title: string
  channel?: string
  duration?: number
  artist?: string
  track?: string
}): Promise<{ match: LyricsRecord | null; query: { artist: string | null; track: string } }> {
  const parsed = opts.track
    ? { artist: opts.artist ?? null, track: opts.track }
    : parseVideoTitle(opts.title, opts.channel)
  const artist = parsed.artist ? stripFeat(parsed.artist) : null
  const track = stripFeat(parsed.track)
  const query = { artist, track }
  const duration = opts.duration && opts.duration > 0 ? Math.round(opts.duration) : undefined

  // 1. Exact signature lookup (fast and precise when names are clean).
  if (artist) {
    try {
      const exact = await lrclib<LrclibRecord>('/get', {
        artist_name: artist,
        track_name: track,
        duration,
      })
      if (exact && (exact.syncedLyrics || exact.instrumental)) return { match: toRecord(exact), query }
    } catch {
      /* fall through to search */
    }
  }

  // 2. Fuzzy searches, collected and scored together.
  const candidates = new Map<number, LrclibRecord>()
  const add = (list: LrclibRecord[] | null) => list?.forEach((r) => candidates.set(r.id, r))
  const searches: Promise<void>[] = []
  if (artist) {
    searches.push(lrclib<LrclibRecord[]>('/search', { track_name: track, artist_name: artist }).then(add))
    // Titles formatted "Track - Artist" (common for karaoke channels)
    searches.push(lrclib<LrclibRecord[]>('/search', { track_name: artist, artist_name: track }).then(add))
  }
  searches.push(lrclib<LrclibRecord[]>('/search', { q: [artist, track].filter(Boolean).join(' ') }).then(add))
  const cleanedTitle = stripFeat(stripNoise(opts.title))
  if (normalize(cleanedTitle) !== normalize(`${artist ?? ''} ${track}`)) {
    searches.push(lrclib<LrclibRecord[]>('/search', { q: cleanedTitle }).then(add))
  }
  await Promise.allSettled(searches)

  let best: { r: LrclibRecord; s: number } | null = null
  for (const r of candidates.values()) {
    if (!r.syncedLyrics && !r.plainLyrics && !r.instrumental) continue
    const s = score(r, artist, track, duration, opts.title)
    if (!best || s > best.s) best = { r, s }
  }
  // Require a sensible name match so we never show some unrelated song.
  if (!best || best.s < 6) return { match: null, query }
  return { match: toRecord(best.r), query }
}
