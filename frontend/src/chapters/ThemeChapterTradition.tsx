import React, { useEffect, useMemo, useRef, useState } from 'react'
import MonumentOverture from '../components/visualizations/tradition/MonumentOverture'
import HistoricalStellarMap from '../components/visualizations/tradition/HistoricalStellarMap'
import AbstractPatternAtlas from '../components/visualizations/tradition/AbstractPatternAtlas'
import ArchiveScrolls from '../components/visualizations/tradition/ArchiveScrolls'
import type {
  ArchitectureTermItem,
  BookData,
  ChapterArchiveArtifactsData,
  ChapterHeroStatsData,
  ChapterNodeMediaData,
  ChapterRelationData,
  ChapterStructureLayersData,
  ScientistData,
} from '../types/data'
import {
  loadArchitectureTerms,
  loadBooks,
  loadChapterArchiveArtifacts,
  loadChapterHeroStats,
  loadChapterNodeMedia,
  loadChapterRelations,
  loadChapterStructureLayers,
  loadScientists,
} from '../utils/dataLoader'
import { useChapterStepContext } from '../contexts/ChapterStepContext'

const ACT_IDS = ['overture', 'stellar', 'atlas', 'scrolls'] as const
type ActId = (typeof ACT_IDS)[number]

const ACT_STEPS = [
  { id: 'overture', label: '碑文浮现', sublabel: 'Act I · Overture', icon: '01' },
  { id: 'stellar', label: '历史星晷', sublabel: 'Act II · Stellar Map', icon: '02' },
  { id: 'atlas', label: '抽象粉本', sublabel: 'Act III · Pattern Atlas', icon: '03' },
  { id: 'scrolls', label: '藏经残卷', sublabel: 'Act IV · Archive Fragments', icon: '04' },
]

function formatNum(n: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(n))
}

