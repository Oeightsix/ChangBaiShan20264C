import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import PlatformLayout from './components/platform/PlatformLayout'
import LegacyChapterRedirect from './pages/LegacyChapterRedirect'
import LegacyPlatformRedirect from './pages/LegacyPlatformRedirect'
import PlatformArticlePage from './pages/PlatformArticlePage'
import PlatformHomePage from './pages/PlatformHomePage'
import PlatformSectionPage from './pages/PlatformSectionPage'
import './styles/app-shell.css'
import './styles/platform-shell.css'

export default function App() {
  return (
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
        <Route path="/present" element={<PlatformLayout presentMode />}>
          <Route index element={<PlatformHomePage />} />
          <Route path="chapters" element={<PlatformSectionPage />} />
          <Route path="chapters/:pageSlug" element={<PlatformArticlePage />} />
        </Route>
        <Route path="/chapter/:id" element={<LegacyChapterRedirect />} />
        <Route path="*" element={<Navigate to="/platform" replace />} />
      </Routes>
    </Suspense>
  )
}
