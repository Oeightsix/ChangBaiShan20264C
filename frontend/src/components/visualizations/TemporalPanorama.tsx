import React, { useMemo, useRef, useState } from 'react'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../types/data'

interface TemporalPanoramaProps {
  data: GeoJsonFeatureCollection<BuildingPointProperties>
  width?: number
  height?: number
}

interface LanePoint {
  id: string
  name: string
  dynasty: string
  province: string
  lane: string
  year: number
  cx: number
  cy: number
  color: string
  radius: number
}

interface DynastyMarker {
  label: string
  year: number
  x: number
}

interface TooltipState {
  visible: boolean
  x: number
  y: number
  lane: string
  name: string
  dynasty: string
  province: string
  year: number
  color: string
}

const LANES = ['民居', '官府', '皇宫', '桥梁'] as const

const LANE_COLORS: Record<string, string> = {
  民居: 'var(--viz-5)',
  官府: 'var(--viz-3)',
  皇宫: 'var(--viz-1)',
  桥梁: 'var(--viz-4)',
}

const DYNASTY_YEAR_HINTS: Record<string, number> = {
  夏: -2070,
  商: -1600,
  周: -1046,
  春秋: -770,
  战国: -475,
  秦: -221,
  西汉: -202,
  东汉: 25,
  汉: -202,
  魏: 220,
  晋: 265,
  南北朝: 420,
  隋: 581,
  唐: 618,
  五代: 907,
  北宋: 960,
  南宋: 1127,
  辽: 916,
  金: 1115,
  元: 1271,
  明: 1368,
  清: 1644,
}

function normalizeYear(item: BuildingPointProperties) {
  if (typeof item.year_start === 'number' && Number.isFinite(item.year_start)) {
    return item.year_start
  }
  if (typeof item.year_end === 'number' && Number.isFinite(item.year_end)) {
    return item.year_end
  }
  return null
}

function dynastyHintYear(dynasty: string) {
  for (const key of Object.keys(DYNASTY_YEAR_HINTS)) {
    if (dynasty.includes(key)) {
      return DYNASTY_YEAR_HINTS[key]
    }
  }
  return null
}

function hashSeed(value: string) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }
  return hash
}

function buildLabelYear(year: number) {
  if (year < 0) return `前 ${Math.abs(year)}`
  return `${year}`
}

