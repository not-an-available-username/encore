import { useCallback, useRef, useState } from 'react'
import type { Song } from '../../shared/types.ts'
import { api } from '../lib/api.ts'
import { extractYouTubeIds } from '../lib/format.ts'
import { useStore } from '../store.ts'

export type Staged =
  | { id: string; status: 'loading' }
  | { id: string; status: 'ok'; song: Song }
  | { id: string; status: 'error'; message: string }

const CONCURRENCY = 4

/**
 * Turns pasted YouTube links into songs. Every link is looked up on the
 * server (title, channel, thumbnail) a few at a time; results stream in.
 */
export function useResolveLinks() {
  const [items, setItems] = useState<Staged[]>([])
  const pending = useRef<string[]>([])
  const running = useRef(0)
  const staged = useRef(new Set<string>())

  const pump = useCallback(() => {
    while (running.current < CONCURRENCY && pending.current.length) {
      const id = pending.current.shift()!
      running.current++
      const known = useStore.getState().known[id]
      const lookup = known ? Promise.resolve(known) : api.video(id)
      lookup
        .then((song) => {
          useStore.getState().remember([song])
          setItems((list) => list.map((x) => (x.id === id ? { id, status: 'ok', song } : x)))
        })
        .catch((e: Error) =>
          setItems((list) => list.map((x) => (x.id === id ? { id, status: 'error', message: e.message } : x))),
        )
        .finally(() => {
          running.current--
          pump()
        })
    }
  }, [])

  /** Add every link found in `text`; returns how many new ones there were. */
  const add = useCallback(
    (text: string) => {
      const ids = extractYouTubeIds(text)
      const fresh = ids.filter((id) => !staged.current.has(id))
      fresh.forEach((id) => staged.current.add(id))
      pending.current.push(...fresh)
      if (fresh.length) setItems((list) => [...list, ...fresh.map((id) => ({ id, status: 'loading' as const }))])
      queueMicrotask(pump)
      return { found: ids.length, added: fresh.length }
    },
    [pump],
  )

  const remove = useCallback((id: string) => {
    pending.current = pending.current.filter((x) => x !== id)
    staged.current.delete(id)
    setItems((list) => list.filter((x) => x.id !== id))
  }, [])

  const clear = useCallback(() => {
    pending.current = []
    staged.current.clear()
    setItems([])
  }, [])

  const songs = items.flatMap((x) => (x.status === 'ok' ? [x.song] : []))
  const busy = items.some((x) => x.status === 'loading')
  return { items, songs, busy, add, remove, clear }
}
