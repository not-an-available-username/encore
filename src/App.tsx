import { BrowserRouter, Navigate, Route, Routes, useLocation, useMatch } from 'react-router-dom'
import { useEffect } from 'react'
import { HomePage } from './pages/HomePage.tsx'
import { PlaylistPage } from './pages/PlaylistPage.tsx'
import { CollectionPage } from './pages/CollectionPage.tsx'
import { QueuePage } from './pages/QueuePage.tsx'
import { LibraryPage } from './pages/LibraryPage.tsx'
import { PlayerPage } from './pages/PlayerPage.tsx'
import { AppShell } from './components/AppShell.tsx'
import { QueueDrawer } from './components/QueueDrawer.tsx'
import { ToastProvider } from './components/Toast.tsx'
import { useApplyTheme } from './hooks/useTheme.ts'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.getElementById('main')?.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Shell() {
  useApplyTheme()
  const sing = useMatch('/sing/:id')
  if (sing) {
    return (
      <>
        <Routes>
          <Route path="/sing/:id" element={<PlayerPage />} />
        </Routes>
        <QueueDrawer currentId={sing.params.id} />
      </>
    )
  }
  return (
    <AppShell>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/playlist/:id" element={<PlaylistPage />} />
        <Route path="/favorites" element={<CollectionPage kind="favorites" />} />
        <Route path="/recent" element={<CollectionPage kind="recent" />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </BrowserRouter>
  )
}
