import React, { useEffect, useMemo, useRef } from 'react'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { THEME_CHAPTER_BLUEPRINT } from '../content/themeBlueprint'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'
import { ChartCard } from '../components/visualizations/DenseCharts'

interface ThemeChapterScaffoldProps {
  chapterId: string
}

const STEP_ORDER = [
  { id: 'intro', label: '本页导览', sublabel: '先抓住这一页在全片中的位置', icon: '00' },
  { id: 'focus', label: '核心视角', sublabel: '这一页最重要的三条观察线', icon: '01' },
  { id: 'clues', label: '关键线索', sublabel: '本页聚焦的主要内容层', icon: '02' },
  { id: 'bridge', label: '全片连接', sublabel: '它如何把叙事推向下一页', icon: '03' },
] as const

export default function ThemeChapterScaffold({ chapterId }: ThemeChapterScaffoldProps) {
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const chapterMeta = useMemo(() => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null, [chapterId])
  const blueprint = THEME_CHAPTER_BLUEPRINT[chapterId]
  const sectionRefs = useRef<(HTMLElement | null)[]>([])

  useEffect(() => {
    registerSteps(
      STEP_ORDER.map((step) => ({
        id: `${chapterId}-${step.id}`,
        label: step.label,
        sublabel: step.sublabel,
        icon: step.icon,
      })),
      (index) => {
        sectionRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      },
    )
  }, [chapterId, registerSteps])

  useEffect(() => {
    const nodes = sectionRefs.current.filter((node): node is HTMLElement => Boolean(node))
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

    return () => {
      observer.disconnect()
    }
  }, [setActiveStep])

  if (!chapterMeta || !blueprint) return null

  return (
    <div className="theme-story-page">
      <section
        ref={(node) => {
          sectionRefs.current[0] = node
        }}
        className="theme-story-hero"
      >
        <div className="theme-story-copy">
          <span className="theme-story-kicker">Current Topic</span>
          <h2>{chapterMeta.title}</h2>
          <p>{blueprint.intro}</p>
        </div>

        <div className="theme-story-guide">
          <ChapterGuidePanel
            question={chapterMeta.question}
            conclusion={chapterMeta.conclusion}
            handoff={chapterMeta.handoff}
            evidenceLines={chapterMeta.evidenceLines}
            readMinutes={chapterMeta.readMinutes}
            accent={chapterMeta.accent}
          />
        </div>

        <div className="theme-story-stats">
          <article className="theme-story-stat">
            <span>核心问题</span>
            <strong>{chapterMeta.evidenceLines[0] ?? '—'}</strong>
            <small>这是这一页最先需要被看清的线索。</small>
          </article>
          <article className="theme-story-stat">
            <span>章节重点</span>
            <strong>{chapterMeta.evidenceLines[1] ?? '—'}</strong>
            <small>它决定这一页与其他页面的区别。</small>
          </article>
          <article className="theme-story-stat">
            <span>阅读位置</span>
            <strong>{chapterMeta.order} / {CHAPTER_DEFINITIONS.length}</strong>
            <small>放在整个平台的长链条里理解更重要。</small>
          </article>
          <article className="theme-story-stat">
            <span>建议阅读</span>
            <strong>{chapterMeta.readMinutes} 分钟</strong>
            <small>先抓主问题，再回看细节与相关页面。</small>
          </article>
        </div>
      </section>

      <section
        ref={(node) => {
          sectionRefs.current[1] = node
        }}
        className="theme-story-section"
      >
        <div className="theme-story-section__head">
          <span>Focus</span>
          <h3>这一页最值得带走的三条观察视角</h3>
          <p>不再把页面当作内部规划文档，而是直接告诉观众这一页真正要看什么。</p>
        </div>

        <div className="viz-grid">
          {blueprint.role.map((item) => (
            <ChartCard
              key={item.title}
              eyebrow="Key Angle"
              title={item.title}
              description={item.text}
              accent={chapterMeta.accent}
            >
              <div style={{ minHeight: '0.5rem' }} />
            </ChartCard>
          ))}
        </div>
      </section>

      <section
        ref={(node) => {
          sectionRefs.current[2] = node
        }}
        className="theme-story-section"
      >
        <div className="theme-story-section__head">
          <span>Clues</span>
          <h3>理解这一页时，可以先抓住这些线索</h3>
          <p>把抽象的章节主题压缩成可直接阅读的内容线索，帮助观众更快进入状态。</p>
        </div>

        <div className="theme-story-clue-grid">
          {chapterMeta.evidenceLines.map((item) => (
            <div key={item} className="theme-story-clue-chip">
              {item}
            </div>
          ))}
        </div>

        <div className="viz-grid">
          {blueprint.role.map((item) => (
            <ChartCard
              key={`${item.title}-detail`}
              eyebrow="Reading Cue"
              title={item.title}
              description={item.text}
              accent={chapterMeta.accent}
            >
              <div style={{ minHeight: '0.5rem' }} />
            </ChartCard>
          ))}
        </div>
      </section>

      <section
        ref={(node) => {
          sectionRefs.current[3] = node
        }}
        className="theme-story-section"
      >
        <div className="theme-story-section__head">
          <span>Bridge</span>
          <h3>它如何把整部作品继续往前推进</h3>
          <p>每一页都不是孤立页面，而是整个平台论证链中的一环。</p>
        </div>

        <div className="theme-story-bridge">
          <span>下一步</span>
          <h4>{chapterMeta.handoff === '—' ? '本页结论将被带入全片总结' : chapterMeta.handoff}</h4>
          <p>{blueprint.bridge}</p>
        </div>
      </section>
    </div>
  )
}
