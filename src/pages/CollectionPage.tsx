import { useEffect } from 'react'
import { useStore, totalDuration } from '../store.ts'
import { usePlayList } from '../hooks/usePlaySong.ts'
import { formatTotal } from '../lib/format.ts'
import { PageHeader, PlayBar, Empty } from '../components/PageHeader.tsx'
import { PlaylistCover } from '../components/PlaylistCover.tsx'
import { TrackList } from '../components/TrackList.tsx'
import { TrashIcon } from '../components/Icons.tsx'

/** "Liked songs" and "Recently sung". */
export function CollectionPage({ kind }: { kind: 'favorites' | 'recent' }) {
  const songs = useStore((s) => (kind === 'favorites' ? s.favorites : s.recent))
  const { toggleFavorite, clearRecent } = useStore.getState()
  const playList = usePlayList()
  const title = kind === 'favorites' ? 'Liked songs' : 'Recently sung'
  const total = formatTotal(totalDuration(songs))

  useEffect(() => {
    document.title = `${title} · Encore`
  }, [title])

  return (
    <div>
      <PageHeader
        cover={<PlaylistCover songs={[]} seed={kind} kind={kind} />}
        label={kind === 'favorites' ? 'Playlist' : 'History'}
        toy={kind === 'favorites' ? 'heart' : 'cassette-pink'}
        title={<h1 className="text-4xl leading-tight sm:text-5xl lg:text-6xl">{title}</h1>}
        meta={
          <>
            {songs.length} song{songs.length === 1 ? '' : 's'}
            {total && <> · about {total}</>}
          </>
        }
      />
      <PlayBar onPlay={() => playList(songs)} onShuffle={() => playList(songs, 0, { shuffle: true })} disabled={!songs.length}>
        {kind === 'recent' && songs.length > 0 && (
          <button
            onClick={() => window.confirm('Clear your singing history?') && clearRecent()}
            className="key key-sm ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold"
          >
            <TrashIcon size={16} /> Clear history
          </button>
        )}
      </PlayBar>
      <div className="px-2 pb-16 sm:px-6">
        {songs.length ? (
          <TrackList
            songs={songs}
            onPlay={(i) => playList(songs, i)}
            onRemove={kind === 'favorites' ? (i) => toggleFavorite(songs[i]) : undefined}
            removeLabel="Remove from Liked songs"
          />
        ) : kind === 'favorites' ? (
          <Empty toy="heart" title="No liked songs yet">Tap the ♡ next to any song to keep it here.</Empty>
        ) : (
          <Empty toy="cassette" title="Nothing sung yet">Songs you sing will show up here.</Empty>
        )}
      </div>
    </div>
  )
}
