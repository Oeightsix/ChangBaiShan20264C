import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  HorizontalBarRankChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import ScientistTimelineBands from '../components/visualizations/ScientistTimelineBands'
import TraditionKnowledgeNetwork from '../components/visualizations/TraditionKnowledgeNetwork'
import type { BookData, ChapterRelationData, ScienceKnowledgeData, ScientistData } from '../types/data'
import { loadBooks, loadChapterRelations, loadScienceKnowledge, loadScientists } from '../utils/dataLoader'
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
  const [science, setScience] = useState<ScienceKnowledgeData | null>(null)
  const [scientists, setScientists] = useState<ScientistData | null>(null)
  const [books, setBooks] = useState<BookData | null>(null)
  const [relations, setRelations] = useState<ChapterRelationData | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadScienceKnowledge(), loadScientists(), loadBooks(), loadChapterRelations()])
      .then(([scienceData, scientistData, bookData, relationData]) => {
        if (!isMounted) return
        setScience(scienceData)
        setScientists(scientistData)
        setBooks(bookData)
        setRelations(relationData)
      })
      .catch(() => {
        if (!isMounted) return
        setScience(null)
        setScientists(null)
        setBooks(null)
        setRelations(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!science || !scientists || !books) return null

    const structuralCounts = countBy(science.engineering, (item) => item.structuralElement).slice(0, 8)
    const scienceTypeGroups = buildTypeGroups(science)
    const bookCategories = countBy(books.books, (item) => item.category).slice(0, 8)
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
        note: '这一轮把人物朝代柱图替换为时间带图，直接展示知识链条的延续长度。',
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
        id: 'timeline',
        label: '人物时间带',
        sublabel: 'Scientist Timeline',
        kicker: 'Supporting Chart',
        title: '人物时间带',
        summary: '辅助图',
        content: (
          <ChartCard eyebrow="Figure Bands" title="营造人物时间带" accent="var(--accent-green)">
            <ScientistTimelineBands scientists={scientists.scientists} />
          </ChartCard>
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
  }, [books, relations?.items.length, science, scientists])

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
