import React, { useEffect, useMemo, useRef } from 'react'
import ChapterArchiveBlock from '../components/platform/ChapterArchiveBlock'
import AchievementCompass from '../components/visualizations/AchievementCompass'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { CHAPTER_ARTIFACT_IMAGES } from '../content/chapterImages'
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
  heroContent?: React.ReactNode
  showSignatureVisual?: boolean
  showArtifacts?: boolean
  archiveContent?: React.ReactNode
  wallLabelBackgroundImage?: string
}

interface ArtifactCardData {
  num: string
  title: string
  description: string
  imageSrc: string
  imageAlt: string
}

const CHAPTER_ENGLISH: Record<string, string> = {
  chapter1: 'Prologue · A Thousand Years of Wood & Stone',
  chapter2: 'Dwelling · Climate and Form',
  chapter3: 'Government · Order and Hierarchy',
  chapter4: 'Palace · Ritual and Axis',
  chapter5: 'Bridge · Structure and Span',
  chapter6: 'Craft Tradition · Knowledge and Transmission',
}

const CHAPTER_TINTS: Record<string, { sky: string; field: string; line: string; accent: string }> = {
  chapter1: { sky: '#E8D8A8', field: '#F3E8CA', line: '#C14B3A', accent: '#8B7355' },
  chapter2: { sky: '#E6E0D3', field: '#EFE7D7', line: '#8B7355', accent: '#2B2B2B' },
  chapter3: { sky: '#DDE5D9', field: '#E7E8DA', line: '#6B8E6B', accent: '#3D3329' },
  chapter4: { sky: '#E5D8A7', field: '#EEE2B7', line: '#B08D4C', accent: '#B03A2E' },
  chapter5: { sky: '#D8E1DF', field: '#E5ECE8', line: '#2E5266', accent: '#5A6762' },
  chapter6: { sky: '#ECE4D6', field: '#F3ECDF', line: '#3D3329', accent: '#8B7355' },
}

function compactCopy(value: string) {
  const normalized = value.replace(/\s+/g, ' ').trim()
  const match = normalized.match(/^.*?[。！？]/)
  return (match ? match[0] : normalized).trim()
}

function buildArtifactCards(
  chapterId: string,
  chapterRoman: string,
  sections: ChapterFrameSection[],
  stats: ChapterFrameStat[],
): ArtifactCardData[] {
  const cards: Omit<ArtifactCardData, 'imageSrc' | 'imageAlt'>[] = []

  sections.slice(0, 2).forEach((section, index) => {
    cards.push({
      num: `Cat. ${chapterRoman}-${String(index + 1).padStart(2, '0')}`,
      title: section.label,
      description: section.title,
    })
  })

  const fallbackStats = stats.slice(0, 3)
  let statIndex = 0

  while (cards.length < 3) {
    const stat = fallbackStats[statIndex] ?? stats[0]
    cards.push({
      num: `Cat. ${chapterRoman}-${String(cards.length + 1).padStart(2, '0')}`,
      title: stat?.label ?? '章节摘要',
      description: stat?.value ?? '—',
    })
    statIndex += 1
  }

  const images = CHAPTER_ARTIFACT_IMAGES[chapterId] ?? []

  return cards.slice(0, 3).map((card, index) => ({
    ...card,
    imageSrc: images[index]?.src ?? images[0]?.src ?? '',
    imageAlt: images[index]?.alt ?? images[0]?.alt ?? card.title,
  }))
}

