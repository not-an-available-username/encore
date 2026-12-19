import { useRef, useState, type ReactNode } from 'react'
import type { Song } from '../../shared/types.ts'
import { useResolveLinks } from '../hooks/useResolveLinks.ts'
import { hasPlaylistOnlyLink } from '../lib/format.ts'
import { songMeta } from '../lib/songMeta.ts'
import { CloseIcon, LinkIcon, PlusIcon } from './Icons.tsx'

interface Props {
  /** Buttons shown once at least one link resolved */
  actions: (songs: Song[], clear: () => void) => ReactNode
  placeholder?: string
  size?: 'hero' | 'compact'
  autoFocus?: boolean
}

/**
 * Paste one or many YouTube links. They are looked up right away and shown
 * as a list you can trim before playing, queueing or saving them.
 */
export function PasteLinks({ actions, placeholder, size = 'compact', autoFocus }: Props) {
  const [text, setText] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const { items, songs, busy, add, remove, clear } = useResolveLinks()
  const hero = size === 'hero'

  const submit = (value = text) => {
    const v = value.trim()
    if (!v) return area.current?.focus()
    const { found, added } = add(v)
    if (!found) {
      setNotice(
        hasPlaylistOnlyLink(v)
          ? 'YouTube playlist links can’t be imported. Paste the links of the individual videos instead.'
          : 'No YouTube links found there. Try a link like youtube.com/watch?v=… or youtu.be/…',
      )
      return
    }
    setNotice(added < found ? `${found - added} link${found - added === 1 ? ' was' : 's were'} already in the list.` : null)
    setText('')
  }

  return (
    <div className="w-full">
      <div
        className={`tray group relative transition ${hero ? 'rounded-[30px] p-2.5' : 'rounded-[24px] p-2'}`}
      >
        <div className="flex items-start gap-2.5">
          <div
            className={`well flex min-w-0 flex-1 items-start gap-2 ring-2 ring-transparent transition group-focus-within:ring-accent ${
              hero ? 'rounded-[22px]' : 'rounded-[18px]'
            }`}
          >
          <LinkIcon size={hero ? 22 : 18} className={`ml-3.5 shrink-0 text-accent ${hero ? 'mt-4' : 'mt-3'}`} />
          <textarea
            ref={area}
            value={text}
            autoFocus={autoFocus}
            rows={1}
            onChange={(e) => {
              setText(e.target.value)
              setNotice(null)
            }}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text')
              if (/youtu/.test(pasted)) {
                e.preventDefault()
                submit(text + ' ' + pasted)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            spellCheck={false}
            aria-label="YouTube links"
            placeholder={placeholder ?? 'Paste YouTube links here, one or a whole bunch ♡'}
            className={`min-w-0 flex-1 resize-none bg-transparent pr-4 font-semibold outline-none placeholder:font-medium placeholder:text-muted ${
              hero ? 'min-h-14 py-4 text-lg' : 'min-h-11 py-2.5 text-base'
            }`}
            style={{ fieldSizing: 'content', maxHeight: 160 } as React.CSSProperties}
          />
          </div>
          <button
            onClick={() => submit()}
            className={`key key-primary shrink-0 rounded-full font-extrabold ${hero ? 'mt-1 h-12 px-6 text-base' : 'key-sm h-11 px-4 text-sm'}`}
          >
            <span className="hidden sm:inline">Add links</span>
            <PlusIcon size={20} className="sm:hidden" />
          </button>
        </div>
      </div>

      {notice && <p className="mt-3 px-4 text-sm font-semibold text-warn">{notice}</p>}

      {items.length > 0 && (
        <div className="fade-up tray mt-4 rounded-[26px] p-3 text-left sm:p-4">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="flex items-center gap-2 text-sm font-bold text-muted">
              {busy ? 'Looking up links…' : `${songs.length} song${songs.length === 1 ? '' : 's'} ready`}
            </p>
            <button onClick={clear} className="key key-sm key-flat rounded-full px-3 py-1 text-sm font-bold">
              Clear
            </button>
          </div>
          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {items.map((it) => (
              <li key={it.id} className="pop flex items-center gap-3 rounded-2xl p-1.5 hover:bg-surface-2">
                {it.status === 'ok' ? (
                  <>
                    <span className="screen h-10 w-16 shrink-0 rounded-[9px]">
                      <img src={it.song.thumbnail} alt="" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{songMeta(it.song).track}</span>
                      <span className="block truncate text-sm text-muted">{songMeta(it.song).artist}</span>
                    </span>
                  </>
                ) : it.status === 'loading' ? (
                  <>
                    <span className="skeleton h-10 w-16 shrink-0 rounded-lg" />
                    <span className="flex-1 space-y-1.5">
                      <span className="skeleton block h-3.5 w-2/3 rounded" />
                      <span className="skeleton block h-3 w-1/3 rounded" />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="grid h-10 w-16 shrink-0 place-items-center rounded-lg bg-warn-tint text-warn">!</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">youtu.be/{it.id}</span>
                      <span className="block truncate text-sm text-warn">{it.message}</span>
                    </span>
                  </>
                )}
                <button
                  onClick={() => remove(it.id)}
                  className="nub h-8 w-8 shrink-0"
                  aria-label="Remove from list"
                >
                  <CloseIcon size={15} />
                </button>
              </li>
            ))}
          </ul>
          {songs.length > 0 && <div className="mt-3 flex flex-wrap gap-2 px-1">{actions(songs, clear)}</div>}
        </div>
      )}
    </div>
  )
}
