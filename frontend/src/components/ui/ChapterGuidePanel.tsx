import React from 'react'
import { useChapterStepContext } from '../../contexts/ChapterStepContext'

interface ChapterGuidePanelProps {
  question: string
  conclusion: string
  handoff: string
  evidenceLines: string[]
  readMinutes?: number
  accent?: string
}

export default function ChapterGuidePanel({
  question,
  conclusion,
  handoff,
  evidenceLines,
  readMinutes = 3,
  accent = 'var(--accent-gold)',
}: ChapterGuidePanelProps) {
  const { steps, scrollToStep } = useChapterStepContext()
  const jumpItems = steps.slice(1, 4)

  return (
    <section className="chapter-guide-panel" style={{ '--guide-accent': accent } as React.CSSProperties}>
      <div className="chapter-guide-header">
        <span>本章导览</span>
        <strong>{readMinutes} 分钟阅读</strong>
      </div>

      <div className="chapter-guide-main">
        <h4>{question}</h4>
        <p>{conclusion}</p>
      </div>

      <div className="chapter-guide-evidence">
        {evidenceLines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>

      {jumpItems.length > 0 && (
        <div className="chapter-guide-jumps">
          {jumpItems.map((step, index) => (
            <button key={step.id ?? `${step.label}-${index}`} type="button" onClick={() => scrollToStep(index + 1)}>
              {step.label}
            </button>
          ))}
        </div>
      )}

      <div className="chapter-guide-handoff">{handoff === '—' ? '本章结论将直接用于最终汇总。' : `下一章交接：${handoff}`}</div>
    </section>
  )
}
