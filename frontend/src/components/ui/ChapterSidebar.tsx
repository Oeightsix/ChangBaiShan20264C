import React from 'react'
import { useChapterStepContext } from '../../contexts/ChapterStepContext'
import type { ChapterNavMode } from '../../content/chapters'

interface ChapterSidebarProps {
  accent?: string
  mode?: ChapterNavMode
  chapterRoman?: string
  chapterTitle?: string
}

function DotSidebar({ accent = 'var(--accent-gold)' }: { accent?: string }) {
  const { steps, activeStep, scrollToStep } = useChapterStepContext()
  if (steps.length <= 1) return null

  const progressPct = steps.length > 1 ? (activeStep / (steps.length - 1)) * 100 : 0

  return (
    <nav className="chapter-sidebar" style={{ '--sidebar-accent': accent } as React.CSSProperties} aria-label="章节导读">
      <div className="chapter-sidebar-track">
        <div className="chapter-sidebar-rail" />
        <div className="chapter-sidebar-rail chapter-sidebar-rail--progress" style={{ height: `${progressPct}%` }} />
        {steps.map((step, i) => (
          <button
            key={step.id ?? i}
            type="button"
            className={`chapter-sidebar-item${i === activeStep ? ' is-active' : ''}${i < activeStep ? ' is-past' : ''}`}
            onClick={() => scrollToStep(i)}
            data-label={step.label}
            title={step.label}
          >
            <span className="chapter-sidebar-dot" />
          </button>
        ))}
      </div>
    </nav>
  )
}

function CuratedSidebar({
  accent = 'var(--accent-gold)',
  chapterRoman = 'Chapter',
  chapterTitle = 'Current Chapter',
}: {
  accent?: string
  chapterRoman?: string
  chapterTitle?: string
}) {
  const { steps, activeStep, scrollToStep } = useChapterStepContext()
  if (steps.length === 0) return null

  return (
    <aside className="chapter-sidebar-curated" style={{ '--sidebar-accent': accent } as React.CSSProperties}>
      <div className="chapter-sidebar-curated__header">
        <span>{chapterRoman}</span>
        <h3>{chapterTitle}</h3>
      </div>

      <div className="chapter-sidebar-curated__list">
        {steps.map((step, i) => (
          <button
            key={step.id ?? i}
            type="button"
            className={`chapter-sidebar-curated__item${i === activeStep ? ' is-active' : ''}`}
            onClick={() => scrollToStep(i)}
            title={step.label}
          >
            <span className="chapter-sidebar-curated__icon">{step.icon ?? '•'}</span>
            <span className="chapter-sidebar-curated__text">
              <strong>{step.label}</strong>
              <small>{step.sublabel ?? step.summary ?? ''}</small>
            </span>
          </button>
        ))}
      </div>
    </aside>
  )
}

export default function ChapterSidebar({
  accent = 'var(--accent-gold)',
  mode = 'dot',
  chapterRoman,
  chapterTitle,
}: ChapterSidebarProps) {
  if (mode === 'curated-left') {
    return <CuratedSidebar accent={accent} chapterRoman={chapterRoman} chapterTitle={chapterTitle} />
  }

  return <DotSidebar accent={accent} />
}

