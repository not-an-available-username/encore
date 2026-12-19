import { useStore } from '../store.ts'
import { useUi, type DrawerTab } from '../ui.ts'
import { usePlaySong } from '../hooks/usePlaySong.ts'
import { Toy } from './Toy.tsx'
import { Drawer } from './Drawer.tsx'
import { SongRow } from './SongRow.tsx'
import { AddQueueIcon, ArrowUpIcon, HeartIcon, TrashIcon, CloseIcon } from './Icons.tsx'
import { useToast } from './Toast.tsx'

const TABS: { id: DrawerTab; label: string }[] = [
  { id: 'queue', label: 'Queue' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'recent', label: 'Recent' },
]

const iconBtn =
  'grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-surface-3 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent'

export function QueueDrawer({ currentId }: { currentId?: string }) {
  const tab = useUi((s) => s.drawer)
  const open = useUi((s) => s.openDrawer)
  const close = useUi((s) => s.closeDrawer)
  const queue = useStore((s) => s.queue)
  const favorites = useStore((s) => s.favorites)
  const recent = useStore((s) => s.recent)
  const { removeFromQueue, moveInQueue, clearQueue, enqueue, toggleFavorite, clearRecent } = useStore.getState()
  const play = usePlaySong()
  const toast = useToast()

  const counts: Record<DrawerTab, number> = { queue: queue.length, favorites: favorites.length, recent: recent.length }

  return (
    <Drawer
      open={tab !== null}
      onClose={close}
      title={
        <div role="tablist" className="well flex gap-1 rounded-full p-1 text-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => open(t.id)}
              className={`seg flex-1 rounded-full px-3 py-1.5 font-sans font-extrabold ${
                tab === t.id ? '' : 'text-muted hover:text-fg'
              }`}
            >
              {t.label}
              {counts[t.id] > 0 && <span className="ml-1 opacity-60">{counts[t.id]}</span>}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'queue' && (
        <section>
          {queue.length === 0 ? (
            <Empty
              title="Your queue is empty"
              hint="Paste links on the home page and choose “Add to queue”. Songs play one after another automatically."
            />
          ) : (
            <>
              <div className="flex items-center justify-between px-2 pb-2 pt-1 text-sm text-muted">
                <span>Up next</span>
                <button onClick={clearQueue} className="rounded-full px-2 py-1 hover:bg-surface-2 hover:text-fg">
                  Clear
                </button>
              </div>
              <ol className="space-y-1">
                {queue.map((song, i) => (
                  <li key={`${song.id}-${i}`}>
                    <SongRow
                      song={song}
                      leading={<span className="w-5 text-center text-sm tabular-nums text-muted">{i + 1}</span>}
                      onPlay={() => {
                        removeFromQueue(i)
                        play(song)
                        close()
                      }}
                      actions={
                        <>
                          <button
                            className={iconBtn}
                            disabled={i === 0}
                            onClick={() => moveInQueue(i, i - 1)}
                            aria-label="Move up"
                            title="Move up"
                          >
                            <ArrowUpIcon size={16} />
                          </button>
                          <button
                            className={iconBtn}
                            onClick={() => removeFromQueue(i)}
                            aria-label="Remove from queue"
                            title="Remove"
                          >
                            <CloseIcon size={16} />
                          </button>
                        </>
                      }
                    />
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}

      {tab === 'favorites' && (
        <section>
          {favorites.length === 0 ? (
            <Empty title="No favorites yet" hint="Tap the heart on a song to keep it here. Saved in this browser only." />
          ) : (
            <ul className="space-y-1 pt-1">
              {favorites.map((song) => (
                <li key={song.id}>
                  <SongRow
                    song={song}
                    active={song.id === currentId}
                    onPlay={() => {
                      play(song)
                      close()
                    }}
                    actions={
                      <>
                        <button
                          className={iconBtn}
                          onClick={() => {
                            enqueue([song])
                            toast('Added to queue')
                          }}
                          aria-label="Add to queue"
                          title="Add to queue"
                        >
                          <AddQueueIcon size={16} />
                        </button>
                        <button
                          className={`${iconBtn} !text-accent`}
                          onClick={() => toggleFavorite(song)}
                          aria-label="Remove from favorites"
                          title="Remove from favorites"
                        >
                          <HeartIcon size={16} filled />
                        </button>
                      </>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'recent' && (
        <section>
          {recent.length === 0 ? (
            <Empty title="Nothing played yet" hint="Songs you sing show up here. Stored in this browser only." />
          ) : (
            <>
              <div className="flex items-center justify-between px-2 pb-2 pt-1 text-sm text-muted">
                <span>Recently sung</span>
                <button
                  onClick={clearRecent}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-surface-2 hover:text-fg"
                >
                  <TrashIcon size={14} /> Clear
                </button>
              </div>
              <ul className="space-y-1">
                {recent.map((song) => (
                  <li key={song.id}>
                    <SongRow
                      song={song}
                      active={song.id === currentId}
                      onPlay={() => {
                        play(song)
                        close()
                      }}
                      actions={
                        <button
                          className={iconBtn}
                          onClick={() => {
                            enqueue([song])
                            toast('Added to queue')
                          }}
                          aria-label="Add to queue"
                          title="Add to queue"
                        >
                          <AddQueueIcon size={16} />
                        </button>
                      }
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </Drawer>
  )
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="px-6 py-12 text-center">
      <Toy name="cassette" drift className="mx-auto h-24 w-24 object-contain" />
      <p className="mt-3 font-display text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{hint}</p>
    </div>
  )
}
