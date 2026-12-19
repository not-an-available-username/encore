import { useEffect } from 'react'
import type { Song } from '../../shared/types.ts'
import { PasteLinks } from '../components/PasteLinks.tsx'
import { AddToPlaylistMenu } from '../components/AddToPlaylistMenu.tsx'
import { AddQueueIcon, PlayIcon, PlusIcon } from '../components/Icons.tsx'
import { HeroPlayer } from '../components/HeroPlayer.tsx'
import { useToast } from '../components/Toast.tsx'
import { usePlayList } from '../hooks/usePlaySong.ts'
import { useStore } from '../store.ts'

const btn = 'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold'

/** One screen, no scrolling: the 3D player and the link box. */
export function HomePage() {
  const playList = usePlayList()
  const toast = useToast()
  useEffect(() => {
    document.title = 'Encore · Free Online Karaoke'
  }, [])

  return (
    <div className="relative flex h-full flex-col overflow-hidden px-4 pb-5 pt-2 sm:px-8 sm:pb-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-accent-tint/80 via-accent-tint/20 to-transparent" />
      <div className="relative min-h-[180px] flex-1">
        <HeroPlayer />
      </div>
      <div className="relative mx-auto w-full max-w-2xl shrink-0">
        <PasteLinks
          size="hero"
          placeholder=""
          autoFocus
          actions={(songs: Song[], clear) => (
            <>
              <button
                onClick={() => {
                  playList(songs)
                  clear()
                }}
                className={`${btn} key key-primary key-sm`}
              >
                <PlayIcon size={16} /> Sing {songs.length > 1 ? 'all' : 'now'}
              </button>
              <button
                onClick={() => {
                  useStore.getState().enqueue(songs)
                  toast(`Added ${songs.length} to the queue ♪`)
                  clear()
                }}
                className={`${btn} key key-sm`}
              >
                <AddQueueIcon size={16} /> Add to queue
              </button>
              <AddToPlaylistMenu
                songs={songs}
                align="left"
                onDone={clear}
                trigger={({ toggle }) => (
                  <button onClick={toggle} className={`${btn} key key-sm`}>
                    <PlusIcon size={16} /> Save to playlist
                  </button>
                )}
              />
            </>
          )}
        />
      </div>
    </div>
  )
}
