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
  rivers?: GeoJsonFeatureCollection | null
}

const TYPE_META: Array<{ key: string; label: string; color: string }> = [
  { key: '民居', label: '民居', color: '#6B8E6B' }, // 石绿
  { key: '官府', label: '官府', color: '#D4A017' }, // 堆金
  { key: '皇宫', label: '皇宫', color: '#B03A2E' }, // 朱砂
  { key: '桥梁', label: '桥梁', color: '#2E5266' }, // 黛蓝
]

export default function AncientDensityContourMap({
  buildings,
  provinces,
  rivers,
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
      .center([104.5, 37.5])
      .scale(850)
      .translate([svgWidth / 2, svgHeight / 2])
  }, [svgWidth, svgHeight])

  const mapPath = useMemo(() => {
    return d3.geoPath().projection(projection)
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
        return {
          x: projected[0],
          y: projected[1],
          type: item.bld_type
        }
      })
      .filter((item): item is { x: number; y: number; type: string } => Boolean(item))
  }, [buildings.features, maxCentury, projection, selectedTypes])

  const contours = useMemo(() => {
    if (filteredPoints.length < 4) return []
    const density = d3
      .contourDensity<{ x: number; y: number }>()
      .x((d) => d.x)
      .y((d) => d.y)
      .size([svgWidth, svgHeight])
      .bandwidth(32)
      .thresholds(22)

    return density(filteredPoints)
  }, [filteredPoints, svgHeight, svgWidth])

  const maxValue = d3.max(contours, (item) => item.value) ?? 0
  // 拓扑渐变色：从 冰晶色 到 深靛青 (矿物色系)
  const contourColor = d3
    .scaleSequential<string>(
      d3.interpolateRgbBasis(['#F8F9FA', '#C1D9E1', '#74B9FF', '#0984E3', '#003E73'])
    )
    .domain([0, maxValue || 1])

  const clipPathD = useMemo(() => {
    return provinces.features
      .map((feature) => mapPath(feature as unknown as GeoJSON.Feature) ?? '')
      .filter(Boolean)
      .join(' ')
  }, [provinces, mapPath])

  const riverPaths = useMemo(() => {
    if (!rivers?.features?.length) return []
    // 过滤主要河流干流 (ORDER_ 越大级别越高)
    const ORDER_THRESHOLD = 4
    const filtered = (rivers.features as any[]).filter((feature) => {
      const order = feature?.properties?.ORDER_
      return typeof order === 'number' && order >= ORDER_THRESHOLD
    })
    return filtered
      .map((feature) => mapPath(feature as any) ?? '')
      .filter((value): value is string => Boolean(value))
  }, [mapPath, rivers])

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
              <svg width="12" height="12" viewBox="0 0 12 12" style={{ marginRight: 6, verticalAlign: '-1px' }}>
                <circle cx="6" cy="6" r="5" fill={selectedTypes[type.key] ? type.color : 'rgba(0,0,0,0.05)'} stroke={type.color} strokeWidth="1" />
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
        <svg className="viz-svg" viewBox={`0 0 ${svgWidth} ${svgHeight}`} role="img" aria-label="古建筑密度拓扑地图">
          <defs>
            {/* 宣纸质感渐变 */}
            <radialGradient id="density-paper-wash" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#FDFBF0" />
              <stop offset="100%" stopColor="#F4F1E1" />
            </radialGradient>

            {/* 强力陆地阴影 */}
            <filter id="land-shadow-heavy" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="3" dy="5" stdDeviation="8" floodOpacity="0.15" />
            </filter>

            {/* 等高线层级阴影 */}
            <filter id="contour-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.4" stdDeviation="2.2" floodOpacity="0.14" />
            </filter>

            <clipPath id="china-mask">
              <path d={clipPathD} />
            </clipPath>
          </defs>

          {/* 1. 背景层 */}
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#density-paper-wash)" />

          {/* 2. 陆地基础底图 */}
          <path
            d={clipPathD}
            fill="#EBE6D2"
            stroke="#000"
            strokeWidth="2.5"
            filter="url(#land-shadow-heavy)"
          />

          {/* 3. 水系层 (限制在中国境内) */}
          {riverPaths.length > 0 && (
            <g className="river-paths" clipPath="url(#china-mask)">
              {riverPaths.map((d, index) => (
                <path
                  key={`river-${index}`}
                  d={d}
                  fill="none"
                  stroke="#1fa8f2" // 明亮湖蓝
                  strokeWidth="3" // 显著加粗
                  opacity="1"
                />
              ))}
            </g>
          )}

          {/* 4. 拓扑数据层 (矿物靛蓝) */}
          <g clipPath="url(#china-mask)">
            <g className="contour-stack">
              {contours.map((contour, index) => (
                <g key={`contour-${index}`}>
                  <path
                    d={contourPath(contour as any) ?? ''}
                    fill={contourColor(contour.value)}
                    fillOpacity={0.15 + (index / contours.length) * 0.55}
                    stroke="none"
                    filter="url(#contour-shadow)"
                    transform={`translate(0, -${index * 2.6})`}
                  />
                  {index % 2 === 0 && (
                    <path
                      d={contourPath(contour as any) ?? ''}
                      fill="none"
                      stroke="#003E73"
                      strokeOpacity={0.3}
                      strokeWidth={0.5}
                      transform={`translate(0, -${index * 2.6})`}
                    />
                  )}
                </g>
              ))}
            </g>

            {/* 5. 样本散点 */}
            <g className="point-scatter">
              {filteredPoints.map((point, index) => {
                const meta = TYPE_META.find(m => m.key === point.type);
                return (
                  <circle
                    key={`point-${index}`}
                    cx={point.x}
                    cy={point.y}
                    r={2.0}
                    fill={meta?.color || '#333'}
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth="0.6"
                    style={{ transform: `translate(0, -${contours.length * 1.2}px)` }}
                  />
                );
              })}
            </g>
          </g>

          {/* 6. 省份边界 */}
          <g className="province-outlines" opacity="0.1">
            {provinces.features.map((feature, index) => (
              <path
                key={`province-out-${index}`}
                d={mapPath(feature as any) ?? ''}
                fill="none"
                stroke="rgba(61,51,41,0.5)"
                strokeWidth="0.5"
              />
            ))}
          </g>

          {/* 7. 标注文字 */}
          <text
            x={svgWidth - padding}
            y={svgHeight - padding}
            fontFamily="'Noto Serif SC', serif"
            fontSize="12"
            letterSpacing="0.2em"
            fill="rgba(61,51,41,0.4)"
            textAnchor="end"
          >
            TRACES OF MILLENNIAL WOOD AND STONE · SPATIAL TOPOGRAPHY
          </text>
        </svg>
      </div>
    </div>
  )
}
