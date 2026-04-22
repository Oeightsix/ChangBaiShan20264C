import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import ArchitectureGlossaryAtlas from '../components/visualizations/ArchitectureGlossaryAtlas'
import CraftChronologyRiver from '../components/visualizations/CraftChronologyRiver'
import {
  ChartCard,
  HorizontalBarRankChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import TraditionKnowledgeNetwork from '../components/visualizations/TraditionKnowledgeNetwork'
import type { ArchitectureTermItem, BookData, ChapterRelationData, ScienceKnowledgeData, ScientistData } from '../types/data'
import { loadArchitectureTerms, loadBooks, loadChapterRelations, loadScienceKnowledge, loadScientists } from '../utils/dataLoader'
import { isPresentPath } from '../utils/routeMode'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function countBy<T>(items: T[], getKey: (item: T) => string | undefined) {
  const counts = new Map<string, number>()

  items.forEach((item) => {
    const key = (getKey(item) ?? '未标注').trim() || '未标注'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function countByMany<T>(items: T[], getKeys: (item: T) => string[]) {
  const counts = new Map<string, number>()

  items.forEach((item) => {
    const keys = getKeys(item)
    const values = keys.length > 0 ? keys : ['综合']
    values.forEach((value) => {
      const key = value.trim() || '综合'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function buildTypeGroups(payload: ScienceKnowledgeData) {
  const rows = ['工程参数', '技术标签', '气候策略']
  const cols = ['民居', '官府', '皇宫', '桥梁', '综合']

  return rows.map((label) => {
    const values: Record<string, number> = {}

    if (label === '工程参数') {
      countByMany(payload.engineering, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    if (label === '技术标签') {
      countByMany(payload.techTags, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    if (label === '气候策略') {
      countByMany(payload.climateStrategies, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    cols.forEach((col) => {
      values[col] = values[col] ?? 0
    })

    return { label, values }
  })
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

    const structuralCounts = countBy(science.engineering, (item) => item.structuralElement).slice(0, 8)
    const scienceTypeGroups = buildTypeGroups(science)
    const bookCategories = countBy(books.books, (item) => item.category).slice(0, 8)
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
        note: '结构参数、模数制度与气候策略共同构成“营造之道”的可计算基础。',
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
      {
        id: 'science',
        label: '技术结构',
        sublabel: 'Science Layers',
        kicker: 'Supporting Charts',
        title: '高频构件 + 跨类型覆盖',
        summary: '辅助图',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Structural Elements"
              title="高频结构要素"
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={structuralCounts} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Type Coverage"
              title="营造知识跨类型覆盖"
              accent="var(--accent-blue)"
            >
              <StackedBarChart
                groups={scienceTypeGroups}
                keys={['民居', '官府', '皇宫', '桥梁', '综合']}
                colors={{
                  民居: '#8B7355',
                  官府: '#6B8E6B',
                  皇宫: '#B8472A',
                  桥梁: '#2D5F8A',
                  综合: '#7A5C3E',
                }}
                yLabel="条目数量"
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'texts',
        label: '文本传播',
        sublabel: 'Textual Transmission',
        kicker: 'Supporting Chart',
        title: '著作目录结构',
        summary: '辅助图',
        content: (
          <ChartCard
            eyebrow="Book Categories"
            title="著作分类分布"
            accent="var(--accent-brown)"
          >
            <HorizontalBarRankChart items={bookCategories} accent="#9C7A4F" />
          </ChartCard>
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
    />
  )
}
