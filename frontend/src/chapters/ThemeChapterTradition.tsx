import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import TraditionKnowledgeNetwork from '../components/visualizations/TraditionKnowledgeNetwork'
import type {
  BookData,
  ScienceKnowledgeData,
  ScientistData,
} from '../types/data'
import { loadBooks, loadScienceKnowledge, loadScientists } from '../utils/dataLoader'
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

  useEffect(() => {
    let isMounted = true

    Promise.all([loadScienceKnowledge(), loadScientists(), loadBooks()])
      .then(([scienceData, scientistData, bookData]) => {
        if (!isMounted) return
        setScience(scienceData)
        setScientists(scientistData)
        setBooks(bookData)
      })
      .catch(() => {
        if (!isMounted) return
        setScience(null)
        setScientists(null)
        setBooks(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!science || !scientists || !books) return null

    const techCategoryCounts = countBy(science.techTags, (item) => item.category).slice(0, 8)
    const structuralCounts = countBy(science.engineering, (item) => item.structuralElement).slice(0, 8)
    const scienceTypeGroups = buildTypeGroups(science)
    const scientistDynasties = countBy(scientists.scientists, (item) => item.dynasty).slice(0, 10)
    const scientistRoles = countBy(scientists.scientists, (item) => item.role).slice(0, 8)
    const bookCategories = countBy(books.books, (item) => item.category).slice(0, 10)
    const bookDatabases = countBy(books.books, (item) => item.database).slice(0, 8)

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
        note: '结构参数、模数制度与典型工程构成本章的技术基础。',
      },
      {
        label: '人物条目',
        value: formatNumber(scientists.scientists.length),
        note: '营造者、工匠与制度性角色共同构成知识生产网络。',
      },
      {
        label: '著作目录',
        value: formatNumber(books.books.length),
        note: '书目与文本把技术经验从工程现场转入可传播的知识形态。',
      },
      {
        label: '覆盖朝代',
        value: formatNumber(dynasties.size),
        note: '技术、人物与文本一起跨越多个历史阶段持续积累。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'knowledge-network',
        label: '知识网络图',
        sublabel: 'People · Books · Buildings',
        kicker: 'Primary Visual',
        title: '主视觉：传承知识网络（d3-force）',
        summary:
          '三类节点分别代表著作、人物与代表建筑。通过“参编 / 指导 / 总结”三种关系，把营造知识从人到书、从书到工程案例的传播链直接可视化。',
        content: (
          <TraditionKnowledgeNetwork
            scientists={scientists.scientists}
            books={books.books}
          />
        ),
      },
      {
        id: 'science',
        label: '营造科学',
        sublabel: '技术体系从哪里来',
        kicker: 'Science',
        title: '工程参数、技术标签与气候策略构成可比较的技术体系',
        summary:
          '这一章先回答「营造之道」本身是什么。工程参数、技术标签和气候策略一起构成了可比较、可复用的技术系统，而不只是零散知识点。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Structural Elements"
              title="高频结构要素"
              description="先看最常出现的结构元素，理解这套技术体系究竟围绕哪些工程问题展开。"
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={structuralCounts} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Knowledge Tags"
              title="技术标签分布"
              description="技术标签把结构、材料、工法与环境适应压缩成可检索的知识颗粒。"
              accent="var(--accent-brown)"
            >
              <HorizontalBarRankChart items={techCategoryCounts} accent="#9C7A4F" />
            </ChartCard>

            <ChartCard
              eyebrow="Type Coverage"
              title="四类建筑共享的技术层"
              description="工程参数、技术标签、气候策略各自覆盖四类建筑的程度，说明技术知识并非附属于单一类型。"
              accent="var(--accent-blue)"
            >
              <StackedBarChart
                groups={scienceTypeGroups}
                keys={['民居', '官府', '皇宫', '桥梁', '综合']}
                colors={{
                  民居: '#6B8E6B',
                  官府: '#2D5F8A',
                  皇宫: '#B8472A',
                  桥梁: '#9C7A4F',
                  综合: '#7A5C3E',
                }}
                yLabel="条目数量"
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'figures',
        label: '人物与匠作',
        sublabel: '知识由谁生产与总结',
        kicker: 'Figures',
        title: '技术系统不是自发出现的，它总是由工匠、营造机构、制度性角色不断总结和传承',
        summary:
          '技术体系不是自发出现的。它总是由工匠、营造机构、制度角色和关键人物不断试错和传承，最后才变成可引用的知识。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty Spread"
              title="人物条目的朝代分布"
              description="这张图回答知识生产最密集地出现在哪些历史阶段。"
              accent="var(--accent-green)"
            >
              <LollipopChart items={scientistDynasties} color="#6B8E6B" height={380} />
            </ChartCard>

            <ChartCard
              eyebrow="Role Structure"
              title="角色结构"
              description="除了知名人物，制度性的营造角色和工匠身份同样构成知识生产的主体。"
              accent="var(--accent-blue)"
            >
              <HorizontalBarRankChart items={scientistRoles} accent="#2D5F8A" />
            </ChartCard>

            <ChartCard
              eyebrow="Representative Figures"
              title="代表人物索引"
              description="把关键人物压缩为可浏览的目录，便于这一章同时承接技术与文本。"
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'name', label: '人物' },
                  { key: 'dynasty', label: '朝代' },
                  { key: 'role', label: '角色' },
                  { key: 'types', label: '关联类型' },
                ]}
                rows={scientists.scientists.slice(0, 10).map((item) => ({
                  name: <strong>{item.name}</strong>,
                  dynasty: item.dynasty,
                  role: item.roleTags[0] ?? item.role,
                  types: item.focusTypes.length > 0 ? item.focusTypes.join(' / ') : '综合',
                }))}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'texts',
        label: '著作与传播',
        sublabel: '经验如何进入文本世界',
        kicker: 'Texts',
        title: '工程经验与人物网络推进到著作系统里',
        summary:
          '这一章的第三层把工程经验和人物网络推进到著作系统里。著作目录、数据库入口与分类结构一起说明：营造知识如何被记录、整理并继续传播。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Book Categories"
              title="著作类别分布"
              description="不同类别的著作共同构成建筑知识的文本层。"
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={bookCategories} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Databases"
              title="主要检索入口"
              description="现代数据库入口决定这些古代文本如何重新进入今天的研究与展示系统。"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={bookDatabases} color="#2D5F8A" height={380} />
            </ChartCard>

            <ChartCard
              eyebrow="Representative Texts"
              title="代表著作目录"
              description="目录页保留核心文献，收束于一条更短的知识叙事链里。"
              accent="var(--accent-brown)"
            >
              <DataTable
                columns={[
                  { key: 'title', label: '书名' },
                  { key: 'era', label: '时代' },
                  { key: 'category', label: '类别' },
                  { key: 'database', label: '入口' },
                ]}
                rows={books.books.slice(0, 10).map((item) => ({
                  title: <strong>{item.title}</strong>,
                  era: item.era,
                  category: item.category,
                  database: item.database,
                }))}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'synthesis',
        label: '知识收束',
        sublabel: '三层知识如何形成闭环',
        kicker: 'Synthesis',
        title: '技术、人物与文本共同回答了建筑成就如何被生产、总结并延续',
        summary:
          '把技术、人物与文本拆开看会显得像三个附录；合并之后，它们共同回答了「建筑成就如何被生产、总结并延续下来」这一整部作品最后的问题。',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Knowledge Chain"
              title="三层知识链对照表"
              description="用一张表把本章的三层结构压缩成可直接复述的结论。"
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'layer', label: '层次' },
                  { key: 'focus', label: '核心问题' },
                  { key: 'evidence', label: '当前证据' },
                ]}
                rows={[
                  {
                    layer: <strong>营造科学</strong>,
                    focus: '结构、材料与环境适应如何形成稳定技术体系',
                    evidence: `${science.engineering.length} 条工程参数 / ${science.techTags.length} 条技术标签`,
                  },
                  {
                    layer: <strong>人物与匠作</strong>,
                    focus: '是谁在生产、总结并组织这些经验',
                    evidence: `${scientists.scientists.length} 位人物 / ${scientistRoles.length} 类角色结构`,
                  },
                  {
                    layer: <strong>著作与传播</strong>,
                    focus: '这些经验如何被写下来并进入长期传播',
                    evidence: `${books.books.length} 条书目 / ${bookDatabases.length} 个公开检索入口`,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [books, science, scientists])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Tradition</span>
        <strong>正在加载营造科学、人物匠作与著作传播的数据</strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter6"
      intro="「传·营造之道」把技术、人物和著作重组为一条完整的知识链：建筑经验如何形成技术体系、由谁生产，并通过文本继续延续。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
