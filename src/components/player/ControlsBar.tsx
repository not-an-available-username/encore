import { useEffect, useState } from 'react'
import type { PlayerControls, PlayerStatus } from '../../hooks/useYouTubePlayer.ts'
import type { Timing } from '../../hooks/useLyrics.ts'
import { formatOffset, formatTime } from '../../lib/format.ts'
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, SettingsIcon, VolumeIcon } from '../Icons.tsx'
import { Toy } from '../Toy.tsx'

interface Props {
  status: PlayerStatus
  controls: PlayerControls
  getTime: () => number
  onPrev: () => void
  onNext: () => void
  hasNext: boolean
  offset: number
  onOffset: (v: number) => void
  /** null while lyrics are loading or absent */
  timing: Timing | null
  onOpenSettings: () => void
}

const btn = 'key key-sm grid place-items-center rounded-full'

export function ControlsBar(p: Props) {
  const { status, controls } = p
  const [time, setTime] = useState(0)
  const [drag, setDrag] = useState<number | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => setTime(p.getTime()), 250)
    return () => window.clearInterval(id)
  }, [p.getTime])

  const duration = status.duration
  const shown = drag ?? time
  const pct = duration ? Math.min(100, (shown / duration) * 100) : 0
  const vol = status.muted ? 0 : status.volume
  const commit = () => {
    if (drag !== null) controls.seek(drag)
    setDrag(null)
  }
  const showOffset = p.timing && p.timing !== 'none'

  return (
    <div className="tray relative z-20 mx-0 rounded-t-[30px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:mx-3 sm:px-6">
      {/* little speaker grille + headphones resting on the deck */}
      <span aria-hidden className="absolute left-1/2 top-1.5 hidden -translate-x-1/2 gap-1.5 sm:flex">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className="h-1 w-1 rounded-full bg-[rgb(var(--shade)/0.25)]" />
        ))}
      </span>
      <Toy name="headphones" className="absolute -top-12 right-10 hidden w-20 rotate-12 xl:block" />
      {/* Seek bar */}
      <div className="flex items-center gap-3 font-display text-xs tabular-nums text-muted">
        <span className="w-11 text-right">{formatTime(shown)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(shown, duration || 1)}
          disabled={!duration}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          className="range flex-1"
          style={{ ['--pct' as string]: `${pct}%` }}
          aria-label="Seek"
          aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
        />
        <span className="w-11">−{formatTime(Math.max(0, duration - shown))}</span>
      </div>

      <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {/* Left: lyric timing */}
        <div className="flex min-w-0 items-center gap-2">
          {showOffset && (
            <div className="well hidden items-center gap-0.5 rounded-full p-1 sm:flex" role="group" aria-label="Lyrics timing">
              <button onClick={() => p.onOffset(p.offset - 0.5)} className="key key-flat h-7 rounded-full px-2.5 text-xs font-bold" title="Lyrics earlier ( [ )">
                −0.5s
              </button>
              <button
                onClick={() => p.onOffset(0)}
                className="h-7 min-w-12 px-1 font-display text-xs tabular-nums text-muted hover:text-fg"
                title="Lyrics offset (click to reset)"
              >
                {formatOffset(p.offset)}
              </button>
              <button onClick={() => p.onOffset(p.offset + 0.5)} className="key key-flat h-7 rounded-full px-2.5 text-xs font-bold" title="Lyrics later ( ] )">
                +0.5s
              </button>
            </div>
          )}
        </div>

        {/* Center: transport */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <button onClick={p.onPrev} className={`${btn} h-11 w-11`} aria-label="Previous" title="Previous / restart">
            <PrevIcon size={20} />
          </button>
          <button
            onClick={controls.toggle}
            disabled={!status.ready}
            className="key key-primary grid h-16 w-16 place-items-center rounded-full"
            aria-label={status.playing ? 'Pause' : 'Play'}
            title={status.playing ? 'Pause (Space)' : 'Play (Space)'}
          >
            {status.playing ? <PauseIcon size={24} /> : <PlayIcon size={24} className="translate-x-px" />}
          </button>
          <button onClick={p.onNext} disabled={!p.hasNext} className={`${btn} h-11 w-11`} aria-label="Next" title="Next in queue (N)">
            <NextIcon size={20} />
          </button>
        </div>

        {/* Right: volume, speed, settings */}
        <div className="flex items-center justify-end gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <button
              onClick={controls.toggleMute}
              className={`nub h-9 w-9 ${status.muted ? '!text-accent' : ''}`}
              aria-label={status.muted ? 'Unmute' : 'Mute'}
              title="Mute (M)"
            >
              <VolumeIcon level={vol / 100} size={19} />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={vol}
              onChange={(e) => controls.setVolume(Number(e.target.value))}
              className="range w-24"
              style={{ ['--pct' as string]: `${vol}%` }}
              aria-label="Volume"
            />
          </div>
          <select
            value={status.rate}
            onChange={(e) => controls.setRate(Number(e.target.value))}
            className="key key-sm key-flat h-9 cursor-pointer appearance-none rounded-full px-3 text-center font-display text-xs font-semibold tabular-nums"
            aria-label="Playback speed"
            title="Playback speed"
          >
            {status.rates.map((r) => (
              <option key={r} value={r} className="bg-surface">
                {r}×
              </option>
            ))}
          </select>
          <button onClick={p.onOpenSettings} className={`${btn} h-10 w-10`} aria-label="Settings" title="Settings">
            <SettingsIcon size={20} />
          </button>
        </div>
      </div>
    </div>
  )
}
