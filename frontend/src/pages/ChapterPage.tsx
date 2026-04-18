import React, { Suspense, useEffect } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import ChapterScrollProvider from '../components/providers/ChapterScrollProvider'
import ChapterSidebar from '../components/ui/ChapterSidebar'
import { ChapterStepProvider, useChapterStepContext } from '../contexts/ChapterStepContext'
import { CHAPTER_DEFINITIONS, getChapterByOrder } from '../content/chapters'
import type { ChapterDefinition } from '../content/chapters'

interface ChapterFooterProps {
  previous: ChapterDefinition | null
  next: ChapterDefinition | null
  onPrev: () => void
  onNext: () => void
  onHome: () => void
  accent: string
}

function ChapterFooter({ previous, next, onPrev, onNext, onHome, accent }: ChapterFooterProps) {
  const { steps, activeStep, scrollToStep } = useChapterStepContext()
  const hasSteps = steps.length > 1

  return (
    <footer className="chapter-footer" style={{ '--footer-accent': accent } as React.CSSProperties}>
      <div className="chapter-footer-pill">
        <button type="button" className="chapter-footer-ch-btn" onClick={onPrev} disabled={!previous} title={previous?.title}>
          上一章
        </button>

        {hasSteps && <div className="chapter-footer-divider" />}

        {hasSteps && (
          <div className="chapter-footer-step-nav">
            <button
              type="button"
              className="chapter-footer-step-btn"
              onClick={() => scrollToStep(activeStep - 1)}
              disabled={activeStep === 0}
              title="上一节"
            >
              {'<'}
            </button>

            <div className="chapter-footer-dots">
              {steps.map((step, i) => (
                <button
                  key={step.id ?? i}
                  type="button"
                  className={`chapter-footer-dot${i === activeStep ? ' is-active' : ''}${i < activeStep ? ' is-past' : ''}`}
                  onClick={() => scrollToStep(i)}
                  title={step.label}
                />
              ))}
            </div>

            <span className="chapter-footer-step-info">
              {String(activeStep + 1).padStart(2, '0')}/{steps.length}
            </span>

            <button
              type="button"
              className="chapter-footer-step-btn"
              onClick={() => scrollToStep(activeStep + 1)}
              disabled={activeStep === steps.length - 1}
              title="下一节"
            >
              {'>'}
            </button>
          </div>
        )}

        <div className="chapter-footer-divider" />

        <button type="button" className="chapter-footer-ch-btn chapter-footer-home-btn" onClick={onHome}>
          首页
        </button>

        <div className="chapter-footer-divider" />

        <button type="button" className="chapter-footer-ch-btn" onClick={onNext} disabled={!next} title={next?.title}>
          下一章
        </button>
      </div>
    </footer>
  )
}

function normalizeToken(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function ChapterDeepLinkSync() {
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

export default function ChapterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams<{ id: string }>()
  const chapterOrder = Number(params.id)
  const chapter = getChapterByOrder(chapterOrder)

  const scrollToPageTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }

  useEffect(() => {
    document.body.dataset.route = 'chapter'
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''
    return () => {
      delete document.body.dataset.route
    }
  }, [])

  useEffect(() => {
    scrollToPageTop()
  }, [location.pathname])

  if (!Number.isInteger(chapterOrder) || !chapter) {
    return <Navigate to="/home" replace />
  }

  const ChapterComponent = chapter.component
  const previous = CHAPTER_DEFINITIONS[chapter.order - 2] ?? null
  const next = CHAPTER_DEFINITIONS[chapter.order] ?? null

  const navigateWithTopReset = (route: string) => {
    scrollToPageTop()
    navigate(route)
  }

  return (
    <ChapterStepProvider key={chapter.id}>
      <div className={`app-shell app-shell-chapter nav-mode-${chapter.navMode}`}>
        <ChapterSidebar
          accent={chapter.accent}
          mode={chapter.navMode}
          chapterRoman={chapter.roman}
          chapterTitle={chapter.title}
        />
        <ChapterDeepLinkSync />

        <ChapterScrollProvider key={chapter.id}>
          <Suspense fallback={null}>
            <main className="chapter-page-main">
              <ChapterComponent />
            </main>
          </Suspense>
        </ChapterScrollProvider>

        <ChapterFooter
          previous={previous}
          next={next}
          onPrev={() => previous && navigateWithTopReset(previous.route)}
          onNext={() => next && navigateWithTopReset(next.route)}
          onHome={() => navigateWithTopReset('/home')}
          accent={chapter.accent}
        />
      </div>
    </ChapterStepProvider>
  )
}
