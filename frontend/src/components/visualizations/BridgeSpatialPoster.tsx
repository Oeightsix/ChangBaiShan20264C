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

interface BridgeSpatialPosterProps {
  items: BridgeDetailItem[]
  activeProvince?: string | null
  provinces?: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null
}

interface PosterPoint {
  id: string
  name: string
  province: string
  provinceKey: string | null
  family: BridgeStructureFamily
  span: number
  year: number
  lon: number
  lat: number
}

const WIDTH = 760
const HEIGHT = 560
const EXTENT: [[number, number], [number, number]] = [
  [40, 76],
  [WIDTH - 40, HEIGHT - 42],
]

export default function BridgeSpatialPoster({
  items,
  activeProvince = null,
  provinces = null,
}: BridgeSpatialPosterProps) {
  const points = useMemo(
    () =>
      items
        .filter((item) => typeof item.longitude === 'number' && typeof item.latitude === 'number')
        .map((item) => ({
          id: item.id,
          name: item.name,
          province: item.province,
          provinceKey: normalizeProvinceName(item.province),
          family: normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
          span: item.span_m ?? item.total_length_m ?? 12,
          year: parseBridgeBuiltYear(item.built_year, item.dynasty),
          lon: item.longitude as number,
          lat: item.latitude as number,
        }))
        .sort((a, b) => a.year - b.year || b.span - a.span),
    [items],
  )

  const focusProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const filteredPoints = focusProvince ? points.filter((item) => item.provinceKey === focusProvince) : points
  const displayPoints = filteredPoints.length > 0 ? filteredPoints : points

  const provinceFeatures = useMemo(() => {
    if (!provinces?.features) return []
    const activeKeys = new Set(points.map((item) => item.provinceKey).filter(Boolean))
    return provinces.features.filter((feature) => {
      const key = normalizeProvinceName(feature.properties.name)
      return feature.properties.level === 'province' && key ? activeKeys.has(key) : false
    })
  }, [points, provinces])

  const geoSource = useMemo(() => {
    if (provinceFeatures.length > 0) {
      return {
        type: 'FeatureCollection',
        features: provinceFeatures,
      } as GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
    }

    return {
      type: 'FeatureCollection',
      features: points.map((point) => ({
        type: 'Feature',
        properties: { id: point.id },
        geometry: {
          type: 'Point',
          coordinates: [point.lon, point.lat],
        },
      })),
    } as GeoJsonFeatureCollection
  }, [points, provinceFeatures])

  const projection = useMemo(
    () => d3.geoMercator().fitExtent(EXTENT, geoSource as never),
    [geoSource],
  )
  const path = useMemo(() => d3.geoPath(projection), [projection])
  const radius = d3.scaleSqrt().domain(d3.extent(points, (item) => item.span) as [number, number]).range([4, 10])

  const pointPositions = useMemo(
    () =>
      points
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
        .filter((item): item is PosterPoint & { x: number; y: number; r: number } => Boolean(item)),
    [points, projection, radius],
  )

  const links = useMemo(() => {
    const grouped = d3.group(pointPositions, (item) => item.family)
    const line = d3
      .line<PosterPoint & { x: number; y: number; r: number }>()
      .x((d) => d.x)
      .y((d) => d.y)
      .curve(d3.curveCatmullRom.alpha(0.55))

    return [...grouped.entries()].map(([family, group]) => ({
      family,
      path: line(group.sort((a, b) => a.year - b.year)) ?? '',
    }))
  }, [pointPositions])

  const labels = useMemo(
    () =>
      displayPoints
        .slice()
        .sort((a, b) => b.span - a.span || a.year - b.year)
        .slice(0, focusProvince ? 6 : 8)
        .map((point) => pointPositions.find((item) => item.id === point.id))
        .filter(Boolean),
    [displayPoints, focusProvince, pointPositions],
  )

  const familyCounts = useMemo(
    () =>
      d3
        .rollups(
          points,
          (group) => group.length,
          (item) => item.family,
        )
        .map(([family, count]) => ({ family, count }))
        .sort((a, b) => b.count - a.count),
    [points],
  )

  const oldest = points[0]
  const latest = points[points.length - 1]

  return (
    <div className="bridge-spatial-poster">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="bridge-spatial-poster__svg" aria-label="50座桥梁空间分布与年代接力图">
        <defs>
          <linearGradient id="bridge-spatial-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8F4EB" />
            <stop offset="100%" stopColor="#E8E1D6" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="28" fill="url(#bridge-spatial-bg)" />
        <rect x="18" y="18" width={WIDTH - 36} height={HEIGHT - 36} rx="22" fill="rgba(255,255,255,0.34)" stroke="rgba(62,48,34,0.08)" />

        <g transform="translate(34 34)">
          <text className="bridge-spatial-poster__kicker">Spatial Relay</text>
          <text className="bridge-spatial-poster__title" y="30">50座桥梁空间分布与年代接力</text>
          <text className="bridge-spatial-poster__meta" y="54">
            {focusProvince ? `当前焦点：${formatProvinceLabel(focusProvince)}` : '按桥型颜色区分，按年代顺序串联'}
          </text>
        </g>

        <g>
          {provinceFeatures.map((feature, index) => (
            <path
              key={`spatial-province-${feature.properties.adcode ?? index}`}
              d={path(feature as never) ?? ''}
              className="bridge-spatial-poster__province"
            />
          ))}
        </g>

        <g>
          {links.map((item) => (
            <path
              key={`spatial-link-${item.family}`}
              d={item.path}
              fill="none"
              stroke={BRIDGE_STRUCTURE_COLORS[item.family]}
              strokeWidth="2.4"
              strokeOpacity="0.28"
            />
          ))}
        </g>

        <g>
          {pointPositions.map((point) => {
            const isFocused = !focusProvince || point.provinceKey === focusProvince
            return (
              <g key={point.id} transform={`translate(${point.x}, ${point.y})`} opacity={isFocused ? 1 : 0.22}>
                <circle r={point.r + 4} fill={BRIDGE_STRUCTURE_COLORS[point.family]} opacity="0.15" />
                <circle r={point.r} fill={BRIDGE_STRUCTURE_COLORS[point.family]} stroke="rgba(255,255,255,0.94)" strokeWidth="1.4" />
                <title>{`${point.name} · ${point.province} · ${point.year}`}</title>
              </g>
            )
          })}
        </g>

        <g>
          {labels.map((point) => {
            if (!point) return null
            return (
              <g key={`spatial-label-${point.id}`} transform={`translate(${point.x + point.r + 6}, ${point.y - 4})`}>
                <text className="bridge-spatial-poster__label">{point.name}</text>
              </g>
            )
          })}
        </g>

        <g transform={`translate(${WIDTH - 178}, 102)`}>
          <rect x="0" y="0" width="136" height="150" rx="18" fill="rgba(255,250,242,0.9)" stroke="rgba(62,48,34,0.08)" />
          <text x="16" y="24" className="bridge-spatial-poster__panel-kicker">Structure Legend</text>
          {familyCounts.slice(0, 4).map((item, index) => (
            <g key={item.family} transform={`translate(16, ${46 + index * 24})`}>
              <circle cx="8" cy="0" r="7" fill={BRIDGE_STRUCTURE_COLORS[item.family]} />
              <text x="24" y="4" className="bridge-spatial-poster__legend-name">
                {formatBridgeFamilyLabel(item.family)}
              </text>
              <text x="102" y="4" className="bridge-spatial-poster__legend-value">{item.count}</text>
            </g>
          ))}
        </g>

        <g transform={`translate(${WIDTH - 178}, 276)`}>
          <rect x="0" y="0" width="136" height="122" rx="18" fill="rgba(255,250,242,0.9)" stroke="rgba(62,48,34,0.08)" />
          <text x="16" y="24" className="bridge-spatial-poster__panel-kicker">Chronology</text>
          <text x="16" y="52" className="bridge-spatial-poster__chron-label">最早样本</text>
          <text x="16" y="72" className="bridge-spatial-poster__chron-value">{oldest ? `${oldest.year} · ${oldest.name}` : '—'}</text>
          <text x="16" y="96" className="bridge-spatial-poster__chron-label">最新样本</text>
          <text x="16" y="116" className="bridge-spatial-poster__chron-value">{latest ? `${latest.year} · ${latest.name}` : '—'}</text>
        </g>
      </svg>
    </div>
  )
}
