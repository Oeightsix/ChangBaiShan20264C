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

  useEffect(() => {
    document.body.dataset.route = 'chapter'
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''

    return () => {
      delete document.body.dataset.route
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  if (!Number.isInteger(chapterOrder) || !chapter) {
    return <Navigate to="/home" replace />
  }

  const ChapterComponent = chapter.component
  const previous = CHAPTER_DEFINITIONS[chapter.order - 2] ?? null
  const next = CHAPTER_DEFINITIONS[chapter.order] ?? null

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
          onClick={() => previous && navigate(previous.route)}
          disabled={!previous}
        >
          上一章
        </button>
        <button type="button" onClick={() => navigate('/home')}>
          返回主页
        </button>
        <button
          type="button"
          onClick={() => next && navigate(next.route)}
          disabled={!next}
        >
          下一章
        </button>
      </footer>
    </div>
  )
}
