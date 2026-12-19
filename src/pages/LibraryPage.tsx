import { useEffect } from 'react'
import { LibraryList, useCreatePlaylist } from '../components/LibraryList.tsx'
import { PlusIcon } from '../components/Icons.tsx'

export function LibraryPage() {
  const create = useCreatePlaylist()
  useEffect(() => {
    document.title = 'Your Library · Encore'
  }, [])
  return (
    <div className="px-2 pb-16 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-5 flex items-end justify-between gap-3 px-2">
        <h1 className="text-4xl sm:text-5xl">Your Library</h1>
        <button
          onClick={create}
          className="key key-primary key-sm inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold"
        >
          <PlusIcon size={16} /> New playlist
        </button>
      </div>
      <LibraryList />
    </div>
  )
}
