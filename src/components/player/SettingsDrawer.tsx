import { useStore, type BackgroundMode, type ThemePref, type VideoMode } from '../../store.ts'
import { Drawer } from '../Drawer.tsx'
import { formatOffset } from '../../lib/format.ts'

interface Props {
  open: boolean
  onClose: () => void
  offset: number
  onOffset: (v: number) => void
  canTapSync: boolean
  hasUserTiming: boolean
  onTapSync: () => void
  onClearUserTiming: () => void
  onChooseLyrics: () => void
  lyricsCredit: string | null
}

const BACKGROUNDS: { id: BackgroundMode; label: string }[] = [
  { id: 'artwork', label: 'Artwork' },
  { id: 'gradient', label: 'Glow' },
  { id: 'plain', label: 'Plain' },
]
const THEMES: { id: ThemePref; label: string }[] = [
  { id: 'light', label: 'Pink & white' },
  { id: 'dark', label: 'Pink & black' },
  { id: 'system', label: 'Auto' },
]
const VIDEO: { id: VideoMode; label: string }[] = [
  { id: 'large', label: 'Large' },
  { id: 'mini', label: 'Mini' },
]

const SHORTCUTS: [string, string][] = [
  ['Space / K', 'Play / pause'],
  ['← →', 'Seek 5 s'],
  ['↑ ↓', 'Volume'],
  ['M', 'Mute'],
  ['F', 'Full screen'],
  ['Esc', 'Exit full screen'],
  ['N', 'Next in queue'],
  ['[  ]', 'Lyrics timing −/+ 0.5 s'],
  ['V', 'Large / mini video'],
]

export function SettingsDrawer(p: Props) {
  const settings = useStore((s) => s.settings)
  const update = useStore((s) => s.updateSettings)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  return (
    <Drawer open={p.open} onClose={p.onClose} title="Karaoke settings">
      <div className="space-y-7 px-2 pt-2">
        <Field label="Lyrics size">
          <div className="flex items-center gap-3">
            <button
              onClick={() => update({ fontScale: Math.max(0.7, +(settings.fontScale - 0.1).toFixed(2)) })}
              className="key key-sm grid h-9 w-9 place-items-center rounded-full text-sm font-bold"
              aria-label="Smaller lyrics"
            >
              A−
            </button>
            <input
              type="range"
              min={0.7}
              max={1.8}
              step={0.05}
              value={settings.fontScale}
              onChange={(e) => update({ fontScale: Number(e.target.value) })}
              className="range flex-1"
              style={{ ['--pct' as string]: `${((settings.fontScale - 0.7) / 1.1) * 100}%` }}
              aria-label="Lyrics size"
            />
            <button
              onClick={() => update({ fontScale: Math.min(1.8, +(settings.fontScale + 0.1).toFixed(2)) })}
              className="key key-sm grid h-9 w-9 place-items-center rounded-full text-lg font-bold"
              aria-label="Bigger lyrics"
            >
              A+
            </button>
          </div>
        </Field>

        <Field label="Theme">
          <Segmented options={THEMES} value={theme} onChange={setTheme} />
        </Field>

        <Field label="Background">
          <Segmented options={BACKGROUNDS} value={settings.background} onChange={(background) => update({ background })} />
        </Field>

        <Field label="Video">
          <Segmented options={VIDEO} value={settings.videoMode} onChange={(videoMode) => update({ videoMode })} />
          <p className="mt-2 text-xs text-muted">Mini keeps a small player in the corner so the lyrics get the whole screen.</p>
        </Field>

        <Field label="Lyrics timing">
          <div className="flex items-center gap-2">
            <button onClick={() => p.onOffset(p.offset - 0.5)} className="key key-sm rounded-full px-3 py-2 text-sm font-bold">
              −0.5s
            </button>
            <span className="lcd w-16 rounded-xl py-1.5 text-center font-display font-semibold tabular-nums text-accent-strong">{formatOffset(p.offset)}</span>
            <button onClick={() => p.onOffset(p.offset + 0.5)} className="key key-sm rounded-full px-3 py-2 text-sm font-bold">
              +0.5s
            </button>
            {p.offset !== 0 && (
              <button onClick={() => p.onOffset(0)} className="ml-auto text-sm text-muted hover:text-fg">
                Reset
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">Lyrics ahead of the singer? Use +. Behind? Use −. Saved for this video.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={p.onChooseLyrics} className="key key-sm rounded-full px-4 py-2 text-sm font-bold">
              Wrong lyrics? Choose others
            </button>
            {p.canTapSync && (
              <button onClick={p.onTapSync} className="key key-sm rounded-full px-4 py-2 text-sm font-bold">
                {p.hasUserTiming ? 'Redo tap-sync' : 'Tap to sync'}
              </button>
            )}
            {p.hasUserTiming && (
              <button onClick={p.onClearUserTiming} className="rounded-full px-4 py-2 text-sm text-muted hover:text-fg">
                Delete my timing
              </button>
            )}
          </div>
        </Field>

        <Field label="Queue">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="font-semibold">Play the next song automatically</span>
            <input
              type="checkbox"
              checked={settings.autoplayNext}
              onChange={(e) => update({ autoplayNext: e.target.checked })}
              className="toy-switch"
            />
          </label>
        </Field>

        <Field label="Keyboard shortcuts">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {SHORTCUTS.map(([k, v]) => (
              <div key={k} className="contents">
                <dt>
                  <kbd className="rounded-md bg-surface-3 px-1.5 py-0.5 font-sans text-xs">{k}</kbd>
                </dt>
                <dd className="text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </Field>

        {p.lyricsCredit && (
          <p className="text-xs leading-relaxed text-muted">
            Lyrics: {p.lyricsCredit}, via{' '}
            <a href="https://lrclib.net" target="_blank" rel="noreferrer" className="underline hover:text-fg">
              LRCLIB
            </a>
            . Video and audio play in the official YouTube player.
          </p>
        )}
      </div>
    </Drawer>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 font-sans text-sm font-extrabold text-muted">{label}</h3>
      {children}
    </section>
  )
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="well flex gap-1 rounded-full p-1" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`seg flex-1 rounded-full px-3 py-2 text-sm font-bold ${value === o.id ? 'text-accent-strong' : 'text-muted hover:text-fg'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