export default function ThemeChapterTradition() {
  const [scientists, setScientists] = useState<ScientistData | null>(null)
  const [books, setBooks] = useState<BookData | null>(null)
  const [relations, setRelations] = useState<ChapterRelationData | null>(null)
  const [terms, setTerms] = useState<ArchitectureTermItem[] | null>(null)
  const [archiveArtifacts, setArchiveArtifacts] = useState<ChapterArchiveArtifactsData | null>(null)
  const [heroStats, setHeroStats] = useState<ChapterHeroStatsData | null>(null)
  const [nodeMedia, setNodeMedia] = useState<ChapterNodeMediaData | null>(null)
  const [structureLayers, setStructureLayers] = useState<ChapterStructureLayersData | null>(null)

  const { registerSteps, setActiveStep } = useChapterStepContext()
  const actRefs = useRef<Record<ActId, HTMLElement | null>>({
    overture: null, stellar: null, atlas: null, scrolls: null,
  })

  useEffect(() => {
    let mounted = true
    Promise.all([
      loadScientists(),
      loadBooks(),
      loadChapterRelations(),
      loadArchitectureTerms(),
      loadChapterArchiveArtifacts(),
      loadChapterHeroStats(),
      loadChapterNodeMedia(),
      loadChapterStructureLayers(),
    ])
      .then(([sc, bk, rel, tm, aa, hs, nm, sl]) => {
        if (!mounted) return
        setScientists(sc)
        setBooks(bk)
        setRelations(rel)
        setTerms(tm)
        setArchiveArtifacts(aa)
        setHeroStats(hs)
        setNodeMedia(nm)
        setStructureLayers(sl)
      })
      .catch(() => {
        if (!mounted) return
      })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    registerSteps(ACT_STEPS, (index) => {
      const actId = ACT_IDS[index] ?? 'overture'
      actRefs.current[actId]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [registerSteps])

  useEffect(() => {
    const nodes = ACT_IDS
      .map((id) => actRefs.current[id])
      .filter((n): n is HTMLElement => Boolean(n))
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const active = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!active) return
        const idx = Number((active.target as HTMLElement).dataset.actIndex ?? 0)
        setActiveStep(idx)
      },
      { threshold: [0.15, 0.35, 0.55], rootMargin: '-15% 0px -30% 0px' },
    )

    nodes.forEach((node, index) => {
      node.dataset.actIndex = String(index)
      observer.observe(node)
    })

    return () => observer.disconnect()
  }, [setActiveStep, scientists, books, relations, terms, archiveArtifacts, heroStats, nodeMedia, structureLayers])

  const monumentStats = useMemo(() => {
    if (!scientists || !books || !relations || !terms) return []
    if (heroStats?.stats?.length) {
      const latinMap: Record<string, string> = {
        stat_scholars: 'Scholars & Masters',
        stat_codices: 'Extant Codices',
        stat_lineages: 'Lineage Edges',
        stat_terminology: 'Terminology',
      }

      const roleOrder: Record<string, number> = {
        'hero-top-left': 0,
        'hero-top-right': 1,
        'hero-bottom-left': 2,
        'hero-bottom-right': 3,
      }

      return [...heroStats.stats]
        .sort((a, b) => (roleOrder[a.visualRole ?? ''] ?? 99) - (roleOrder[b.visualRole ?? ''] ?? 99))
        .slice(0, 4)
        .map((item) => ({
          num: formatNum(item.value),
          latin: latinMap[item.id] ?? item.sourceDataset ?? item.sourcedDataset ?? 'Dataset',
          label: item.unit ? `${item.label} · ${item.unit}` : item.label,
          note: item.shortNote,
        }))
    }

    return [
      {
        num: formatNum(scientists.scientists.length),
        latin: 'Scholars & Masters',
        label: '人物',
        note: '自鲁班至梁思成 —— 构筑营造文明的千年谱系。',
      },
      {
        num: formatNum(books.books.length),
        latin: 'Extant Codices',
        label: '著作',
        note: '从《考工记》到《营造法式》《工程做法》，经典文本的可检索图书架。',
      },
      {
        num: formatNum(relations.items.length),
        latin: 'Lineage Edges',
        label: '关系血脉',
        note: '人物 × 典籍 × 建筑的真实传承链条，每条都可溯源。',
      },
      {
        num: formatNum(terms.length),
        latin: 'Terminology',
        label: '术语词条',
        note: '带拼音、释义、出处与插图，可按屋顶/斗栱/柱网/台基分层检索。',
      },
    ]
  }, [books, heroStats, relations, scientists, terms])

  const dynastySpan = useMemo(() => {
    if (!scientists || !books) return ''
    const allYears: number[] = []
    scientists.scientists.forEach((p) => { if (p.startYear != null) allYears.push(p.startYear) })
    books.books.forEach((b) => { if (b.yearStart != null) allYears.push(b.yearStart) })
    const min = Math.min(...allYears)
    const max = Math.max(...allYears)
    const fmtYear = (y: number) => (y < 0 ? `公元前 ${Math.abs(y)}` : `公元 ${y}`)
    return `${fmtYear(min)} · 春秋鲁班 → ${fmtYear(max)} · 近现代学人 · 跨越逾两千年`
  }, [books, scientists])

  const scrollArchiveItems = useMemo(() => {
    if (archiveArtifacts?.items?.length) {
      return [...archiveArtifacts.items]
        .sort((a, b) => a.spotlightRank - b.spotlightRank)
        .map((item) => ({
          id: item.id,
          name: item.title,
          dynasty: item.dynasty,
          province: item.author,
          type: item.artifactType,
          intro_short: item.shortLabel,
          intro_long: item.summary,
          keywords: item.keywords,
          relatedTerms: item.relatedTerms,
          relatedBuildings: item.relatedBuildings,
          images: [
            { src: item.image, alt: item.shortLabel || item.title },
            ...(item.detailImage && item.detailImage !== item.image
              ? [{ src: item.detailImage, alt: `${item.title} 细部` }]
              : []),
          ],
          refs: [],
        }))
    }

    return []
  }, [archiveArtifacts])

  if (!scientists || !books || !relations || !terms || !archiveArtifacts || !heroStats || !nodeMedia || !structureLayers) {
    return (
      <div className="theme-story-loading">
        <span>Loading Tradition</span>
        <strong>正在装载人物谱系、著作目录、关系血脉与术语宝典</strong>
      </div>
    )
  }

  return (
    <div className="tradition-page">
      <section
        ref={(el) => { actRefs.current.overture = el }}
        id="chapter6-overture"
        aria-labelledby="chapter6-overture-title"
      >
        <MonumentOverture stats={monumentStats} dynastySpan={dynastySpan} />
      </section>

      <section
        ref={(el) => { actRefs.current.stellar = el }}
        id="chapter6-stellar"
      >
        <HistoricalStellarMap
          scientists={scientists.scientists}
          books={books.books}
          relations={relations.items}
          nodeMedia={nodeMedia.items}
        />
      </section>

      <section
        ref={(el) => { actRefs.current.atlas = el }}
        id="chapter6-atlas"
      >
        <AbstractPatternAtlas terms={terms} structureLayers={structureLayers} />
      </section>

      <section
        ref={(el) => { actRefs.current.scrolls = el }}
        id="chapter6-scrolls"
      >
        <ArchiveScrolls items={scrollArchiveItems} />
      </section>
    </div>
  )
}
