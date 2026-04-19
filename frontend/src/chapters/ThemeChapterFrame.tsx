import React, { useEffect, useMemo, useRef } from 'react'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'

export interface ChapterFrameStat {
  label: string
  value: string
  note?: string
}

export interface ChapterFrameSection {
  id: string
  label: string
  sublabel: string
  kicker: string
  title: string
  summary?: string
  content: React.ReactNode
}

interface ThemeChapterFrameProps {
  chapterId: string
  intro: string
  stats: ChapterFrameStat[]
  sections: ChapterFrameSection[]
}

export default function ThemeChapterFrame({
  chapterId,
  intro,
  stats,
  sections,
}: ThemeChapterFrameProps) {
  const chapterMeta = useMemo(
    () => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null,
    [chapterId],
  )
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const headerRef = useRef<HTMLElement | null>(null)
  const sectionRefs = useRef<(HTMLElement | null)[]>([])

  const steps = useMemo(
    () => [
      {
        id: `${chapterId}-intro`,
        label: '概览',
        sublabel: '',
        icon: '00',
      },
      ...sections.map((section, index) => ({
        id: `${chapterId}-${section.id}`,
        label: section.label,
        sublabel: section.sublabel,
        icon: `${index + 1}`.padStart(2, '0'),
      })),
    ],
    [chapterId, sections],
  )

  useEffect(() => {
    registerSteps(steps, (index) => {
      if (index === 0) {
        headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }

      sectionRefs.current[index - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [registerSteps, steps])

  useEffect(() => {
    const nodes = [headerRef.current, ...sectionRefs.current].filter(
      (node): node is HTMLElement => Boolean(node),
    )
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const activeEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (!activeEntry) return

        const index = Number((activeEntry.target as HTMLElement).dataset.stepIndex ?? 0)
        setActiveStep(index)
      },
      {
        threshold: [0.2, 0.42, 0.66],
        rootMargin: '-22% 0px -32% 0px',
      },
    )

    nodes.forEach((node, index) => {
      node.dataset.stepIndex = String(index)
      observer.observe(node)
    })

    return () => observer.disconnect()
  }, [sections.length, setActiveStep])

  if (!chapterMeta) return null

  return (
    <div className="theme-story-page">
      <section ref={headerRef} className="theme-story-hero">
        <div className="theme-story-copy">
          <span className="theme-story-kicker">Current Topic</span>
          <h2>{chapterMeta.title}</h2>
        </div>

        <div className="theme-story-stats">
          {stats.map((item) => (
            <article key={item.label} className="theme-story-stat">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </article>
          ))}
        </div>
      </section>

      {sections.map((section, index) => (
        <section
          key={section.id}
          ref={(node) => {
            sectionRefs.current[index] = node
          }}
          className="theme-story-section"
        >
          <div className="theme-story-section__head">
            <span>{section.kicker}</span>
            <h3>{section.title}</h3>
            {section.summary ? <p>{section.summary}</p> : null}
          </div>
          {section.content}
        </section>
      ))}
    </div>
  )
}
