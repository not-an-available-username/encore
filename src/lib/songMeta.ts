import { parseVideoTitle } from '../../shared/titles.ts'
import type { Song } from '../../shared/types.ts'

/** Display-friendly title/artist for a YouTube video. */
export function songMeta(song: Pick<Song, 'title' | 'channel'>) {
  const { artist, track } = parseVideoTitle(song.title, song.channel)
  return { track: track || song.title, artist: artist ?? song.channel }
}

export function versionTag(title: string): string | null {
  const t = title.toLowerCase()
  if (/karaoke|instrumental|backing track/.test(t)) return 'Karaoke'
  if (/lyric/.test(t)) return 'Lyrics'
  if (/official (audio)/.test(t)) return 'Audio'
  if (/official (music )?video|\bmv\b/.test(t)) return 'Video'
  return null
}
