import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useStore, totalDuration } from '../store.ts'
import { usePlayList } from '../hooks/usePlaySong.ts'
import { formatTotal } from '../lib/format.ts'
import { PageHeader, PlayBar, Empty } from '../components/PageHeader.tsx'
import { PlaylistCover } from '../components/PlaylistCover.tsx'
import { TrackList } from '../components/TrackList.tsx'
import { PasteLinks } from '../components/PasteLinks.tsx'
import { Menu, MenuDivider, MenuItem } from '../components/Menu.tsx'
import { AddQueueIcon, EditIcon, MoreIcon, PlusIcon, TrashIcon } from '../components/Icons.tsx'
import { useToast } from '../components/Toast.tsx'

export function PlaylistPage() {
  const { id = '' } = useParams()
  const playlist = useStore((s) => s.playlists.find((p) => p.id === id))
  const { renamePlaylist, deletePlaylist, removeFromPlaylist, moveInPlaylist, addToPlaylist, enqueue } = useStore.getState()
  const playList = usePlayList()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [editing, setEditing] = useState(Boolean((location.state as { justCreated?: boolean } | null)?.justCreated))
  const [name, setName] = useState(playlist?.name ?? '')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setName(playlist?.name ?? '')
  }, [playlist?.name])
  useEffect(() => {
    if (editing) input.current?.select()
  }, [editing])
  useEffect(() => {
    if (playlist) document.title = `${playlist.name} · Encore`
  }, [playlist])

  if (!playlist) return <Navigate to="/library" replace />
  const { songs } = playlist
  const total = formatTotal(totalDuration(songs))

  const commitName = () => {
    renamePlaylist(id, name)
    setEditing(false)
  }

  return (
    <div>
      <PageHeader
        cover={<PlaylistCover songs={songs} seed={playlist.id} />}
        label="Playlist"
        toy="headphones"
        title={
          editing ? (
            <input
              ref={input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitName()
                if (e.key === 'Escape') {
                  setName(playlist.name)
                  setEditing(false)
                }
              }}
              maxLength={80}
              aria-label="Playlist name"
              className="well w-full rounded-2xl px-3 py-1 font-display text-4xl font-semibold outline-none ring-2 ring-accent sm:text-5xl lg:text-6xl"
            />
          ) : (
            <h1
              onClick={() => setEditing(true)}
              title="Click to rename"
              className="cursor-text break-words text-4xl leading-tight sm:text-5xl lg:text-6xl"
            >
              {playlist.name}
            </h1>
          )
        }
        meta={
          <>
            {songs.length} song{songs.length === 1 ? '' : 's'}
            {total && <> · about {total}</>}
          </>
        }
      />

      <PlayBar onPlay={() => playList(songs)} onShuffle={() => playList(songs, 0, { shuffle: true })} disabled={!songs.length}>
        <Menu
          align="left"
          trigger={({ toggle }) => (
            <button
              onClick={toggle}
              className="key key-sm grid h-12 w-12 place-items-center rounded-full"
              aria-label="Playlist options"
              title="More options"
            >
              <MoreIcon size={24} />
            </button>
          )}
        >
          {(close) => (
            <>
              {songs.length > 0 && (
                <MenuItem
                  icon={<AddQueueIcon size={16} />}
                  onClick={() => {
                    enqueue(songs)
                    toast(`Added ${songs.length} to the queue ♪`)
                    close()
                  }}
                >
                  Add all to queue
                </MenuItem>
              )}
              <MenuItem icon={<EditIcon size={16} />} onClick={() => (setEditing(true), close())}>
                Rename
              </MenuItem>
              <MenuDivider />
              <MenuItem
                icon={<TrashIcon size={16} />}
                danger
                onClick={() => {
                  close()
                  if (window.confirm(`Delete “${playlist.name}”? This can’t be undone.`)) {
                    deletePlaylist(id)
                    toast('Playlist deleted')
                    navigate('/library', { replace: true })
                  }
                }}
              >
                Delete playlist
              </MenuItem>
            </>
          )}
        </Menu>
      </PlayBar>

      <div className="px-2 sm:px-6">
        {songs.length ? (
          <TrackList
            songs={songs}
            onPlay={(i) => playList(songs, i)}
            onRemove={(i) => removeFromPlaylist(id, i)}
            removeLabel="Remove from this playlist"
            onMove={(a, b) => moveInPlaylist(id, a, b)}
          />
        ) : (
          <Empty toy="cd" title="This playlist is empty">Paste some YouTube links below to fill it up.</Empty>
        )}
      </div>

      <section className="px-4 pb-16 pt-8 sm:px-8">
        <h2 className="mb-3 flex items-center gap-2 text-xl">
          <PlusIcon size={20} className="text-accent" /> Add songs
        </h2>
        <PasteLinks
          placeholder=""
          actions={(found, clear) => (
            <button
              onClick={() => {
                const added = addToPlaylist(id, found)
                toast(added ? `Added ${added} song${added === 1 ? '' : 's'} ♡` : 'Those are already in the playlist')
                clear()
              }}
              className="key key-primary key-sm inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold"
            >
              <PlusIcon size={16} /> Add {found.length} to “{playlist.name}”
            </button>
          )}
        />
      </section>
    </div>
  )
}
