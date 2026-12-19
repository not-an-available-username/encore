import { Link } from 'react-router-dom'

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2" aria-label="Encore home">
      <img
        src="/assets/3d/logo.webp"
        alt=""
        width={44}
        height={44}
        draggable={false}
        className="toy-img h-11 w-11 -my-1 transition duration-300 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110"
      />
      {!compact && (
        <span className="font-display text-[1.5rem] font-semibold tracking-tight">
          encore<span className="text-accent">♡</span>
        </span>
      )}
    </Link>
  )
}
