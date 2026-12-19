import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Song } from '../../shared/types.ts'
import { useStore } from '../store.ts'

/** Open the karaoke player for one song (the queue is left alone). */
export function usePlaySong() {
  const navigate = useNavigate()
  return useCallback(
    (song: Song, opts: { replace?: boolean } = {}) => {
      useStore.getState().remember([song])
      navigate(`/sing/${song.id}`, { replace: opts.replace })
    },
    [navigate],
  )
}

function shuffled<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Play a list like a music app does: start at `start`, and the songs after
 * it become the queue (replacing what was queued before).
 */
export function usePlayList() {
  const play = usePlaySong()
  return useCallback(
    (songs: Song[], start = 0, opts: { shuffle?: boolean } = {}) => {
      if (!songs.length) return
      const { remember, replaceQueue } = useStore.getState()
      let order = songs
      if (opts.shuffle) order = shuffled(songs)
      else order = [...songs.slice(start), ...songs.slice(0, start)]
      remember(order)
      replaceQueue(order.slice(1))
      play(order[0])
    },
    [play],
  )
}
