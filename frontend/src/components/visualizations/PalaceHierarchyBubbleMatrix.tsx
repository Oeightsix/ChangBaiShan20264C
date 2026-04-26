import React, { useMemo, useState } from 'react'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceHierarchyBubbleMatrixProps {
  items: PalaceAxisItem[]
}

interface PreparedPalace extends PalaceAxisItem {
  area: number
  height: number
  roofColor: string
  roofTier: string
  rankLabel: string
}

const AXIS_ORDER = [
  'daqingmen',
  'tiananmen',
  'wumen',
  'taihemen',
  'taihedian',
  'zhonghedian',
  'baohedian',
  'qianqinggong',
]

const ROOF_COLORS: Record<string, string> = {
  '重檐庑殿顶': '#a8342a',
  '重檐歇山顶': '#b7863f',
  '单檐歇山顶': '#527260',
  '单檐四角攒尖顶': '#315f78',
}

const PALACE_IMAGES: Record<string, string> = {
  daqingmen: '/images/palace/大清门.jpg',
  tiananmen: '/images/palace/天安门.jpg',
  wumen: '/images/palace/午门.jpg',
  taihemen: '/images/palace/太和门.jpg',
  taihedian: '/images/palace/太和殿匾额.jpg',
  zhonghedian: '/images/palace/中和殿.jpg',
  baohedian: '/images/palace/保和殿.jpg',
  qianqinggong: '/images/palace/乾清宫.jpg',
}

