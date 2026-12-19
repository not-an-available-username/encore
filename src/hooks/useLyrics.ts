import { useEffect, useMemo, useState } from 'react'
import type { LyricsRecord, Song } from '../../shared/types.ts'
import { api } from '../lib/api.ts'
import { parseLrc, plainToLines, type LyricLine } from '../lib/lrc.ts'
import { useStore } from '../store.ts'

/** How the lyrics on screen are timed. Shown to the user as-is. */
export type Timing = 'word' | 'line' | 'user' | 'none'

export type LyricsState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found'; query: { artist: string | null; track: string } }
  | {
      status: 'ready'
      record: LyricsRecord
      query: { artist: string | null; track: string }
      /** Time-stamped lines (null when only plain text exists) */
      lines: LyricLine[] | null
      /** Plain text lines, for unsynced display and tap-to-sync */
      plain: string[]
      timing: Timing
      instrumental: boolean
      manual: boolean
    }

interface Lookup {
  song: Song
  duration?: number
}

export function useLyrics(lookup: Lookup | null) {
  const [attempt, setAttempt] = useState(0)
  const videoId = lookup?.song.id
  const choice = useStore((s) => (videoId ? s.lyricsChoice[videoId] : undefined))
  const userSync = useStore((s) => (videoId ? s.userSync[videoId] : undefined))

  // Fetch the lyrics record.
  const [fetched, setFetched] = useState<
    | { key: string; record: LyricsRecord | null; query: { artist: string | null; track: string }; manual: boolean }
    | { key: string; error: string }
    | null
  >(null)
  const key = lookup ? `${lookup.song.id}|${choice ?? 'auto'}|${attempt}` : ''

  useEffect(() => {
    if (!lookup) return
    const ctrl = new AbortController()
    setFetched(null)
    const { song, duration } = lookup
    const run = async () => {
      if (choice && choice > 0) {
        const record = await api.lyricsById(choice, ctrl.signal)
        return { record, query: { artist: record.artistName, track: record.trackName }, manual: true }
      }
      const res = await api.lyrics({ title: song.title, channel: song.channel, duration }, ctrl.signal)
      return { record: res.match, query: res.query, manual: false }
    }
    run()
      .then((r) => setFetched({ key, ...r }))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setFetched({ key, error: err.message })
      })
    return () => ctrl.abort()
  }, [key])

  // Derive what to display (cheap; re-runs when user timing changes).
  const derived = useMemo<LyricsState>(() => {
    if (!lookup) return { status: 'idle' }
    if (!fetched || fetched.key !== key) return { status: 'loading' }
    if ('error' in fetched) return { status: 'error', message: fetched.error }
    const { record, query, manual } = fetched
    if (!record) return { status: 'not-found', query }
    const plain = record.plainLyrics
      ? plainToLines(record.plainLyrics)
      : record.syncedLyrics
        ? parseLrc(record.syncedLyrics).map((l) => l.text)
        : []
    const base = { status: 'ready' as const, record, query, plain, instrumental: record.instrumental, manual }
    if (userSync && (userSync.sourceId === undefined || userSync.sourceId === record.id)) {
      return { ...base, lines: parseLrc(userSync.lrc), timing: 'user' }
    }
    if (record.syncedLyrics) {
      const lines = parseLrc(record.syncedLyrics)
      if (lines.length) return { ...base, lines, timing: lines.some((l) => l.words) ? 'word' : 'line' }
    }
    return { ...base, lines: null, timing: 'none' }
  }, [lookup, fetched, key, userSync])

  return { lyrics: derived, retry: () => setAttempt((a) => a + 1) }
}