function SignatureVisual({ chapterId }: { chapterId: string }) {
  const tint = CHAPTER_TINTS[chapterId] ?? CHAPTER_TINTS.chapter1
  const gradientId = `${chapterId}-sig-sky`

  if (chapterId === 'chapter5') {
    return (
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tint.sky} />
            <stop offset="100%" stopColor={tint.field} />
          </linearGradient>
        </defs>
        <rect width="1440" height="720" fill={`url(#${gradientId})`} />
        <path d="M0 560 C300 514 430 492 720 474 C980 458 1170 500 1440 452 L1440 720 L0 720 Z" fill="rgba(46,82,102,0.12)" />
        <path d="M180 500 Q360 270 720 248 Q1080 230 1260 500" fill="none" stroke={tint.line} strokeWidth="14" />
        <path d="M256 500 Q410 330 720 312 Q1030 292 1184 500" fill="none" stroke={tint.accent} strokeWidth="5" opacity="0.7" />
        {[300, 500, 720, 940, 1120].map((x) => (
          <circle key={x} cx={x} cy="500" r="10" fill={tint.line} />
        ))}
      </svg>
    )
  }

  if (chapterId === 'chapter6') {
    return (
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tint.sky} />
            <stop offset="100%" stopColor={tint.field} />
          </linearGradient>
        </defs>
        <rect width="1440" height="720" fill={`url(#${gradientId})`} />
        <rect x="248" y="148" width="278" height="404" fill="rgba(255,255,255,0.36)" stroke={tint.line} strokeWidth="1.5" />
        <rect x="912" y="148" width="278" height="404" fill="rgba(255,255,255,0.36)" stroke={tint.line} strokeWidth="1.5" />
        <path d="M526 172 C680 252 768 430 912 524" fill="none" stroke={tint.line} strokeWidth="4" opacity="0.75" />
        {[260, 390, 530, 690, 870, 1036, 1150].map((x, index) => (
          <circle
            key={x}
            cx={x}
            cy={index % 2 === 0 ? 242 + index * 28 : 452 - index * 22}
            r={12}
            fill={index % 2 === 0 ? tint.line : tint.accent}
            opacity="0.85"
          />
        ))}
      </svg>
    )
  }

  if (chapterId === 'chapter4') {
    return (
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tint.sky} />
            <stop offset="100%" stopColor={tint.field} />
          </linearGradient>
        </defs>
        <rect width="1440" height="720" fill={`url(#${gradientId})`} />
        <rect x="220" y="470" width="1000" height="110" fill="rgba(255,255,255,0.18)" />
        <rect x="300" y="418" width="840" height="52" fill="rgba(255,255,255,0.2)" />
        <rect x="408" y="368" width="624" height="50" fill="rgba(255,255,255,0.22)" />
        <path d="M254 366 L720 166 L1186 366 Z" fill={tint.line} />
        <path d="M344 418 L720 244 L1096 418 Z" fill={tint.accent} opacity="0.82" />
        <path d="M470 470 L720 316 L970 470 Z" fill={tint.line} opacity="0.58" />
      </svg>
    )
  }

  if (chapterId === 'chapter3') {
    return (
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tint.sky} />
            <stop offset="100%" stopColor={tint.field} />
          </linearGradient>
        </defs>
        <rect width="1440" height="720" fill={`url(#${gradientId})`} />
        <rect x="180" y="154" width="1080" height="416" fill="rgba(255,255,255,0.26)" stroke={tint.line} strokeWidth="1.5" />
        <rect x="280" y="222" width="880" height="72" fill="rgba(255,255,255,0.42)" stroke={tint.line} strokeWidth="1.2" />
        <rect x="344" y="332" width="752" height="72" fill="rgba(255,255,255,0.42)" stroke={tint.line} strokeWidth="1.2" />
        <rect x="420" y="442" width="600" height="72" fill="rgba(255,255,255,0.42)" stroke={tint.line} strokeWidth="1.2" />
        <path d="M720 154 V570" stroke={tint.accent} strokeWidth="8" opacity="0.6" />
      </svg>
    )
  }

  if (chapterId === 'chapter2') {
    return (
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tint.sky} />
            <stop offset="100%" stopColor={tint.field} />
          </linearGradient>
        </defs>
        <rect width="1440" height="720" fill={`url(#${gradientId})`} />
        <g fill="#FBF8F0" stroke={tint.line} strokeWidth="1.4">
          <rect x="206" y="230" width="208" height="196" />
          <rect x="476" y="188" width="236" height="238" />
          <rect x="770" y="218" width="210" height="208" />
          <rect x="1042" y="168" width="188" height="258" />
        </g>
        <g fill={tint.accent} opacity="0.84">
          <path d="M194 230 L310 160 L426 230 Z" />
          <path d="M460 188 L594 120 L728 188 Z" />
          <path d="M756 218 L875 154 L994 218 Z" />
          <path d="M1030 168 L1136 108 L1242 168 Z" />
        </g>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tint.sky} />
          <stop offset="100%" stopColor={tint.field} />
        </linearGradient>
      </defs>
      <rect width="1440" height="720" fill={`url(#${gradientId})`} />
      <path d="M0 574 C224 498 460 520 674 470 C910 414 1144 452 1440 382 L1440 720 L0 720 Z" fill="rgba(26,22,18,0.08)" />
      {[220, 396, 566, 742, 920, 1080, 1248].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={342 - index * 24}
          r={index % 2 === 0 ? 13 : 9}
          fill={index % 2 === 0 ? tint.line : tint.accent}
          opacity="0.85"
        />
      ))}
      <path d="M220 342 C390 298 502 292 566 294 C676 294 762 262 920 246 C1018 236 1130 238 1248 198" fill="none" stroke={tint.line} strokeWidth="4" />
    </svg>
  )
}

