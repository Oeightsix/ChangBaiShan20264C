import React, { Suspense, useEffect } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import ChapterScrollProvider from '../components/providers/ChapterScrollProvider'
import ChapterSidebar from '../components/ui/ChapterSidebar'
import { ChapterStepProvider, useChapterStepContext } from '../contexts/ChapterStepContext'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { PLATFORM_GROUPS, getPlatformPageBySlug } from '../content/platformSite'

const CHAPTER_GROUP = PLATFORM_GROUPS[0]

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

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

export default function PlatformArticlePage() {
  const params = useParams<{ pageSlug: string }>()
  const page = getPlatformPageBySlug(params.pageSlug)
  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === page?.chapterId)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [params.pageSlug])

  if (!page || !chapter || !CHAPTER_GROUP) {
    return <Navigate to="/platform" replace />
  }

  const ArticleComponent = chapter.component
  const chapterIndex = CHAPTER_GROUP.pages.findIndex((item) => item.id === page.id)
  const chapterLabel = chapterIndex >= 0 ? `Chapter ${formatChapterNumber(chapterIndex)}` : 'Chapter'

  return (
    <ChapterStepProvider key={page.id}>
      <div className="platform-article-page">
        <section className="platform-article-banner">
          <div>
            <span className="platform-section-kicker" style={{ color: page.accent }}>
              {chapterLabel}
            </span>
            <h1>{page.title}</h1>
          </div>

          <div className="platform-article-actions">
            <Link to={`/platform/${CHAPTER_GROUP.slug}`} className="platform-secondary-link">
              目录
            </Link>
            <Link to="/platform" className="platform-inline-link">
              首页
            </Link>
          </div>
        </section>

        <PlatformArticleDeepLinkSync />
        <ChapterSidebar accent={chapter.accent} mode="dot" />

        <ChapterScrollProvider key={page.id}>
          <Suspense fallback={null}>
            <main className="platform-article-main">
              <ArticleComponent />
            </main>
          </Suspense>
        </ChapterScrollProvider>
      </div>
    </ChapterStepProvider>
  )
}
