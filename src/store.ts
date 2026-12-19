import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Song } from '../shared/types.ts'

export type BackgroundMode = 'artwork' | 'gradient' | 'plain'
export type VideoMode = 'large' | 'mini'
export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  /** Multiplier for lyric font size (0.7 – 1.8) */
  fontScale: number
  background: BackgroundMode
  videoMode: VideoMode
  autoplayNext: boolean
}

export interface UserSync {
  /** LRC produced by the tap-to-sync tool */
  lrc: string
  /** LRCLIB record the plain text came from */
  sourceId?: number
  createdAt: number
}

export interface Playlist {
  id: string
  name: string
  songs: Song[]
  createdAt: number
  updatedAt: number
}

interface State {
  theme: ThemePref
  favorites: Song[]
  recent: Song[]
  queue: Song[]
  /** Songs played earlier this session, for "previous" */
  played: Song[]
  playlists: Playlist[]
  settings: Settings
  /** Per-video lyric timing offset in seconds (positive = lyrics later) */
  offsets: Record<string, number>
  /** Per-video manual lyrics choice (LRCLIB id) */
  lyricsChoice: Record<string, number>
  /** Per-video user-made timing */
  userSync: Record<string, UserSync>
  /** Metadata cache so the player can show titles instantly */
  known: Record<string, Song>

  setTheme: (t: ThemePref) => void
  remember: (songs: Song[]) => void
  /** Fill in a duration everywhere once the player reports it */
  setDuration: (id: string, seconds: number) => void
  toggleFavorite: (song: Song) => void
  addRecent: (song: Song) => void
  clearRecent: () => void

  enqueue: (songs: Song[], next?: boolean) => void
  replaceQueue: (songs: Song[]) => void
  removeFromQueue: (index: number) => void
  moveInQueue: (from: number, to: number) => void
  clearQueue: () => void
  takeNext: (current: Song | null) => Song | null
  takePrevious: (current: Song | null) => Song | null

  createPlaylist: (name?: string, songs?: Song[]) => string
  renamePlaylist: (id: string, name: string) => void
  deletePlaylist: (id: string) => void
  /** Returns how many songs were added (duplicates are skipped) */
  addToPlaylist: (id: string, songs: Song[]) => number
  removeFromPlaylist: (id: string, index: number) => void
  moveInPlaylist: (id: string, from: number, to: number) => void

  updateSettings: (patch: Partial<Settings>) => void
  setOffset: (videoId: string, offset: number) => void
  setLyricsChoice: (videoId: string, lrclibId: number | null) => void
  setUserSync: (videoId: string, sync: UserSync | null) => void
}

const MAX_RECENT = 50

const slim = (s: Song): Song => ({
  id: s.id,
  title: s.title,
  channel: s.channel,
  thumbnail: s.thumbnail,
  duration: s.duration,
})

const move = <T,>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length || from === to) return list
  const copy = [...list]
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item)
  return copy
}

