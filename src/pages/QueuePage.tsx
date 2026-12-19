import { useEffect } from 'react'
import { useStore } from '../store.ts'
import { usePlaySong } from '../hooks/usePlaySong.ts'
import { TrackList } from '../components/TrackList.tsx'
import { Empty } from '../components/PageHeader.tsx'
import { PlayIcon } from '../components/Icons.tsx'
import { Toy } from '../components/Toy.tsx'

export function QueuePage() {
  const queue = useStore((s) => s.queue)
  const { removeFromQueue, moveInQueue, clearQueue, takeNext } = useStore.getState()
  const play = usePlaySong()

  useEffect(() => {
    document.title = 'Queue · Encore'
  }, [])

  // Jumping to a song skips the ones before it, like a music app.
  const jump = (i: number) => {
    const song = queue[i]
    useStore.setState({ queue: queue.slice(i + 1) })
    play(song)
  }

  return (
    <div className="px-2 pb-16 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 px-2">
        <div className="flex items-center gap-4">
          <Toy name="cassette-pink" drift className="hidden h-20 w-20 object-contain sm:block" />
          <div>
            <p className="sticker text-accent-strong">Up next</p>
            <h1 className="mt-2 flex items-center gap-3 text-4xl sm:text-5xl">
              Queue
              {queue.length > 0 && (
                <span className="lcd rounded-xl px-2.5 py-0.5 font-display text-2xl tabular-nums text-accent-strong">{queue.length}</span>
              )}
            </h1>
          </div>
        </div>
        {queue.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                const n = takeNext(null)
                if (n) play(n)
              }}
              className="key key-primary key-sm inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold"
            >
              <PlayIcon size={16} /> Start singing
            </button>
            <button onClick={clearQueue} className="key key-sm rounded-full px-4 py-2.5 text-sm font-extrabold">
              Clear
            </button>
          </div>
        )}
      </div>
      {queue.length ? (
        <TrackList songs={queue} onPlay={jump} onRemove={removeFromQueue} removeLabel="Remove from queue" onMove={moveInQueue} variant="cartridge" />
      ) : (
        <Empty toy="cassette" title="Your queue is empty">
          Paste links on the home page and choose “Add to queue”, or play a playlist.
        </Empty>
      )}
    </div>
  )
}
