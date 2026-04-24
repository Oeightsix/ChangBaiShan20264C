import React, { useMemo } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem, BridgeTypeItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'

interface BridgeSpanProfileAxisProps {
  items: BridgeDetailItem[]
  bridgeTypes: BridgeTypeItem[]
}

const DYNASTY_ORDER = ['隋', '北宋', '南宋', '宋', '金', '元', '明', '清', '清末']
const TYPE_COLORS: Record<BridgeStructureFamily, string> = {
  梁: BRIDGE_STRUCTURE_COLORS.梁,
  拱: BRIDGE_STRUCTURE_COLORS.拱,
  索: BRIDGE_STRUCTURE_COLORS.索,
  浮: BRIDGE_STRUCTURE_COLORS.浮,
}

function normalizeType(type: string) {
  return normalizeBridgeStructure(type)
}

function profilePath(type: BridgeStructureFamily, width: number, height: number) {
  const half = width / 2
  if (type === '拱') {
    return `M ${-half} 0 Q 0 ${-height} ${half} 0`
  }
  if (type === '索') {
    return `M ${-half} ${-height * 0.8} Q 0 ${height * 0.25} ${half} ${-height * 0.8}`
  }
  if (type === '浮') {
    return `M ${-half} -2 L ${-half * 0.2} -2 M ${-half * 0.1} -2 L ${half * 0.3} -2 M ${half * 0.4} -2 L ${half} -2`
  }
  return `M ${-half} 0 L ${half} 0`
}

export default function BridgeSpanProfileAxis({ items, bridgeTypes }: BridgeSpanProfileAxisProps) {
  const validItems = useMemo(() => items.filter((item) => (item.span_m ?? 0) > 0), [items])
  const width = 760
  const height = 420
  const margin = { top: 22, right: 18, bottom: 72, left: 56 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const dynasties = useMemo(() => {
    const unique = Array.from(new Set(validItems.map((item) => item.dynasty)))
    return unique.sort((a, b) => {
      const ia = DYNASTY_ORDER.indexOf(a)
      const ib = DYNASTY_ORDER.indexOf(b)
      if (ia === -1 && ib === -1) return a.localeCompare(b, 'zh-CN')
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
  }, [validItems])

  const x = d3.scalePoint<string>().domain(dynasties).range([0, innerWidth]).padding(0.65)
  const maxSpan = d3.max(validItems, (item) => item.span_m ?? 0) ?? 100
  const y = d3.scaleLinear().domain([0, maxSpan]).nice().range([innerHeight, 0])
  const spanToWidth = d3.scaleLinear().domain([0, maxSpan]).range([18, 96])
  const archToHeight = d3.scaleSqrt().domain([1, d3.max(validItems, (item) => item.arch_count ?? 1) ?? 1]).range([8, 26])

  return (
    <div className="bridge-span-axis">
      <svg className="viz-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="桥梁跨径坐标剖面对比图">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {y.ticks(6).map((tick) => (
            <g key={tick} transform={`translate(0,${y(tick)})`}>
              <line x1={0} x2={innerWidth} stroke="rgba(26,22,18,0.12)" strokeDasharray="3 6" />
              <text x={-9} y={4} textAnchor="end" className="viz-axis-text">
                {tick}
              </text>
            </g>
          ))}

          {dynasties.map((dynasty) => (
            <g key={dynasty} transform={`translate(${x(dynasty) ?? 0},0)`}>
              <line y1={0} y2={innerHeight} stroke="rgba(26,22,18,0.08)" />
              <text y={innerHeight + 18} textAnchor="middle" className="viz-axis-text">
                {dynasty}
              </text>
            </g>
          ))}

          {validItems.map((item) => {
            const px = x(item.dynasty) ?? 0
            const span = item.span_m ?? 0
            const py = y(span)
            const type = normalizeType(item.structure_type)
            const profileWidth = spanToWidth(span)
            const profileHeight = archToHeight(Math.max(1, item.arch_count ?? 1))
            const color = TYPE_COLORS[type] ?? '#8B7355'

            return (
              <g key={`${item.name}-${item.dynasty}`} transform={`translate(${px},${py})`}>
                <path
                  d={profilePath(type, profileWidth, profileHeight)}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                >
                  <title>
                    {`${item.name}｜${item.dynasty}｜跨径 ${span}m｜${type}桥`}
                  </title>
                </path>
                <circle cx={0} cy={0} r={2.8} fill={color} />
              </g>
            )
          })}

          <text x={innerWidth / 2} y={innerHeight + 52} textAnchor="middle" className="viz-axis-title">
            朝代
          </text>
          <text transform={`translate(${-40},${innerHeight / 2}) rotate(-90)`} textAnchor="middle" className="viz-axis-title">
            跨径（米）
          </text>
        </g>
      </svg>

      <div className="bridge-span-axis__legend">
        {bridgeTypes.map((item) => {
          const key = normalizeType(item.type)
          return (
            <span key={item.type}>
              <i style={{ '--legend-color': TYPE_COLORS[key] ?? '#8B7355' } as React.CSSProperties} />
              <strong>{item.type}</strong>
              <em>{item.structure_principle}</em>
            </span>
          )
        })}
      </div>
    </div>
  )
}
