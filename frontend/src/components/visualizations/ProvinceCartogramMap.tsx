import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { ChinaProvinceFeatureProperties, GeoJsonFeatureCollection } from '../../types/data'
import { loadChinaProvinceGeoJson } from '../../utils/dataLoader'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

interface ProvinceMetric {
  province: string
  value: number
}

interface ProvinceCartogramMapProps {
  values: ProvinceMetric[]
  activeProvince?: string | null
  onSelectProvince?: (province: string | null) => void
  accent?: string
  valueFormatter?: (value: number) => string
  emptyLabel?: string
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>

const DEFAULT_ACCENT = '#B08D4C'
const MAP_WIDTH = 520
const MAP_HEIGHT = 520
const MAP_EXTENT: [[number, number], [number, number]] = [
  [18, 24],
  [438, 496],
]
const LEGEND_X = 462
const LEGEND_Y = 96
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

export default function ProvinceCartogramMap({
  values,
  activeProvince = null,
  onSelectProvince,
  accent = DEFAULT_ACCENT,
  valueFormatter,
  emptyLabel = '省域筛选',
}: ProvinceCartogramMapProps) {
  const [geoData, setGeoData] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    loadChinaProvinceGeoJson()
      .then((data) => {
        if (!isMounted) return
        setGeoData(data)
      })
      .catch(() => {
        if (!isMounted) return
        setGeoData(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const prepared = useMemo(() => {
    const metricMap = new Map<string, number>()

    values.forEach((item) => {
      const key = normalizeProvinceName(item.province)
      if (!key) return
      metricMap.set(key, (metricMap.get(key) ?? 0) + item.value)
    })

    const ranked = Array.from(metricMap.entries())
      .map(([province, value]) => ({ province, value }))
      .sort((a, b) => b.value - a.value)

    return {
      metricMap,
      ranked,
      maxValue: Math.max(...metricMap.values(), 0),
    }
  }, [values])

  const mainlandGeo = useMemo(() => {
    if (!geoData) return null

    return {
      type: 'FeatureCollection',
      features: geoData.features
        .filter((feature) => {
          const properties = feature.properties
          return properties.level === 'province' && properties.adcode < 710000
        })
        .map((feature) => normalizeProvinceFeature(feature as ProvinceFeature)),
    } as GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  }, [geoData])

  const projection = useMemo(() => {
    if (!mainlandGeo) return null
    return d3.geoMercator().fitExtent(MAP_EXTENT, mainlandGeo as never)
  }, [mainlandGeo])

  const path = useMemo(() => (projection ? d3.geoPath(projection) : null), [projection])

  const colorScale = useMemo(() => {
    const domainMax = Math.max(1, prepared.maxValue)
    return d3
      .scaleLinear<string>()
      .domain([0, domainMax * 0.55, domainMax])
      .range(['rgba(255,255,255,0.28)', 'rgba(212, 168, 75, 0.56)', accent])
      .interpolate(d3.interpolateRgb.gamma(2.2))
  }, [accent, prepared.maxValue])

  const selectedProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const focusProvince = hoveredProvince ?? selectedProvince
  const focusValue = focusProvince ? prepared.metricMap.get(focusProvince) ?? 0 : null
  const labelProvinces = new Set<string>(prepared.ranked.slice(0, 5).map((item) => item.province))

  if (selectedProvince) {
    labelProvinces.add(selectedProvince)
  }

  if (!mainlandGeo || !path) {
    return <div className="viz-empty-state">省级 GeoJSON 正在载入中</div>
  }

  return (
    <div className="province-cartogram premium-museum-viz">
      <div className="province-cartogram__header">
        <div className="province-cartogram__info">
          <span className="province-cartogram__kicker">
            {focusProvince ? 'Focus / 聚焦' : 'Overall / 全局'}
          </span>
          <h3 className="province-cartogram__title">
            {focusProvince
              ? `${formatProvinceLabel(focusProvince)} · ${valueFormatter ? valueFormatter(focusValue ?? 0) : focusValue ?? 0}`
              : emptyLabel}
          </h3>
        </div>
        {onSelectProvince ? (
          <button
            type="button"
            className={`province-cartogram__reset ${selectedProvince ? 'is-visible' : ''}`}
            onClick={() => onSelectProvince(null)}
          >
            清除筛选 / Reset
          </button>
        ) : null}
      </div>

      <div className="province-cartogram__stage">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="province-cartogram__svg"
          aria-label="中国省界分布图"
        >
          <defs>
            <linearGradient id="province-map-legend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} />
              <stop offset="100%" stopColor="rgba(255,255,255,0.24)" />
            </linearGradient>
            <filter id="map-glow" x="-20%" y="-20%" width="140%" height="140%">
               <feGaussianBlur stdDeviation="2.5" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <rect
            x={0}
            y={0}
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            rx={28}
            fill="rgba(255,255,255,0.18)"
            stroke="rgba(26, 22, 18, 0.08)"
          />

          <g filter="url(#map-glow)">
            {mainlandGeo.features.map((feature) => {
              const properties = feature.properties
              const provinceKey = normalizeProvinceName(properties.name)
              const value = provinceKey ? prepared.metricMap.get(provinceKey) ?? 0 : 0
              const isActive = provinceKey !== null && selectedProvince === provinceKey
              const hasValue = value > 0

              return (
                <path
                  key={properties.adcode}
                  d={path(feature as never) ?? ''}
                  className={`province-cartogram__shape${hasValue ? ' has-value' : ''}${isActive ? ' is-active' : ''}`}
                  fill={hasValue ? colorScale(value) : 'rgba(176, 141, 76, 0.12)'}
                  stroke={isActive ? accent : 'rgba(44, 35, 22, 0.28)'}
                  strokeWidth={isActive ? 2.1 : 1.15}
                  vectorEffect="non-scaling-stroke"
                  onMouseEnter={() => {
                    if (!provinceKey) return
                    setHoveredProvince(provinceKey)
                  }}
                  onMouseLeave={() => setHoveredProvince(null)}
                  onClick={() => {
                    if (!provinceKey || !hasValue || !onSelectProvince) return
                    onSelectProvince(isActive ? null : provinceKey)
                  }}
                >
                  <title>{`${properties.name}：${valueFormatter ? valueFormatter(value) : value}`}</title>
                </path>
              )
            })}

            {mainlandGeo.features.map((feature) => {
              const properties = feature.properties
              const provinceKey = normalizeProvinceName(properties.name)
              if (!provinceKey || !labelProvinces.has(provinceKey)) return null

              const [x, y] = path.centroid(feature as never)
              if (!Number.isFinite(x) || !Number.isFinite(y)) return null

              return (
                <g key={`${properties.adcode}-label`} transform={`translate(${x}, ${y})`}>
                  <text textAnchor="middle" className="province-cartogram__geo-label">
                    {formatProvinceLabel(provinceKey, 'short')}
                  </text>
                </g>
              )
            })}
          </g>

          <g transform={`translate(${LEGEND_X}, ${LEGEND_Y})`}>
            <rect x={0} y={0} width={14} height={188} rx={7} fill="url(#province-map-legend)" />
            <text x={24} y={10} className="province-cartogram__legend-label">
              高
            </text>
            <text x={24} y={184} className="province-cartogram__legend-label">
              低
            </text>
          </g>
        </svg>
      </div>

      <div className="province-cartogram__ranking">
        {prepared.ranked.slice(0, 5).map((item, index) => {
          const isActive = selectedProvince === item.province
          return (
            <button
              key={item.province}
              type="button"
              className={`province-rank-item ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectProvince?.(isActive ? null : item.province)}
            >
              <div className="province-rank-item__meta">
                <span className="province-rank-item__index">{String(index + 1).padStart(2, '0')}</span>
                <span className="province-rank-item__name">{formatProvinceLabel(item.province)}</span>
              </div>
              <strong className="province-rank-item__value">
                {valueFormatter ? valueFormatter(item.value) : item.value}
              </strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
