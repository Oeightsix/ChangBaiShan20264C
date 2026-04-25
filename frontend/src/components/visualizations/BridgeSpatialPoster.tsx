import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  BRIDGE_STRUCTURE_ORDER,
  formatBridgeFamilyLabel,
  normalizeBridgeStructure,
  parseBridgeBuiltYear,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

interface BridgeSpatialPosterProps {
  items: BridgeDetailItem[]
  activeProvince?: string | null
  activeStructure?: BridgeStructureFamily | null
  onSelectStructure?: (structure: BridgeStructureFamily | null) => void
}

interface RelayPoint {
  id: string
  name: string
  province: string
  provinceKey: string | null
  family: BridgeStructureFamily
  span: number
  year: number
  dynasty: string
}

interface LaidOutRelayPoint extends RelayPoint {
  x: number
  y: number
  r: number
}

const WIDTH = 920
const HEIGHT = 520
const MARGIN = { top: 34, right: 28, bottom: 52, left: 108 }

function buildYearDomain(values: number[]) {
  if (values.length === 0) return [0, 1] as [number, number]

  const [min, max] = d3.extent(values) as [number, number]
  if (min === max) return [min - 60, max + 60]

  const padding = Math.max(28, (max - min) * 0.08)
  return [min - padding, max + padding] as [number, number]
}

function formatYear(value: number) {
  return Number.isFinite(value) ? `${Math.round(value)}` : '—'
}

