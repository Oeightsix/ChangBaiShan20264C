import React, { Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import LoadingScreen from './components/ui/LoadingScreen'
import PlatformLayout from './components/platform/PlatformLayout'
import LegacyChapterRedirect from './pages/LegacyChapterRedirect'
import LegacyPlatformRedirect from './pages/LegacyPlatformRedirect'
import PlatformArticlePage from './pages/PlatformArticlePage'
import PlatformHomePage from './pages/PlatformHomePage'
import PlatformSectionPage from './pages/PlatformSectionPage'
import './styles/app-shell.css'
import './styles/chapter-nav.css'
import './styles/platform-shell.css'

export default function App() {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 2200)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      {!loaded && <LoadingScreen />}
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Navigate to="/platform" replace />} />
          <Route path="/home" element={<Navigate to="/platform" replace />} />
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<PlatformHomePage />} />
            <Route path="chapters" element={<PlatformSectionPage />} />
            <Route path="chapters/:pageSlug" element={<PlatformArticlePage />} />
            <Route path=":legacyGroup" element={<LegacyPlatformRedirect />} />
            <Route path=":legacyGroup/:legacyPage" element={<LegacyPlatformRedirect />} />
          </Route>
          <Route path="/chapter/:id" element={<LegacyChapterRedirect />} />
          <Route path="*" element={<Navigate to="/platform" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
