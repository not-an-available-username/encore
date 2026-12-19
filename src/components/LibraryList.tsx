import { NavLink, useNavigate } from 'react-router-dom'
import { useStore } from '../store.ts'
import { PlaylistCover } from './PlaylistCover.tsx'

/** Favorites, recent and every playlist, as Spotify's "Your Library" list. */
export function LibraryList({ onNavigate }: { onNavigate?: () => void }) {
  const playlists = useStore((s) => s.playlists)
  const favorites = useStore((s) => s.favorites)
  const recent = useStore((s) => s.recent)

  const row = ({ isActive }: { isActive: boolean }) =>
    `seg group flex items-center gap-3 rounded-2xl p-2 ${isActive ? '' : 'hover:bg-surface-2'}`

  return (
    <nav className="space-y-0.5" aria-label="Your library">
      <NavLink to="/favorites" className={row} onClick={onNavigate}>
        <PlaylistCover songs={[]} seed="fav" kind="favorites" className="w-12 shrink-0 transition duration-300 ease-[var(--ease-spring)] group-hover:-rotate-3 group-hover:scale-105" />
        <span className="min-w-0">
          <span className="block truncate font-bold">Liked songs</span>
          <span className="block truncate text-sm text-muted">Playlist · {favorites.length} songs</span>
        </span>
      </NavLink>
      <NavLink to="/recent" className={row} onClick={onNavigate}>
        <PlaylistCover songs={[]} seed="recent" kind="recent" className="w-12 shrink-0 transition duration-300 ease-[var(--ease-spring)] group-hover:-rotate-3 group-hover:scale-105" />
        <span className="min-w-0">
          <span className="block truncate font-bold">Recently sung</span>
          <span className="block truncate text-sm text-muted">{recent.length} songs</span>
        </span>
      </NavLink>
      {playlists.map((p) => (
        <NavLink key={p.id} to={`/playlist/${p.id}`} className={row} onClick={onNavigate}>
          <PlaylistCover songs={p.songs} seed={p.id} className="w-12 shrink-0 transition duration-300 ease-[var(--ease-spring)] group-hover:-rotate-3 group-hover:scale-105" />
          <span className="min-w-0">
            <span className="block truncate font-bold">{p.name}</span>
            <span className="block truncate text-sm text-muted">Playlist · {p.songs.length} songs</span>
          </span>
        </NavLink>
      ))}
    </nav>
  )
}

export function useCreatePlaylist() {
  const navigate = useNavigate()
  return () => {
    const id = useStore.getState().createPlaylist()
    navigate(`/playlist/${id}`, { state: { justCreated: true } })
  }
}