export default function BridgeSpatialPoster({
  items,
  activeProvince = null,
  activeStructure = null,
  onSelectStructure,
}: BridgeSpatialPosterProps) {
  const points = useMemo<RelayPoint[]>(
    () =>
      items
        .map((item) => ({
          id: item.id,
          name: item.name,
          province: item.province,
          provinceKey: normalizeProvinceName(item.province),
          family: normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
          span: item.span_m ?? item.total_length_m ?? 12,
          year: parseBridgeBuiltYear(item.built_year, item.dynasty),
          dynasty: item.dynasty,
        }))
        .sort((a, b) => a.year - b.year || b.span - a.span),
    [items],
  )

  const focusProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const provinceScopedPoints = useMemo(() => {
    if (!focusProvince) return points
    return points.filter((item) => item.provinceKey === focusProvince)
  }, [focusProvince, points])

  const displayPoints = provinceScopedPoints.length > 0 ? provinceScopedPoints : points

  const familyCounts = useMemo(
    () =>
      BRIDGE_STRUCTURE_ORDER.map((family) => ({
        family,
        count: displayPoints.filter((item) => item.family === family).length,
      })).filter((item) => item.count > 0),
    [displayPoints],
  )

  const availableFamilies = familyCounts.map((item) => item.family)
  const resolvedStructure =
    activeStructure && availableFamilies.includes(activeStructure) ? activeStructure : null

  const laneFamilies = availableFamilies.length > 0 ? availableFamilies : BRIDGE_STRUCTURE_ORDER

  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)

  useEffect(() => {
    const candidatePool = resolvedStructure
      ? displayPoints.filter((item) => item.family === resolvedStructure)
      : displayPoints
    const nextSelected =
      candidatePool.slice().sort((a, b) => b.span - a.span || a.year - b.year)[0]?.id ??
      displayPoints[0]?.id ??
      null

    setSelectedPointId((previous) => {
      if (previous && candidatePool.some((item) => item.id === previous)) return previous
      return nextSelected
    })
  }, [displayPoints, resolvedStructure])

  const x = useMemo(
    () => d3.scaleLinear().domain(buildYearDomain(displayPoints.map((item) => item.year))).range([MARGIN.left, WIDTH - MARGIN.right]),
    [displayPoints],
  )

  const yBand = useMemo(
    () =>
      d3
        .scaleBand<BridgeStructureFamily>()
        .domain(laneFamilies)
        .range([MARGIN.top, HEIGHT - MARGIN.bottom])
        .paddingInner(0.18)
        .paddingOuter(0.08),
    [laneFamilies],
  )

  const radius = useMemo(() => {
    const extent = d3.extent(displayPoints, (item) => item.span)
    const [minSpan, maxSpan] = extent[0] == null || extent[1] == null ? [8, 80] : extent
    return d3.scaleSqrt().domain([minSpan, maxSpan]).range([5.2, 12.4])
  }, [displayPoints])

  const laidOutPoints = useMemo<LaidOutRelayPoint[]>(() => {
    const spanExtentByFamily = new Map<BridgeStructureFamily, [number, number]>()

    laneFamilies.forEach((family) => {
      const familyPoints = displayPoints.filter((item) => item.family === family)
      const extent = d3.extent(familyPoints, (item) => item.span)
      if (extent[0] == null || extent[1] == null) {
        spanExtentByFamily.set(family, [8, 80])
      } else if (extent[0] === extent[1]) {
        spanExtentByFamily.set(family, [extent[0] - 1, extent[1] + 1])
      } else {
        spanExtentByFamily.set(family, [extent[0], extent[1]])
      }
    })

    return displayPoints.map((point) => {
      const laneTop = yBand(point.family) ?? MARGIN.top
      const laneHeight = yBand.bandwidth()
      const [minSpan, maxSpan] = spanExtentByFamily.get(point.family) ?? [8, 80]
      const spanScale = d3
        .scaleLinear()
        .domain([minSpan, maxSpan])
        .range([laneTop + laneHeight - 12, laneTop + 12])

      return {
        ...point,
        x: x(point.year),
        y: spanScale(point.span),
        r: radius(point.span),
      }
    })
  }, [displayPoints, laneFamilies, radius, x, yBand])

  const links = useMemo(() => {
    const line = d3
      .line<LaidOutRelayPoint>()
      .x((point) => point.x)
      .y((point) => point.y)
      .curve(d3.curveMonotoneX)

    return laneFamilies.map((family) => {
      const familyPoints = laidOutPoints
        .filter((item) => item.family === family)
        .sort((a, b) => a.year - b.year || a.span - b.span)

      return {
        family,
        path: familyPoints.length > 1 ? line(familyPoints) ?? '' : '',
      }
    })
  }, [laneFamilies, laidOutPoints])

  const selectedPoint =
    laidOutPoints.find((item) => item.id === selectedPointId) ??
    laidOutPoints.find((item) => item.family === resolvedStructure) ??
    laidOutPoints[0] ??
    null

  const labeledPoints = useMemo(() => {
    const source = resolvedStructure
      ? laidOutPoints.filter((item) => item.family === resolvedStructure)
      : laidOutPoints

    return source
      .slice()
      .sort((a, b) => b.span - a.span || a.year - b.year)
      .slice(0, focusProvince ? 4 : 6)
  }, [focusProvince, laidOutPoints, resolvedStructure])

  const xTicks = x.ticks(6)

  return (
    <div className="bridge-spatial-poster bridge-relay-axis">
      <div className="bridge-poster-meta">
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">省域筛选</span>
          <strong className="bridge-poster-meta__value">
            {focusProvince ? formatProvinceLabel(focusProvince) : '全国样本'}
          </strong>
        </div>
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">桥型联动</span>
          <strong className="bridge-poster-meta__value">
            {resolvedStructure ? formatBridgeFamilyLabel(resolvedStructure) : '全部桥型'}
          </strong>
        </div>
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">接力样本</span>
          <strong className="bridge-poster-meta__value">{displayPoints.length} 座</strong>
        </div>
      </div>

      <div className="bridge-relay-axis__chips" role="tablist" aria-label="桥型联动">
        <button
          type="button"
          className={`bridge-relay-axis__chip${resolvedStructure === null ? ' is-active' : ''}`}
          onClick={() => onSelectStructure?.(null)}
        >
          全部桥型
        </button>
        {familyCounts.map((item) => (
          <button
            key={item.family}
            type="button"
            className={`bridge-relay-axis__chip${resolvedStructure === item.family ? ' is-active' : ''}`}
            onClick={() => onSelectStructure?.(resolvedStructure === item.family ? null : item.family)}
          >
            <span
              className="bridge-relay-axis__chip-swatch"
              style={{ backgroundColor: BRIDGE_STRUCTURE_COLORS[item.family] }}
            />
            {formatBridgeFamilyLabel(item.family)}
            <strong>{item.count}</strong>
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="bridge-spatial-poster__svg" aria-label="桥型年代接力轴">
        <defs>
          <linearGradient id="bridge-relay-surface" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4eb" />
            <stop offset="100%" stopColor="#ebe2d5" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="28" fill="url(#bridge-relay-surface)" />
        <rect
          x="16"
          y="16"
          width={WIDTH - 32}
          height={HEIGHT - 32}
          rx="22"
          fill="rgba(255,255,255,0.28)"
          stroke="rgba(62,48,34,0.08)"
        />

        {laneFamilies.map((family) => {
          const laneTop = yBand(family) ?? 0
          const isActive = !resolvedStructure || resolvedStructure === family

          return (
            <g key={`lane-${family}`}>
              <rect
                x={MARGIN.left - 12}
                y={laneTop}
                width={WIDTH - MARGIN.left - MARGIN.right + 24}
                height={yBand.bandwidth()}
                rx="18"
                className={`bridge-relay-axis__lane${isActive ? ' is-active' : ''}`}
              />
              <text
                x={MARGIN.left - 24}
                y={laneTop + yBand.bandwidth() / 2 + 4}
                textAnchor="end"
                className={`bridge-relay-axis__lane-label${isActive ? ' is-active' : ''}`}
              >
                {formatBridgeFamilyLabel(family)}
              </text>
            </g>
          )
        })}

        {xTicks.map((tick) => (
          <g key={`tick-${tick}`}>
            <line
              x1={x(tick)}
              x2={x(tick)}
              y1={MARGIN.top - 6}
              y2={HEIGHT - MARGIN.bottom + 10}
              className="bridge-relay-axis__grid-line"
            />
            <text x={x(tick)} y={HEIGHT - 18} textAnchor="middle" className="bridge-relay-axis__tick">
              {formatYear(tick)}
            </text>
          </g>
        ))}

        {links.map((item) => {
          if (!item.path) return null
          const isActive = !resolvedStructure || resolvedStructure === item.family
          return (
            <path
              key={`relay-link-${item.family}`}
              d={item.path}
              fill="none"
              stroke={BRIDGE_STRUCTURE_COLORS[item.family]}
              strokeWidth={isActive ? 3.2 : 2.1}
              opacity={isActive ? 0.74 : 0.2}
              className="bridge-relay-axis__link"
            />
          )
        })}

        {laidOutPoints.map((point) => {
          const isStructureMuted = resolvedStructure !== null && point.family !== resolvedStructure
          const isSelected = selectedPoint?.id === point.id
          return (
            <g
              key={point.id}
              transform={`translate(${point.x}, ${point.y})`}
              className="bridge-relay-axis__point"
              opacity={isStructureMuted ? 0.18 : 1}
              onClick={() => setSelectedPointId(point.id)}
            >
              <circle r={point.r + 2.4} fill={BRIDGE_STRUCTURE_COLORS[point.family]} opacity={isSelected ? 0.24 : 0.12} />
              <circle
                r={point.r}
                fill={BRIDGE_STRUCTURE_COLORS[point.family]}
                stroke={isSelected ? 'rgba(43,33,22,0.86)' : 'rgba(255,255,255,0.94)'}
                strokeWidth={isSelected ? 2.1 : 1.4}
              />
              <title>{`${point.name} · ${point.province} · ${point.year}`}</title>
            </g>
          )
        })}

        {labeledPoints.map((point) => {
          const isStructureMuted = resolvedStructure !== null && point.family !== resolvedStructure
          const preferLeft = point.x > WIDTH - 190
          return (
            <g
              key={`relay-label-${point.id}`}
              transform={`translate(${preferLeft ? point.x - point.r - 8 : point.x + point.r + 8}, ${point.y - 4})`}
              opacity={isStructureMuted ? 0.26 : 1}
            >
              <text
                className="bridge-relay-axis__point-label"
                textAnchor={preferLeft ? 'end' : 'start'}
              >
                {point.name}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="bridge-relay-axis__summary">
        <div className="bridge-relay-axis__summary-card">
          <span className="bridge-relay-axis__summary-label">当前样本</span>
          <strong className="bridge-relay-axis__summary-title">{selectedPoint?.name ?? '—'}</strong>
          <p className="bridge-relay-axis__summary-copy">
            {selectedPoint
              ? `${selectedPoint.dynasty} · ${selectedPoint.province} · ${formatBridgeFamilyLabel(selectedPoint.family)}`
              : '点击节点查看该桥在接力轴中的位置。'}
          </p>
        </div>
        <div className="bridge-relay-axis__summary-card">
          <span className="bridge-relay-axis__summary-label">工程尺度</span>
          <strong className="bridge-relay-axis__summary-title">
            {selectedPoint ? `${selectedPoint.span.toFixed(selectedPoint.span >= 100 ? 0 : 1)} m` : '—'}
          </strong>
          <p className="bridge-relay-axis__summary-copy">
            {selectedPoint
              ? `建成年代约 ${selectedPoint.year}，省份筛选后仍保持绝对年份坐标。`
              : '接力轴按绝对年份排序，桥型以分层泳道呈现。'}
          </p>
        </div>
      </div>
    </div>
  )
}
