import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { ScientistItem } from '../../types/data'
import { formatProvinceLabel } from '../../utils/provinceUtils'

interface ScientistTimelineBandsProps {
  scientists: ScientistItem[]
}

interface TimelineRow {
  id: number
  name: string
  role: string
  province: string
  start: number
  end: number
  focusLabel: string
  color: string
  estimated: boolean
}

const DYNASTY_HINTS: Array<{ label: string; start: number; end: number }> = [
  { label: '先秦', start: -770, end: -221 },
  { label: '汉', start: -202, end: 220 },
  { label: '北朝', start: 386, end: 581 },
  { label: '隋', start: 581, end: 618 },
  { label: '唐', start: 618, end: 907 },
  { label: '五代', start: 907, end: 960 },
  { label: '宋金', start: 960, end: 1279 },
  { label: '元', start: 1271, end: 1368 },
  { label: '明', start: 1368, end: 1644 },
  { label: '清', start: 1644, end: 1912 },
]

const FOCUS_COLORS: Record<string, string> = {
  民居: 'var(--viz-5)',
  官府: 'var(--viz-4)',
  皇宫: 'var(--viz-1)',
  桥梁: 'var(--viz-3)',
  综合: 'var(--ink-700)',
}

function inferRange(item: ScientistItem) {
  const period = DYNASTY_HINTS.find((entry) => item.dynasty.includes(entry.label))
  const start = item.startYear ?? period?.start ?? 0
  const rawEnd = item.endYear ?? (item.startYear !== null ? item.startYear + 18 : period?.end ?? start + 18)
  const end = rawEnd <= start ? start + 10 : rawEnd
  return { start, end, estimated: item.endYear === null }
}

function formatYear(value: number) {
  if (value < 0) return `前${Math.abs(value)}`
  return `${value}`
}

export default function ScientistTimelineBands({ scientists }: ScientistTimelineBandsProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null)

  const rows = useMemo(() => {
    return scientists
      .map((item) => {
        const range = inferRange(item)
        const focusLabel = item.focusTypes[0] ?? '综合'
        return {
          id: item.id,
          name: item.name.replace(/（.*?）/g, ''),
          role: item.roleTags[0] ?? item.role,
          province: formatProvinceLabel(item.originProvince || item.origin || '未详'),
          start: range.start,
          end: range.end,
          focusLabel,
          color: FOCUS_COLORS[focusLabel] ?? FOCUS_COLORS.综合,
          estimated: range.estimated,
        }
      })
      .sort((a, b) => a.start - b.start || a.end - b.end)
  }, [scientists])

  const width = 980
  const rowHeight = 24
  const topPadding = 66
  const height = topPadding + rows.length * rowHeight + 54
  const margin = { top: topPadding, right: 132, bottom: 34, left: 156 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const startYear = Math.min(...rows.map((item) => item.start), -770)
  const endYear = Math.max(...rows.map((item) => item.end), 1912)
  const x = d3.scaleLinear().domain([startYear - 40, endYear + 20]).range([0, innerWidth])
  const y = d3.scaleBand<number>().domain(rows.map((item) => item.id)).range([0, innerHeight]).padding(0.34)
  const activeRow = rows.find((item) => item.id === hoveredId) ?? null

  return (
    <div className="scientist-timeline">
      <div className="scientist-timeline__head">
        <div>
          <p className="t-over">Timeline Bands</p>
          <strong>{activeRow ? `${activeRow.name} · ${activeRow.role}` : '人物时间带图：从工匠个体到营造谱系'}</strong>
        </div>
        <div className="scientist-timeline__legend">
          {Object.entries(FOCUS_COLORS).map(([label, color]) => (
            <span key={label}>
              <i style={{ background: color }} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="scientist-timeline__svg" aria-label="营造人物时间带图">
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {DYNASTY_HINTS.map((band, index) => (
            <g key={band.label}>
              <rect
                x={x(band.start)}
                y={-38}
                width={Math.max(0, x(band.end) - x(band.start))}
                height={innerHeight + 38}
                fill={index % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(236, 227, 201, 0.26)'}
              />
              <text x={(x(band.start) + x(band.end)) / 2} y={-14} textAnchor="middle" className="scientist-timeline__dynasty">
                {band.label}
              </text>
            </g>
          ))}

          {x.ticks(7).map((tick) => (
            <g key={tick} transform={`translate(${x(tick)}, 0)`}>
              <line y1={-6} y2={innerHeight} className="scientist-timeline__grid" />
              <text y={innerHeight + 20} textAnchor="middle" className="scientist-timeline__axis">
                {formatYear(Math.round(tick))}
              </text>
            </g>
          ))}

          {rows.map((row) => {
            const bandY = y(row.id) ?? 0
            const isActive = hoveredId === row.id
            const barY = bandY + y.bandwidth() * 0.18
            const barHeight = y.bandwidth() * 0.64

            return (
              <g
                key={row.id}
                onMouseEnter={() => setHoveredId(row.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <line
                  x1={0}
                  x2={innerWidth}
                  y1={bandY + y.bandwidth() / 2}
                  y2={bandY + y.bandwidth() / 2}
                  className="scientist-timeline__row-line"
                />
                <text x={-14} y={bandY + y.bandwidth() / 2 + 4} textAnchor="end" className="scientist-timeline__name">
                  {row.name}
                </text>

                <rect
                  x={x(row.start)}
                  y={barY}
                  width={Math.max(10, x(row.end) - x(row.start))}
                  height={barHeight}
                  rx={barHeight / 2}
                  fill={row.color}
                  fillOpacity={isActive ? 0.86 : 0.66}
                  stroke={row.color}
                  strokeWidth={isActive ? 1.6 : 1}
                  strokeDasharray={row.estimated ? '5 4' : undefined}
                >
                  <title>{`${row.name} · ${formatYear(row.start)}—${formatYear(row.end)} · ${row.role}`}</title>
                </rect>

                <text x={x(row.end) + 8} y={bandY + y.bandwidth() / 2 + 4} className="scientist-timeline__meta">
                  {row.province}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      <p className="scientist-timeline__note">
        虚线时间带表示仅有活动起点或朝代信息，终点为按朝代区间推定的可视化长度；右侧标注人物来源地，用来替代低信息密度的朝代柱状图。
      </p>
    </div>
  )
}
