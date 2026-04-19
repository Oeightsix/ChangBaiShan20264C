import React from 'react'
import { Link, Navigate } from 'react-router-dom'
import { PLATFORM_GROUPS } from '../content/platformSite'

const CHAPTER_GROUP = PLATFORM_GROUPS[0]

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

export default function PlatformSectionPage() {
  if (!CHAPTER_GROUP) {
    return <Navigate to="/platform" replace />
  }

  return (
    <div className="platform-section-page">
      <section className="platform-section-hero">
        <div>
          <span className="platform-section-kicker" style={{ color: CHAPTER_GROUP.accent }}>
            Chapters
          </span>
          <h1>{CHAPTER_GROUP.title}</h1>
        </div>
      </section>

      <section className="platform-section-grid">
        {CHAPTER_GROUP.pages.map((page, index) => (
          <Link key={page.id} to={page.route} className="platform-section-card platform-section-card--link">
            <span className="platform-card-kicker" style={{ color: page.accent }}>
              Chapter {formatChapterNumber(index)}
            </span>
            <h2>{page.title}</h2>
          </Link>
        ))}
      </section>
    </div>
  )
}
