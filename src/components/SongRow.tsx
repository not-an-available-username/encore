import type { ReactNode } from 'react'
import type { Song } from '../../shared/types.ts'
import { formatTime } from '../lib/format.ts'
import { songMeta } from '../lib/songMeta.ts'

interface Props {
  song: Song
  onPlay: () => void
  active?: boolean
  actions?: ReactNode
  leading?: ReactNode
}

export function SongRow({ song, onPlay, active, actions, leading }: Props) {
  const { track, artist } = songMeta(song)
  return (
    <div
      className={`seg group flex items-center gap-3 rounded-2xl p-2 ${active ? '' : 'hover:bg-surface-2'}`}
      data-on={active || undefined}
    >
      {leading}
      <button onClick={onPlay} className="flex min-w-0 flex-1 items-center gap-3 text-left" title={song.title}>
        <span className="screen h-11 w-[4.5rem] shrink-0 rounded-[10px]">
          <img src={song.thumbnail} alt="" loading="lazy" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{track}</span>
          <span className="block truncate text-sm text-muted">
            {artist}
            {song.duration ? <span className="tabular-nums"> · {formatTime(song.duration)}</span> : null}
          </span>
        </span>
      </button>
      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </div>
  )
}
