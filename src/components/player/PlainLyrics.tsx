import type { ReactNode } from 'react'

/**
 * Lyrics without timestamps. Deliberately NOT auto-scrolled: we have no
 * timing information, so the user scrolls at their own pace.
 */
export function PlainLyrics({ lines, banner }: { lines: string[]; banner: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,black_6%,black_90%,transparent)]">
      <div className="mx-auto max-w-3xl px-5 pb-[30vh] pt-8 sm:px-10">
        {banner}
        <div className="mt-8 space-y-[0.35em] text-center text-[length:calc(var(--lyric-size)*0.72)] font-bold leading-snug text-fg/85">
          {lines.map((l, i) => (l ? <p key={i}>{l}</p> : <div key={i} className="h-[0.8em]" aria-hidden />))}
        </div>
      </div>
    </div>
  )
}