export default function TemporalPanorama({ data, width = 4400, height = 460 }: TemporalPanoramaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    lane: '',
    name: '',
    dynasty: '',
    province: '',
    year: 0,
    color: 'var(--viz-6)',
  })

  const margin = useMemo(() => ({ top: 72, right: 64, bottom: 34, left: 128 }), [])
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const laneGap = innerHeight / LANES.length

  const { points, dynasties } = useMemo(() => {
    const baseItems = data.features
      .map((feature, index) => {
        const item = feature.properties
        if (!LANES.includes(item.bld_type as (typeof LANES)[number])) return null

        const normalized = normalizeYear(item)
        const hintedYear = normalized ?? dynastyHintYear(item.dynasty)
        if (typeof hintedYear !== 'number' || !Number.isFinite(hintedYear)) return null

        return {
          raw: item,
          lane: item.bld_type,
          year: hintedYear,
          index,
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))

    const years = baseItems.map((item) => item.year)
    const minYear = Math.min(-500, ...years)
    const maxYear = Math.max(1911, ...years)
    const yearRange = Math.max(1, maxYear - minYear)

    const scaleX = (year: number) => ((year - minYear) / yearRange) * innerWidth

    const laneCenters = LANES.reduce<Record<string, number>>((acc, lane, laneIndex) => {
      acc[lane] = laneGap * laneIndex + laneGap / 2
      return acc
    }, {})

    const lanePoints: LanePoint[] = baseItems.map((item) => {
      const seed = hashSeed(`${item.raw.name}-${item.raw.dynasty}-${item.index}`)
      const jitterFactor = ((seed % 1000) / 1000 - 0.5) * 2
      const jitterY = jitterFactor * laneGap * 0.3
      const radius = seed % 2 === 0 ? 1.5 : 1.9

      return {
        id: `${item.raw.name}-${item.index}`,
        name: item.raw.name,
        dynasty: item.raw.dynasty || '未标注',
        province: item.raw.province || '未知地区',
        lane: item.lane,
        year: item.year,
        cx: scaleX(item.year),
        cy: laneCenters[item.lane] + jitterY,
        color: LANE_COLORS[item.lane] ?? 'var(--viz-6)',
        radius,
      }
    })

    const dynastyYearMap = new Map<string, number>()
    baseItems.forEach((item) => {
      const key = item.raw.dynasty?.trim() || '未标注'
      const existing = dynastyYearMap.get(key)
      if (typeof existing === 'number') {
        dynastyYearMap.set(key, Math.min(existing, item.year))
      } else {
        dynastyYearMap.set(key, item.year)
      }
    })

    const sortedDynasties = Array.from(dynastyYearMap.entries())
      .map(([label, year]) => ({ label, year, x: scaleX(year) }))
      .sort((a, b) => a.year - b.year)

    const visibleDynasties: DynastyMarker[] = []
    sortedDynasties.forEach((marker) => {
      const prev = visibleDynasties[visibleDynasties.length - 1]
      if (!prev || marker.x - prev.x >= 64) {
        visibleDynasties.push(marker)
      }
    })

    return { points: lanePoints, dynasties: visibleDynasties }
  }, [data.features, innerWidth, laneGap])

  const handlePointerMove = (event: React.MouseEvent<SVGCircleElement>, point: LanePoint) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = event.clientX - rect.left + 14
    const y = event.clientY - rect.top - 8

    setTooltip({
      visible: true,
      x,
      y,
      lane: point.lane,
      name: point.name,
      dynasty: point.dynasty,
      province: point.province,
      year: point.year,
      color: point.color,
    })
  }

  return (
    <div
      ref={containerRef}
      className="temporal-panorama-container"
      style={{
        position: 'relative',
        width: '100%',
        overflowX: 'auto',
        overflowY: 'hidden',
        border: '1px solid var(--viz-6)',
      }}
    >
      <style>
        {`
          .temporal-panorama-container::-webkit-scrollbar {
            height: 8px;
          }

          .temporal-panorama-container::-webkit-scrollbar-thumb {
            background: var(--viz-6);
            border-radius: 999px;
          }
        `}
      </style>

      <svg width={width} height={height} style={{ display: 'block' }}>
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {LANES.map((lane, laneIndex) => {
            const yCenter = laneGap * laneIndex + laneGap / 2
            return (
              <g key={lane}>
                <line
                  x1={0}
                  x2={innerWidth}
                  y1={yCenter}
                  y2={yCenter}
                  stroke="var(--viz-6)"
                  strokeOpacity={0.14}
                  strokeWidth={1}
                />
                <text
                  x={-16}
                  y={yCenter + 4}
                  textAnchor="end"
                  fill={LANE_COLORS[lane]}
                  fontSize={13}
                  letterSpacing="0.08em"
                >
                  {lane}
                </text>
              </g>
            )
          })}

          {dynasties.map((marker) => (
            <g key={`${marker.label}-${marker.year}`} transform={`translate(${marker.x}, 0)`}>
              <line
                x1={0}
                x2={0}
                y1={-8}
                y2={innerHeight + 8}
                stroke="var(--viz-6)"
                strokeOpacity={0.26}
                strokeDasharray="4 6"
                strokeWidth={1}
              />
              <text
                x={0}
                y={-20}
                textAnchor="middle"
                fill="var(--viz-6)"
                fontSize={11}
                letterSpacing="0.06em"
              >
                {marker.label}
              </text>
            </g>
          ))}

          {points.map((point) => (
            <circle
              key={point.id}
              cx={point.cx}
              cy={point.cy}
              r={point.radius}
              fill={point.color}
              fillOpacity={0.92}
              onMouseEnter={(event) => handlePointerMove(event, point)}
              onMouseMove={(event) => handlePointerMove(event, point)}
              onMouseLeave={() => setTooltip((prev) => ({ ...prev, visible: false }))}
            />
          ))}
        </g>
      </svg>

      {tooltip.visible ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(0, -100%)',
            pointerEvents: 'none',
            zIndex: 10,
            minWidth: 176,
            maxWidth: 260,
            background: 'rgba(212,168,75,0.1)',
            border: '1px solid var(--viz-6)',
            borderTop: `2px solid ${tooltip.color}`,
            padding: '10px 12px',
          }}
        >
          <div
            style={{
              fontSize: 10,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--viz-6)',
              marginBottom: 5,
            }}
          >
            Museum Label · {tooltip.lane}
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--viz-6)', marginBottom: 5 }}>
            {tooltip.name}
          </div>
          <div style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--viz-6)', opacity: 0.9 }}>
            {tooltip.dynasty} · {buildLabelYear(tooltip.year)}
          </div>
          <div style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--viz-6)', opacity: 0.9 }}>
            {tooltip.province}
          </div>
        </div>
      ) : null}
    </div>
  )
}
