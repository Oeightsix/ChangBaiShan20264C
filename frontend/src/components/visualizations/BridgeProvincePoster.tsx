import React, { useMemo } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem, ChinaProvinceFeatureProperties, GeoJsonFeatureCollection } from '../../types/data'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

interface BridgeProvincePosterProps {
  items: BridgeDetailItem[]
  provinces?: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null
  activeProvince?: string | null
  onSelectProvince?: (province: string | null) => void
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>

const WIDTH = 640
const HEIGHT = 540
const MAP_EXTENT: [[number, number], [number, number]] = [
  [34, 88],
  [438, 500],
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

export default function BridgeProvincePoster({
  items,
  provinces = null,
  activeProvince = null,
  onSelectProvince,
}: BridgeProvincePosterProps) {
  const provinceMap = useMemo(() => {
    const counts = new Map<string, number>()
    items.forEach((item) => {
      const key = normalizeProvinceName(item.province)
      if (!key) return
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    return counts
  }, [items])

  const ranked = useMemo(
    () =>
      [...provinceMap.entries()]
        .map(([province, count]) => ({ province, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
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
  const selectedProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const maxCount = Math.max(...provinceMap.values(), 1)
  const colorScale = d3
    .scaleLinear<string>()
    .domain([0, Math.max(1, maxCount * 0.45), maxCount])
    .range(['#EEE7D8', '#D7C19B', '#9E6C3D'])
    .interpolate(d3.interpolateRgb.gamma(2.2))

  const labeled = new Set(ranked.slice(0, 5).map((item) => item.province))
  if (selectedProvince) labeled.add(selectedProvince)

  return (
    <div className="bridge-province-poster">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="bridge-province-poster__svg" aria-label="50座桥梁省域热度图">
        <defs>
          <linearGradient id="bridge-province-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBF7EF" />
            <stop offset="100%" stopColor="#F0E5D2" />
          </linearGradient>
          <linearGradient id="bridge-province-legend" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#EEE7D8" />
            <stop offset="100%" stopColor="#9E6C3D" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="28" fill="url(#bridge-province-bg)" />
        <rect x="18" y="18" width={WIDTH - 36} height={HEIGHT - 36} rx="22" fill="rgba(255,255,255,0.36)" stroke="rgba(62,48,34,0.08)" />

        <g transform="translate(34 34)">
          <text className="bridge-province-poster__kicker">Province Density</text>
          <text className="bridge-province-poster__title" y="30">50座桥梁省域热度图</text>
          <text className="bridge-province-poster__meta" y="54">
            {selectedProvince ? `当前焦点：${formatProvinceLabel(selectedProvince)}` : `覆盖 ${provinceMap.size} 个省级地区`}
          </text>
        </g>

        {path ? (
          <g>
            {provinceFeatures.map((feature) => {
              const provinceKey = normalizeProvinceName(feature.properties.name)
              const count = provinceKey ? provinceMap.get(provinceKey) ?? 0 : 0
              const isActive = provinceKey !== null && selectedProvince === provinceKey

              return (
                <path
                  key={feature.properties.adcode}
                  d={path(feature as never) ?? ''}
                  className={`bridge-province-poster__shape${count > 0 ? ' has-value' : ''}${isActive ? ' is-active' : ''}`}
                  fill={count > 0 ? colorScale(count) : '#F4EFE5'}
                  onClick={() => {
                    if (!provinceKey || !onSelectProvince || count === 0) return
                    onSelectProvince(isActive ? null : provinceKey)
                  }}
                >
                  <title>{`${feature.properties.name}：${count} 座`}</title>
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

        <g transform="translate(468 102)">
          <rect x="0" y="0" width="138" height="252" rx="18" fill="rgba(255,250,242,0.88)" stroke="rgba(62,48,34,0.08)" />
          <text x="18" y="26" className="bridge-province-poster__panel-kicker">Top Provinces</text>
          {ranked.map((item, index) => {
            const barWidth = (item.count / maxCount) * 74
            const isActive = selectedProvince === item.province
            return (
              <g
                key={item.province}
                transform={`translate(18, ${46 + index * 34})`}
                className={`bridge-province-poster__rank${isActive ? ' is-active' : ''}`}
                onClick={() => onSelectProvince?.(isActive ? null : item.province)}
              >
                <text x="0" y="10" className="bridge-province-poster__rank-index">{String(index + 1).padStart(2, '0')}</text>
                <text x="24" y="10" className="bridge-province-poster__rank-name">{formatProvinceLabel(item.province)}</text>
                <rect x="24" y="16" width="74" height="8" rx="4" fill="#E8DECF" />
                <rect x="24" y="16" width={barWidth} height="8" rx="4" fill="#9E6C3D" />
                <text x="108" y="23" className="bridge-province-poster__rank-value">{item.count}</text>
              </g>
            )
          })}
          <rect x="18" y="220" width="12" height="18" rx="6" fill="url(#bridge-province-legend)" />
          <text x="40" y="233" className="bridge-province-poster__legend">热度由浅到深表示桥例数量</text>
        </g>
      </svg>
    </div>
  )
}
