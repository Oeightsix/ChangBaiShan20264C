import React, { Suspense, useEffect } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import ChapterScrollProvider from '../components/providers/ChapterScrollProvider'
import { CHAPTER_DEFINITIONS, getChapterByOrder } from '../content/chapters'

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
    <div className="app-shell app-shell-chapter">
      <ChapterScrollProvider key={chapter.id}>
        <Suspense fallback={null}>
          <main className="chapter-page-main">
            <ChapterComponent />
          </main>
        </Suspense>
      </ChapterScrollProvider>

      <footer className="chapter-page-footer">
        <button
          type="button"
          onClick={() => previous && navigateWithTopReset(previous.route)}
          disabled={!previous}
        >
          上一章
        </button>
        <button type="button" onClick={() => navigateWithTopReset('/home')}>
          返回主页
        </button>
        <button
          type="button"
          onClick={() => next && navigateWithTopReset(next.route)}
          disabled={!next}
        >
          下一章
        </button>
      </footer>
    </div>
  )
}
