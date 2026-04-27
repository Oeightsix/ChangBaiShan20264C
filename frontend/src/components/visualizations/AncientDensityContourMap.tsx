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
  projectionScale?: number
  projectionCenter?: [number, number]
  projectionTranslateY?: number
  showEnglishFooterLabel?: boolean
  autoPlayOnceFromStart?: boolean
  autoPlayIntervalMs?: number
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
  projectionScale = 850,
  projectionCenter = [104.5, 37.5],
  projectionTranslateY = 0,
  showEnglishFooterLabel = true,
  autoPlayOnceFromStart = false,
  autoPlayIntervalMs = 550,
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

  const minCentury = centuries[0] ?? -3
  const maxCenturyAvailable = centuries[centuries.length - 1] ?? 20
  const initialCentury = autoPlayOnceFromStart ? minCentury : maxCenturyAvailable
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
      .center(projectionCenter)
      .scale(projectionScale)
      .translate([svgWidth / 2, svgHeight / 2 + projectionTranslateY])
  }, [svgWidth, svgHeight, projectionCenter, projectionScale, projectionTranslateY])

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
  // 拓扑渐变色：从 冰薄荷 到 荧光翠绿 (#1ff29a 色系)
  const contourColor = d3
    .scaleSequential<string>(
      d3.interpolateRgbBasis(['#F0FFF9', '#A7FFD9', '#1FF29A', '#16A66D', '#0D5C3C'])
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

  const autoplayTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    if (!autoPlayOnceFromStart) return
    if (autoplayTimerRef.current !== null) {
      window.clearInterval(autoplayTimerRef.current)
      autoplayTimerRef.current = null
    }

    setMaxCentury(minCentury)
    let cursor = minCentury
    autoplayTimerRef.current = window.setInterval(() => {
      cursor += 1
      if (cursor >= maxCenturyAvailable) {
        setMaxCentury(maxCenturyAvailable)
        if (autoplayTimerRef.current !== null) {
          window.clearInterval(autoplayTimerRef.current)
          autoplayTimerRef.current = null
        }
        return
      }
      setMaxCentury(cursor)
    }, autoPlayIntervalMs)

    return () => {
      if (autoplayTimerRef.current !== null) {
        window.clearInterval(autoplayTimerRef.current)
        autoplayTimerRef.current = null
      }
    }
  }, [autoPlayIntervalMs, autoPlayOnceFromStart, maxCenturyAvailable, minCentury])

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
            min={minCentury}
            max={maxCenturyAvailable}
            step={1}
            value={maxCentury}
            onChange={(event) => {
              if (autoplayTimerRef.current !== null) {
                window.clearInterval(autoplayTimerRef.current)
                autoplayTimerRef.current = null
              }
              setMaxCentury(Number(event.target.value))
            }}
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

          {/* 4. 拓扑数据层 (荧光青绿) */}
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
                      stroke="#0D5C3C" // 深墨绿描边
                      strokeOpacity={0.3}
                      strokeWidth={3} // 适当降低刚才增加的厚度，保持精致
                      transform={`translate(0, -${index * 2.6})`}
                    />
                  )}
                </g>
              ))}
            </g>

            {/* 5. 样本散点 (形状编码：比单纯颜色更稳健) */}
            <g className="point-scatter">
              {filteredPoints.map((point, index) => {
                const meta = TYPE_META.find((m) => m.key === point.type)
                const x = point.x
                const y = point.y
                const size = 4.2 // 基础尺寸
                const commonProps = {
                  fill: meta?.color || '#333',
                  stroke: 'rgba(255,255,255,0.9)',
                  strokeWidth: 1.2,
                  style: { transform: `translate(0, -${contours.length * 1.3}px)` },
                }

                if (point.type === '民居') {
                  return <circle key={`p-${index}`} cx={x} cy={y} r={size} {...commonProps} />
                }
                if (point.type === '官府') {
                  return (
                    <rect
                      key={`p-${index}`}
                      x={x - size}
                      y={y - size}
                      width={size * 2}
                      height={size * 2}
                      {...commonProps}
                    />
                  )
                }
                if (point.type === '皇宫') {
                  return (
                    <polygon
                      key={`p-${index}`}
                      points={`${x},${y - size * 1.2} ${x - size * 1.1},${y + size * 0.8} ${x + size * 1.1},${y + size * 0.8}`}
                      {...commonProps}
                    />
                  )
                }
                if (point.type === '桥梁') {
                  return (
                    <polygon
                      key={`p-${index}`}
                      points={`${x},${y - size * 1.2} ${x - size * 1.2},${y} ${x},${y + size * 1.2} ${x + size * 1.2},${y}`}
                      {...commonProps}
                    />
                  )
                }
                return null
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
        </svg>
      </div>
    </div>
  )
}
