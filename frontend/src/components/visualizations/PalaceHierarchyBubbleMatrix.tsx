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

function scaleRange(value: number, min: number, max: number, outMin: number, outMax: number) {
  if (max <= min) return (outMin + outMax) / 2
  return outMin + ((value - min) / (max - min)) * (outMax - outMin)
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  }
}

function roseSlicePath(cx: number, cy: number, innerRadius: number, outerRadius: number, startAngle: number, endAngle: number) {
  const outerStart = polarPoint(cx, cy, outerRadius, startAngle)
  const outerEnd = polarPoint(cx, cy, outerRadius, endAngle)
  const innerEnd = polarPoint(cx, cy, innerRadius, endAngle)
  const innerStart = polarPoint(cx, cy, innerRadius, startAngle)
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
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
  const minArea = Math.min(...prepared.map((item) => item.area), maxArea)
  const minHeight = Math.min(...prepared.map((item) => item.height), maxHeight)
  const maxPillars = Math.max(...prepared.map((item) => item.interior_pillars ?? 0), 1)
  const maxPlatform = Math.max(...prepared.map((item) => item.platform_height_m ?? 0), 1)
  const maxRank = Math.max(...prepared.map((item) => item.ritual_rank ?? 0), 1)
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

      <section className="palace-hierarchy__advanced" aria-label="等级与体量高级图表">
        <article className="palace-hierarchy__advanced-card palace-hierarchy__advanced-card--rose">
          <div className="palace-hierarchy__advanced-head">
            <span>Nightingale Rose</span>
            <strong>体量份额</strong>
          </div>
          <svg className="palace-hierarchy__advanced-chart palace-hierarchy__rose-chart" viewBox="0 0 330 170" role="img" aria-label="南丁格尔玫瑰图：中轴建筑面积体量份额">
            <g transform="translate(96 86)">
              {[30, 50, 70].map((radius) => (
                <circle key={radius} r={radius} />
              ))}
              {prepared.map((item, index) => {
                const start = -Math.PI / 2 + index * ((Math.PI * 2) / prepared.length) + 0.02
                const end = -Math.PI / 2 + (index + 1) * ((Math.PI * 2) / prepared.length) - 0.02
                const outer = scaleRange(item.area, minArea, maxArea, 34, 78)
                const active = item.id === activeItem.id
                const label = polarPoint(0, 0, 88, (start + end) / 2)
                return (
                  <g key={`${item.id}-rose`} className={active ? 'is-active palace-hierarchy__rose-slice' : 'palace-hierarchy__rose-slice'} onClick={() => setActiveId(item.id)}>
                    <path d={roseSlicePath(0, 0, 22, outer, start, end)} fill={item.roofColor} />
                    {active && <text x={label.x} y={label.y} textAnchor="middle">{item.name_zh}</text>}
                  </g>
                )
              })}
            </g>
            <g className="palace-hierarchy__rose-ranks" transform="translate(198 30)">
              {prepared.map((item, index) => (
                <g key={`${item.id}-rank-bar`} className={item.id === activeItem.id ? 'is-active' : ''} transform={`translate(0 ${index * 14})`} onClick={() => setActiveId(item.id)}>
                  <rect width={scaleRange(item.ritual_rank ?? 0, 0, maxRank, 16, 112)} height="8" fill={item.roofColor} />
                  <text x="118" y="8" textAnchor="end">{item.rankLabel}</text>
                </g>
              ))}
            </g>
          </svg>
        </article>

        <article className="palace-hierarchy__advanced-card palace-hierarchy__advanced-card--parallel">
          <div className="palace-hierarchy__advanced-head">
            <span>Parallel Coordinates</span>
            <strong>规制参数</strong>
          </div>
          <svg className="palace-hierarchy__advanced-chart palace-hierarchy__parallel-chart" viewBox="0 0 330 170" role="img" aria-label="平行坐标图：高度、面积、礼制、柱数和台基">
            {[
              { x: 30, label: '高' },
              { x: 86, label: '面' },
              { x: 142, label: '礼' },
              { x: 198, label: '柱' },
              { x: 254, label: '台' },
            ].map((axis) => (
              <g key={axis.label}>
                <line x1={axis.x} y1="30" x2={axis.x} y2="138" />
                <text x={axis.x} y="22" textAnchor="middle">{axis.label}</text>
              </g>
            ))}
            {prepared.map((item) => {
              const points = [
                [30, scaleRange(item.height, minHeight, maxHeight, 134, 34)],
                [86, scaleRange(item.area, minArea, maxArea, 134, 34)],
                [142, scaleRange(item.ritual_rank ?? 0, 0, maxRank, 134, 34)],
                [198, scaleRange(item.interior_pillars ?? 0, 0, maxPillars, 134, 34)],
                [254, scaleRange(item.platform_height_m ?? 0, 0, maxPlatform, 134, 34)],
              ]
              return (
                <polyline
                  key={`${item.id}-parallel`}
                  className={item.id === activeItem.id ? 'is-active palace-hierarchy__parallel-line' : 'palace-hierarchy__parallel-line'}
                  points={points.map((point) => point.join(',')).join(' ')}
                  stroke={item.roofColor}
                  onClick={() => setActiveId(item.id)}
                />
              )
            })}
            <text x="300" y="54" textAnchor="middle">{activeItem.name_zh}</text>
          </svg>
        </article>

        <article className="palace-hierarchy__advanced-card palace-hierarchy__advanced-card--bubble">
          <div className="palace-hierarchy__advanced-head">
            <span>Bubble Scatter</span>
            <strong>面积 × 高度</strong>
          </div>
          <svg className="palace-hierarchy__advanced-chart palace-hierarchy__bubble-chart" viewBox="0 0 330 170" role="img" aria-label="气泡散点图：面积高度与台基">
            {Array.from({ length: 4 }).map((_, index) => (
              <g key={index}>
                <line x1={42 + index * 82} y1="28" x2={42 + index * 82} y2="136" />
                <line x1="42" y1={28 + index * 36} x2="288" y2={28 + index * 36} />
              </g>
            ))}
            {prepared.map((item) => (
              <g
                key={`${item.id}-bubble`}
                className={item.id === activeItem.id ? 'is-active palace-hierarchy__bubble' : 'palace-hierarchy__bubble'}
                transform={`translate(${scaleRange(item.area, minArea, maxArea, 50, 282)} ${scaleRange(item.height, minHeight, maxHeight, 126, 34)})`}
                onClick={() => setActiveId(item.id)}
              >
                <circle r={6 + ((item.platform_height_m ?? 0) / maxPlatform) * 10} fill={item.roofColor} />
                {item.id === activeItem.id && <text y="-12" textAnchor="middle">{item.name_zh}</text>}
              </g>
            ))}
            <text x="165" y="160" textAnchor="middle">面积 m²</text>
            <text x="-84" y="16" transform="rotate(-90)" textAnchor="middle">高度 m</text>
          </svg>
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
