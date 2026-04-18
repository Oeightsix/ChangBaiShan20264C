import React from 'react'
import { useChapterStepContext } from '../../contexts/ChapterStepContext'

interface ChapterSidebarProps {
  accent?: string
}

export default function ChapterSidebar({ accent = 'var(--accent-gold)' }: ChapterSidebarProps) {
  const { steps, activeStep, scrollToStep } = useChapterStepContext()

  if (steps.length <= 1) return null

  const progressPct = steps.length > 1 ? (activeStep / (steps.length - 1)) * 100 : 0

  return (
    <nav
      className="chapter-sidebar"
      style={{ '--sidebar-accent': accent } as React.CSSProperties}
      aria-label="章节导读"
    >
      <div className="chapter-sidebar-track">
        <div className="chapter-sidebar-rail" />
        <div
          className="chapter-sidebar-rail chapter-sidebar-rail--progress"
          style={{ height: `${progressPct}%` }}
        />
        {steps.map((step, i) => (
          <button
            key={i}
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