export default function ThemeChapterFrame({
  chapterId,
  intro,
  stats,
  sections,
  heroContent,
  showSignatureVisual = true,
  showArtifacts = true,
  archiveContent,
  wallLabelBackgroundImage,
}: ThemeChapterFrameProps) {
  const chapterMeta = useMemo(
    () => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null,
    [chapterId],
  )
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const headerRef = useRef<HTMLElement | null>(null)
  const sectionRefs = useRef<(HTMLElement | null)[]>([])
  const artifactCards = useMemo(
    () => buildArtifactCards(chapterId, chapterMeta?.roman ?? 'X', sections, stats),
    [chapterId, chapterMeta?.roman, sections, stats],
  )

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
        headerRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
        return
      }

      sectionRefs.current[index - 1]?.scrollIntoView({ behavior: 'auto', block: 'start' })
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
        rootMargin: '-18% 0px -24% 0px',
      },
    )

    nodes.forEach((node, index) => {
      node.dataset.stepIndex = String(index)
      observer.observe(node)
    })

    return () => observer.disconnect()
  }, [sections.length, setActiveStep])

  if (!chapterMeta) return null
  const showArchive = chapterId !== 'chapter1'
  const showAchievementLens = chapterId === 'chapter3'
  const showHero = showSignatureVisual
  const sectionNumberOffset = showArtifacts ? 2 : 1
  const achievementSectionNumber = sections.length + sectionNumberOffset
  const archiveSectionNumber = achievementSectionNumber + (showAchievementLens ? 1 : 0)

  return (
    <div className={`theme-story-page theme-story-page--${chapterId}`}>
      <section
        ref={headerRef}
        className={`ch-wall-label rx${wallLabelBackgroundImage ? ' ch-wall-label--with-bg' : ''}`}
      >
        {wallLabelBackgroundImage ? (
          <>
            <img
              src={wallLabelBackgroundImage}
              alt=""
              className="ch-wall-label__bg"
              loading="eager"
              decoding="async"
              aria-hidden="true"
            />
            <div className="ch-wall-label__veil" aria-hidden="true" />
          </>
        ) : null}

        <div className="ch-wall-label__content">
          <div className="ch-wall-label__intro">
            <p className="t-over">Chapter {String(chapterMeta.order).padStart(2, '0')}</p>
            <div className="ch-cat-box">
              <span className="ch-cat-num t-num">{chapterMeta.roman}</span>
              <div>
                <h1 className="t-h1">{chapterMeta.title}</h1>
                <p className="ch-cat-en t-label">{CHAPTER_ENGLISH[chapterId] ?? chapterMeta.subtitle}</p>
              </div>
            </div>
          </div>

          <div className="ch-wall-label__meta">
            {stats.map((item) => (
              <article key={item.label} className="ch-fact">
                <span className="t-over">{item.label}</span>
                <strong className="t-num">{item.value}</strong>
              </article>
            ))}
          </div>
        </div>
      </section>

      {showHero
        ? heroContent ? (
            <div className={`sig-vis sig-vis--custom sig-vis--${chapterId} rx d1`}>{heroContent}</div>
          ) : (
            <div className={`sig-vis sig-vis--${chapterId} rx d1`}>
              <SignatureVisual chapterId={chapterId} />
              <div className="museum-frame" />
              <div className="museum-wall-label">
                <div className="mwl-left">
                  <div className="mwl-title">{chapterMeta.title}</div>
                  <div className="mwl-date">{CHAPTER_ENGLISH[chapterId] ?? chapterMeta.subtitle}</div>
                </div>
                <div className="mwl-right">
                  <div className="mwl-stat t-label">Cat. {chapterMeta.roman}-00</div>
                  <div className="mwl-stat t-label">{chapterMeta.subtitle}</div>
                </div>
              </div>
            </div>
          )
        : null}

      {showArtifacts ? (
        <section className="theme-story-artifacts rx d2">
          <div className="artifact-row">
            {artifactCards.map((item) => (
              <article key={item.num} className="artifact-card">
                <div className="artifact-media">
                  <img
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="artifact-photo"
                  />
                  <div className="artifact-info artifact-info--overlay">
                    <div className="artifact-num">{item.num}</div>
                    <div className="artifact-name">{item.title}</div>
                    <p className="artifact-desc">{item.description}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {sections.map((section, index) => {
        const catNumber = `Cat. ${chapterMeta.roman}-${String(index + sectionNumberOffset).padStart(2, '0')}`
        const isTemporalPanorama = chapterId === 'chapter1' && section.id === 'temporal-lanes'

        return (
          <section
            key={section.id}
            ref={(node) => {
              sectionRefs.current[index] = node
            }}
            className={`theme-story-section rx theme-story-section--${section.id}${isTemporalPanorama ? ' theme-story-section--temporal' : ''}`}
          >
            <div className="section-label">
              <span className="sl-num t-num">{String(index + sectionNumberOffset).padStart(2, '0')}</span>
              <div className="sl-line" />
              <span className="sl-text">
                {section.kicker} · {section.label}
              </span>
              <div className="sl-line" />
            </div>

            {isTemporalPanorama ? (
              <div className="temporal-showcase">
                <header className="temporal-showcase__intro">
                  <div className="temporal-showcase__copy">
                    <div className="temporal-showcase__overline">
                      <span>{section.sublabel}</span>
                      <span>{catNumber}</span>
                    </div>
                    <h2 className="temporal-showcase__title">时空长卷</h2>
                  </div>

                  <div className="temporal-showcase__metrics" aria-label="长卷关键指标">
                    <article>
                      <strong>433</strong>
                      <span>样本</span>
                    </article>
                    <article>
                      <strong>11</strong>
                      <span>朝代</span>
                    </article>
                    <article>
                      <strong>4</strong>
                      <span>类型</span>
                    </article>
                  </div>
                </header>

                <div className="temporal-showcase__stage">{section.content}</div>

                <footer className="temporal-showcase__reading" aria-label="长卷读法">
                  <article>
                    <span>山势</span>
                    <strong>民居</strong>
                  </article>
                  <article>
                    <span>丘陵</span>
                    <strong>官府</strong>
                  </article>
                  <article>
                    <span>宫阙</span>
                    <strong>皇宫</strong>
                  </article>
                  <article>
                    <span>桥拱</span>
                    <strong>桥梁</strong>
                  </article>
                </footer>
              </div>
            ) : (
              <div className={`data-display-case data-display-case--${section.id}`}>
                <div className="ddc-header">
                  <div>
                    <p className="t-over">{section.sublabel}</p>
                    <h3 className="ddc-title">{section.title}</h3>
                  </div>
                  <div className="ddc-source">
                    <span className="t-label">{catNumber}</span>
                  </div>
                </div>

                <div className="theme-story-section__content">{section.content}</div>
              </div>
            )}
          </section>
        )
      })}

      {showAchievementLens ? (
        <section className="theme-story-section rx theme-story-section--achievement-compass">
          <div className="section-label">
            <span className="sl-num t-num">{String(achievementSectionNumber).padStart(2, '0')}</span>
            <div className="sl-line" />
            <span className="sl-text">Government Evidence · 官府成就证据链</span>
            <div className="sl-line" />
          </div>
          <AchievementCompass stats={stats} sections={sections} />
        </section>
      ) : null}

      {showArchive ? (
        <section className="theme-story-section rx">
          <div className="section-label">
            <span className="sl-num t-num">{String(archiveSectionNumber).padStart(2, '0')}</span>
            <div className="sl-line" />
            <span className="sl-text">Collection Archive · 典藏档案</span>
            <div className="sl-line" />
          </div>
          {archiveContent ?? <ChapterArchiveBlock chapterId={chapterId} />}
        </section>
      ) : null}
    </div>
  )
}
