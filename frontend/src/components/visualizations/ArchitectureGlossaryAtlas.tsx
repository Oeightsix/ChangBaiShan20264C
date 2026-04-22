import React, { useMemo, useState } from 'react'
import type { ArchitectureTermItem, ScienceGlossaryItem } from '../../types/data'
import { toModeRoute } from '../../utils/routeMode'

interface ArchitectureGlossaryAtlasProps {
  terms: ArchitectureTermItem[]
  scienceGlossary?: ScienceGlossaryItem[]
  presentMode?: boolean
}

interface GlossaryEntry {
  id: string
  term: string
  pinyin: string
  english: string
  definition: string
  usage: string
  dynastyRange: string
  index: string
  related: string[]
  chapterRoutes: Array<{ label: string; route: string }>
}

const INITIAL_MAP: Record<string, string> = {
  斗: 'D',
  枋: 'F',
  檩: 'L',
  柱: 'Z',
  梁: 'L',
  台: 'T',
  脊: 'J',
  檐: 'Y',
  榫: 'S',
  硬: 'Y',
  庑: 'W',
  歇: 'X',
  攒: 'Z',
  鸱: 'C',
  吻: 'W',
  开: 'K',
  进: 'J',
}

function buildRoute(label: string, presentMode: boolean) {
  if (label === '民居') return toModeRoute('/platform/dwelling-wisdom', presentMode)
  if (label === '官府') return toModeRoute('/platform/governance-order', presentMode)
  if (label === '皇宫') return toModeRoute('/platform/ritual-apex', presentMode)
  return toModeRoute('/platform/engineering-ingenuity', presentMode)
}

function inferChapters(term: string) {
  if (term.includes('拱') || term.includes('殿') || term.includes('庑') || term.includes('歇') || term.includes('鸱')) {
    return ['皇宫']
  }
  if (term.includes('榫') || term.includes('梁') || term.includes('柱')) {
    return ['民居', '官府']
  }
  if (term.includes('桥')) return ['桥梁']
  return ['民居', '官府', '皇宫']
}

function toIndex(term: string, pinyin: string) {
  const trimmed = pinyin.trim()
  if (trimmed) {
    const first = trimmed[0].toUpperCase()
    if (/[A-Z]/.test(first)) return first
  }
  return INITIAL_MAP[term[0]] ?? '#'
}

function buildRelated(base: string, allTerms: string[]) {
  const pool = allTerms.filter((item) => item !== base)
  if (base.includes('拱')) return pool.filter((item) => item.includes('梁') || item.includes('柱') || item.includes('枋')).slice(0, 4)
  if (base.includes('檐') || base.includes('脊') || base.includes('顶')) return pool.filter((item) => item.includes('瓦') || item.includes('脊') || item.includes('檐')).slice(0, 4)
  if (base.includes('梁') || base.includes('柱')) return pool.filter((item) => item.includes('榫') || item.includes('卯') || item.includes('枋')).slice(0, 4)
  return pool.slice(0, 4)
}

