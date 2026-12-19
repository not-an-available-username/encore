import type { Song } from '../shared/types.ts'
import { decodeEntities } from '../shared/titles.ts'

export class VideoLookupError extends Error {
  constructor(
    message: string,
    public code: 'NOT_FOUND' | 'NOT_EMBEDDABLE' | 'UPSTREAM',
    public status: number,
  ) {
    super(message)
  }
}

/**
 * Title, channel and thumbnail for a video, from YouTube's public oEmbed
 * endpoint. It needs no API key. The duration is not included; the player
 * reports it once the video loads.
 */
export async function videoInfo(id: string): Promise<Song> {
  const watch = `https://www.youtube.com/watch?v=${id}`
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`, {
    signal: AbortSignal.timeout(8000),
  })
  if (res.status === 401 || res.status === 403) {
    throw new VideoLookupError('The owner of this video doesn’t allow it to be played on other sites.', 'NOT_EMBEDDABLE', 403)
  }
  if (res.status === 400 || res.status === 404) {
    throw new VideoLookupError('This video doesn’t exist or is private.', 'NOT_FOUND', 404)
  }
  if (!res.ok) throw new VideoLookupError(`YouTube didn’t answer (${res.status}). Try again.`, 'UPSTREAM', 502)
  const o = (await res.json()) as { title: string; author_name: string }
  return {
    id,
    title: decodeEntities(o.title),
    channel: decodeEntities(o.author_name),
    // mqdefault is 16:9 without letterboxing
    thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  }
}
