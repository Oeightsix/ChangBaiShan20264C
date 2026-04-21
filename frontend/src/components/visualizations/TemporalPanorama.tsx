import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../types/data'

interface TemporalPanoramaProps {
  data: GeoJsonFeatureCollection<BuildingPointProperties>
  width?: number
  height?: number
}

interface LaneMeta {
  key: '民居' | '官府' | '皇宫' | '桥梁'
  label: string
  color: string
  band: string
}

interface LanePoint {
  id: string
  name: string
  dynasty: string
  province: string
  lane: LaneMeta['key']
  year: number
  cx: number
  cy: number
  radius: number
  opacity: number
  color: string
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
  point: LanePoint | null
}

const LANES: LaneMeta[] = [
  { key: '民居', label: '民居', color: 'var(--viz-5)', band: 'rgba(139, 115, 85, 0.09)' },
  { key: '官府', label: '官府', color: 'var(--viz-4)', band: 'rgba(107, 142, 107, 0.09)' },
  { key: '皇宫', label: '皇宫', color: 'var(--viz-1)', band: 'rgba(193, 75, 58, 0.09)' },
  { key: '桥梁', label: '桥梁', color: 'var(--viz-3)', band: 'rgba(46, 82, 102, 0.09)' },
] as const

const DYNASTY_YEAR_HINTS: Record<string, number> = {
  战国: -475,
  秦: -221,
  西汉: -202,
  东汉: 25,
  汉: -202,
  魏: 220,
  晋: 265,
  南朝: 420,
  北齐: 550,
  南北朝: 420,
  隋: 581,
  唐: 618,
  五代: 907,
  北宋: 960,
  辽: 916,
  宋: 960,
  南宋: 1127,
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

  for (const [dynasty, year] of Object.entries(DYNASTY_YEAR_HINTS)) {
    if ((item.dynasty ?? '').includes(dynasty)) {
      return year
    }
  }

  return 1911
}

function hashUnit(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 10000) / 10000
}

function formatYear(year: number) {
  if (year < 0) return `前 ${Math.abs(year)}`
  return `${year}`
}

