import { useState } from 'react'
import type { Song } from '../../shared/types.ts'
import { formatTime } from '../lib/format.ts'
import { songMeta } from '../lib/songMeta.ts'
import { useStore } from '../store.ts'
import { AddToPlaylistMenu } from './AddToPlaylistMenu.tsx'
import { Menu, MenuDivider, MenuItem } from './Menu.tsx'
import {
  AddQueueIcon,
  ArrowUpIcon,
  ClockIcon,
  CloseIcon,
  GripIcon,
  HeartIcon,
  LinkIcon,
  MoreIcon,
  NextIcon,
  PlayIcon,
  PlusIcon,
} from './Icons.tsx'
import { useToast } from './Toast.tsx'
import { Eq } from './Toy.tsx'

const LABELS = ['bg-accent-soft', 'bg-butter', 'bg-lavender', 'bg-sky', 'bg-mint']

interface Props {
  songs: Song[]
  onPlay: (index: number) => void
  currentId?: string
  onRemove?: (index: number) => void
  removeLabel?: string
  onMove?: (from: number, to: number) => void
  /** 'cartridge' renders each row as a little plug-in music cartridge (queue) */
  variant?: 'table' | 'cartridge'
}

const iconBtn = 'nub h-8 w-8'

/** Spotify-style song table: number, title/artist, like, length, actions. */
export function TrackList({ songs, onPlay, currentId, onRemove, removeLabel = 'Remove', onMove, variant = 'table' }: Props) {
  const cart = variant === 'cartridge'
  const favorites = useStore((s) => s.favorites)
  const { toggleFavorite, enqueue } = useStore.getState()
  const toast = useToast()
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null)

  return (
    <div role="table" className="select-none">
      <div
        role="row"
        className={`grid grid-cols-[2rem_1fr_auto] items-center gap-3 border-b border-dashed border-line px-3 pb-2 text-sm font-bold text-muted sm:grid-cols-[2.5rem_1fr_6rem_auto] ${cart ? 'sr-only' : ''}`}
      >
        <span className="text-center">#</span>
        <span>Title</span>
        <span className="hidden justify-self-end sm:block" title="Length">
          <ClockIcon size={16} />
        </span>
        <span className="w-[6.5rem]" />
      </div>
      <div className={cart ? 'space-y-2.5 pt-1' : 'pt-2'}>
        {songs.map((song, i) => {
          const { track, artist } = songMeta(song)
          const fav = favorites.some((f) => f.id === song.id)
          const active = song.id === currentId
          const isOver = drag && drag.over === i && drag.from !== i
          return (
            <div
              key={`${song.id}-${i}`}
              role="row"
              draggable={!!onMove}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move'
                setDrag({ from: i, over: i })
              }}
              onDragOver={(e) => {
                if (!drag) return
                e.preventDefault()
                if (drag.over !== i) setDrag({ ...drag, over: i })
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (drag && onMove && drag.from !== i) onMove(drag.from, i)
                setDrag(null)
              }}
              onDragEnd={() => setDrag(null)}
              onDoubleClick={() => onPlay(i)}
              data-on={!cart && active ? true : undefined}
              className={`group relative grid grid-cols-[2rem_1fr_auto] items-center gap-3 px-3 py-2 sm:grid-cols-[2.5rem_1fr_6rem_auto] ${
                cart
                  ? `tray lift overflow-hidden rounded-[18px] py-2.5 pl-5 ${active ? 'ring-2 ring-accent' : ''}`
                  : `seg rounded-2xl ${active ? '' : 'hover:bg-surface-2'}`
              } ${isOver ? (drag!.from < i ? 'shadow-[inset_0_-2px_0_var(--accent)]' : 'shadow-[inset_0_2px_0_var(--accent)]') : ''} ${
                drag?.from === i ? 'opacity-40' : ''
              }`}
            >
              {cart && (
                <span aria-hidden className={`absolute inset-y-0 left-0 w-2.5 ${LABELS[i % LABELS.length]}`}>
                  <span className="absolute inset-x-0.5 top-1/2 h-px -translate-y-1 bg-white/70" />
                  <span className="absolute inset-x-0.5 top-1/2 h-px translate-y-1 bg-white/70" />
                </span>
              )}
              <button
                onClick={() => onPlay(i)}
                className={`relative grid h-8 place-items-center text-sm font-bold tabular-nums text-muted ${cart ? 'lcd rounded-lg font-display' : ''}`}
                aria-label={`Sing ${track}`}
              >
                <span className={`group-hover:invisible ${active ? 'text-accent' : ''}`}>{active ? <Eq /> : i + 1}</span>
                <PlayIcon size={16} className="invisible absolute text-fg group-hover:visible" />
              </button>
              <button onClick={() => onPlay(i)} className="flex min-w-0 items-center gap-3 text-left" title={song.title}>
                <span className="screen h-11 w-11 shrink-0 rounded-[10px] sm:h-12 sm:w-[4.25rem]">
                  <img src={song.thumbnail} alt="" loading="lazy" />
                </span>
                <span className="min-w-0">
                  <span className={`block truncate font-bold ${active ? 'text-accent-strong' : ''}`}>{track}</span>
                  <span className="block truncate text-sm text-muted">{artist}</span>
                </span>
              </button>
              <span className="hidden justify-self-end text-sm tabular-nums text-muted sm:block">
                {song.duration ? formatTime(song.duration) : '–'}
              </span>
              <div className="flex items-center gap-0.5">
                {onMove && (
                  <span className="hidden cursor-grab text-muted opacity-0 transition group-hover:opacity-100 md:block" title="Drag to reorder">
                    <GripIcon size={16} />
                  </span>
                )}
                <button
                  onClick={() => toggleFavorite(song)}
                  className={`${iconBtn} ${fav ? '!text-accent' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100'}`}
                  aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
                  aria-pressed={fav}
                  title={fav ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <HeartIcon size={17} filled={fav} />
                </button>
                <AddToPlaylistMenu
                  songs={[song]}
                  trigger={({ toggle }) => (
                    <button onClick={toggle} className={`${iconBtn} hidden sm:grid`} aria-label="Save to playlist" title="Save to playlist">
                      <PlusIcon size={17} />
                    </button>
                  )}
                />
                <Menu
                  trigger={({ toggle }) => (
                    <button onClick={toggle} className={iconBtn} aria-label="More options" title="More options">
                      <MoreIcon size={17} />
                    </button>
                  )}
                >
                  {(close) => (
                    <>
                      <MenuItem
                        icon={<NextIcon size={16} />}
                        onClick={() => {
                          enqueue([song], true)
                          toast('Playing next ♪')
                          close()
                        }}
                      >
                        Play next
                      </MenuItem>
                      <MenuItem
                        icon={<AddQueueIcon size={16} />}
                        onClick={() => {
                          enqueue([song])
                          toast('Added to queue ♪')
                          close()
                        }}
                      >
                        Add to queue
                      </MenuItem>
                      {onMove && i > 0 && (
                        <MenuItem icon={<ArrowUpIcon size={16} />} onClick={() => (onMove(i, i - 1), close())}>
                          Move up
                        </MenuItem>
                      )}
                      {onMove && i < songs.length - 1 && (
                        <MenuItem icon={<ArrowUpIcon size={16} className="rotate-180" />} onClick={() => (onMove(i, i + 1), close())}>
                          Move down
                        </MenuItem>
                      )}
                      <MenuItem
                        icon={<LinkIcon size={16} />}
                        onClick={() => {
                          navigator.clipboard?.writeText(`https://www.youtube.com/watch?v=${song.id}`)
                          toast('Link copied')
                          close()
                        }}
                      >
                        Copy YouTube link
                      </MenuItem>
                      {onRemove && (
                        <>
                          <MenuDivider />
                          <MenuItem icon={<CloseIcon size={16} />} danger onClick={() => (onRemove(i), close())}>
                            {removeLabel}
                          </MenuItem>
                        </>
                      )}
                    </>
                  )}
                </Menu>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
