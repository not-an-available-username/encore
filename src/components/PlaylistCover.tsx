import type { Song } from '../../shared/types.ts'
import { Toy, type ToyName } from './Toy.tsx'

/** Pastel "packaging" colours paired with a toy from the collection. */
const SETS: { bg: string; toy: ToyName }[] = [
  { bg: 'from-[#ffe9b0] to-[#ffd27a]', toy: 'star' },
  { bg: 'from-[#dcecff] to-[#a9d2ff]', toy: 'cd' },
  { bg: 'from-[#d9f6e7] to-[#a8e6c8]', toy: 'headphones' },
  { bg: 'from-[#ece5ff] to-[#c8b6ff]', toy: 'note' },
  { bg: 'from-[#ffe1ec] to-[#ffb0cf]', toy: 'mic' },
]

function hash(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0
  return Math.abs(h)
}

/** Square cover art: thumbnails behind screen glass, or a pastel box with a 3D toy. */
export function PlaylistCover({
  songs,
  seed,
  kind = 'playlist',
  className = '',
}: {
  songs: Song[]
  seed: string
  kind?: 'playlist' | 'favorites' | 'recent'
  className?: string
}) {
  const special = kind !== 'playlist'
  const thumbs = [...new Set(songs.map((s) => s.thumbnail))].slice(0, 4)
  if (special || thumbs.length === 0) {
    const set =
      kind === 'favorites'
        ? { bg: 'from-[#ffd9e8] to-[#ff9cc6]', toy: 'heart' as ToyName }
        : kind === 'recent'
          ? { bg: 'from-[#efe8ff] to-[#cdbdff]', toy: 'cassette' as ToyName }
          : SETS[hash(seed) % SETS.length]
    return (
      <div
        className={`relative grid aspect-square place-items-center overflow-hidden rounded-[22%] bg-gradient-to-br shadow-soft ${set.bg} ${className}`}
        style={{ boxShadow: 'inset 0 2px 0 rgb(255 255 255 / .7), inset 0 -6px 14px rgb(0 0 0 / .06), var(--shadow)' }}
      >
        <span className="absolute inset-x-[12%] top-[7%] h-[22%] rounded-full bg-white/35 blur-md" />
        <Toy name={set.toy} className="relative h-[74%] w-[74%] object-contain" />
      </div>
    )
  }
  if (thumbs.length < 4) {
    return (
      <div className={`screen aspect-square rounded-[18%] ${className}`}>
        <img src={thumbs[0]} alt="" loading="lazy" />
      </div>
    )
  }
  return (
    <div className={`screen grid aspect-square grid-cols-2 gap-px rounded-[18%] ${className}`}>
      {thumbs.map((t) => (
        <img key={t} src={t} alt="" loading="lazy" />
      ))}
    </div>
  )
}
