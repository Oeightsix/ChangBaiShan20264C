import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import PlatformLayout from './components/platform/PlatformLayout'
import LegacyChapterRedirect from './pages/LegacyChapterRedirect'
import LegacyPlatformRedirect from './pages/LegacyPlatformRedirect'
import PlatformArticlePage from './pages/PlatformArticlePage'
import PlatformGlossaryPage from './pages/PlatformGlossaryPage'
import PlatformHomePage from './pages/PlatformHomePage'
import PlatformMuseumPage from './pages/PlatformMuseumPage'
import MuseumDensityTopographyPage from './pages/MuseumDensityTopographyPage'
import MuseumTemporalPanoramaPage from './pages/MuseumTemporalPanoramaPage'
import MuseumAncientCatalogPage from './pages/MuseumAncientCatalogPage'
import MuseumResidenceMatrixPage from './pages/MuseumResidenceMatrixPage'
import GovernorOfficeModelPage from './pages/GovernorOfficeModelPage'
import MuseumEnvLayerMapPage from './pages/MuseumEnvLayerMapPage'
import MuseumHabitatParallelEvolutionPage from './pages/MuseumHabitatParallelEvolutionPage'
import PlatformDataScreenPage from './pages/PlatformDataScreenPage'
import { TransitionProvider } from './contexts/TransitionContext'
import { GlobalAudioProvider } from './contexts/GlobalAudioContext'
import './styles/app-shell.css'
import './styles/platform-shell.css'
import './styles/tradition.css'

export default function App() {
  return (
    <TransitionProvider>
      <GlobalAudioProvider>
        <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Navigate to="/platform" replace />} />
          <Route path="/home" element={<Navigate to="/platform" replace />} />
          <Route path="/glossary" element={<Navigate to="/platform/glossary" replace />} />
          <Route path="/platform/museum/density-topography" element={<MuseumDensityTopographyPage />} />
          <Route path="/platform/museum/temporal-panorama" element={<MuseumTemporalPanoramaPage />} />
          <Route path="/platform/museum/ancient-catalog" element={<MuseumAncientCatalogPage />} />
          <Route path="/platform/museum/residence-matrix" element={<MuseumResidenceMatrixPage />} />
          <Route path="/platform/museum/env-layer-map" element={<MuseumEnvLayerMapPage />} />
          <Route path="/platform/museum/habitat-parallel-evolution" element={<MuseumHabitatParallelEvolutionPage />} />
          <Route path="/platform/data-screen" element={<PlatformDataScreenPage />} />
          <Route path="/present/museum/density-topography" element={<MuseumDensityTopographyPage />} />
          <Route path="/present/museum/temporal-panorama" element={<MuseumTemporalPanoramaPage />} />
          <Route path="/present/museum/ancient-catalog" element={<MuseumAncientCatalogPage />} />
          <Route path="/present/museum/residence-matrix" element={<MuseumResidenceMatrixPage />} />
          <Route path="/present/museum/env-layer-map" element={<MuseumEnvLayerMapPage />} />
          <Route path="/present/museum/habitat-parallel-evolution" element={<MuseumHabitatParallelEvolutionPage />} />
          <Route path="/present/data-screen" element={<PlatformDataScreenPage />} />
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<PlatformHomePage />} />
            <Route path="glossary" element={<PlatformGlossaryPage />} />
            <Route path="museum" element={<PlatformMuseumPage />} />
            <Route path="governance-order/governor-office-model" element={<GovernorOfficeModelPage />} />
            <Route path="chapters" element={<Navigate to="/platform" replace />} />
            <Route path="chapters/:pageSlug" element={<LegacyPlatformRedirect />} />
            <Route path="overview" element={<LegacyPlatformRedirect />} />
            <Route path="overview/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="typologies" element={<LegacyPlatformRedirect />} />
            <Route path="typologies/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="knowledge" element={<LegacyPlatformRedirect />} />
            <Route path="knowledge/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="conservation" element={<LegacyPlatformRedirect />} />
            <Route path="conservation/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path=":pageSlug" element={<PlatformArticlePage />} />
          </Route>
          <Route path="/present" element={<PlatformLayout presentMode />}>
            <Route index element={<PlatformHomePage />} />
            <Route path="glossary" element={<PlatformGlossaryPage />} />
            <Route path="museum" element={<PlatformMuseumPage />} />
            <Route path="governance-order/governor-office-model" element={<GovernorOfficeModelPage />} />
            <Route path="chapters" element={<Navigate to="/present" replace />} />
            <Route path="chapters/:pageSlug" element={<LegacyPlatformRedirect />} />
            <Route path="overview" element={<LegacyPlatformRedirect />} />
            <Route path="overview/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="typologies" element={<LegacyPlatformRedirect />} />
            <Route path="typologies/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="knowledge" element={<LegacyPlatformRedirect />} />
            <Route path="knowledge/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path="conservation" element={<LegacyPlatformRedirect />} />
            <Route path="conservation/:legacyPage" element={<LegacyPlatformRedirect />} />
            <Route path=":pageSlug" element={<PlatformArticlePage />} />
          </Route>
          <Route path="/chapter/:id" element={<LegacyChapterRedirect />} />
          <Route path="*" element={<Navigate to="/platform" replace />} />
        </Routes>
      </Suspense>
      </GlobalAudioProvider>
    </TransitionProvider>
  )
}
