import React, { Suspense, useEffect } from 'react'
import ChapterFlowNav from '../components/platform/ChapterFlowNav'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import ChapterScrollProvider from '../components/providers/ChapterScrollProvider'
import { ChapterStepProvider, useChapterStepContext } from '../contexts/ChapterStepContext'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { getPlatformPageBySlug } from '../content/platformSite'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

function normalizeToken(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function PlatformArticleDeepLinkSync() {
  const location = useLocation()
  const { steps, scrollToStep } = useChapterStepContext()

  useEffect(() => {
    if (steps.length === 0) return

    const hashToken = decodeURIComponent(location.hash.replace(/^#/, '')).trim()
    const queryToken = new URLSearchParams(location.search).get('step')?.trim() ?? ''
    const rawToken = hashToken || queryToken
    if (!rawToken) return

    const normalized = normalizeToken(rawToken)
    const indexFromId = steps.findIndex((step) => step.id && normalizeToken(step.id) === normalized)
    const indexFromLabel = indexFromId >= 0 ? indexFromId : steps.findIndex((step) => normalizeToken(step.label) === normalized)
    const numericIndex = Number(rawToken)
    const targetIndex = indexFromLabel >= 0 ? indexFromLabel : Number.isFinite(numericIndex) ? numericIndex - 1 : -1

    if (targetIndex < 0 || targetIndex >= steps.length) return

    const timer = window.setTimeout(() => {
      scrollToStep(targetIndex)
    }, 220)

    return () => {
      window.clearTimeout(timer)
    }
  }, [location.hash, location.search, scrollToStep, steps])

  return null
}

export default function PlatformArticlePage() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const homeRoute = toModeRoute('/platform', presentMode)
  const params = useParams<{ pageSlug: string }>()
  const page = getPlatformPageBySlug(params.pageSlug)
  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === page?.chapterId)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [params.pageSlug])

  if (!page || !chapter) {
    return <Navigate to={homeRoute} replace />
  }

  const ArticleComponent = chapter.component

  return (
    <ChapterStepProvider key={page.id}>
      <div className="platform-article-page">
        <PlatformArticleDeepLinkSync />

        <ChapterScrollProvider key={page.id}>
          <Suspense fallback={null}>
            <main className="platform-article-main">
              <ArticleComponent />
            </main>
            <ChapterFlowNav currentPageSlug={page.pageSlug} presentMode={presentMode} />
          </Suspense>
        </ChapterScrollProvider>
      </div>
    </ChapterStepProvider>
  )
}
