import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../../types/data'

interface AncientDensityContourMapProps {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  provinces: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
}

const TYPE_META: Array<{ key: string; label: string; color: string }> = [
  { key: '民居', label: '民居', color: '#8B7355' },
  { key: '官府', label: '官府', color: '#6B8E6B' },
  { key: '皇宫', label: '皇宫', color: '#B03A2E' },
  { key: '桥梁', label: '桥梁', color: '#2E5266' },
]

export default function AncientDensityContourMap({
  buildings,
  provinces,
}: AncientDensityContourMapProps) {
  const centuries = useMemo(() => {
    return Array.from(
      new Set(
        buildings.features
          .map((feature) => feature.properties?.build_century)
          .filter((value): value is number => typeof value === 'number' && Number.isFinite(value)),
      ),
    ).sort((a, b) => a - b)
  }, [buildings])

  const initialCentury = centuries[centuries.length - 1] ?? 20
  const [maxCentury, setMaxCentury] = useState(initialCentury)
  const [selectedTypes, setSelectedTypes] = useState<Record<string, boolean>>({
    民居: true,
    官府: true,
    皇宫: true,
    桥梁: true,
  })

  const svgWidth = 1180
  const svgHeight = 680
  const padding = 42

  const projection = useMemo(() => {
    return d3
      .geoMercator()
      .fitExtent(
        [
          [padding, padding + 8],
          [svgWidth - padding, svgHeight - padding - 10],
        ],
        provinces as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, GeoJSON.GeoJsonProperties>,
      )
  }, [provinces])

  const mapPath = useMemo(() => {
    return d3.geoPath(projection)
  }, [projection])
  const contourPath = useMemo(() => d3.geoPath(d3.geoIdentity()), [])

  const filteredPoints = useMemo(() => {
    return buildings.features
      .map((feature) => feature.properties)
      .filter((item) => {
        if (!item) return false
        if (!selectedTypes[item.bld_type]) return false
        if (typeof item.build_century === 'number' && Number.isFinite(item.build_century)) {
          return item.build_century <= maxCentury
        }
        return true
      })
      .map((item) => {
        const projected = projection([item.longitude, item.latitude])
        if (!projected) return null
        return { x: projected[0], y: projected[1] }
      })
      .filter((item): item is { x: number; y: number } => Boolean(item))
  }, [buildings.features, maxCentury, projection, selectedTypes])

  const contours = useMemo(() => {
    if (filteredPoints.length < 4) return []
    const density = d3
      .contourDensity<{ x: number; y: number }>()
      .x((d) => d.x)
      .y((d) => d.y)
      .size([svgWidth, svgHeight])
      .bandwidth(30)
      .thresholds(15)

    return density(filteredPoints)
  }, [filteredPoints, svgHeight, svgWidth])

  const maxValue = d3.max(contours, (item) => item.value) ?? 0
  const contourColor = d3
    .scaleSequential<string>(d3.interpolateRgbBasis(['#EFE6CF', '#DFC182', '#B6783D', '#6F341F']))
    .domain([0, maxValue || 1])

  // Build a combined clip path from all province outlines
  const clipPathD = useMemo(() => {
    return provinces.features
      .map((feature) => mapPath(feature as unknown as GeoJSON.Feature) ?? '')
      .filter(Boolean)
      .join(' ')
  }, [provinces, mapPath])

  return (
    <div className="density-contour">
      <div className="density-contour__controls">
        <div className="density-contour__chips">
          {TYPE_META.map((type) => (
            <button
              key={type.key}
              type="button"
              className={`density-chip ${selectedTypes[type.key] ? 'is-active' : ''}`}
              onClick={() =>
                setSelectedTypes((previous) => ({
                  ...previous,
                  [type.key]: !previous[type.key],
                }))
              }
              style={{ '--chip-color': type.color } as React.CSSProperties}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" style={{ marginRight: 4, verticalAlign: '-1px' }}>
                <circle cx="5" cy="5" r="4" fill={selectedTypes[type.key] ? type.color : 'rgba(61,51,41,0.2)'} />
              </svg>
              {type.label}
            </button>
          ))}
        </div>

        <div className="density-contour__slider-wrap">
          <label htmlFor="density-century-slider">
            时光机 · 截至 {maxCentury > 0 ? `${maxCentury} 世纪` : `公元前 ${-maxCentury} 世纪`}
          </label>
          <input
            id="density-century-slider"
            type="range"
            min={centuries[0] ?? -3}
            max={centuries[centuries.length - 1] ?? 20}
            step={1}
            value={maxCentury}
            onChange={(event) => setMaxCentury(Number(event.target.value))}
          />
        </div>
      </div>

      <div className="density-contour__stage">
        <svg className="viz-svg" viewBox={`0 0 ${svgWidth} ${svgHeight}`} role="img" aria-label="古建筑密度等高线地图">
          <defs>
            <radialGradient id="density-paper-wash" cx="56%" cy="46%" r="64%">
              <stop offset="0%" stopColor="#F7F1E1" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#E7DABA" stopOpacity="0.82" />
            </radialGradient>
            <linearGradient id="density-river-wash" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2E5266" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#2E5266" stopOpacity="0.13" />
            </linearGradient>
            <clipPath id="density-province-clip">
              <path d={clipPathD} />
            </clipPath>
          </defs>

          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#density-paper-wash)" />
          <path
            d={`M ${padding} ${svgHeight - 130} C ${svgWidth * 0.28} ${svgHeight - 170}, ${svgWidth * 0.42} ${svgHeight - 72}, ${svgWidth - padding} ${svgHeight - 126}`}
            fill="none"
            stroke="url(#density-river-wash)"
            strokeWidth="56"
            strokeLinecap="round"
          />

          <g>
            {provinces.features.map((feature, index) => (
              <path
                key={`province-${index}`}
                d={mapPath(feature as unknown as GeoJSON.Feature) ?? ''}
                fill="rgba(237,229,208,0.62)"
                stroke="rgba(61,51,41,0.2)"
                strokeWidth={0.9}
              />
            ))}
          </g>

          {/* Clip contours to province boundaries so they don't drift outside */}
          <g clipPath="url(#density-province-clip)">
            {contours.map((contour, index) => (
              <path
                key={`contour-${index}`}
                d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                fill={contourColor(contour.value)}
                fillOpacity={0.18 + (index / Math.max(contours.length, 1)) * 0.42}
                stroke={contourColor(contour.value)}
                strokeOpacity={0.82}
                strokeWidth={1}
              />
            ))}
          </g>

          <g clipPath="url(#density-province-clip)">
            {filteredPoints.map((point, index) => (
              <circle
                key={`point-${index}`}
                cx={point.x}
                cy={point.y}
                r={1.65}
                fill="rgba(46,82,102,0.5)"
              />
            ))}
          </g>

          <text
            x={padding}
            y={svgHeight - 34}
            fontFamily="var(--font-display)"
            fontSize="13"
            letterSpacing="0.14em"
            fill="rgba(61,51,41,0.52)"
          >
            密度等高线 · {filteredPoints.length} 样本点
          </text>
        </svg>
      </div>
    </div>
  )
}
