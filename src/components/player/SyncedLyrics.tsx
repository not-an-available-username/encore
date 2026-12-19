import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { activeIndex, type LyricLine } from '../../lib/lrc.ts'

interface Props {
  lines: LyricLine[]
  /** Smoothed playback clock (seconds) */
  getTime: () => number
  /** Seconds; positive delays the lyrics */
  offset: number
  onSeek: (seconds: number) => void
}

/** Lines whose text is empty are instrumental breaks. */
const isBreak = (l: LyricLine) => !l.text.trim()

/**
 * Time-synced lyrics. A requestAnimationFrame loop reads the playback
 * clock; React only re-renders when the active line changes. Word
 * highlighting and break countdowns are updated directly on the DOM to
 * keep it smooth.
 */
export function SyncedLyrics({ lines, getTime, offset, onSeek }: Props) {
  const [active, setActive] = useState(-1)
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const lineEls = useRef<(HTMLElement | null)[]>([])
  const introEl = useRef<HTMLDivElement>(null)
  const activeRef = useRef(-1)
  const offsetRef = useRef(offset)
  offsetRef.current = offset

  // Playback → active line
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const t = getTime() - offsetRef.current
      const idx = activeIndex(lines, t)
      if (idx !== activeRef.current) {
        activeRef.current = idx
        setActive(idx)
      }
      // Word-level highlighting for the current line
      const line = lines[idx]
      const el = lineEls.current[idx]
      if (line?.words && el) {
        const spans = el.querySelectorAll<HTMLElement>('[data-w]')
        spans.forEach((s) => {
          const sung = Number(s.dataset.w) <= t
          if ((s.dataset.sung === 'true') !== sung) s.dataset.sung = String(sung)
        })
      }
      // Countdown dots for the intro and instrumental breaks
      const nextTime = lines[idx + 1]?.time
      const gapEl = idx === -1 ? introEl.current : line && isBreak(line) ? el : null
      if (gapEl && nextTime !== undefined) {
        const remaining = nextTime - t
        gapEl.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => {
          const on = remaining <= Number(d.dataset.dot)
          if ((d.dataset.on === 'true') !== on) d.dataset.on = String(on)
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [lines, getTime])

  // Keep the active line centered.
  useLayoutEffect(() => {
    const center = () => {
      const vp = viewport.current
      const tr = track.current
      if (!vp || !tr) return
      const el = active === -1 ? introEl.current : lineEls.current[active]
      if (!el) return
      const y = vp.clientHeight * 0.4 - (el.offsetTop + el.offsetHeight / 2)
      tr.style.transform = `translate3d(0, ${Math.round(y)}px, 0)`
    }
    center()
    const ro = new ResizeObserver(center)
    if (viewport.current) ro.observe(viewport.current)
    if (track.current) ro.observe(track.current)
    return () => ro.disconnect()
  }, [active])

  const stateOf = (i: number) =>
    i === active ? 'current' : i < active ? 'past' : i === active + 1 ? 'next' : 'future'

  const firstTime = lines[0]?.time ?? 0

  return (
    <div
      ref={viewport}
      className="relative h-full overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_82%,transparent)]"
    >
      <div
        ref={track}
        className="mx-auto max-w-5xl px-5 transition-transform duration-[650ms] ease-out-soft will-change-transform sm:px-10"
      >
        {/* Intro: countdown before the first line */}
        <div
          ref={introEl}
          data-state={active === -1 ? 'current' : 'past'}
          className="lyric-line flex h-[1.6em] items-center justify-center gap-[0.35em] py-[0.25em] text-[length:var(--lyric-size)]"
          aria-hidden
        >
          {firstTime > 4 && <Dots />}
        </div>
        {lines.map((line, i) => {
          const state = stateOf(i)
          return (
            <p
              key={i}
              ref={(el) => {
                lineEls.current[i] = el
              }}
              data-state={state}
              onClick={() => onSeek(Math.max(0, line.time + offset - 0.3))}
              className="lyric-line cursor-pointer select-none text-balance py-[0.25em] text-center text-[length:var(--lyric-size)] font-extrabold leading-[1.18] tracking-tight"
              aria-current={state === 'current' ? 'true' : undefined}
            >
              {isBreak(line) ? (
                <span className="flex h-[1.18em] items-center justify-center gap-[0.35em]" aria-label="Instrumental">
                  {state === 'current' && (lines[i + 1]?.time ?? 0) - line.time > 4 ? <Dots /> : <span className="opacity-60">♪</span>}
                </span>
              ) : line.words && state === 'current' ? (
                line.words.map((w, wi) => (
                  <span key={wi} className="word" data-w={w.time} data-sung="false">
                    {w.text}
                  </span>
                ))
              ) : (
                line.text
              )}
            </p>
          )
        })}
        <div className="h-[45vh]" />
      </div>
    </div>
  )
}

/** Three dots that light up during the last 3 seconds before singing resumes. */
function Dots() {
  return (
    <>
      {[3, 2, 1].map((n) => (
        <span
          key={n}
          data-dot={n}
          data-on="false"
          className="inline-block h-[0.32em] w-[0.32em] rounded-full bg-fg/20 transition-all duration-300 data-[on=true]:scale-125 data-[on=true]:bg-accent data-[on=true]:shadow-[0_0_18px_var(--color-accent)]"
        />
      ))}
    </>
  )
}
