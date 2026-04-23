import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import ArchitectureGlossaryAtlas from '../components/visualizations/ArchitectureGlossaryAtlas'
import CraftChronologyRiver from '../components/visualizations/CraftChronologyRiver'
import { ChartCard } from '../components/visualizations/DenseCharts'
import TraditionKnowledgeNetwork from '../components/visualizations/TraditionKnowledgeNetwork'
import type { ArchitectureTermItem, BookData, ChapterRelationData, ScienceKnowledgeData, ScientistData } from '../types/data'
import { loadArchitectureTerms, loadBooks, loadChapterRelations, loadScienceKnowledge, loadScientists } from '../utils/dataLoader'
import { isPresentPath } from '../utils/routeMode'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

export default function ThemeChapterTradition() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const [science, setScience] = useState<ScienceKnowledgeData | null>(null)
  const [scientists, setScientists] = useState<ScientistData | null>(null)
  const [books, setBooks] = useState<BookData | null>(null)
  const [relations, setRelations] = useState<ChapterRelationData | null>(null)
  const [architectureTerms, setArchitectureTerms] = useState<ArchitectureTermItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadScienceKnowledge(),
      loadScientists(),
      loadBooks(),
      loadChapterRelations(),
      loadArchitectureTerms(),
    ])
      .then(([scienceData, scientistData, bookData, relationData, architectureTermsData]) => {
        if (!isMounted) return
        setScience(scienceData)
        setScientists(scientistData)
        setBooks(bookData)
        setRelations(relationData)
        setArchitectureTerms(architectureTermsData)
      })
      .catch(() => {
        if (!isMounted) return
        setScience(null)
        setScientists(null)
        setBooks(null)
        setRelations(null)
        setArchitectureTerms(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!science || !scientists || !books || !architectureTerms) return null

    const glossaryCount = new Set([
      ...science.glossary.map((item) => item.term),
      ...architectureTerms.map((item) => item.term),
    ]).size
    const dynasties = new Set<string>()

    scientists.scientists.forEach((item) => {
      if (item.dynasty) dynasties.add(item.dynasty)
    })
    books.books.forEach((item) => {
      if (item.dynasty) dynasties.add(item.dynasty)
    })

    const stats: ChapterFrameStat[] = [
      {
        label: '营造参数',
        value: formatNumber(science.engineering.length),
        note: '营造参数、术语词条与著作目录共同构成“营造之道”知识底座。',
      },
      {
        label: '人物条目',
        value: formatNumber(scientists.scientists.length),
        note: '装置 10 将人物、著作、事件并入同一条纵向编年河。',
      },
      {
        label: '著作目录',
        value: formatNumber(books.books.length),
        note: '书目从“谁在做”延伸到“经验如何被记录并再传播”。',
      },
      {
        label: '覆盖朝代',
        value: formatNumber(dynasties.size),
        note: '人物、知识与文献共同跨越多个历史阶段积累成体系。',
      },
      {
        label: '关系边',
        value: formatNumber(relations?.items.length ?? 0),
        note: '来自 chapter5_relations 数据表。',
      },
      {
        label: '术语词条',
        value: formatNumber(glossaryCount),
        note: '装置 11：术语宝典支持拼音索引、搜索与章节跳转。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'knowledge-network',
        label: '知识网络',
        sublabel: 'People · Books · Buildings',
        kicker: 'Primary Visual',
        title: '传承知识网络',
        summary: '主视觉',
        content: (
          <TraditionKnowledgeNetwork
            scientists={scientists.scientists}
            books={books.books}
          />
        ),
      },
      {
        id: 'craft-river',
        label: '匠作营建编年河',
        sublabel: 'Installation 10 · Chronology River',
        kicker: 'Chronology Visual',
        title: '匠作营建编年河',
        summary: '装置 10',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Installation 10" title="匠作营建编年河" accent="var(--accent-green)">
              <CraftChronologyRiver scientists={scientists.scientists} books={books.books} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'glossary-atlas',
        label: '中国古建筑术语宝典',
        sublabel: 'Installation 11 · Interactive Glossary',
        kicker: 'Tool Exhibit',
        title: '术语查询与章节跳转',
        summary: '装置 11',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Installation 11" title="中国古建筑术语宝典" accent="var(--accent-blue)">
              <ArchitectureGlossaryAtlas
                terms={architectureTerms}
                scienceGlossary={science.glossary}
                presentMode={presentMode}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [architectureTerms, books, presentMode, relations?.items.length, science, scientists])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Tradition</span>
        <strong>正在加载营造科学、人物谱系与著作传播数据</strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter6"
      intro="传·营造之道"
      stats={content.stats}
      sections={content.sections}
      showArtifacts={false}
    />
  )
}
