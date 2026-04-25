import React, { useMemo } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem, ChinaProvinceFeatureProperties, GeoJsonFeatureCollection } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  formatBridgeFamilyLabel,
  normalizeBridgeStructure,
  parseBridgeBuiltYear,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

interface BridgeProvincePosterProps {
  items: BridgeDetailItem[]
  provinces?: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null
  activeProvince?: string | null
  activeStructure?: BridgeStructureFamily | null
  onSelectProvince?: (province: string | null) => void
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>

interface PosterPoint {
  id: string
  provinceKey: string | null
  family: BridgeStructureFamily
  span: number
  lon: number
  lat: number
}

const WIDTH = 660
const HEIGHT = 500
const MAP_EXTENT: [[number, number], [number, number]] = [
  [34, 54],
  [WIDTH - 34, HEIGHT - 30],
]
const HEMISPHERE_AREA = 2 * Math.PI

function reverseRing(ring: GeoJSON.Position[]) {
  return [...ring].reverse()
}

function normalizeProvinceFeature(feature: ProvinceFeature): ProvinceFeature {
  if (!feature.geometry || d3.geoArea(feature as never) <= HEMISPHERE_AREA) {
    return feature
  }

  if (feature.geometry.type === 'Polygon') {
    return {
      ...feature,
      geometry: {
        ...feature.geometry,
        coordinates: feature.geometry.coordinates.map((ring) => reverseRing(ring)),
      },
    }
  }

  if (feature.geometry.type === 'MultiPolygon') {
    return {
      ...feature,
      geometry: {
        ...feature.geometry,
        coordinates: feature.geometry.coordinates.map((polygon) =>
          polygon.map((ring) => reverseRing(ring)),
        ),
      },
    }
  }

  return feature
}

function formatYearRange(values: number[]) {
  if (values.length === 0) return '未标注'
  const [min, max] = d3.extent(values) as [number, number]
  return min === max ? `${min}` : `${min} - ${max}`
}

export default function BridgeProvincePoster({
  items,
  provinces = null,
  activeProvince = null,
  activeStructure = null,
  onSelectProvince,
}: BridgeProvincePosterProps) {
  const filteredItems = useMemo(() => {
    if (!activeStructure) return items
    return items.filter(
      (item) => normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name) === activeStructure,
    )
  }, [activeStructure, items])