const uid = () => Math.random().toString(36).slice(2, 10)

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      theme: 'system',
      favorites: [],
      recent: [],
      queue: [],
      played: [],
      playlists: [],
      settings: { fontScale: 1, background: 'artwork', videoMode: 'large', autoplayNext: true },
      offsets: {},
      lyricsChoice: {},
      userSync: {},
      known: {},

      setTheme: (theme) => set({ theme }),

      remember: (songs) =>
        set((s) => {
          const known = { ...s.known }
          for (const song of songs) known[song.id] = { ...known[song.id], ...slim(song), duration: song.duration ?? known[song.id]?.duration }
          return { known }
        }),

      setDuration: (id, seconds) =>
        set((s) => {
          const d = Math.round(seconds)
          const fix = (list: Song[]) =>
            list.some((x) => x.id === id && x.duration !== d) ? list.map((x) => (x.id === id ? { ...x, duration: d } : x)) : list
          return {
            known: s.known[id] ? { ...s.known, [id]: { ...s.known[id], duration: d } } : s.known,
            favorites: fix(s.favorites),
            recent: fix(s.recent),
            queue: fix(s.queue),
            playlists: s.playlists.some((p) => p.songs.some((x) => x.id === id && x.duration !== d))
              ? s.playlists.map((p) => ({ ...p, songs: fix(p.songs) }))
              : s.playlists,
          }
        }),

      toggleFavorite: (song) =>
        set((s) =>
          s.favorites.some((f) => f.id === song.id)
            ? { favorites: s.favorites.filter((f) => f.id !== song.id) }
            : { favorites: [slim(song), ...s.favorites] },
        ),

      addRecent: (song) =>
        set((s) => ({ recent: [slim(song), ...s.recent.filter((r) => r.id !== song.id)].slice(0, MAX_RECENT) })),
      clearRecent: () => set({ recent: [] }),

      enqueue: (songs, next = false) =>
        set((s) => ({ queue: next ? [...songs.map(slim), ...s.queue] : [...s.queue, ...songs.map(slim)] })),
      replaceQueue: (songs) => set({ queue: songs.map(slim), played: [] }),
      removeFromQueue: (index) => set((s) => ({ queue: s.queue.filter((_, i) => i !== index) })),
      moveInQueue: (from, to) => set((s) => ({ queue: move(s.queue, from, to) })),
      clearQueue: () => set({ queue: [] }),

      takeNext: (current) => {
        const { queue, played } = get()
        if (!queue.length) return null
        const [next, ...rest] = queue
        set({ queue: rest, played: current ? [...played, slim(current)].slice(-50) : played })
        return next
      },
      takePrevious: (current) => {
        const { queue, played } = get()
        if (!played.length) return null
        const prev = played[played.length - 1]
        set({ played: played.slice(0, -1), queue: current ? [slim(current), ...queue] : queue })
        return prev
      },

      createPlaylist: (name, songs = []) => {
        const id = uid()
        const n = get().playlists.length + 1
        const now = Date.now()
        set((s) => ({
          playlists: [
            { id, name: name?.trim() || `My Playlist #${n}`, songs: songs.map(slim), createdAt: now, updatedAt: now },
            ...s.playlists,
          ],
        }))
        return id
      },
      renamePlaylist: (id, name) =>
        set((s) => ({
          playlists: s.playlists.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name, updatedAt: Date.now() } : p)),
        })),
      deletePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      addToPlaylist: (id, songs) => {
        const pl = get().playlists.find((p) => p.id === id)
        if (!pl) return 0
        const have = new Set(pl.songs.map((x) => x.id))
        const fresh = songs.filter((x) => !have.has(x.id) && have.add(x.id))
        if (fresh.length)
          set((s) => ({
            playlists: s.playlists.map((p) =>
              p.id === id ? { ...p, songs: [...p.songs, ...fresh.map(slim)], updatedAt: Date.now() } : p,
            ),
          }))
        return fresh.length
      },
      removeFromPlaylist: (id, index) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id ? { ...p, songs: p.songs.filter((_, i) => i !== index), updatedAt: Date.now() } : p,
          ),
        })),
      moveInPlaylist: (id, from, to) =>
        set((s) => ({
          playlists: s.playlists.map((p) => (p.id === id ? { ...p, songs: move(p.songs, from, to), updatedAt: Date.now() } : p)),
        })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setOffset: (videoId, offset) =>
        set((s) => {
          const offsets = { ...s.offsets }
          if (Math.abs(offset) < 0.001) delete offsets[videoId]
          else offsets[videoId] = Math.round(offset * 10) / 10
          return { offsets }
        }),
      setLyricsChoice: (videoId, id) =>
        set((s) => {
          const lyricsChoice = { ...s.lyricsChoice }
          if (id === null) delete lyricsChoice[videoId]
          else lyricsChoice[videoId] = id
          return { lyricsChoice }
        }),
      setUserSync: (videoId, sync) =>
        set((s) => {
          const userSync = { ...s.userSync }
          if (sync) userSync[videoId] = sync
          else delete userSync[videoId]
          return { userSync }
        }),
    }),
    {
      name: 'encore-karaoke',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Partial<State>
        if (version < 2) {
          s.playlists = []
          s.theme = 'system'
          if (s.settings && (s.settings.background as string) === 'dark') s.settings.background = 'plain'
        }
        return s as State
      },
      partialize: ({ theme, favorites, recent, queue, playlists, settings, offsets, lyricsChoice, userSync, known }) => ({
        theme,
        favorites,
        recent,
        queue,
        playlists,
        settings,
        offsets,
        lyricsChoice,
        userSync,
        // keep metadata for songs we still reference, so playlists open instantly
        known: Object.fromEntries(
          Object.entries(known).filter(
            ([id]) =>
              queue.some((x) => x.id === id) ||
              recent.some((x) => x.id === id) ||
              favorites.some((x) => x.id === id) ||
              playlists.some((p) => p.songs.some((x) => x.id === id)),
          ),
        ),
      }),
    },
  ),
)

export const useIsFavorite = (id: string | undefined) => useStore((s) => !!id && s.favorites.some((f) => f.id === id))

export function totalDuration(songs: Song[]) {
  return songs.reduce((sum, s) => sum + (s.duration ?? 0), 0)
}
