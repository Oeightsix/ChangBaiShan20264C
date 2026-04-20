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

interface ArtifactCardData {
  num: string
  title: string
  english: string
  description: string
  imageSrc?: string
  imageAlt?: string
  imageMode?: 'cover' | 'contain'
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

const CHAPTER_ARTIFACT_IMAGES: Record<
  string,
  Array<{ src: string; alt: string; mode?: 'cover' | 'contain' }>
> = {
  chapter1: [
    {
      src: '/images/hero/宫门.jpg',
      alt: '故宫宫门轴线视角',
      mode: 'cover',
    },
    {
      src: '/images/government/河南南阳府衙-前院.png',
      alt: '府衙中轴庭院',
      mode: 'cover',
    },
    {
      src: '/images/bridge/安平桥桥梁标准照.jpg',
      alt: '安平桥梁桥结构',
      mode: 'cover',
    },
  ],
  chapter2: [
    {
      src: '/images/dwelling/福建承启楼.jpg',
      alt: '福建承启楼圆形土楼',
      mode: 'cover',
    },
    {
      src: '/images/dwelling/四合院.jpg',
      alt: '四合院聚落样本',
      mode: 'cover',
    },
    {
      src: '/images/dwelling/徽派民居平面（轴测）.png',
      alt: '徽派民居轴测示意',
      mode: 'contain',
    },
  ],
  chapter3: [
    {
      src: '/images/government/保定直隶总督署二堂.jpg',
      alt: '直隶总督署二堂',
      mode: 'cover',
    },
    {
      src: '/images/government/河南内乡县衙-大门.png',
      alt: '内乡县衙大门',
      mode: 'cover',
    },
    {
      src: '/images/government/内乡县衙平面图.png',
      alt: '内乡县衙平面图',
      mode: 'contain',
    },
  ],
  chapter4: [
    {
      src: '/images/palace/太和殿.jpg',
      alt: '故宫太和殿',
      mode: 'cover',
    },
    {
      src: '/images/palace/午门门楼.jpg',
      alt: '故宫午门门楼',
      mode: 'cover',
    },
    {
      src: '/images/palace/北平故宫太和门下檐屋顶平面图.jpg',
      alt: '太和门下檐屋顶平面图',
      mode: 'contain',
    },
  ],
  chapter5: [
    {
      src: '/images/bridge/安平桥桥梁标准照.jpg',
      alt: '安平桥长桥视角',
      mode: 'cover',
    },
    {
      src: '/images/bridge/索桥-都江堰安澜索桥.jpg',
      alt: '都江堰安澜索桥',
      mode: 'cover',
    },
    {
      src: '/images/bridge/浮桥-广济桥.jpg',
      alt: '广济桥浮桥结构',
      mode: 'cover',
    },
  ],
  chapter6: [
    {
      src: '/images/craft/营造法式-华拱，慢拱，瓜子拱.jpg',
      alt: '《营造法式》斗拱图样',
      mode: 'contain',
    },
    {
      src: '/images/craft/清工部工程做法内页.jpg',
      alt: '清工部工程做法内页',
      mode: 'contain',
    },
    {
      src: '/images/craft/佛光寺大殿斗拱与柱枋手稿.jpg',
      alt: '斗拱与柱枋手稿',
      mode: 'contain',
    },
  ],
}

function buildIntroParagraphs(intro: string) {
  return intro
    .replace(/([。！？；])/g, '$1\n')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildArtifactCards(
  chapterId: string,
  chapterRoman: string,
  sections: ChapterFrameSection[],
  stats: ChapterFrameStat[],
): ArtifactCardData[] {
  const sectionCards = sections.slice(0, 2).map((section, index) => ({
    num: `Cat. ${chapterRoman}-${String(index + 1).padStart(2, '0')}`,
    title: section.label,
    english: section.kicker,
    description: section.summary ?? section.title,
  }))

  const statCard = stats[0]

  const cards: ArtifactCardData[] = [
    ...sectionCards,
    {
      num: `Cat. ${chapterRoman}-A`,
      title: statCard?.label ?? '章节摘要',
      english: 'Collection Note',
      description: statCard?.note ?? '本章的关键统计与研究证据会在这里作为展签提示出现。',
    },
  ]

  const images = CHAPTER_ARTIFACT_IMAGES[chapterId] ?? []

  return cards.map((card, index) => ({
    ...card,
    imageSrc: images[index]?.src,
    imageAlt: images[index]?.alt,
    imageMode: images[index]?.mode ?? 'cover',
  }))
}

function ArtifactGlyph({
  chapterId,
  index,
}: {
  chapterId: string
  index: number
}) {
  const tint = CHAPTER_TINTS[chapterId] ?? CHAPTER_TINTS.chapter1

  if (chapterId === 'chapter5') {
    return (
      <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true">
        <rect x="12" y="102" width="136" height="12" fill={tint.field} />
        <path d="M18 102 Q80 22 142 102" fill="none" stroke={tint.line} strokeWidth="5" />
        <path d="M34 102 Q80 46 126 102" fill="none" stroke={tint.accent} strokeWidth="2.5" opacity="0.75" />
        <circle cx={42 + index * 24} cy={102} r="5" fill={tint.line} />
        <circle cx={80} cy={102} r="5" fill={tint.line} />
        <circle cx={118 - index * 12} cy={102} r="5" fill={tint.line} />
      </svg>
    )
  }

  if (chapterId === 'chapter6') {
    return (
      <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true">
        <rect x="26" y="22" width="42" height="92" fill={tint.field} stroke={tint.line} strokeWidth="1.5" />
        <rect x="92" y="22" width="42" height="92" fill={tint.field} stroke={tint.line} strokeWidth="1.5" />
        <path d="M68 36 C82 46 82 90 68 100" fill="none" stroke={tint.line} strokeWidth="2" />
        <circle cx={48} cy={46 + index * 16} r="4.5" fill={tint.accent} />
        <circle cx={112} cy={86 - index * 14} r="4.5" fill={tint.line} />
        <line x1="48" y1={46 + index * 16} x2="112" y2={86 - index * 14} stroke={tint.line} strokeWidth="1.5" />
      </svg>
    )
  }

  if (chapterId === 'chapter4') {
    return (
      <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true">
        <rect x="22" y="90" width="116" height="24" fill={tint.field} />
        <rect x="34" y="72" width="92" height="18" fill="#E5DCC8" />
        <rect x="48" y="54" width="64" height="18" fill="#F2EEE0" />
        <path d="M18 54 L80 24 L142 54 Z" fill={tint.line} />
        <path d="M28 72 L80 40 L132 72 Z" fill={tint.accent} opacity="0.72" />
      </svg>
    )
  }

  if (chapterId === 'chapter3') {
    return (
      <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true">
        <rect x="18" y="28" width="124" height="84" fill={tint.field} stroke={tint.line} strokeWidth="1.5" />
        <rect x="38" y="46" width="84" height="16" fill="#F4EFE2" />
        <rect x="46" y="72" width="68" height="16" fill="#F4EFE2" />
        <path d={`M18 ${28 + index * 6} H142`} stroke={tint.line} strokeWidth="1.5" opacity="0.55" />
        <path d="M42 112 V28" stroke={tint.accent} strokeWidth="2" opacity="0.55" />
        <path d="M118 112 V28" stroke={tint.accent} strokeWidth="2" opacity="0.55" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 160 140" width="160" height="140" aria-hidden="true">
      <rect x="20" y="70" width="120" height="44" fill={tint.field} />
      <path d="M18 70 L52 38 L108 38 L142 70 Z" fill={tint.line} />
      <path d="M36 70 L60 52 L100 52 L124 70 Z" fill={tint.accent} opacity="0.75" />
      <rect x={46 + index * 4} y="82" width="16" height="32" fill={tint.line} opacity="0.66" />
      <rect x="74" y="82" width="16" height="32" fill={tint.line} opacity="0.66" />
      <rect x={98 - index * 4} y="82" width="16" height="32" fill={tint.line} opacity="0.66" />
    </svg>
  )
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
}: ThemeChapterFrameProps) {
  const chapterMeta = useMemo(
    () => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null,
    [chapterId],
  )
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const headerRef = useRef<HTMLElement | null>(null)
  const sectionRefs = useRef<(HTMLElement | null)[]>([])

  const introParagraphs = useMemo(() => buildIntroParagraphs(intro), [intro])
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

  return (
    <div className="theme-story-page">
      <section ref={headerRef} className="ch-wall-label rx">
        <div className="ch-wall-label__intro">
          <p className="t-over">Chapter {String(chapterMeta.order).padStart(2, '0')}</p>
          <div className="ch-cat-box">
            <span className="ch-cat-num t-num">{chapterMeta.roman}</span>
            <div>
              <h1 className="t-h1">{chapterMeta.title}</h1>
              <p className="ch-cat-en t-label">{CHAPTER_ENGLISH[chapterId] ?? chapterMeta.subtitle}</p>
            </div>
          </div>
          <p className="t-body ch-cat-meta">
            {introParagraphs[0] ?? intro}
          </p>
        </div>

        <div className="ch-wall-label__meta">
          {stats.map((item) => (
            <article key={item.label} className="ch-fact">
              <span className="t-over">{item.label}</span>
              <strong className="t-num">{item.value}</strong>
              {item.note ? <p className="t-small">{item.note}</p> : null}
            </article>
          ))}
        </div>
      </section>

      <div className={`sig-vis sig-vis--${chapterId} rx d1`}>
        <SignatureVisual chapterId={chapterId} />
        <div className="museum-frame" />
        <div className="museum-wall-label">
          <div className="mwl-left">
            <div className="mwl-title">{chapterMeta.title}</div>
            <div className="mwl-date">{CHAPTER_ENGLISH[chapterId] ?? chapterMeta.subtitle}</div>
            <p className="mwl-desc">
              {sections[0]?.summary ?? intro}
            </p>
          </div>
          <div className="mwl-right">
            <div className="mwl-stat t-label">Cat. {chapterMeta.roman}-00</div>
            <div className="mwl-stat t-label">{chapterMeta.subtitle}</div>
          </div>
        </div>
      </div>

      <section className="theme-story-essay rx d1">
        <div className="section-label">
          <span className="sl-num t-num">01</span>
          <div className="sl-line" />
          <span className="sl-text">Catalog Essay · 图录文字</span>
          <div className="sl-line" />
        </div>

        <div className="prose-col">
          {introParagraphs.map((paragraph, index) => (
            <p key={`${chapterId}-intro-${index}`} className="t-body">
              {paragraph}
            </p>
          ))}

          <div className="pullquote">
            <p className="pq-zh">“{chapterMeta.summary}”</p>
            <div className="pq-meta">
              <span className="pq-src">{chapterMeta.subtitle}</span>
              <span className="t-label">Museum Wall Note</span>
            </div>
          </div>
        </div>
      </section>

      <section className="theme-story-artifacts rx d2">
        <div className="section-label">
          <span className="sl-num t-num">02</span>
          <div className="sl-line" />
          <span className="sl-text">Artifact Spotlight · 章节线索</span>
          <div className="sl-line" />
        </div>

        <div className="artifact-row">
          {artifactCards.map((item, index) => (
            <article key={item.num} className="artifact-card">
              <div className="artifact-media">
                {item.imageSrc ? (
                  <img
                    src={item.imageSrc}
                    alt={item.imageAlt ?? item.title}
                    loading="lazy"
                    decoding="async"
                    className={`artifact-photo${item.imageMode === 'contain' ? ' artifact-photo--contain' : ''}`}
                  />
                ) : (
                  <ArtifactGlyph chapterId={chapterId} index={index} />
                )}
              </div>
              <div className="artifact-info">
                <div className="artifact-num">{item.num}</div>
                <div className="artifact-name">{item.title}</div>
                <div className="artifact-en">{item.english}</div>
                <p className="artifact-desc">{item.description}</p>
              </div>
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
          className="theme-story-section rx"
        >
          <div className="section-label">
            <span className="sl-num t-num">{String(index + 3).padStart(2, '0')}</span>
            <div className="sl-line" />
            <span className="sl-text">
              {section.kicker} · {section.label}
            </span>
            <div className="sl-line" />
          </div>

          <div className="data-display-case">
            <div className="ddc-header">
              <div>
                <p className="t-over">{section.sublabel}</p>
                <h3 className="ddc-title">{section.title}</h3>
                {section.summary ? <p className="ddc-desc">{section.summary}</p> : null}
              </div>
              <div className="ddc-source">
                <span className="t-label">Cat. {chapterMeta.roman}-{String(index + 3).padStart(2, '0')}</span>
                <span>{section.kicker}</span>
              </div>
            </div>

            <div className="theme-story-section__content">{section.content}</div>
          </div>
        </section>
      ))}
    </div>
  )
}
