/** Types shared by the API server and the web client. */

export interface Song {
  /** YouTube video id */
  id: string
  /** Raw video title as published on YouTube */
  title: string
  channel: string
  thumbnail: string
  /** Seconds, once known (the player reports it) */
  duration?: number
}

export interface LyricsRecord {
  id: number
  trackName: string
  artistName: string
  albumName: string | null
  duration: number | null
  instrumental: boolean
  /** LRC formatted, time-stamped lyrics */
  syncedLyrics: string | null
  plainLyrics: string | null
  source: 'lrclib'
}

export interface LyricsLookupResponse {
  /** The best match, or null when nothing was found */
  match: LyricsRecord | null
  /** What we searched for, so the UI can show/edit it */
  query: { artist: string | null; track: string }
}

export interface LyricsSearchResponse {
  items: LyricsRecord[]
}

export interface ApiError {
  error: string
  code?: 'UPSTREAM' | 'BAD_REQUEST' | 'RATE_LIMIT' | 'NOT_FOUND' | 'NOT_EMBEDDABLE'
}
