import React, { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { THEME_CHAPTER_BLUEPRINT } from '../content/themeBlueprint'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'
import { ChartCard, DataTable } from '../components/visualizations/DenseCharts'

gsap.registerPlugin(ScrollTrigger)

interface ThemeChapterScaffoldProps {
  chapterId: string
}

const BASE_STEPS = [
  { id: 'positioning', label: '章节定位', sublabel: '本章回答什么问题' },
  { id: 'angles', label: '核心角度', sublabel: '本章如何组织内容' },
  { id: 'data-plan', label: '数据清单', sublabel: '后续优先补什么数据' },
  { id: 'visual-plan', label: '图表矩阵', sublabel: '适合承载哪些图形' },
  { id: 'bridge', label: '叙事衔接', sublabel: '如何连到整部作品' },
] as const

const SECTION_SELECTORS = [
  '.theme-chapter-header',
  '.theme-chapter-role',
  '.theme-chapter-data',
  '.theme-chapter-visual',
  '.theme-chapter-bridge',
]

export default function ThemeChapterScaffold({ chapterId }: ThemeChapterScaffoldProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const chapterMeta = useMemo(() => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId), [chapterId])
  const blueprint = THEME_CHAPTER_BLUEPRINT[chapterId]

  useEffect(() => {
    registerSteps(
      BASE_STEPS.map((step) => ({
        ...step,
        id: `${chapterId}-${step.id}`,
      })),
      (index) => {
        document.querySelector(SECTION_SELECTORS[index])?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      },
    )
  }, [chapterId, registerSteps])

  useEffect(() => {
    if (!containerRef.current) return

    const ctx = gsap.context(() => {
      gsap.from('.theme-chapter-title', {
        opacity: 0,
        y: 24,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.theme-chapter-header', start: 'top 82%' },
      })

      SECTION_SELECTORS.forEach((selector, index) => {
        ScrollTrigger.create({
          trigger: selector,
          start: 'top 56%',
          end: 'bottom 44%',
          onEnter: () => setCtxStep(index),
          onEnterBack: () => setCtxStep(index),
        })
      })
    }, containerRef)

    return () => ctx.revert()
  }, [setCtxStep])

  if (!chapterMeta || !blueprint) return null

  return (
    <div
      ref={containerRef}
      style={{
        background: 'var(--bg-base)',
        position: 'relative',
        borderTop: '1px solid var(--border)',
        paddingBottom: '6rem',
      }}
    >
      <section className="theme-chapter-header" style={{ padding: '6.5rem 6% 2.8rem', borderBottom: '1px solid var(--border)' }}>
        <h2
          className="theme-chapter-title"
          style={{ margin: 0, color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', fontSize: '2.9rem' }}
        >
          {chapterMeta.title}
        </h2>
        <p style={{ margin: '0.8rem 0 0', maxWidth: '860px', fontSize: '1.05rem', lineHeight: 1.95, color: 'var(--text-secondary)' }}>
          {blueprint.intro}
        </p>

        <div style={{ marginTop: '1.35rem', maxWidth: '860px' }}>
          <ChapterGuidePanel
            question={chapterMeta.question}
            conclusion={chapterMeta.conclusion}
            handoff={chapterMeta.handoff}
            evidenceLines={chapterMeta.evidenceLines}
            readMinutes={chapterMeta.readMinutes}
            accent={chapterMeta.accent}
          />
        </div>
      </section>

      <section className="theme-chapter-role" style={{ padding: '2.6rem 6% 0' }}>
        <div className="viz-grid">
          {blueprint.role.map((item) => (
            <ChartCard key={item.title} eyebrow="Core Angle" title={item.title} description={item.text} accent={chapterMeta.accent}>
              <div style={{ minHeight: '3.6rem' }} />
            </ChartCard>
          ))}
        </div>
      </section>

      <section className="theme-chapter-data" style={{ padding: '2.2rem 6% 0' }}>
        <div className="viz-grid viz-grid--single">
          <ChartCard
            eyebrow="Data Collection"
            title="建议优先收集的数据"
            description="如果要把这一章继续做成高质量的可视化成果页，下面这些数据层最值得优先补齐。它们直接决定图表的专业度、说服力和后续可扩展性。"
            accent={chapterMeta.accent}
          >
            <DataTable
              columns={[
                { key: 'data', label: '数据' },
                { key: 'source', label: '来源' },
                { key: 'purpose', label: '用途' },
              ]}
              rows={blueprint.dataTargets.map((item) => ({
                data: <strong>{item.data}</strong>,
                source: item.source,
                purpose: item.purpose,
              }))}
            />
          </ChartCard>
        </div>
      </section>

      <section className="theme-chapter-visual" style={{ padding: '2.2rem 6% 0' }}>
        <div className="viz-grid">
          {blueprint.visualDirections.map((item) => (
            <ChartCard key={item.title} eyebrow={item.chartType} title={item.title} description={item.description} accent={chapterMeta.accent}>
              <div style={{ minHeight: '4rem', display: 'flex', alignItems: 'flex-end' }}>
                <p className="viz-note" style={{ margin: 0 }}>
                  这类图不只是装饰图，它适合在本章承担“核心证据图”的角色，让信息密度、论证力度和页面张力同时成立。
                </p>
              </div>
            </ChartCard>
          ))}
        </div>
      </section>

      <section className="theme-chapter-bridge" style={{ padding: '2.2rem 6% 0' }}>
        <div
          className="glass-card"
          style={{
            padding: '1.5rem 1.6rem',
            border: '1px solid rgba(201,168,76,0.18)',
            background: 'rgba(250,246,236,0.78)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              marginBottom: '0.5rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              color: chapterMeta.accent,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            Narrative Bridge
          </span>
          <h4 style={{ margin: '0 0 0.5rem', color: 'var(--text-primary)' }}>这一章如何接入整部作品</h4>
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.9, fontSize: '0.95rem' }}>{blueprint.bridge}</p>
        </div>
      </section>
    </div>
  )
}
