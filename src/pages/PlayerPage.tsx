import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Song } from '../../shared/types.ts'
import { api } from '../lib/api.ts'
import { songMeta } from '../lib/songMeta.ts'
import { useStore, useIsFavorite } from '../store.ts'
import { useUi } from '../ui.ts'
import { useYouTubePlayer } from '../hooks/useYouTubePlayer.ts'
import { useLyrics } from '../hooks/useLyrics.ts'
import { usePlaySong } from '../hooks/usePlaySong.ts'
import { useFullscreen } from '../hooks/useFullscreen.ts'
import { usePlayerShortcuts } from '../hooks/usePlayerShortcuts.ts'
import { SyncedLyrics } from '../components/player/SyncedLyrics.tsx'
import { PlainLyrics } from '../components/player/PlainLyrics.tsx'
import { TapSync } from '../components/player/TapSync.tsx'
import { ControlsBar } from '../components/player/ControlsBar.tsx'
import { SettingsDrawer } from '../components/player/SettingsDrawer.tsx'
import { LyricsPicker } from '../components/player/LyricsPicker.tsx'
import {
  AlertIcon,
  BackIcon,
  ExitFullscreenIcon,
  FullscreenIcon,
  HeartIcon,
  MiniIcon,
  PlayIcon,
  QueueIcon,
  VideoIcon,
} from '../components/Icons.tsx'
import { useToast } from '../components/Toast.tsx'
import { Eq, Toy } from '../components/Toy.tsx'

