import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTER_DEFINITIONS } from '../../content/chapters'
import { getChapterCoverImage } from '../../content/chapterImages'
import { PLATFORM_PAGES, getPlatformPageBySlug } from '../../content/platformSite'
import { toModeRoute } from '../../utils/routeMode'

interface FlowTarget {
  chapterId: string
  order: number
  title: string
  summary: string
  route: string
  image: {
    src: string
    alt: string
  } | null
}

function toFlowTarget(pageSlug: string): FlowTarget | null {
  const page = getPlatformPageBySlug(pageSlug)
  if (!page) return null

  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === page.chapterId)
  if (!chapter) return null

  return {
    chapterId: chapter.id,
    order: chapter.order,
    title: page.title,
    summary: page.summary,
    route: page.route,
    image: getChapterCoverImage(chapter.id),
  }
}

function formatOrder(order: number) {
  return String(order).padStart(2, '0')
}

export default function ChapterFlowNav({
  currentPageSlug,
  presentMode = false,
}: {
  currentPageSlug: string
  presentMode?: boolean
}) {
  const orderedTargets = useMemo(
    () =>
      PLATFORM_PAGES.map((item) => toFlowTarget(item.pageSlug)).filter(
        (item): item is FlowTarget => item !== null,
      ),
    [],
  )

  const currentIndex = orderedTargets.findIndex((item) => {
    const page = getPlatformPageBySlug(currentPageSlug)
    return page?.chapterId === item.chapterId
  })

  if (currentIndex < 0) return null

  const previous = currentIndex > 0 ? orderedTargets[currentIndex - 1] : null
  const next = currentIndex < orderedTargets.length - 1 ? orderedTargets[currentIndex + 1] : null
  const isSingle = !previous || !next

  return (
    <nav
      className={`chapter-flow-nav${isSingle ? ' chapter-flow-nav--single' : ''}`}
      aria-label="章节顺序导航"
    >
      {previous ? (
        <Link
          to={toModeRoute(previous.route, presentMode)}
          className="chapter-flow-card chapter-flow-card--previous"
        >
          {previous.image ? (
            <img
              src={previous.image.src}
              alt={previous.image.alt}
              className="chapter-flow-card__image"
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <div className="chapter-flow-card__veil" />
          <div className="chapter-flow-card__label">
            <p className="chapter-flow-card__kicker">上一章</p>
            <p className="chapter-flow-card__meta">Chapter {formatOrder(previous.order)}</p>
            <h3 className="chapter-flow-card__title">{previous.title}</h3>
            <p className="chapter-flow-card__summary">{previous.summary}</p>
          </div>
        </Link>
      ) : null}

      {next ? (
        <Link
          to={toModeRoute(next.route, presentMode)}
          className="chapter-flow-card chapter-flow-card--next"
        >
          {next.image ? (
            <img
              src={next.image.src}
              alt={next.image.alt}
              className="chapter-flow-card__image"
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <div className="chapter-flow-card__veil" />
          <div className="chapter-flow-card__label">
            <p className="chapter-flow-card__kicker">下一章</p>
            <p className="chapter-flow-card__meta">Chapter {formatOrder(next.order)}</p>
            <h3 className="chapter-flow-card__title">{next.title}</h3>
            <p className="chapter-flow-card__summary">{next.summary}</p>
          </div>
        </Link>
      ) : null}
    </nav>
  )
}

