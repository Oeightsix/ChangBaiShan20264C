import React, { useMemo, useState } from 'react'
import type { ChapterFrameSection, ChapterFrameStat } from '../../chapters/ThemeChapterFrame'

interface AchievementCompassProps {
  stats: ChapterFrameStat[]
  sections: ChapterFrameSection[]
}

interface GovernmentEvidence {
  id: string
  dimension: string
  keyword: string
  thesis: string
  evidence: string
  linkedSectionIds: string[]
  score: number
  proof: number
  spread: number
}

const GOVERNMENT_EVIDENCE: GovernmentEvidence[] = [
  {
    id: 'spatial-order',
    dimension: '空间秩序',
    keyword: '门序 / 大堂 / 二堂 / 后署',
    thesis: '官府建筑把治理流程转译成清晰的空间序列：从城市进入官署，从公开审理进入日常行政，再转入后部居住与内部管理。',
    evidence: '县衙游览装置展示大门、仪门、大堂、二堂、后宅等节点，能够说明官府空间如何规范人的行动路径。',
    linkedSectionIds: ['county-tour'],
    score: 92,
    proof: 86,
    spread: 74,
  },
  {
    id: 'administrative-hierarchy',
    dimension: '礼制等级',
    keyword: '县 / 府 / 省 / 督抚',
    thesis: '官府建筑通过轴线长度、院落层数、堂署配置和建筑尺度表达行政层级，让制度等级变成可见的空间差异。',
    evidence: '衙署等级展开轴把县级、府级、省级与督抚级官署放到同一尺度下比较，突出等级扩张的空间表现。',
    linkedSectionIds: ['hierarchy-axis'],
    score: 88,
    proof: 82,
    spread: 69,
  },
  {
    id: 'governance-network',
    dimension: '治理网络',
    keyword: '县治点位 / 全国分布 / 行政覆盖',
    thesis: '官府成就不只在单体建筑，也在地方治理网络的铺开：县治点位把国家制度落实到广阔地域中。',
    evidence: '县治网络时光机把全国点位、年份和建制分类放在同一地图中，展示治理体系的空间覆盖。',
    linkedSectionIds: ['yamen-time-machine'],
    score: 95,
    proof: 91,
    spread: 96,
  },
  {
    id: 'temporal-continuity',
    dimension: '时间延续',
    keyword: '迁治 / 改名 / 废止 / 延续',
    thesis: '官府建筑和县治体系不是静止的，它们会随着行政调整、城市变迁和地方治理需求不断迁移与重组。',
    evidence: '单县迁治事件带把同一县治谱系中的设置、迁治、改名、废止串联起来，说明制度如何在时间中延续。',
    linkedSectionIds: ['yamen-time-machine'],
    score: 84,
    proof: 78,
    spread: 88,
  },
  {
    id: 'standardized-building',
    dimension: '标准营建',
    keyword: '院落组合 / 硬山厅堂 / 可复制制度',
    thesis: '官府工程不以奇特结构取胜，而以标准化、可复制、等级明确的营建体系支撑行政制度。',
    evidence: '典藏档案中的内乡县衙、平遥县衙、直隶总督署等案例反复出现门序、厅堂、院落和后署组合。',
    linkedSectionIds: ['county-tour', 'hierarchy-axis'],
    score: 90,
    proof: 89,
    spread: 81,
  },
]

const CHART_SIZE = 320
const CHART_CENTER = CHART_SIZE / 2
const CHART_RADIUS = 112

function getRadarPoint(index: number, value = 100) {
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / GOVERNMENT_EVIDENCE.length
  const radius = CHART_RADIUS * (value / 100)

  return {
    x: CHART_CENTER + Math.cos(angle) * radius,
    y: CHART_CENTER + Math.sin(angle) * radius,
  }
}

function getSectionNameMap(sections: ChapterFrameSection[]) {
  return new Map(sections.map((section) => [section.id, section.label]))
}

