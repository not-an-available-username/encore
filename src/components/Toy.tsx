/**
 * Pre-rendered 3D objects from the Encore toy line (see src/three/models.tsx
 * and assets-studio.html). They share one set of materials and lighting
 * with the live 3D player on the home page.
 */
export type ToyName =
  | 'player'
  | 'logo'
  | 'heart'
  | 'heart-solid'
  | 'star'
  | 'note'
  | 'note-lavender'
  | 'cd'
  | 'cassette'
  | 'cassette-pink'
  | 'headphones'
  | 'mic'
  | 'speaker'

export function Toy({
  name,
  className = '',
  drift,
  style,
}: {
  name: ToyName
  className?: string
  /** gently bob in place */
  drift?: boolean
  style?: React.CSSProperties
}) {
  return (
    <img
      src={`/assets/3d/${name}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={`toy-img pointer-events-none ${drift ? 'drift' : ''} ${className}`}
      style={style}
    />
  )
}

/** Tiny animated equalizer, used to mark the song that's playing. */
export function Eq({ className = '' }: { className?: string }) {
  return (
    <span className={`eq ${className}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
