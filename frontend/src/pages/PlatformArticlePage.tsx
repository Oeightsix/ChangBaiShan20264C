import React, { Suspense, useEffect } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import ChapterScrollProvider from '../components/providers/ChapterScrollProvider'
import ChapterSidebar from '../components/ui/ChapterSidebar'
import { ChapterStepProvider, useChapterStepContext } from '../contexts/ChapterStepContext'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { getPlatformGroupBySlug, getPlatformPageBySlugs } from '../content/platformSite'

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
  const params = useParams<{ groupSlug: string; pageSlug: string }>()
  const page = getPlatformPageBySlugs(params.groupSlug, params.pageSlug)
  const group = getPlatformGroupBySlug(params.groupSlug)
  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === page?.chapterId)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [params.groupSlug, params.pageSlug])

  if (!page || !group || !chapter) {
    return <Navigate to="/platform" replace />
  }

  const ArticleComponent = chapter.component

  return (
    <ChapterStepProvider key={page.id}>
      <div className="platform-article-page">
        <div className="platform-article-banner">
          <div>
            <nav className="platform-breadcrumb" aria-label="面包屑">
              <Link to="/platform">平台首页</Link>
              <span>/</span>
              <Link to={`/platform/${group.slug}`}>{group.title}</Link>
              <span>/</span>
              <strong>{page.title}</strong>
            </nav>
            <p>{page.description}</p>
          </div>

          <div className="platform-article-actions">
            <Link to={`/platform/${group.slug}`} className="platform-secondary-link">
              返回栏目页
            </Link>
            <Link to="/platform" className="platform-inline-link">
              回到平台首页
            </Link>
          </div>
        </div>

        <PlatformArticleDeepLinkSync />
        <ChapterSidebar
          accent={chapter.accent}
          mode={chapter.navMode}
          chapterRoman={chapter.roman}
          chapterTitle={chapter.title}
        />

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