function getStatSummary(stats: ChapterFrameStat[]) {
  return stats.slice(0, 3).map((item) => `${item.label} ${item.value}`).join(' / ')
}

function getSectionUsage(sections: ChapterFrameSection[]) {
  return GOVERNMENT_EVIDENCE.flatMap((item) =>
    item.linkedSectionIds.map((sectionId) => ({
      sectionId,
      dimensionId: item.id,
      dimension: item.dimension,
      label: sections.find((section) => section.id === sectionId)?.label ?? sectionId,
    })),
  )
}

export default function AchievementCompass({
  stats,
  sections,
}: AchievementCompassProps) {
  const sectionNameById = useMemo(() => getSectionNameMap(sections), [sections])
  const [activeId, setActiveId] = useState(GOVERNMENT_EVIDENCE[0].id)
  const active = GOVERNMENT_EVIDENCE.find((item) => item.id === activeId) ?? GOVERNMENT_EVIDENCE[0]
  const activeIndex = Math.max(0, GOVERNMENT_EVIDENCE.findIndex((item) => item.id === active.id))
  const radarPoints = GOVERNMENT_EVIDENCE.map((item, index) => getRadarPoint(index, item.score))
  const radarPolygon = radarPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const activePoint = radarPoints[activeIndex] ?? radarPoints[0]
  const linkedSections = active.linkedSectionIds
    .map((id) => sectionNameById.get(id))
    .filter((value): value is string => Boolean(value))
  const statSummary = getStatSummary(stats)
  const activeMetrics = [
    { label: '证据密度', value: active.proof },
    { label: '制度扩散', value: active.spread },
    { label: '成就强度', value: active.score },
  ]
  const sourceUsage = useMemo(() => getSectionUsage(sections), [sections])
  const sourceIds = Array.from(new Set(sourceUsage.map((item) => item.sectionId)))

  return (
    <div className="achievement-compass achievement-compass--government">
      <header className="achievement-compass__head">
        <div>
          <p className="achievement-compass__kicker">Government Evidence Chain</p>
          <h4>官府建筑成就证据链</h4>
          <p>
            这部分只围绕官府建筑：从衙署空间、等级制度、县治网络、时间事件和标准化营建五个角度，解释官府如何把治理制度变成建筑空间。
          </p>
        </div>
        <div className="achievement-compass__score">
          <span>当前证据</span>
          <strong>{statSummary}</strong>
        </div>
      </header>

      <div className="achievement-compass__layout achievement-compass__layout--government">
        <div className="achievement-government-list" aria-label="官府建筑成就证据链">
          {GOVERNMENT_EVIDENCE.map((item, index) => {
            const isActive = item.id === active.id

            return (
              <button
                key={item.id}
                type="button"
                className={`achievement-government-card${isActive ? ' is-active' : ''}`}
                onClick={() => setActiveId(item.id)}
                aria-pressed={isActive}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{item.dimension}</strong>
                <em>{item.keyword}</em>
              </button>
            )
          })}
        </div>

        <section className="achievement-government-viz" aria-label="官府建筑成就数据图">
          <div className="achievement-government-viz__radar">
            <svg viewBox={`-42 -18 ${CHART_SIZE + 84} ${CHART_SIZE + 36}`} role="img" aria-label="五类官府成就证据雷达图">
              {[0.33, 0.66, 1].map((level) => {
                const ring = GOVERNMENT_EVIDENCE.map((_, index) => {
                  const point = getRadarPoint(index, level * 100)
                  return `${point.x},${point.y}`
                }).join(' ')

                return <polygon key={level} points={ring} className="achievement-government-viz__ring" />
              })}

              {GOVERNMENT_EVIDENCE.map((item, index) => {
                const axis = getRadarPoint(index)
                const label = getRadarPoint(index, 116)
                const point = radarPoints[index]
                const isActive = item.id === active.id

                return (
                  <g key={item.id}>
                    <line
                      x1={CHART_CENTER}
                      y1={CHART_CENTER}
                      x2={axis.x}
                      y2={axis.y}
                      className="achievement-government-viz__axis"
                    />
                    <g
                      role="button"
                      tabIndex={0}
                      className="achievement-government-viz__hit"
                      onClick={() => setActiveId(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setActiveId(item.id)
                        }
                      }}
                      aria-label={`查看${item.dimension}`}
                    >
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={isActive ? 8 : 5}
                        className={`achievement-government-viz__dot${isActive ? ' is-active' : ''}`}
                      />
                    </g>
                    <text
                      x={label.x}
                      y={label.y}
                      textAnchor={Math.abs(label.x - CHART_CENTER) < 12 ? 'middle' : label.x > CHART_CENTER ? 'start' : 'end'}
                      className={`achievement-government-viz__label${isActive ? ' is-active' : ''}`}
                    >
                      {item.dimension}
                    </text>
                  </g>
                )
              })}

              <polygon points={radarPolygon} className="achievement-government-viz__area" />
              <line
                x1={CHART_CENTER}
                y1={CHART_CENTER}
                x2={activePoint.x}
                y2={activePoint.y}
                className="achievement-government-viz__active-line"
              />
              <circle cx={CHART_CENTER} cy={CHART_CENTER} r="4" className="achievement-government-viz__core" />
            </svg>

            <div className="achievement-government-viz__score">
              <span>当前强度</span>
              <strong>{active.score}</strong>
            </div>
          </div>

          <div className="achievement-government-viz__metrics">
            {activeMetrics.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <i style={{ width: `${item.value}%` }} />
              </div>
            ))}
          </div>

          <div className="achievement-government-sources" aria-label="证据来源分布">
            <div className="achievement-government-sources__head">
              <span>证据来源分布</span>
              <strong>{sourceIds.length} 个装置</strong>
            </div>

            <div className="achievement-government-sources__grid">
              {sourceIds.map((sectionId) => {
                const usedBy = sourceUsage.filter((item) => item.sectionId === sectionId)
                const sourceName = usedBy[0]?.label ?? sectionId
                const isActive = active.linkedSectionIds.includes(sectionId)

                return (
                  <button
                    key={sectionId}
                    type="button"
                    className={isActive ? 'is-active' : ''}
                    onClick={() => {
                      const next = GOVERNMENT_EVIDENCE.find((item) => item.linkedSectionIds.includes(sectionId))
                      if (next) setActiveId(next.id)
                    }}
                  >
                    <span>{sourceName}</span>
                    <strong>{usedBy.length}</strong>
                    <em>{usedBy.map((item) => item.dimension).join(' / ')}</em>
                  </button>
                )
              })}
            </div>

            <div className="achievement-government-sources__active">
              <span>当前维度证据</span>
              <strong>{linkedSections.length > 0 ? linkedSections.join(' / ') : '暂无关联装置'}</strong>
            </div>
          </div>

          <div className="achievement-government-viz__switches" aria-label="官府成就维度切换">
            {GOVERNMENT_EVIDENCE.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === active.id ? 'is-active' : ''}
                onClick={() => setActiveId(item.id)}
                aria-label={`切换到${item.dimension}`}
              >
                <span />
                <strong>{item.dimension}</strong>
              </button>
            ))}
          </div>
        </section>

        <aside className="achievement-compass__panel">
          <p className="achievement-compass__panel-kicker">Government Lens</p>
          <h5>{active.dimension}</h5>
          <div className="achievement-compass__tag">{active.keyword}</div>
          <p>{active.thesis}</p>
          <div className="achievement-compass__evidence">
            <span>证据指向</span>
            <strong>{active.evidence}</strong>
          </div>
          {linkedSections.length > 0 ? (
            <div className="achievement-compass__evidence">
              <span>关联装置</span>
              <strong>{linkedSections.join(' / ')}</strong>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
