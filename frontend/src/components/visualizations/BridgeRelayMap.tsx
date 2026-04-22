import React, { useMemo } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem, BuildingPointProperties } from '../../types/data'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

type StructureType = '梁' | '拱' | '浮' | '索'

interface RelayPoint {
  id: string
  name: string
  province: string
  provinceKey: string | null
  structure: StructureType
  span: number
  year: number
  lon: number
  lat: number
}

interface RelayLink {
  id: string
  structure: StructureType
  source: RelayPoint
  target: RelayPoint
}

interface BridgeRelayMapProps {
  items: BridgeDetailItem[]
  catalog: BuildingPointProperties[]
  activeProvince?: string | null
}

const STRUCTURE_COLORS: Record<StructureType, string> = {
  梁: 'var(--viz-5)',
  拱: 'var(--viz-1)',
  浮: 'var(--viz-2)',
  索: 'var(--viz-3)',
}

const DYNASTY_YEAR: Array<[string, number]> = [
  ['东汉', 120],
  ['汉', 80],
  ['南北朝', 500],
  ['隋', 605],
  ['唐', 760],
  ['北宋', 1050],
  ['南宋', 1180],
  ['宋', 1100],
  ['金', 1200],
  ['元', 1320],
  ['明', 1560],
  ['清', 1770],
]

function normalizeName(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/[·•]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function estimateYear(dynasty: string) {
  const matched = DYNASTY_YEAR.find(([label]) => dynasty.includes(label))
  return matched ? matched[1] : 1500
}

function normalizeStructure(value: string): StructureType {
  if (value === '梁' || value === '拱' || value === '浮' || value === '索') return value
  return '梁'
}

export default function BridgeRelayMap({
  items,
  catalog,
  activeProvince = null,
}: BridgeRelayMapProps) {
  const { points, links } = useMemo(() => {
    const catalogByName = new Map<string, BuildingPointProperties>()

    catalog.forEach((item) => {
      const key = normalizeName(item.name)
      if (!catalogByName.has(key)) {
        catalogByName.set(key, item)
      }
    })

    const measuredPoints: RelayPoint[] = items
      .map((item, index) => {
        const matched = catalogByName.get(normalizeName(item.name))
        if (
          typeof matched?.longitude !== 'number' ||
          typeof matched?.latitude !== 'number'
        ) {
          return null
        }

        return {
          id: `relay-${index}`,
          name: item.name,
          province: item.province,
          provinceKey: normalizeProvinceName(item.province),
          structure: normalizeStructure(item.structure_type),
          span: item.span_m,
          year: typeof matched.year_start === 'number' ? matched.year_start : estimateYear(item.dynasty),
          lon: matched.longitude,
          lat: matched.latitude,
        }
      })
      .filter((item): item is RelayPoint => Boolean(item))
      .sort((a, b) => a.year - b.year || a.span - b.span)

    const relayLinks: RelayLink[] = []
    const grouped = d3.group(measuredPoints, (item) => item.structure)

    grouped.forEach((group, structure) => {
      group
        .sort((a, b) => a.year - b.year || a.span - b.span)
        .forEach((point, index) => {
          const next = group[index + 1]
          if (!next) return
          relayLinks.push({
            id: `${structure}-${point.id}-${next.id}`,
            structure,
            source: point,
            target: next,
          })
        })
    })

    return {
      points: measuredPoints,
      links: relayLinks,
    }
  }, [catalog, items])

  const focusProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const width = 560
  const height = 360
  const margin = { top: 16, right: 18, bottom: 34, left: 20 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const x = d3.scaleLinear().domain([73, 135]).range([0, innerWidth])
  const y = d3.scaleLinear().domain([18, 54]).range([innerHeight, 0])
  const radius = d3.scaleSqrt().domain(d3.extent(points, (item) => item.span) as [number, number]).range([4, 11])

  const highlightedPoints = focusProvince
    ? points.filter((item) => item.provinceKey === focusProvince)
    : points.slice(0, 5).sort((a, b) => b.span - a.span)

  return (
    <div className="bridge-relay-map">
      <svg viewBox={`0 0 ${width} ${height}`} className="bridge-relay-map__svg" aria-label="桥梁结构传播空间图">
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          <rect
            x={0}
            y={0}
            width={innerWidth}
            height={innerHeight}
            fill="rgba(255,255,255,0.18)"
            stroke="rgba(26, 22, 18, 0.1)"
          />

          {[80, 95, 110, 125].map((tick) => (
            <g key={`x-${tick}`} transform={`translate(${x(tick)}, 0)`}>
              <line y1={0} y2={innerHeight} className="bridge-relay-map__grid" />
              <text y={innerHeight + 18} textAnchor="middle" className="bridge-relay-map__axis">
                {tick}°E
              </text>
            </g>
          ))}

          {[20, 30, 40, 50].map((tick) => (
            <g key={`y-${tick}`} transform={`translate(0, ${y(tick)})`}>
              <line x1={0} x2={innerWidth} className="bridge-relay-map__grid" />
              <text x={innerWidth - 2} y={-6} textAnchor="end" className="bridge-relay-map__axis">
                {tick}°N
              </text>
            </g>
          ))}

          {links.map((link) => {
            const active =
              !focusProvince ||
              link.source.provinceKey === focusProvince ||
              link.target.provinceKey === focusProvince

            const controlX = (x(link.source.lon) + x(link.target.lon)) / 2
            const controlY = Math.min(y(link.source.lat), y(link.target.lat)) - 24

            return (
              <path
                key={link.id}
                d={`M ${x(link.source.lon)} ${y(link.source.lat)} Q ${controlX} ${controlY} ${x(link.target.lon)} ${y(link.target.lat)}`}
                stroke={STRUCTURE_COLORS[link.structure]}
                strokeOpacity={active ? 0.5 : 0.12}
                strokeWidth={active ? 2 : 1.2}
                fill="none"
              />
            )
          })}

          {points.map((point) => {
            const active = !focusProvince || point.provinceKey === focusProvince
            const showLabel = highlightedPoints.some((item) => item.id === point.id)

            return (
              <g key={point.id} transform={`translate(${x(point.lon)}, ${y(point.lat)})`}>
                <circle
                  r={radius(point.span)}
                  fill={STRUCTURE_COLORS[point.structure]}
                  fillOpacity={active ? 0.76 : 0.2}
                  stroke="rgba(247, 241, 225, 0.92)"
                  strokeWidth={1}
                >
                  <title>{`${point.name} · ${point.year} · ${point.span.toFixed(1)}m`}</title>
                </circle>
                {showLabel ? (
                  <text x={radius(point.span) + 6} y={4} className="bridge-relay-map__label">
                    {point.name}
                  </text>
                ) : null}
              </g>
            )
          })}
        </g>
      </svg>

      <div className="bridge-relay-map__legend">
        {Object.entries(STRUCTURE_COLORS).map(([structure, color]) => (
          <span key={structure}>
            <i style={{ background: color }} />
            {structure}桥
          </span>
        ))}
      </div>

      <p className="bridge-relay-map__note">
        {focusProvince
          ? `${formatProvinceLabel(focusProvince)}被高亮，便于观察该省桥例在全国结构传播链中的位置。`
          : '折线按结构类型串联同类桥例的时间先后，强调“从单例到体系”的空间传播路径。'}
      </p>
    </div>
  )
}
