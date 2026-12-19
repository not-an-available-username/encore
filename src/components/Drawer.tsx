import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from './Icons.tsx'

interface Props {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  side?: 'right' | 'left'
  width?: string
}

/** Slide-over panel used for the queue and the player settings. */
export function Drawer({ open, onClose, title, children, side = 'right', width = 'sm:w-[420px]' }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-plum/30 backdrop-blur-[3px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={`absolute top-0 tray flex h-full w-full flex-col transition-transform duration-300 ease-out-soft ${width} ${
          side === 'right' ? 'right-0' : 'left-0'
        } ${open ? 'translate-x-0' : side === 'right' ? 'translate-x-full' : '-translate-x-full'}`}
      >
        <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
          <div className="min-w-0 flex-1 font-display text-xl font-semibold">{title}</div>
          <button
            onClick={onClose}
            className="key key-sm grid h-10 w-10 place-items-center rounded-full"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </header>
        {open && <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">{children}</div>}
      </aside>
    </div>
  )
}