  const provinceMap = useMemo(() => {
    const counts = new Map<string, number>()
    filteredItems.forEach((item) => {
      const key = normalizeProvinceName(item.province)
      if (!key) return
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    return counts
  }, [filteredItems])

  const ranked = useMemo(
    () =>
      [...provinceMap.entries()]
        .map(([province, count]) => ({ province, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    [provinceMap],
  )

  const provinceFeatures = useMemo(() => {
    if (!provinces?.features) return []
    return provinces.features
      .filter((feature) => feature.properties.level === 'province' && feature.properties.adcode < 710000)
      .map((feature) => normalizeProvinceFeature(feature as ProvinceFeature))
  }, [provinces])

  const projection = useMemo(() => {
    if (provinceFeatures.length === 0) return null
    return d3.geoMercator().fitExtent(MAP_EXTENT, {
      type: 'FeatureCollection',
      features: provinceFeatures,
    } as never)
  }, [provinceFeatures])

  const path = useMemo(() => (projection ? d3.geoPath(projection) : null), [projection])

  const points = useMemo<PosterPoint[]>(
    () =>
      filteredItems
        .filter((item) => typeof item.longitude === 'number' && typeof item.latitude === 'number')
        .map((item) => ({
          id: item.id,
          provinceKey: normalizeProvinceName(item.province),
          family: normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
          span: item.span_m ?? item.total_length_m ?? 12,
          lon: item.longitude as number,
          lat: item.latitude as number,
        })),
    [filteredItems],
  )

  const pointPositions = useMemo(() => {
    if (!projection) return []

    const extent = d3.extent(points, (item) => item.span)
    const [minSpan, maxSpan] =
      extent[0] == null || extent[1] == null ? [8, 80] : extent[0] === extent[1] ? [extent[0] - 1, extent[1] + 1] : extent
    const radius = d3
      .scaleSqrt()
      .domain([minSpan, maxSpan])
      .range([2.8, 6.2])

    return points
      .map((point) => {
        const projected = projection([point.lon, point.lat])
        if (!projected) return null

        return {
          ...point,
          x: projected[0],
          y: projected[1],
          r: radius(point.span),
        }
      })
      .filter((item): item is PosterPoint & { x: number; y: number; r: number } => Boolean(item))
  }, [points, projection])

  const selectedProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const selectedProvinceItems = useMemo(() => {
    if (!selectedProvince) return filteredItems
    return filteredItems.filter((item) => normalizeProvinceName(item.province) === selectedProvince)
  }, [filteredItems, selectedProvince])

  const familySummary = useMemo(
    () =>
      d3
        .rollups(
          selectedProvinceItems,
          (group) => group.length,
          (item) => normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
        )
        .map(([family, count]) => ({ family, count }))
        .sort((a, b) => b.count - a.count),
    [selectedProvinceItems],
  )

  const dominantFamily = familySummary[0]?.family ?? null
  const yearRange = formatYearRange(
    selectedProvinceItems.map((item) => parseBridgeBuiltYear(item.built_year, item.dynasty)),
  )
  const maxCount = Math.max(...provinceMap.values(), 1)

  const colorScale = d3
    .scaleLinear<string>()
    .domain([0, Math.max(1, maxCount * 0.45), maxCount])
    .range(['#f5eee1', '#d8c09c', '#9e6c3d'])
    .interpolate(d3.interpolateRgb.gamma(2.2))

  const labeled = new Set(ranked.map((item) => item.province))
  if (selectedProvince) labeled.add(selectedProvince)
  const topProvinceLabel = ranked.length > 0 ? formatProvinceLabel(ranked[0].province) : '待补'

  return (
    <div className="bridge-province-poster">
      <div className="bridge-poster-meta">
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">当前联动</span>
          <strong className="bridge-poster-meta__value">
            {selectedProvince ? formatProvinceLabel(selectedProvince) : '全国'}
            {activeStructure ? ` / ${formatBridgeFamilyLabel(activeStructure)}` : ''}
          </strong>
        </div>
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">样本数量</span>
          <strong className="bridge-poster-meta__value">{selectedProvinceItems.length} 座</strong>
        </div>
        <div className="bridge-poster-meta__item">
          <span className="bridge-poster-meta__label">年代跨度</span>
          <strong className="bridge-poster-meta__value">{yearRange}</strong>
        </div>
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="bridge-province-poster__svg" aria-label="桥梁省域联动地图">
        <defs>
          <linearGradient id="bridge-province-surface" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbf7ef" />
            <stop offset="100%" stopColor="#f0e5d3" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="28" fill="url(#bridge-province-surface)" />
        <rect
          x="16"
          y="16"
          width={WIDTH - 32}
          height={HEIGHT - 32}
          rx="22"
          fill="rgba(255,255,255,0.28)"
          stroke="rgba(62,48,34,0.08)"
        />

        {path ? (
          <g>
            {provinceFeatures.map((feature) => {
              const provinceKey = normalizeProvinceName(feature.properties.name)
              const count = provinceKey ? provinceMap.get(provinceKey) ?? 0 : 0
              const isActive = provinceKey !== null && selectedProvince === provinceKey
              const isDimmed = selectedProvince !== null && provinceKey !== selectedProvince

              return (
                <path
                  key={feature.properties.adcode}
                  d={path(feature as never) ?? ''}
                  className={`bridge-province-poster__shape${count > 0 ? ' has-value' : ''}${isActive ? ' is-active' : ''}`}
                  fill={count > 0 ? colorScale(count) : '#f4efe5'}
                  opacity={isDimmed ? 0.48 : 1}
                  onClick={() => {
                    if (!provinceKey || !onSelectProvince || count === 0) return
                    onSelectProvince(isActive ? null : provinceKey)
                  }}
                >
                  <title>{`${feature.properties.name}: ${count} 座`}</title>
                </path>
              )
            })}

            {provinceFeatures.map((feature) => {
              const provinceKey = normalizeProvinceName(feature.properties.name)
              if (!provinceKey || !labeled.has(provinceKey)) return null
              const [x, y] = path.centroid(feature as never)
              if (!Number.isFinite(x) || !Number.isFinite(y)) return null

              return (
                <g key={`${feature.properties.adcode}-label`} transform={`translate(${x}, ${y})`}>
                  <text className="bridge-province-poster__label" textAnchor="middle">
                    {formatProvinceLabel(provinceKey, 'short')}
                  </text>
                </g>
              )
            })}
          </g>
        ) : null}

        <g>
          {pointPositions.map((point) => {
            const isFocused = !selectedProvince || point.provinceKey === selectedProvince
            return (
              <g
                key={point.id}
                transform={`translate(${point.x}, ${point.y})`}
                className="bridge-province-poster__point"
                opacity={isFocused ? 0.96 : 0.24}
              >
                <circle r={point.r + 2.2} fill={BRIDGE_STRUCTURE_COLORS[point.family]} opacity="0.14" />
                <circle r={point.r} fill={BRIDGE_STRUCTURE_COLORS[point.family]} stroke="rgba(255,255,255,0.92)" strokeWidth="1.2" />
              </g>
            )
          })}
        </g>

      </svg>

      <div className="bridge-province-poster__footer">
        <div className="bridge-province-poster__footer-card">
          <span className="bridge-province-poster__footer-label">当前联动</span>
          <strong className="bridge-province-poster__footer-value">
            {selectedProvince ? formatProvinceLabel(selectedProvince) : '全国'}
          </strong>
          <p className="bridge-province-poster__footer-copy">
            {activeStructure ? `已按 ${formatBridgeFamilyLabel(activeStructure)} 重新计算热度` : '点击省份后，右侧接力轴会同步收束。'}
          </p>
        </div>

        <div className="bridge-province-poster__footer-card">
          <span className="bridge-province-poster__footer-label">主导桥型</span>
          <strong className="bridge-province-poster__footer-value">
            {dominantFamily ? formatBridgeFamilyLabel(dominantFamily) : '待补'}
          </strong>
          <p className="bridge-province-poster__footer-copy">当前筛选下样本最多的桥型类别。</p>
        </div>

        <div className="bridge-province-poster__footer-card">
          <span className="bridge-province-poster__footer-label">热点省份</span>
          <strong className="bridge-province-poster__footer-value">{topProvinceLabel}</strong>
          <p className="bridge-province-poster__footer-copy">
            {ranked.slice(0, 3).map((item) => `${formatProvinceLabel(item.province, 'short')} ${item.count}`).join(' / ') || '待补'}
          </p>
        </div>
      </div>
    </div>
  )
}
