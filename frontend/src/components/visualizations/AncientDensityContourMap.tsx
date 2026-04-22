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

  const svgWidth = 820
  const svgHeight = 520
  const padding = 28

  const projection = useMemo(() => {
    return d3
      .geoMercator()
      .fitExtent(
        [
          [padding, padding],
          [svgWidth - padding, svgHeight - padding],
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
      .bandwidth(24)
      .thresholds(12)

    return density(filteredPoints)
  }, [filteredPoints, svgHeight, svgWidth])

  const maxValue = d3.max(contours, (item) => item.value) ?? 0
  const contourColor = d3
    .scaleSequential<string>(d3.interpolateRgbBasis(['#F3E8CA', '#E4C78D', '#C89A5B', '#8C4C2E']))
    .domain([0, maxValue || 1])

  const shownCount = filteredPoints.length
  const typesOn = TYPE_META.filter((item) => selectedTypes[item.key]).length

  return (
    <div className="density-contour">
      <div className="density-contour__head">
        <p className="density-contour__kicker">Installation 07 · Topography</p>
        <h4>中国古建筑分布密度等高线地图</h4>
        <p>{`当前显示 ${shownCount} 个样本点 · 已开启 ${typesOn}/4 类型`}</p>
      </div>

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
              {type.label}
            </button>
          ))}
        </div>

        <div className="density-contour__slider-wrap">
          <label htmlFor="density-century-slider">{`时光机：截至 ${maxCentury} 世纪`}</label>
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
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="rgba(255,255,255,0.62)" />

          <g>
            {provinces.features.map((feature, index) => (
              <path
                key={`province-${index}`}
                d={mapPath(feature as unknown as GeoJSON.Feature) ?? ''}
                fill="rgba(237,229,208,0.75)"
                stroke="rgba(61,51,41,0.22)"
                strokeWidth={0.8}
              />
            ))}
          </g>

          <g>
            {contours.map((contour, index) => (
              <path
                key={`contour-${index}`}
                d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                fill={contourColor(contour.value)}
                fillOpacity={0.24 + (index / Math.max(contours.length, 1)) * 0.34}
                stroke={contourColor(contour.value)}
                strokeOpacity={0.88}
                strokeWidth={0.9}
              />
            ))}
          </g>

          <g>
            {filteredPoints.map((point, index) => (
              <circle
                key={`point-${index}`}
                cx={point.x}
                cy={point.y}
                r={1.4}
                fill="rgba(46,82,102,0.48)"
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