function Glyph({ term }: { term: string }) {
  if (term.includes('拱') || term.includes('斗')) {
    return (
      <svg viewBox="0 0 260 170" aria-hidden="true">
        <rect x="18" y="122" width="224" height="20" fill="rgba(139,115,85,0.24)" />
        <path d="M34 122 Q130 50 226 122" fill="none" stroke="rgba(176,141,76,0.78)" strokeWidth="9" />
        <path d="M52 122 Q130 74 208 122" fill="none" stroke="rgba(46,82,102,0.66)" strokeWidth="6" />
      </svg>
    )
  }

  if (term.includes('桥')) {
    return (
      <svg viewBox="0 0 260 170" aria-hidden="true">
        <line x1="20" y1="124" x2="240" y2="124" stroke="rgba(46,82,102,0.34)" strokeWidth="2" />
        <path d="M38 124 Q130 44 222 124" fill="none" stroke="rgba(46,82,102,0.82)" strokeWidth="10" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 260 170" aria-hidden="true">
      <rect x="28" y="32" width="204" height="108" fill="rgba(255,255,255,0.4)" stroke="rgba(61,51,41,0.46)" />
      <rect x="42" y="56" width="176" height="16" fill="rgba(176,141,76,0.42)" />
      <rect x="42" y="84" width="176" height="12" fill="rgba(139,115,85,0.34)" />
      <rect x="42" y="106" width="176" height="8" fill="rgba(61,51,41,0.28)" />
    </svg>
  )
}

export default function ArchitectureGlossaryAtlas({
  terms,
  scienceGlossary = [],
  presentMode = false,
}: ArchitectureGlossaryAtlasProps) {
  const entries = useMemo(() => {
    const merged = new Map<string, GlossaryEntry>()

    scienceGlossary.forEach((item, index) => {
      const chapters = inferChapters(item.term)
      const chapterRoutes = chapters.map((label) => ({ label, route: buildRoute(label, presentMode) }))
      merged.set(item.term, {
        id: `science-${item.id}`,
        term: item.term,
        pinyin: item.pinyin || '',
        english: item.english || '',
        definition: item.definition,
        usage: item.usage || item.example || '见古建构造语境。',
        dynastyRange: item.dynastyRange || '先秦至清',
        index: toIndex(item.term, item.pinyin || ''),
        related: [],
        chapterRoutes,
      })
      if (index > 180) return
    })

    terms.forEach((item, index) => {
      const existing = merged.get(item.term)
      const chapters = inferChapters(item.term)
      const chapterRoutes = chapters.map((label) => ({ label, route: buildRoute(label, presentMode) }))
      if (existing) {
        existing.definition = existing.definition || item.definition
        existing.chapterRoutes = existing.chapterRoutes.length > 0 ? existing.chapterRoutes : chapterRoutes
        return
      }

      merged.set(item.term, {
        id: `add-${index}`,
        term: item.term,
        pinyin: '',
        english: '',
        definition: item.definition,
        usage: '在传统木构、宫殿或官式营造中高频出现。',
        dynastyRange: '先秦至清',
        index: toIndex(item.term, ''),
        related: [],
        chapterRoutes,
      })
    })

    const allTerms = [...merged.keys()]
    const finalEntries = Array.from(merged.values())
      .map((item) => ({
        ...item,
        related: buildRelated(item.term, allTerms),
      }))
      .sort((a, b) => a.term.localeCompare(b.term, 'zh-CN'))

    return finalEntries
  }, [presentMode, scienceGlossary, terms])

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState('全部')
  const [activeId, setActiveId] = useState<string | null>(entries[0]?.id ?? null)

  const indexList = useMemo(() => {
    const keys = Array.from(new Set(entries.map((item) => item.index))).sort()
    return ['全部', ...keys]
  }, [entries])

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return entries.filter((item) => {
      const hitIndex = activeIndex === '全部' || item.index === activeIndex
      if (!hitIndex) return false
      if (!keyword) return true
      return (
        item.term.toLowerCase().includes(keyword) ||
        item.definition.toLowerCase().includes(keyword) ||
        item.pinyin.toLowerCase().includes(keyword) ||
        item.english.toLowerCase().includes(keyword)
      )
    })
  }, [activeIndex, entries, query])

  const activeEntry = useMemo(() => {
    return filtered.find((item) => item.id === activeId) ?? filtered[0] ?? null
  }, [activeId, filtered])

  return (
    <div className="glossary-atlas">
      <div className="glossary-atlas__head">
        <p className="glossary-atlas__kicker">Installation 11 · Interactive Glossary</p>
        <h4>中国古建筑术语宝典</h4>
        <p>{`当前词条 ${entries.length} 条 · 支持模糊搜索与拼音索引跳转`}</p>
      </div>

      <div className="glossary-atlas__search">
        <input
          type="text"
          value={query}
          placeholder="搜索术语 / 拼音 / 定义"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="glossary-atlas__layout">
        <aside className="glossary-atlas__index">
          {indexList.map((index) => (
            <button
              key={index}
              type="button"
              className={activeIndex === index ? 'is-active' : ''}
              onClick={() => setActiveIndex(index)}
            >
              {index}
            </button>
          ))}
        </aside>

        <div className="glossary-atlas__list">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`glossary-atlas__item ${activeEntry?.id === item.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(item.id)}
            >
              <strong>{item.term}</strong>
              <span>{item.pinyin || '拼音待补'}</span>
              <em>{item.definition}</em>
            </button>
          ))}
        </div>

        <aside className="glossary-atlas__detail">
          {activeEntry ? (
            <>
              <div className="glossary-atlas__glyph">
                <Glyph term={activeEntry.term} />
              </div>
              <h5>{activeEntry.term}</h5>
              <p className="glossary-atlas__meta">
                {activeEntry.pinyin ? `${activeEntry.pinyin} · ` : ''}
                {activeEntry.english || 'Chinese Architecture Term'}
              </p>
              <p className="glossary-atlas__definition">{activeEntry.definition}</p>
              <p className="glossary-atlas__usage">{activeEntry.usage}</p>
              <dl>
                <div>
                  <dt>主要时代</dt>
                  <dd>{activeEntry.dynastyRange}</dd>
                </div>
                <div>
                  <dt>相关术语</dt>
                  <dd>{activeEntry.related.length > 0 ? activeEntry.related.join(' / ') : '待补充'}</dd>
                </div>
                <div>
                  <dt>可见章节</dt>
                  <dd className="glossary-atlas__links">
                    {activeEntry.chapterRoutes.map((route) => (
                      <a key={route.route} href={route.route}>
                        {route.label}
                      </a>
                    ))}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <div className="viz-empty-state">当前筛选条件下没有可显示术语。</div>
          )}
        </aside>
      </div>
    </div>
  )
}
