import React, { useEffect, useMemo, useState } from 'react'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceSectionProfileProps {
  items: PalaceAxisItem[]
}

const PROFILE_ORDER = [
  'wumen',
  'taihemen',
  'taihedian',
  'zhonghedian',
  'baohedian',
  'qianqinggong',
]

const PROFILE_COLORS = ['#8B7355', '#B08D4C', '#B03A2E', '#2E5266', '#6B8E6B', '#8B7355']

function formatMetric(value: number | undefined, unit = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${unit}`
}

function roofShapePath(width: number, roofHeight: number, roofForm: string) {
  if (roofForm.includes('庑殿')) {
    return `M ${-width / 2} 0 Q 0 ${-roofHeight} ${width / 2} 0 L ${width * 0.42} 0 L 0 ${-roofHeight * 0.54} L ${-width * 0.42} 0 Z`
  }

  if (roofForm.includes('攒尖')) {
    return `M 0 ${-roofHeight} L ${width / 2} 0 L ${-width / 2} 0 Z`
  }

  return `M ${-width / 2} 0 L ${-width * 0.34} ${-roofHeight} L ${width * 0.34} ${-roofHeight} L ${width / 2} 0 Z`
}

export default function PalaceSectionProfile({ items }: PalaceSectionProfileProps) {
  const prepared = useMemo(() => {
    const itemMap = new Map(items.map((item) => [item.id, item]))

    return PROFILE_ORDER.map((id, index) => {
      const item = itemMap.get(id)
      if (!item || !Number.isFinite(item.height_m)) return null

      return {
        ...item,
        color: PROFILE_COLORS[index % PROFILE_COLORS.length],
        height: item.height_m as number,
        platformHeight: Math.max(0, Math.min(item.platform_height_m ?? 0, (item.height_m as number) * 0.5)),
      }
    }).filter((item): item is NonNullable<typeof item> => Boolean(item))
  }, [items])

  const [activeId, setActiveId] = useState(
    prepared.find((item) => item.id === 'taihedian')?.id ?? prepared[0]?.id ?? '',
  )

  useEffect(() => {
    if (!prepared.some((item) => item.id === activeId)) {
      setActiveId(prepared.find((item) => item.id === 'taihedian')?.id ?? prepared[0]?.id ?? '')
    }
  }, [activeId, prepared])

  if (prepared.length === 0) {
    return <div className="viz-empty-state">宫殿剖面图所需的高度数据为空。</div>
  }

  const activeItem = prepared.find((item) => item.id === activeId) ?? prepared[0]
  const maxHeight = Math.max(...prepared.map((item) => item.height), 1)
  const width = 920
  const height = 360
  const margin = { left: 34, right: 34, top: 26, bottom: 54 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom
  const baselineY = innerH - 12
  const slotW = innerW / prepared.length

  return (
    <div className="palace-section-profile">
      <div className="palace-section-profile__stage">
        <svg className="viz-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="紫禁城核心宫殿剖面示意">
          <rect width={width} height={height} fill="rgba(255,255,255,0.56)" />
          <g transform={`translate(${margin.left},${margin.top})`}>
            {[0, 0.5, 1].map((step) => {
              const y = baselineY - innerH * 0.68 * step
              const label = Math.round(maxHeight * step)
              return (
                <g key={step}>
                  <line x1={0} y1={y} x2={innerW} y2={y} stroke="rgba(61,51,41,0.08)" />
                  <text x={innerW + 6} y={y + 4} className="viz-axis-text">{`${label} m`}</text>
                </g>
              )
            })}
            <line x1={0} y1={baselineY} x2={innerW} y2={baselineY} stroke="rgba(61,51,41,0.24)" />

            {prepared.map((item, index) => {
              const active = item.id === activeItem.id
              const x = slotW * index + slotW / 2
              const totalH = (item.height / maxHeight) * innerH * 0.68 + 42
              const platformH = Math.min(totalH * 0.38, (item.platformHeight / maxHeight) * innerH * 0.68)
              const roofH = Math.max(18, totalH * 0.22)
              const hallH = Math.max(26, totalH - roofH - platformH)
              const hallW = Math.max(52, Math.min(slotW * 0.72, 34 + item.bay_count * 8))
              const roofW = hallW * (item.roof_form.includes('庑殿') ? 1.28 : 1.14)
              const bodyY = baselineY - platformH - hallH
              const roofY = bodyY

              return (
                <g
                  key={item.id}
                  transform={`translate(${x},0)`}
                  className="palace-section-profile__building"
                  onMouseEnter={() => setActiveId(item.id)}
                  onFocus={() => setActiveId(item.id)}
                  onClick={() => setActiveId(item.id)}
                  role="button"
                  tabIndex={0}
                >
                  <rect
                    x={-hallW * 0.72}
                    y={baselineY - platformH}
                    width={hallW * 1.44}
                    height={platformH}
                    rx={platformH > 10 ? 5 : 3}
                    fill={item.color}
                    fillOpacity={active ? 0.28 : 0.16}
                    stroke={item.color}
                    strokeWidth={active ? 2.2 : 1.2}
                  />
                  <rect
                    x={-hallW / 2}
                    y={bodyY}
                    width={hallW}
                    height={hallH}
                    rx={6}
                    fill={item.color}
                    fillOpacity={active ? 0.34 : 0.22}
                    stroke={item.color}
                    strokeWidth={active ? 2.2 : 1.1}
                  />
                  <path
                    d={roofShapePath(roofW, roofH, item.roof_form)}
                    transform={`translate(0,${roofY})`}
                    fill={item.color}
                    fillOpacity={active ? 0.9 : 0.72}
                    stroke={item.color}
                    strokeWidth={active ? 2.4 : 1.2}
                  />
                  <text y={baselineY + 20} textAnchor="middle" className="viz-axis-text">
                    {item.name_zh}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        <div className="palace-section-profile__tabs">
          {prepared.map((item) => (
            <button
              key={`${item.id}-tab`}
              type="button"
              className={item.id === activeItem.id ? 'is-active' : ''}
              onClick={() => setActiveId(item.id)}
            >
              <strong>{item.name_zh}</strong>
              <span>{formatMetric(item.height, ' m')}</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="palace-section-profile__aside">
        <div className="palace-section-profile__placeholder">
          <span>Section Illustration</span>
          <strong>宫殿剖面图图片位预留</strong>
          <p>可在此替换为后续测绘剖面、结构透视或保护修缮示意图。</p>
        </div>

        <div className="palace-section-profile__detail">
          <span>Profile Focus</span>
          <h5>{activeItem.name_zh}</h5>
          <p>{activeItem.note}</p>
          <dl>
            <div><dt>总高</dt><dd>{formatMetric(activeItem.height, ' m')}</dd></div>
            <div><dt>台基高度</dt><dd>{formatMetric(activeItem.platform_height_m, ' m')}</dd></div>
            <div><dt>台基层数</dt><dd>{formatMetric(activeItem.platform_layers, ' 层')}</dd></div>
            <div><dt>开间数</dt><dd>{formatMetric(activeItem.bay_count, ' 间')}</dd></div>
            <div><dt>内柱数</dt><dd>{formatMetric(activeItem.interior_pillars, ' 根')}</dd></div>
            <div><dt>屋顶形式</dt><dd>{activeItem.roof_form || '待补'}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  )
}
