import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toLrc } from '../../lib/lrc.ts'
import { formatTime } from '../../lib/format.ts'
import { TapIcon } from '../Icons.tsx'

interface Props {
  lines: string[]
  getTime: () => number
  playing: boolean
  onStart: () => void
  onSave: (lrc: string) => void
  onCancel: () => void
}

/** People tap slightly after they hear a line start. */
const REACTION_SECONDS = 0.2

/**
 * Manual synchronization for lyrics that have no timestamps: the user taps
 * once at the start of every line while the song plays. The result is saved
 * in this browser and used like any other synced lyrics.
 */
export function TapSync({ lines, getTime, playing, onStart, onSave, onCancel }: Props) {
  const singable = useMemo(() => lines.filter((l) => l.trim()), [lines])
  const [times, setTimes] = useState<number[]>([])
  const [started, setStarted] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const idx = times.length
  const done = idx >= singable.length

  const tap = useCallback(() => {
    if (!started || done) return
    const t = Math.max(0, getTime() - REACTION_SECONDS)
    setTimes((prev) => [...prev, Math.max(t, prev[prev.length - 1] ?? 0)])
  }, [started, done, getTime])

  const undo = () => setTimes((prev) => prev.slice(0, -1))

  const save = () => {
    const synced = times.map((time, i) => ({ time, text: singable[i] }))
    onSave(toLrc(synced))
  }

  // Enter or T taps (Space stays play/pause).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'Enter' || e.key.toLowerCase() === 't') {
        e.preventDefault()
        tap()
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tap])

  useLayoutEffect(() => {
    list.current?.querySelector('[data-target="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [idx])

  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto w-full max-w-3xl px-5 pt-4 sm:px-10">
        <div className="rounded-2xl bg-surface/90 p-4 ring-1 ring-accent/30 sm:p-5">
          <p className="font-bold">Tap to sync</p>
          <p className="mt-1 text-sm text-muted">
            {started
              ? 'Tap the button (or press Enter / T) exactly when each highlighted line starts. Backspace undoes the last tap.'
              : 'These lyrics have no timing. Play the song and tap once at the start of every line. Your timing is saved in this browser.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!started ? (
              <button
                onClick={() => {
                  setStarted(true)
                  setTimes([])
                  onStart()
                }}
                className="key key-primary key-sm rounded-full px-5 py-2.5 font-bold"
              >
                Start from the beginning
              </button>
            ) : (
              <>
                <button
                  onClick={tap}
                  disabled={done || !playing}
                  className="key key-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-lg font-bold"
                >
                  <TapIcon /> Tap
                </button>
                <button onClick={undo} disabled={!idx} className="key key-sm rounded-full px-4 py-2.5 font-bold">
                  Undo
                </button>
                <button
                  onClick={save}
                  disabled={idx < 2}
                  className="key key-primary key-sm rounded-full px-4 py-2.5 font-extrabold"
                >
                  {done ? 'Save timing' : `Save ${idx} lines`}
                </button>
              </>
            )}
            <button onClick={onCancel} className="rounded-full px-4 py-2.5 text-muted hover:text-fg">
              Cancel
            </button>
            <span className="ml-auto text-sm tabular-nums text-muted">
              {idx}/{singable.length}
            </span>
          </div>
        </div>
      </div>
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_88%,transparent)]">
        <ol className="mx-auto max-w-3xl space-y-1 px-5 py-[20vh] text-center sm:px-10">
          {singable.map((l, i) => (
            <li
              key={i}
              data-target={i === idx}
              className={`rounded-xl px-3 py-1.5 text-[length:calc(var(--lyric-size)*0.6)] font-bold transition ${
                i === idx ? 'bg-accent-tint text-fg ring-1 ring-accent/50' : i < idx ? 'text-fg/35' : 'text-muted'
              }`}
            >
              {i < idx && <span className="mr-3 align-middle text-xs font-medium tabular-nums text-accent-strong">{formatTime(times[i])}</span>}
              {l}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
