import React, { useMemo, useState } from 'react'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceHierarchyBubbleMatrixProps {
  items: PalaceAxisItem[]
}

const ROOF_META: Record<string, { label: string; color: string; shape: 'circle' | 'diamond' | 'square' | 'triangle' }> = {
  '重檐庑殿顶': { label: '重檐庑殿顶', color: '#B03A2E', shape: 'diamond' },
  '重檐歇山顶': { label: '重檐歇山顶', color: '#B08D4C', shape: 'circle' },
  '单檐歇山顶': { label: '单檐歇山顶', color: '#6B8E6B', shape: 'square' },
  '单檐四角攒尖顶': { label: '单檐四角攒尖顶', color: '#2E5266', shape: 'triangle' },
}

function roofMeta(roofForm: string) {
  return ROOF_META[roofForm] ?? { label: roofForm || '屋顶待补', color: '#8B7355', shape: 'circle' as const }
}

function formatNumber(value: number | undefined, suffix = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${suffix}`
}

function scale(value: number, min: number, max: number, outMin: number, outMax: number) {
  if (max <= min) return (outMin + outMax) / 2
  return outMin + ((value - min) / (max - min)) * (outMax - outMin)
}

export default function PalaceHierarchyBubbleMatrix({ items }: PalaceHierarchyBubbleMatrixProps) {
  const prepared = useMemo(() => {
    return items
      .filter((item) => Number.isFinite(item.building_area_sqm) && Number.isFinite(item.height_m))
      .map((item) => ({
        ...item,
        area: item.building_area_sqm as number,
        height: item.height_m as number,
        roof: roofMeta(item.roof_form),
      }))
  }, [items])
  const [activeId, setActiveId] = useState(prepared.find((item) => item.id === 'taihedian')?.id ?? prepared[0]?.id ?? '')

  if (prepared.length === 0) {
    return <div className="viz-empty-state">宫殿体量数据为空。</div>
  }

  const width = 860
  const height = 520
  const margin = { top: 36, right: 44, bottom: 76, left: 86 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom
  const minArea = Math.min(...prepared.map((item) => item.area))
  const maxArea = Math.max(...prepared.map((item) => item.area))
  const minHeight = Math.min(...prepared.map((item) => item.height))
  const maxHeight = Math.max(...prepared.map((item) => item.height))
  const maxRank = Math.max(...prepared.map((item) => item.ritual_rank ?? 1), 1)
  const activeItem = prepared.find((item) => item.id === activeId) ?? prepared[0]
  const roofGroups = Array.from(new Map(prepared.map((item) => [item.roof.label, item.roof])).values())
  const roofCounts = roofGroups.map((roof) => ({
    ...roof,
    count: prepared.filter((item) => item.roof.label === roof.label).length,
  }))
  const rankLevels = Array.from(new Set(prepared.map((item) => item.ritual_rank).filter(Boolean) as number[]))
    .sort((a, b) => b - a)
    .map((rank) => ({
      rank,
      count: prepared.filter((item) => item.ritual_rank === rank).length,
      totalArea: prepared
        .filter((item) => item.ritual_rank === rank)
        .reduce((sum, item) => sum + item.area, 0),
    }))
  const maxRankArea = Math.max(...rankLevels.map((item) => item.totalArea), 1)
  const largestAreaItem = prepared.slice().sort((a, b) => b.area - a.area)[0]
  const tallestItem = prepared.slice().sort((a, b) => b.height - a.height)[0]

  return (
    <div className="palace-hierarchy">
      <div className="palace-hierarchy__stage">
        <svg className="viz-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="紫禁城建筑等级与体量气泡矩阵">
          <defs>
            <filter id="palace-bubble-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="rgba(61,39,24,0.22)" />
            </filter>
          </defs>
          <rect width={width} height={height} fill="rgba(255,255,255,0.56)" />
          <g transform={`translate(${margin.left},${margin.top})`}>
            {Array.from({ length: 5 }).map((_, index) => {
              const x = (innerW / 4) * index
              const y = (innerH / 4) * index
              return (
                <g key={index}>
                  <line x1={x} y1={0} x2={x} y2={innerH} stroke="rgba(61,51,41,0.08)" />
                  <line x1={0} y1={y} x2={innerW} y2={y} stroke="rgba(61,51,41,0.08)" />
                </g>
              )
            })}
            <line x1={0} y1={innerH} x2={innerW} y2={innerH} stroke="rgba(61,51,41,0.28)" />
            <line x1={0} y1={0} x2={0} y2={innerH} stroke="rgba(61,51,41,0.28)" />

            {prepared.map((item) => {
              const x = scale(item.area, minArea, maxArea, 24, innerW - 24)
              const y = scale(item.height, minHeight, maxHeight, innerH - 24, 24)
              const radius = 10 + ((item.ritual_rank ?? 1) / maxRank) * 16
              const active = item.id === activeItem.id
              const commonProps = {
                fill: item.roof.color,
                fillOpacity: active ? 0.88 : 0.62,
                stroke: active ? '#2D1F15' : 'rgba(61,51,41,0.42)',
                strokeWidth: active ? 2.4 : 1.1,
                filter: active ? 'url(#palace-bubble-shadow)' : undefined,
              }

              return (
                <g
                  key={item.id}
                  transform={`translate(${x},${y})`}
                  className="palace-hierarchy__point"
                  onMouseEnter={() => setActiveId(item.id)}
                  onFocus={() => setActiveId(item.id)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${item.name_zh} ${item.roof_form}`}
                >
                  {item.roof.shape === 'diamond' ? (
                    <rect x={-radius * 0.72} y={-radius * 0.72} width={radius * 1.44} height={radius * 1.44} transform="rotate(45)" {...commonProps} />
                  ) : item.roof.shape === 'square' ? (
                    <rect x={-radius} y={-radius} width={radius * 2} height={radius * 2} rx={3} {...commonProps} />
                  ) : item.roof.shape === 'triangle' ? (
                    <path d={`M 0 ${-radius * 1.18} L ${radius * 1.15} ${radius} L ${-radius * 1.15} ${radius} Z`} {...commonProps} />
                  ) : (
                    <circle r={radius} {...commonProps} />
                  )}
                  <text y={radius + 17} textAnchor="middle" className="palace-hierarchy__name">
                    {item.name_zh}
                  </text>
                </g>
              )
            })}

            <text x={innerW / 2} y={innerH + 48} textAnchor="middle" className="viz-axis-title">
              占地面积 m²
            </text>
            <text transform={`translate(${-54},${innerH / 2}) rotate(-90)`} textAnchor="middle" className="viz-axis-title">
              高度 m
            </text>
            <text x={0} y={innerH + 24} className="viz-axis-label">{formatNumber(minArea)}</text>
            <text x={innerW} y={innerH + 24} textAnchor="end" className="viz-axis-label">{formatNumber(maxArea)}</text>
            <text x={-12} y={innerH} textAnchor="end" className="viz-axis-label">{formatNumber(minHeight)}</text>
            <text x={-12} y={8} textAnchor="end" className="viz-axis-label">{formatNumber(maxHeight)}</text>
          </g>
        </svg>
      </div>

      <aside className="palace-hierarchy__panel">
        <span>Architectural Hierarchy</span>
        <h4>{activeItem.name_zh}</h4>
        <p>{activeItem.note}</p>
        <dl>
          <div><dt>屋顶形式</dt><dd>{activeItem.roof_form}</dd></div>
          <div><dt>占地面积</dt><dd>{formatNumber(activeItem.area, ' m²')}</dd></div>
          <div><dt>高度</dt><dd>{formatNumber(activeItem.height, ' m')}</dd></div>
          <div><dt>礼制等级</dt><dd>{activeItem.ritual_rank ?? '待补'}</dd></div>
        </dl>
        <div className="palace-hierarchy__legend">
          {roofGroups.map((roof) => (
            <span key={roof.label}>
              <i style={{ '--roof-color': roof.color } as React.CSSProperties} />
              {roof.label}
            </span>
          ))}
        </div>
        <div className="palace-hierarchy__roof-counts">
          {roofCounts.map((roof) => (
            <article key={`${roof.label}-count`}>
              <i style={{ '--roof-color': roof.color } as React.CSSProperties} />
              <span>{roof.label}</span>
              <strong>{roof.count}</strong>
            </article>
          ))}
        </div>
      </aside>

      <div className="palace-hierarchy__insights">
        <article>
          <span>Dominant Volume</span>
          <strong>{largestAreaItem.name_zh}</strong>
          <p>{formatNumber(largestAreaItem.area, ' m²')} · {largestAreaItem.roof_form}</p>
        </article>
        <article>
          <span>Vertical Peak</span>
          <strong>{tallestItem.name_zh}</strong>
          <p>{formatNumber(tallestItem.height, ' m')} · 礼制等级 {tallestItem.ritual_rank ?? '待补'}</p>
        </article>
        <article className="palace-hierarchy__rank-ladder">
          <span>Rank Ladder</span>
          {rankLevels.map((item) => (
            <div key={item.rank}>
              <em>{item.rank} 级</em>
              <i style={{ '--rank-width': `${(item.totalArea / maxRankArea) * 100}%` } as React.CSSProperties} />
              <b>{item.count} 座</b>
            </div>
          ))}
        </article>
      </div>
    </div>
  )
}
