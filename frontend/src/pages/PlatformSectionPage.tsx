import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { PLATFORM_GROUPS } from '../content/platformSite'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

const CHAPTER_GROUP = PLATFORM_GROUPS[0]

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

export default function PlatformSectionPage() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const homeRoute = toModeRoute('/platform', presentMode)

  if (!CHAPTER_GROUP) {
    return <Navigate to={homeRoute} replace />
  }

  return (
    <div className="catalog-index">
      <section className="catalog-index-hero rx">
        <p className="t-over">Catalog Index</p>
        <h1 className="t-h1">六章目录</h1>
        <p className="t-body">
          这一页作为图录目录，只承担章节索引与策展摘要。真正的常驻跳转由右下角命令面板负责，
          页面本身不再保留传统导航栏或左侧目录。
        </p>
      </section>

      <section className="catalog-index-list">
        {CHAPTER_GROUP.pages.map((page, index) => (
          <Link
            key={page.id}
            to={toModeRoute(page.route, presentMode)}
            className="catalog-index-entry rx"
            style={{ '--page-accent': page.accent } as React.CSSProperties}
          >
            <div className="catalog-index-entry__meta">
              <span className="catalog-index-entry__num t-num">{formatChapterNumber(index)}</span>
              <span className="catalog-index-entry__line" />
            </div>
            <div className="catalog-index-entry__copy">
              <p className="t-over">Chapter {formatChapterNumber(index)}</p>
              <h2 className="t-h3">{page.title}</h2>
              <p className="t-body">{page.description}</p>
            </div>
            <span className="catalog-index-entry__tail t-label">{page.summary}</span>
          </Link>
        ))}
      </section>
    </div>
  )
}
