import React, { Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import LoadingScreen from './components/ui/LoadingScreen'
import HomePage from './pages/HomePage'
import ChapterPage from './pages/ChapterPage'
import './styles/app-shell.css'
import './styles/chapter-nav.css'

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
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/chapter/:id" element={<ChapterPage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