export function PlayerPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const play = usePlaySong()
  const toast = useToast()
  const rootRef = useRef<HTMLDivElement>(null)

  const known = useStore((s) => s.known[id])
  const settings = useStore((s) => s.settings)
  const offset = useStore((s) => s.offsets[id] ?? 0)
  const queue = useStore((s) => s.queue)
  const userSync = useStore((s) => s.userSync[id])
  const { setOffset, addRecent, takeNext, takePrevious, toggleFavorite, updateSettings, setLyricsChoice, setUserSync, remember } =
    useStore.getState()
  const isFav = useIsFavorite(id)
  const openDrawer = useUi((s) => s.openDrawer)

  const [metaError, setMetaError] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [tapSync, setTapSync] = useState(false)
  const [ended, setEnded] = useState(false)

  // ---- Song metadata (instant when it came from a list) ----
  const song: Song | null = known ?? null
  useEffect(() => {
    setMetaError(false)
    if (known) return
    const ctrl = new AbortController()
    api
      .video(id, ctrl.signal)
      .then((s) => remember([s]))
      .catch((e: Error) => e.name !== 'AbortError' && setMetaError(true))
    return () => ctrl.abort()
  }, [id, known, remember])

  // ---- Player ----
  const nextRef = useRef<() => void>(() => {})
  const onEnded = useCallback(() => {
    const { settings, queue } = useStore.getState()
    if (settings.autoplayNext && queue.length) nextRef.current()
    else setEnded(true)
  }, [])
  const { hostRef, status, getTime, controls } = useYouTubePlayer(id, { onEnded })

  useEffect(() => {
    setEnded(false)
    setTapSync(false)
  }, [id])
  useEffect(() => {
    if (status.playing) setEnded(false)
  }, [status.playing])

  const next = useCallback(() => {
    const n = takeNext(song)
    if (n) play(n)
    else toast('The queue is empty')
  }, [song, takeNext, play, toast])
  nextRef.current = next

  const prev = useCallback(() => {
    if (getTime() > 5) return controls.seek(0)
    const p = takePrevious(song)
    if (p) play(p)
    else controls.seek(0)
  }, [song, getTime, controls, takePrevious, play])

  // Durations aren't known until the player loads; store them for playlists.
  useEffect(() => {
    if (status.duration > 0 && song && Math.round(status.duration) !== song.duration) {
      useStore.getState().setDuration(id, status.duration)
    }
  }, [status.duration, id, song])

  // ---- Recent history + title ----
  useEffect(() => {
    if (!song) return
    addRecent(song)
    const { track, artist } = songMeta(song)
    document.title = `${track} · ${artist} · Encore`
  }, [song?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Lyrics lookup (wait briefly for the duration when unknown) ----
  const [lookupDuration, setLookupDuration] = useState<{ id: string; d?: number } | null>(null)
  useEffect(() => {
    if (!song || lookupDuration?.id === id) return
    const d = song.duration || (status.duration > 0 ? status.duration : undefined)
    if (d || status.error) return setLookupDuration({ id, d })
    const t = window.setTimeout(() => setLookupDuration({ id }), 3000)
    return () => window.clearTimeout(t)
  }, [song, id, status.duration, status.error, lookupDuration?.id])
  const lookup = useMemo(
    () => (song && lookupDuration?.id === song.id ? { song, duration: lookupDuration.d } : null),
    [song, lookupDuration],
  )
  const { lyrics, retry } = useLyrics(lookup)

  // ---- Fullscreen & shortcuts ----
  const fs = useFullscreen(rootRef)
  const changeOffset = useCallback((v: number) => setOffset(id, Math.max(-30, Math.min(30, v))), [id, setOffset])
  usePlayerShortcuts({
    controls,
    getTime,
    volume: status.muted ? 0 : status.volume,
    toggleFullscreen: fs.toggle,
    next: () => queue.length && next(),
    nudgeOffset: (d) => changeOffset(offset + d),
    toggleVideo: () => updateSettings({ videoMode: settings.videoMode === 'mini' ? 'large' : 'mini' }),
    disabled: settingsOpen || pickerOpen,
  })

  const meta = song ? songMeta(song) : null
  const timing = lyrics.status === 'ready' ? lyrics.timing : null
  const mini = settings.videoMode === 'mini'
  const thumb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

  const style = {
    '--lyric-size': `calc(clamp(1.65rem, 1rem + 3.4vw, 4rem) * ${settings.fontScale})`,
  } as CSSProperties

  // ---- Lyrics area ----
  let stage: React.ReactNode
  if (tapSync && lyrics.status === 'ready') {
    stage = (
      <TapSync
        lines={lyrics.plain}
        getTime={getTime}
        playing={status.playing}
        onStart={() => {
          controls.seek(0)
          controls.play()
        }}
        onCancel={() => setTapSync(false)}
        onSave={(lrc) => {
          setUserSync(id, { lrc, sourceId: lyrics.record.id, createdAt: Date.now() })
          setOffset(id, 0)
          setTapSync(false)
          toast('Timing saved. Sing along!')
        }}
      />
    )
  } else if (ended) {
    stage = (
      <Centered>
        <Toy name="mic" drift className="h-28 w-28 object-contain" />
        <p className="mt-4 font-display text-3xl font-semibold">That’s a wrap!</p>
        <p className="mt-2 text-muted">Nice singing. What’s next?</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              setEnded(false)
              controls.seek(0)
              controls.play()
            }}
            className="key key-primary key-sm rounded-full px-5 py-2.5 font-extrabold"
          >
            Sing it again
          </button>
          <Link to="/" className="key key-sm rounded-full px-5 py-2.5 font-bold">
            Back home
          </Link>
        </div>
      </Centered>
    )
  } else if (lyrics.status === 'idle' || lyrics.status === 'loading') {
    stage = (
      <Centered>
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} className="dot-breathe h-3 w-3 rounded-full bg-accent" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
        </div>
        <p className="mt-4 text-muted">Finding lyrics…</p>
      </Centered>
    )
  } else if (lyrics.status === 'error') {
    stage = (
      <Centered>
        <p className="text-xl font-bold">Couldn’t load lyrics</p>
        <p className="mt-2 max-w-sm text-muted">{lyrics.message}</p>
        <button onClick={retry} className="key key-primary key-sm mt-5 rounded-full px-5 py-2.5 font-extrabold">
          Try again
        </button>
      </Centered>
    )
  } else if (lyrics.status === 'not-found') {
    stage = (
      <Centered>
        <Toy name="cassette" drift className="h-24 w-24 object-contain" />
        <p className="mt-3 font-display text-2xl font-semibold">No lyrics found</p>
        <p className="mt-2 max-w-md text-pretty text-muted">
          We couldn’t find lyrics for “{[lyrics.query.artist, lyrics.query.track].filter(Boolean).join(' – ')}”. The
          music keeps playing; you can search the lyrics database yourself.
        </p>
        <button onClick={() => setPickerOpen(true)} className="key key-primary key-sm mt-5 rounded-full px-5 py-2.5 font-extrabold">
          Search lyrics
        </button>
      </Centered>
    )
  } else if (lyrics.status !== 'ready') {
    stage = null
  } else if (lyrics.instrumental && !lyrics.lines?.length && !lyrics.plain.length) {
    stage = (
      <Centered>
        <Toy name="speaker" drift className="h-28 w-28 object-contain" />
        <p className="mt-3 font-display text-2xl font-semibold">Instrumental</p>
        <p className="mt-2 text-muted">This track has no vocals. Enjoy the music, or hum along.</p>
      </Centered>
    )
  } else if (lyrics.lines) {
    stage = <SyncedLyrics lines={lyrics.lines} getTime={getTime} offset={offset} onSeek={controls.seek} />
  } else {
    stage = (
      <PlainLyrics
        lines={lyrics.plain}
        banner={
          <div className="rounded-2xl bg-warn-tint p-4 text-left ring-1 ring-warn/30 sm:p-5">
            <p className="font-bold text-warn">These lyrics aren’t synchronized</p>
            <p className="mt-1 text-sm text-warn">
              The lyrics database only has the text for this song, without timing, so they won’t scroll on their own.
              Sync them yourself in one play-through, or look for a synced version.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setTapSync(true)} className="key key-primary key-sm rounded-full px-4 py-2 text-sm font-bold">
                Tap to sync
              </button>
              <button onClick={() => setPickerOpen(true)} className="key key-sm rounded-full px-4 py-2 text-sm font-bold">
                Find synced lyrics
              </button>
            </div>
          </div>
        }
      />
    )
  }

  const credit = lyrics.status === 'ready' ? `${lyrics.record.artistName} – ${lyrics.record.trackName}` : null

  return (
    <div ref={rootRef} style={style} className="fixed inset-0 flex flex-col overflow-hidden bg-bg text-fg">
      <Backdrop mode={settings.background} thumb={thumb} />

      {/* Top bar */}
      <header className="relative z-20 flex items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:gap-3 sm:px-6">
        <button
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="key key-sm grid h-10 w-10 shrink-0 place-items-center rounded-full"
          aria-label="Back"
          title="Back"
        >
          <BackIcon />
        </button>
        <div className="lcd flex min-w-0 flex-1 items-center gap-3 rounded-[18px] px-2 py-1.5 sm:max-w-xl sm:px-2.5">
          {thumb && (
            <span className="screen hidden h-9 w-12 shrink-0 rounded-[8px] sm:block">
              <img src={thumb} alt="" />
            </span>
          )}
          {meta ? (
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base leading-tight sm:text-lg">{meta.track}</h1>
              <p className="truncate text-sm font-semibold text-muted">{meta.artist}</p>
            </div>
          ) : metaError ? (
            <p className="text-muted">Unknown video</p>
          ) : (
            <div className="space-y-1.5">
              <div className="skeleton h-4 w-48 rounded" />
              <div className="skeleton h-3 w-28 rounded" />
            </div>
          )}
          {status.playing && <Eq className="mr-1.5 shrink-0 text-accent" />}
        </div>
        <div className="hidden flex-1 sm:block" />
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {song && (
            <TopButton onClick={() => toggleFavorite(song)} label={isFav ? 'Remove from favorites' : 'Add to favorites'} active={isFav}>
              <HeartIcon filled={isFav} />
            </TopButton>
          )}
          <TopButton
            onClick={() => updateSettings({ videoMode: mini ? 'large' : 'mini' })}
            label={mini ? 'Show large video (V)' : 'Minimize video (V)'}
          >
            {mini ? <VideoIcon /> : <MiniIcon />}
          </TopButton>
          <TopButton onClick={() => openDrawer('queue')} label="Queue">
            <span className="relative">
              <QueueIcon />
              {queue.length > 0 && (
                <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent">
                  {queue.length}
                </span>
              )}
            </span>
          </TopButton>
          {fs.supported && (
            <TopButton onClick={fs.toggle} label={fs.active ? 'Exit full screen (Esc)' : 'Full screen (F)'}>
              {fs.active ? <ExitFullscreenIcon /> : <FullscreenIcon />}
            </TopButton>
          )}
        </div>
      </header>

      {/* Stage */}
      <main className={`relative z-10 flex min-h-0 flex-1 flex-col ${mini ? '' : 'lg:flex-row lg:items-center'}`}>
        {/* The video element never moves in the DOM (moving it would reload the iframe); only its styling changes. */}
        <div
          className={
            mini
              ? 'fixed bottom-[calc(8rem+env(safe-area-inset-bottom))] right-3 z-30 h-[200px] w-[356px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-[18px] bg-black shadow-2xl ring-[5px] ring-plum sm:right-6'
              : 'relative mx-auto w-full max-w-3xl shrink-0 px-3 sm:px-6 lg:mx-0 lg:w-[40%] lg:max-w-[640px] lg:pl-6 lg:pr-0'
          }
        >
          <div className={mini ? 'h-full w-full' : 'relative aspect-video max-h-[34vh] w-full overflow-hidden rounded-[22px] bg-black ring-[5px] ring-plum shadow-[0_0_0_7px_rgb(var(--hi)/0.5),0_24px_40px_-20px_rgb(var(--shade)/0.7)] lg:max-h-none'}>
            <div ref={hostRef} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
            {status.needsGesture && !status.error && (
              <button
                onClick={controls.play}
                className="absolute inset-0 grid place-items-center bg-black/60 text-fg"
                aria-label="Start playback"
              >
                <span className="key key-primary flex items-center gap-3 rounded-full px-6 py-3 font-bold">
                  <PlayIcon /> Tap to start
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="lyric-screen relative mx-2 mb-3 mt-2 min-h-0 flex-1 self-stretch overflow-hidden rounded-[32px] sm:mx-6 lg:my-4 lg:ml-6">
          {status.error ? (
            <PlaybackError
              error={status.error}
              searchQuery={meta ? `${meta.artist} ${meta.track}` : ''}
              hasNext={queue.length > 0}
              onNext={next}
            />
          ) : (
            stage
          )}
        </div>
      </main>

      <ControlsBar
        status={status}
        controls={controls}
        getTime={getTime}
        onPrev={prev}
        onNext={next}
        hasNext={queue.length > 0}
        offset={offset}
        onOffset={changeOffset}
        timing={timing}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        offset={offset}
        onOffset={changeOffset}
        canTapSync={lyrics.status === 'ready' && lyrics.plain.length > 0 && lyrics.timing !== 'line' && lyrics.timing !== 'word'}
        hasUserTiming={!!userSync}
        onTapSync={() => {
          setSettingsOpen(false)
          setTapSync(true)
        }}
        onClearUserTiming={() => {
          setUserSync(id, null)
          toast('Your timing was deleted')
        }}
        onChooseLyrics={() => {
          setSettingsOpen(false)
          setPickerOpen(true)
        }}
        lyricsCredit={credit}
      />

      <LyricsPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        initialQuery={
          lyrics.status === 'ready' || lyrics.status === 'not-found'
            ? [lyrics.query.artist, lyrics.query.track].filter(Boolean).join(' ')
            : meta
              ? `${meta.artist} ${meta.track}`
              : ''
        }
        videoDuration={song?.duration || status.duration || undefined}
        currentId={lyrics.status === 'ready' ? lyrics.record.id : undefined}
        onPick={(r) => {
          setLyricsChoice(id, r.id)
          setPickerOpen(false)
        }}
        onReset={
          lyrics.status === 'ready' && lyrics.manual
            ? () => {
                setLyricsChoice(id, null)
                setPickerOpen(false)
              }
            : undefined
        }
      />
    </div>
  )
}

function TopButton({
  onClick,
  label,
  active,
  children,
}: {
  onClick: () => void
  label: string
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`key key-sm grid h-10 w-10 place-items-center rounded-full ${active ? 'text-accent' : ''}`}
    >
      {children}
    </button>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="fade-up flex h-full flex-col items-center justify-center px-6 py-10 text-center">{children}</div>
}

function Backdrop({ mode, thumb }: { mode: 'artwork' | 'gradient' | 'plain'; thumb: string }) {
  if (mode === 'plain') return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {mode === 'artwork' ? (
        <>
          <div key={thumb} className="fade-up absolute inset-0">
            <img src={thumb} alt="" className="h-full w-full scale-125 object-cover opacity-30 blur-[70px] saturate-150 dark:opacity-35" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-accent-tint/50 via-bg/60 to-bg/90 dark:from-bg/30 dark:via-bg/55" />
          <div className="absolute -left-1/4 -top-1/3 h-[70vh] w-[70vh] rounded-full bg-accent-soft/35 blur-[120px] dark:bg-accent/15" />
        </>
      ) : (
        <>
          <div className="absolute -left-1/4 -top-1/3 h-[80vh] w-[80vh] rounded-full bg-accent/30 blur-[140px]" />
          <div className="absolute -bottom-1/3 -right-1/4 h-[70vh] w-[70vh] rounded-full bg-accent-soft/40 blur-[140px] dark:bg-lavender/15" />
        </>
      )}
      {/* a few toys resting at the edges of the studio, well clear of the lyrics */}
      <Toy name="note-lavender" drift className="absolute left-[3%] top-[18%] hidden w-14 opacity-70 2xl:block" style={{ ['--r' as string]: '-12deg' }} />
      <Toy name="star" drift className="absolute bottom-[22%] left-[2%] hidden w-12 opacity-70 2xl:block" style={{ animationDelay: '-2s' }} />
    </div>
  )
}