export default function TemporalPanorama({
  data,
  width = 5400,
  height = 540,
}: TemporalPanoramaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    point: null,
  })

  const margin = useMemo(
    () => ({
      top: 92,
      right: 150,
      bottom: 48,
      left: 170,
    }),
    [],
  )

  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const laneHeight = innerHeight / LANES.length

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return

    const handleWheel = (event: WheelEvent) => {
      const dominantDelta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY

      if (dominantDelta === 0) return

      event.preventDefault()
      node.scrollLeft += dominantDelta
    }

    node.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      node.removeEventListener('wheel', handleWheel)
    }
  }, [])

  const { points, dynasties, laneCounts } = useMemo(() => {
    const yearMin = data.features.reduce((min, feature) => {
      return Math.min(min, normalizeYear(feature.properties))
    }, 1911)

    const yearMax = data.features.reduce((max, feature) => {
      return Math.max(max, normalizeYear(feature.properties))
    }, -475)

    const domainStart = Math.min(-475, yearMin)
    const domainEnd = Math.max(1911, yearMax)
    const range = Math.max(1, domainEnd - domainStart)
    const scaleX = (year: number) => ((year - domainStart) / range) * innerWidth

    const laneCenterMap = LANES.reduce<Record<string, number>>((acc, lane, laneIndex) => {
      acc[lane.key] = laneHeight * laneIndex + laneHeight / 2
      return acc
    }, {})

    const laneCountsMap = LANES.reduce<Record<string, number>>((acc, lane) => {
      acc[lane.key] = 0
      return acc
    }, {})

    const nextPoints: LanePoint[] = data.features.map((feature, index) => {
      const item = feature.properties
      const lane = LANES.find((entry) => entry.key === item.bld_type)?.key ?? '民居'
      const year = normalizeYear(item)
      const seed = hashUnit(`${item.name}-${item.dynasty}-${index}`)
      const spread = hashUnit(`${item.name}-${item.province}-${index + 17}`)
      const laneCenter = laneCenterMap[lane]
      const verticalJitter = (spread - 0.5) * laneHeight * 0.72
      const radius = 1.6 + seed * 0.35
      const opacity = 0.76 + seed * 0.18

      laneCountsMap[lane] += 1

      return {
        id: `${item.name}-${index}`,
        name: item.name,
        dynasty: item.dynasty || '未标注',
        province: item.province || '未知地区',
        lane,
        year,
        cx: scaleX(year),
        cy: laneCenter + verticalJitter,
        radius,
        opacity,
        color: LANES.find((entry) => entry.key === lane)?.color ?? 'var(--viz-6)',
      }
    })

    const dynastyMap = new Map<string, number>()
    data.features.forEach((feature) => {
      const label = feature.properties.dynasty?.trim() || '未标注'
      const year = normalizeYear(feature.properties)
      const current = dynastyMap.get(label)
      dynastyMap.set(label, typeof current === 'number' ? Math.min(current, year) : year)
    })

    const nextDynasties = Array.from(dynastyMap.entries())
      .map(([label, year]) => ({
        label,
        year,
        x: scaleX(year),
      }))
      .sort((a, b) => a.year - b.year)

    return {
      points: nextPoints,
      dynasties: nextDynasties,
      laneCounts: laneCountsMap,
    }
  }, [data.features, innerWidth, laneHeight])

  const updateTooltip = (clientX: number, clientY: number, point: LanePoint) => {
    const node = scrollRef.current
    if (!node) return

    const rect = node.getBoundingClientRect()
    setTooltip({
      visible: true,
      x: clientX - rect.left + node.scrollLeft + 16,
      y: clientY - rect.top + 8,
      point,
    })
  }

  return (
    <div className="temporal-panorama">
      <div className="temporal-panorama__head">
        <p className="temporal-panorama__kicker">Dynastic Dot Cloud · 861 Samples</p>
        <p className="temporal-panorama__note">拖拽或滚轮横向平移，观察四类建筑在长时段中的同时显影。</p>
      </div>

      <div
        ref={scrollRef}
        className={`temporal-panorama-container${isDragging ? ' is-dragging' : ''}`}
        tabIndex={0}
        role="region"
        aria-label="四类古建筑时间泳道长卷，可横向滚动"
        onPointerDown={(event) => {
          const node = scrollRef.current
          if (!node) return
          if (event.pointerType === 'mouse' && event.button !== 0) return

          dragStateRef.current = {
            active: true,
            startX: event.clientX,
            startScrollLeft: node.scrollLeft,
          }
          setIsDragging(true)
          setTooltip((current) => ({ ...current, visible: false }))
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const node = scrollRef.current
          if (!node || !dragStateRef.current.active) return

          const delta = event.clientX - dragStateRef.current.startX
          node.scrollLeft = dragStateRef.current.startScrollLeft - delta
        }}
        onPointerUp={(event) => {
          dragStateRef.current.active = false
          setIsDragging(false)
          event.currentTarget.releasePointerCapture(event.pointerId)
        }}
        onPointerCancel={() => {
          dragStateRef.current.active = false
          setIsDragging(false)
        }}
        onPointerLeave={() => {
          if (!dragStateRef.current.active) return
          dragStateRef.current.active = false
          setIsDragging(false)
        }}
        onLostPointerCapture={() => {
          dragStateRef.current.active = false
          setIsDragging(false)
        }}
        onKeyDown={(event) => {
          const node = scrollRef.current
          if (!node) return

          if (event.key === 'ArrowRight') {
            event.preventDefault()
            node.scrollLeft += 180
          }

          if (event.key === 'ArrowLeft') {
            event.preventDefault()
            node.scrollLeft -= 180
          }

          if (event.key === 'Home') {
            event.preventDefault()
            node.scrollLeft = 0
          }

          if (event.key === 'End') {
            event.preventDefault()
            node.scrollLeft = node.scrollWidth
          }
        }}
      >
        <svg width={width} height={height} className="temporal-panorama-svg" role="img" aria-label="四类古建筑在朝代时间轴上的全量样本点云长卷">
          <g transform={`translate(${margin.left}, ${margin.top})`}>
            {LANES.map((lane, laneIndex) => {
              const y = laneIndex * laneHeight
              const labelY = y + laneHeight / 2

              return (
                <g key={lane.key}>
                  <rect
                    x={0}
                    y={y + 6}
                    width={innerWidth}
                    height={laneHeight - 12}
                    fill={lane.band}
                  />
                  <line
                    x1={0}
                    x2={innerWidth}
                    y1={y + laneHeight}
                    y2={y + laneHeight}
                    stroke="var(--rule)"
                    strokeWidth="1"
                  />
                  <text
                    x={-24}
                    y={labelY - 4}
                    textAnchor="end"
                    className="temporal-panorama-lane-label"
                    fill={lane.color}
                  >
                    {lane.label}
                  </text>
                  <text
                    x={-24}
                    y={labelY + 16}
                    textAnchor="end"
                    className="temporal-panorama-lane-count"
                  >
                    {laneCounts[lane.key]} 例
                  </text>
                </g>
              )
            })}

            {dynasties.map((marker, index) => (
              <g key={`${marker.label}-${marker.year}`}>
                <line
                  x1={marker.x}
                  x2={marker.x}
                  y1={-12}
                  y2={innerHeight + 6}
                  className="temporal-panorama-dynasty-line"
                />
                <text
                  x={marker.x}
                  y={index % 2 === 0 ? -30 : -12}
                  textAnchor="middle"
                  className="temporal-panorama-dynasty-label"
                >
                  {marker.label}
                </text>
              </g>
            ))}

            {points.map((point) => (
              <g key={point.id}>
                <circle
                  cx={point.cx}
                  cy={point.cy}
                  r={point.radius + 1.2}
                  fill={point.color}
                  opacity="0.08"
                />
                <circle
                  cx={point.cx}
                  cy={point.cy}
                  r={point.radius}
                  fill={point.color}
                  opacity={point.opacity}
                  onMouseEnter={(event) => {
                    if (dragStateRef.current.active) return
                    updateTooltip(event.clientX, event.clientY, point)
                  }}
                  onMouseMove={(event) => {
                    if (dragStateRef.current.active) return
                    updateTooltip(event.clientX, event.clientY, point)
                  }}
                  onMouseLeave={() => {
                    setTooltip((current) => ({ ...current, visible: false }))
                  }}
                />
              </g>
            ))}
          </g>
        </svg>

        {tooltip.visible && tooltip.point ? (
          <div
            className="temporal-panorama-tooltip"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              borderTopColor: tooltip.point.color,
            }}
          >
            <p className="temporal-panorama-tooltip__overline">
              Museum Label · {tooltip.point.lane}
            </p>
            <h4 className="temporal-panorama-tooltip__title">{tooltip.point.name}</h4>
            <p className="temporal-panorama-tooltip__meta">
              {tooltip.point.dynasty} · {formatYear(tooltip.point.year)}
            </p>
            <p className="temporal-panorama-tooltip__meta">{tooltip.point.province}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
