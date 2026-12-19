import { useEffect, useState, type FormEvent } from 'react'
import type { LyricsRecord } from '../../../shared/types.ts'
import { api } from '../../lib/api.ts'
import { formatTime } from '../../lib/format.ts'
import { Drawer } from '../Drawer.tsx'
import { SearchIcon } from '../Icons.tsx'

interface Props {
  open: boolean
  onClose: () => void
  initialQuery: string
  videoDuration?: number
  currentId?: number
  onPick: (record: LyricsRecord) => void
  onReset?: () => void
}

/** Manual lyrics search, for when the automatic match is wrong or missing. */
export function LyricsPicker({ open, onClose, initialQuery, videoDuration, currentId, onPick, onReset }: Props) {
  const [q, setQ] = useState(initialQuery)
  const [state, setState] = useState<
    { kind: 'idle' } | { kind: 'loading' } | { kind: 'done'; items: LyricsRecord[] } | { kind: 'error'; message: string }
  >({ kind: 'idle' })

  const run = (query: string) => {
    if (!query.trim()) return
    setState({ kind: 'loading' })
    api
      .lyricsSearch(query.trim())
      .then(({ items }) => setState({ kind: 'done', items }))
      .catch((e: Error) => setState({ kind: 'error', message: e.message }))
  }

  useEffect(() => {
    if (open) {
      setQ(initialQuery)
      run(initialQuery)
    }
  }, [open, initialQuery])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(q)
  }

  return (
    <Drawer open={open} onClose={onClose} title="Choose lyrics" width="sm:w-[480px]">
      <form onSubmit={submit} className="px-2">
        <div className="well flex items-center gap-2 rounded-full px-4 ring-2 ring-transparent focus-within:ring-accent">
          <SearchIcon size={16} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Artist and song title"
            className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
            aria-label="Search lyrics"
          />
        </div>
      </form>
      {onReset && (
        <button onClick={onReset} className="mx-2 mt-3 text-sm text-accent-strong hover:underline">
          Go back to the automatic match
        </button>
      )}
      <div className="mt-3 space-y-1">
        {state.kind === 'loading' && <p className="px-3 py-8 text-center text-muted">Searching…</p>}
        {state.kind === 'error' && <p className="px-3 py-8 text-center text-muted">{state.message}</p>}
        {state.kind === 'done' && state.items.length === 0 && (
          <p className="px-3 py-8 text-center text-muted">No lyrics found. Try different words.</p>
        )}
        {state.kind === 'done' &&
          state.items.map((r) => {
            const diff = videoDuration && r.duration ? Math.round(r.duration - videoDuration) : null
            return (
              <button
                key={r.id}
                onClick={() => onPick(r)}
                className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-surface-2 ${
                  r.id === currentId ? 'bg-accent-tint ring-1 ring-accent/40' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.trackName}</p>
                  <p className="truncate text-sm text-muted">
                    {r.artistName}
                    {r.albumName ? ` · ${r.albumName}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {r.duration ? formatTime(r.duration) : '—'}
                    {diff !== null && Math.abs(diff) >= 2 && (
                      <span> ({diff > 0 ? '+' : ''}{diff}s vs. video)</span>
                    )}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    r.syncedLyrics
                      ? 'bg-accent-tint text-accent-strong'
                      : r.instrumental
                        ? 'bg-surface-3 text-muted'
                        : 'bg-warn-tint text-warn'
                  }`}
                >
                  {r.syncedLyrics ? 'Synced' : r.instrumental ? 'Instrumental' : 'Text only'}
                </span>
              </button>
            )
          })}
      </div>
      <p className="mt-6 px-3 text-xs text-muted">
        Lyrics from LRCLIB, a free community database. Durations close to the video’s usually mean the timing will line
        up.
      </p>
    </Drawer>
  )
}
