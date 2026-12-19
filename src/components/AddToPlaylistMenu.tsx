import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Song } from '../../shared/types.ts'
import { useStore } from '../store.ts'
import { Menu, MenuDivider, MenuItem } from './Menu.tsx'
import { MusicIcon, PlusIcon } from './Icons.tsx'
import { useToast } from './Toast.tsx'

/** "Save to playlist" popover: pick an existing playlist or create one. */
export function AddToPlaylistMenu({
  songs,
  trigger,
  onDone,
  align,
}: {
  songs: Song[]
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode
  onDone?: () => void
  align?: 'left' | 'right'
}) {
  const playlists = useStore((s) => s.playlists)
  const toast = useToast()
  const navigate = useNavigate()
  const n = songs.length

  return (
    <Menu trigger={trigger} align={align} width={260}>
      {(close) => (
        <>
          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-muted">Save to playlist</p>
          <MenuItem
            icon={<PlusIcon size={18} />}
            onClick={() => {
              const id = useStore.getState().createPlaylist(undefined, songs)
              close()
              onDone?.()
              toast(`New playlist with ${n} song${n === 1 ? '' : 's'} ♡`)
              navigate(`/playlist/${id}`)
            }}
          >
            New playlist
          </MenuItem>
          {playlists.length > 0 && <MenuDivider />}
          {playlists.map((p) => (
            <MenuItem
              key={p.id}
              icon={<MusicIcon size={18} />}
              onClick={() => {
                const added = useStore.getState().addToPlaylist(p.id, songs)
                close()
                onDone?.()
                toast(added ? `Added ${added} to “${p.name}” ♡` : `Already in “${p.name}”`)
              }}
            >
              {p.name}
            </MenuItem>
          ))}
        </>
      )}
    </Menu>
  )
}
