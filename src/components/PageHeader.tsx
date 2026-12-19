import type { ReactNode } from 'react'
import { PlayIcon, ShuffleIcon } from './Icons.tsx'
import { Toy, type ToyName } from './Toy.tsx'

/** Collection header: the cover sits like a boxed collectible, with a toy floating beside it. */
export function PageHeader({
  cover,
  label,
  title,
  meta,
  toy,
}: {
  cover: ReactNode
  label: string
  title: ReactNode
  meta?: ReactNode
  toy?: ToyName
}) {
  return (
    <header className="relative overflow-hidden px-4 pb-6 pt-8 sm:px-8 sm:pt-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-accent-tint via-accent-tint/40 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lavender/30 blur-3xl" />
      {toy && (
        <Toy
          name={toy}
          drift
          className="absolute right-6 top-6 hidden w-28 opacity-90 @5xl:block @6xl:right-12 @6xl:w-36"
          style={{ ['--r' as string]: '8deg' }}
        />
      )}
      <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-end sm:gap-8">
        <div className="w-44 shrink-0 -rotate-2 transition duration-500 ease-[var(--ease-spring)] hover:rotate-0 hover:scale-[1.03] sm:w-52 lg:w-56">
          {cover}
        </div>
        <div className="w-full min-w-0 text-center sm:text-left">
          <p className="sticker text-accent-strong">{label}</p>
          <div className="mt-3">{title}</div>
          {meta && <p className="mt-3 text-sm font-semibold text-muted">{meta}</p>}
        </div>
      </div>
    </header>
  )
}

export function PlayBar({
  onPlay,
  onShuffle,
  disabled,
  children,
}: {
  onPlay: () => void
  onShuffle?: () => void
  disabled?: boolean
  children?: ReactNode
}) {
  return (
    <div className="flex items-center gap-4 px-4 py-4 sm:px-8">
      <button
        onClick={onPlay}
        disabled={disabled}
        className="key key-primary grid h-16 w-16 place-items-center rounded-full"
        aria-label="Play"
        title="Play"
      >
        <PlayIcon size={26} className="translate-x-0.5" />
      </button>
      {onShuffle && (
        <button
          onClick={onShuffle}
          disabled={disabled}
          className="key key-sm grid h-12 w-12 place-items-center rounded-full text-accent"
          aria-label="Shuffle play"
          title="Shuffle play"
        >
          <ShuffleIcon size={22} />
        </button>
      )}
      {children}
    </div>
  )
}

export function Empty({ toy = 'mic', title, children }: { toy?: ToyName; title: string; children?: ReactNode }) {
  return (
    <div className="fade-up px-6 py-12 text-center">
      <div className="relative mx-auto h-32 w-32">
        <span className="absolute inset-x-4 bottom-1 h-4 rounded-[50%] bg-[rgb(var(--shade)/0.14)] blur-[6px]" />
        <Toy name={toy} drift className="relative h-full w-full object-contain" />
      </div>
      <p className="mt-4 font-display text-xl font-semibold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-sm text-muted">{children}</div>}
    </div>
  )
}