function formatNumber(value: number | undefined, suffix = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${suffix}`
}

function pct(value: number, max: number, floor = 6) {
  if (!Number.isFinite(value) || max <= 0) return `${floor}%`
  return `${Math.max(floor, (value / max) * 100)}%`
}

function roofTier(roofForm: string) {
  if (roofForm.includes('重檐庑殿')) return '最高屋顶'
  if (roofForm.includes('重檐')) return '重檐序列'
  if (roofForm.includes('攒尖')) return '礼仪节点'
  return '门殿等级'
}

export default function PalaceHierarchyBubbleMatrix({ items }: PalaceHierarchyBubbleMatrixProps) {
  const prepared = useMemo<PreparedPalace[]>(() => {
    const itemMap = new Map(items.map((item) => [item.id, item]))
    return AXIS_ORDER.map((id) => itemMap.get(id))
      .filter((item): item is PalaceAxisItem => Boolean(item))
      .filter((item) => Number.isFinite(item.building_area_sqm) && Number.isFinite(item.height_m))
      .map((item) => ({
        ...item,
        area: item.building_area_sqm as number,
        height: item.height_m as number,
        roofColor: ROOF_COLORS[item.roof_form] ?? '#80664b',
        roofTier: roofTier(item.roof_form),
        rankLabel: item.ritual_rank ? `${item.ritual_rank} 级` : '待补',
      }))
  }, [items])

  const [activeId, setActiveId] = useState('taihedian')

  if (prepared.length === 0) {
    return <div className="viz-empty-state">宫殿体量数据为空。</div>
  }

  const activeItem = prepared.find((item) => item.id === activeId) ?? prepared[0]
  const maxArea = Math.max(...prepared.map((item) => item.area), 1)
  const maxHeight = Math.max(...prepared.map((item) => item.height), 1)
  const maxPillars = Math.max(...prepared.map((item) => item.interior_pillars ?? 0), 1)
  const maxPlatform = Math.max(...prepared.map((item) => item.platform_height_m ?? 0), 1)
  const roofGroups = Array.from(new Map(prepared.map((item) => [item.roof_form, item])).values())
  const topRankCount = prepared.filter((item) => (item.ritual_rank ?? 0) >= 9).length
  const meanHeight = prepared.reduce((sum, item) => sum + item.height, 0) / prepared.length
  const totalAxisArea = prepared.reduce((sum, item) => sum + item.area, 0)
  const activeImage = PALACE_IMAGES[activeItem.id] ?? '/images/palace/紫禁城俯瞰.jpg'

  return (
    <div className="palace-hierarchy palace-hierarchy--board">
      <section className="palace-hierarchy__hero">
        <div>
          <span>Architectural Hierarchy</span>
          <h4>把等级、屋顶和体量压回同一条中轴线。</h4>
        </div>
        <p>
          面积决定视觉宽度，高度决定竖向权重，屋顶形式和台基层数标记礼制级别。点击任一节点即可查看它在禁城序列中的规制身份。
        </p>
      </section>

      <section className="palace-hierarchy__metrics" aria-label="禁城规制总览">
        <article>
          <span>中轴样本</span>
          <strong>{prepared.length}</strong>
          <p>座核心门殿</p>
        </article>
        <article>
          <span>一等礼制</span>
          <strong>{topRankCount}</strong>
          <p>座 9 级建筑</p>
        </article>
        <article>
          <span>平均高度</span>
          <strong>{formatNumber(meanHeight, 'm')}</strong>
          <p>含台基与屋顶</p>
        </article>
        <article>
          <span>合计面积</span>
          <strong>{formatNumber(totalAxisArea, 'm²')}</strong>
          <p>当前录入样本</p>
        </article>
      </section>

      <section className="palace-hierarchy__axis-card" aria-label="紫禁城中轴建筑等级序列">
        <div className="palace-hierarchy__axis-spine" />
        {prepared.map((item, index) => {
          const active = item.id === activeItem.id
          return (
            <button
              key={item.id}
              type="button"
              className={`palace-hierarchy__axis-node${active ? ' is-active' : ''}`}
              style={{
                '--node-width': pct(item.area, maxArea, 24),
                '--node-height': `${34 + (item.height / maxHeight) * 40}px`,
                '--roof-color': item.roofColor,
              } as React.CSSProperties}
              onClick={() => setActiveId(item.id)}
            >
              <span className="palace-hierarchy__axis-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="palace-hierarchy__mass">
                <i />
                <b>{item.name_zh}</b>
              </span>
              <span className="palace-hierarchy__axis-meta">
                {item.rankLabel} · {formatNumber(item.area, 'm²')} · {formatNumber(item.height, 'm')}
              </span>
            </button>
          )
        })}
      </section>

      <aside className="palace-hierarchy__focus">
        <figure>
          <img src={activeImage} alt={`${activeItem.name_zh}实景`} loading="lazy" decoding="async" />
          <figcaption>
            <span>{activeItem.roofTier}</span>
            <strong>{activeItem.name_zh}</strong>
          </figcaption>
        </figure>
        <div className="palace-hierarchy__focus-body">
          <span>{activeItem.name_en}</span>
          <h4>{activeItem.function}</h4>
          <p>{activeItem.note}</p>
          <dl>
            <div><dt>屋顶</dt><dd>{activeItem.roof_form}</dd></div>
            <div><dt>礼制等级</dt><dd>{activeItem.rankLabel}</dd></div>
            <div><dt>开间</dt><dd>{formatNumber(activeItem.bay_count, ' 间')}</dd></div>
            <div><dt>台基</dt><dd>{formatNumber(activeItem.platform_layers, ' 层')} / {formatNumber(activeItem.platform_height_m, 'm')}</dd></div>
          </dl>
        </div>

        <section className="palace-hierarchy__compare" aria-label="规制参数横向比较">
          <div className="palace-hierarchy__compare-head">
            <span>Regulation Parameters</span>
            <div className="palace-hierarchy__legend">
              {roofGroups.map((item) => (
                <span key={item.roof_form}>
                  <i style={{ '--roof-color': item.roofColor } as React.CSSProperties} />
                  {item.roof_form}
                </span>
              ))}
            </div>
          </div>
          <div className="palace-hierarchy__rows">
            {prepared.map((item) => (
              <button
                key={`${item.id}-row`}
                type="button"
                className={item.id === activeItem.id ? 'is-active' : ''}
                onClick={() => setActiveId(item.id)}
              >
                <strong>{item.name_zh}</strong>
                <span>
                  <i style={{ '--bar-width': pct(item.area, maxArea), '--bar-color': item.roofColor } as React.CSSProperties} />
                  <b>{formatNumber(item.area, 'm²')}</b>
                </span>
                <span>
                  <i style={{ '--bar-width': pct(item.height, maxHeight), '--bar-color': '#a8342a' } as React.CSSProperties} />
                  <b>{formatNumber(item.height, 'm')}</b>
                </span>
                <span>
                  <i style={{ '--bar-width': pct(item.interior_pillars ?? 0, maxPillars), '--bar-color': '#315f78' } as React.CSSProperties} />
                  <b>{formatNumber(item.interior_pillars, ' 柱')}</b>
                </span>
                <span>
                  <i style={{ '--bar-width': pct(item.platform_height_m ?? 0, maxPlatform), '--bar-color': '#527260' } as React.CSSProperties} />
                  <b>{formatNumber(item.platform_height_m, 'm')}</b>
                </span>
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  )
}