function PlaybackError({
  error,
  searchQuery,
  hasNext,
  onNext,
}: {
  error: string
  searchQuery: string
  hasNext: boolean
  onNext: () => void
}) {
  const text =
    error === 'not-embeddable'
      ? 'The owner of this video doesn’t allow it to be played on other websites.'
      : error === 'not-found'
        ? 'This video was removed, made private, or isn’t available in your region.'
        : error === 'load-failed'
          ? 'The YouTube player couldn’t load. Check your connection or any content blocker.'
          : 'YouTube couldn’t play this video.'
  return (
    <Centered>
      <AlertIcon size={40} className="text-warn" />
      <p className="mt-4 font-display text-2xl font-semibold">Can’t play this one</p>
      <p className="mt-2 max-w-md text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {searchQuery && (
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery + ' lyrics')}`}
            target="_blank"
            rel="noreferrer"
            className="key key-primary key-sm rounded-full px-5 py-2.5 font-extrabold"
          >
            Find another version on YouTube
          </a>
        )}
        <Link to="/" className="key key-sm rounded-full px-5 py-2.5 font-bold">
          Back home
        </Link>
        {hasNext && (
          <button onClick={onNext} className="key key-sm rounded-full px-5 py-2.5 font-bold">
            Skip to next
          </button>
        )}
      </div>
    </Centered>
  )
}
