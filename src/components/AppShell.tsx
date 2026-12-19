import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Logo } from './Logo.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'
import { LibraryList, useCreatePlaylist } from './LibraryList.tsx'
import { HomeIcon, LibraryIcon, PlusIcon, QueueIcon } from './Icons.tsx'
import { useStore } from '../store.ts'

/** Spotify-like layout: library sidebar + main panel (desktop), bottom tabs (mobile). */
export function AppShell({ children }: { children: ReactNode }) {
  const queueCount = useStore((s) => s.queue.length)
  const create = useCreatePlaylist()

  const navItem = ({ isActive }: { isActive: boolean }) =>
    `seg flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 font-extrabold ${
      isActive ? 'text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg'
    }`

  return (
    <div className="flex h-full gap-3 p-0 md:p-3">
      {/* Desktop sidebar */}
      <aside className="hidden w-[300px] shrink-0 flex-col gap-3 md:flex lg:w-[320px]">
        <div className="tray rounded-[28px] px-3 pb-3 pt-4">
          <div className="flex items-center justify-between px-2 pb-3">
            <Logo />
            <ThemeToggle />
          </div>
          <NavLink to="/" end className={navItem}>
            {({ isActive }) => (
              <>
                <HomeIcon filled={isActive} size={22} /> Home
              </>
            )}
          </NavLink>
          <NavLink to="/queue" className={navItem}>
            <QueueIcon size={22} /> Queue
            {queueCount > 0 && (
              <span className="lcd ml-auto rounded-lg px-2 py-0.5 font-display text-xs font-semibold tabular-nums text-accent-strong">{queueCount}</span>
            )}
          </NavLink>
        </div>
        <div className="tray flex min-h-0 flex-1 flex-col rounded-[28px]">
          <div className="flex items-center justify-between px-5 pb-2 pt-4">
            <NavLink to="/library" className="flex items-center gap-3 font-extrabold text-muted hover:text-fg">
              <LibraryIcon size={22} /> Your Library
            </NavLink>
            <button
              onClick={create}
              className="key key-sm grid h-9 w-9 place-items-center rounded-full text-accent"
              aria-label="Create playlist"
              title="Create playlist"
            >
              <PlusIcon />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <LibraryList />
          </div>
        </div>
      </aside>

      {/* Main panel */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden tray-md md:rounded-[28px]">
        <header className="flex items-center justify-between px-4 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
          <Logo />
          <ThemeToggle />
        </header>
        <main id="main" className="@container min-h-0 flex-1 overflow-y-auto pb-24 md:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile tab bar */}
      <nav className="tray fixed inset-x-2 bottom-2 z-40 grid grid-cols-3 rounded-[24px] pb-[env(safe-area-inset-bottom)] md:hidden">
        {[
          { to: '/', label: 'Home', icon: (a: boolean) => <HomeIcon filled={a} /> },
          { to: '/library', label: 'Library', icon: () => <LibraryIcon /> },
          { to: '/queue', label: 'Queue', icon: () => <QueueIcon /> },
        ].map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2.5 text-xs font-extrabold transition active:scale-90 ${isActive ? 'text-accent' : 'text-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                {t.icon(isActive)}
                {t.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
