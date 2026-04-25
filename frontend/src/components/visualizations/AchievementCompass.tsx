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
}

const GOVERNMENT_EVIDENCE: GovernmentEvidence[] = [
  {
    id: 'spatial-order',
    dimension: '空间秩序',
    keyword: '门序 / 大堂 / 二堂 / 后署',
    thesis: '官府建筑把治理流程转译成清晰的空间序列：从城市进入官署，从公开审理进入日常行政，再转入后部居住与内部管理。',
    evidence: '县衙游览装置展示大门、仪门、大堂、二堂、后宅等节点，能够说明官府空间如何规范人的行动路径。',
    linkedSectionIds: ['county-tour'],
  },
  {
    id: 'administrative-hierarchy',
    dimension: '礼制等级',
    keyword: '县 / 府 / 省 / 督抚',
    thesis: '官府建筑通过轴线长度、院落层数、堂署配置和建筑尺度表达行政层级，让制度等级变成可见的空间差异。',
    evidence: '衙署等级展开轴把县级、府级、省级与督抚级官署放到同一尺度下比较，突出等级扩张的空间表现。',
    linkedSectionIds: ['hierarchy-axis'],
  },
  {
    id: 'governance-network',
    dimension: '治理网络',
    keyword: '县治点位 / 全国分布 / 行政覆盖',
    thesis: '官府成就不只在单体建筑，也在地方治理网络的铺开：县治点位把国家制度落实到广阔地域中。',
    evidence: '县治网络时光机把全国点位、年份和建制分类放在同一地图中，展示治理体系的空间覆盖。',
    linkedSectionIds: ['yamen-time-machine'],
  },
  {
    id: 'temporal-continuity',
    dimension: '时间延续',
    keyword: '迁治 / 改名 / 废止 / 延续',
    thesis: '官府建筑和县治体系不是静止的，它们会随着行政调整、城市变迁和地方治理需求不断迁移与重组。',
    evidence: '单县迁治事件带把同一县治谱系中的设置、迁治、改名、废止串联起来，说明制度如何在时间中延续。',
    linkedSectionIds: ['governance-event-strip', 'yamen-time-machine'],
  },
  {
    id: 'standardized-building',
    dimension: '标准营建',
    keyword: '院落组合 / 硬山厅堂 / 可复制制度',
    thesis: '官府工程不以奇特结构取胜，而以标准化、可复制、等级明确的营建体系支撑行政制度。',
    evidence: '典藏档案中的内乡县衙、平遥县衙、直隶总督署等案例反复出现门序、厅堂、院落和后署组合。',
    linkedSectionIds: ['county-tour', 'hierarchy-axis'],
  },
]

function getSectionNameMap(sections: ChapterFrameSection[]) {
  return new Map(sections.map((section) => [section.id, section.label]))
}

function getStatSummary(stats: ChapterFrameStat[]) {
  return stats.slice(0, 3).map((item) => `${item.label} ${item.value}`).join(' / ')
}

export default function AchievementCompass({
  stats,
  sections,
}: AchievementCompassProps) {
  const sectionNameById = useMemo(() => getSectionNameMap(sections), [sections])
  const [activeId, setActiveId] = useState(GOVERNMENT_EVIDENCE[0].id)
  const active = GOVERNMENT_EVIDENCE.find((item) => item.id === activeId) ?? GOVERNMENT_EVIDENCE[0]
  const linkedSections = active.linkedSectionIds
    .map((id) => sectionNameById.get(id))
    .filter((value): value is string => Boolean(value))
  const statSummary = getStatSummary(stats)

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
