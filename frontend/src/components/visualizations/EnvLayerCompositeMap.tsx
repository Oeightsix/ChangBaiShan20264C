import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../../types/data'

interface EnvLayerCompositeMapProps {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  provinces: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  initialType?: string
}

interface ProjectedPoint {
  x: number
  y: number
  type: string
  elevation: number
  precipitation: number
}

const TYPE_META: Array<{ key: string; color: string }> = [
  { key: '民居', color: '#8B7355' },
  { key: '官府', color: '#6B8E6B' },
  { key: '皇宫', color: '#B03A2E' },
  { key: '桥梁', color: '#2E5266' },
]

const RIVER_LINES: number[][][] = [
  [[95.1, 35.0], [102.4, 34.8], [109.2, 34.6], [114.2, 34.8], [119.0, 34.9]],
  [[98.8, 28.1], [103.2, 29.2], [107.7, 30.5], [112.6, 30.6], [118.2, 31.2], [121.8, 31.3]],
  [[103.0, 24.8], [106.4, 23.6], [110.2, 23.0], [113.8, 23.1]],
  [[121.2, 45.7], [124.0, 45.2], [127.6, 45.0], [131.6, 44.8]],
]

const ROUTE_LINES: number[][][] = [
  [[106.6, 29.4], [108.9, 31.2], [112.2, 34.1], [116.4, 39.9]],
  [[87.6, 43.8], [93.6, 40.1], [101.6, 37.8], [109.5, 35.4], [116.3, 39.9]],
  [[113.3, 23.1], [112.9, 28.2], [114.3, 30.5], [117.3, 31.8], [121.5, 31.2]],
]

function normalize(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return 0
  if (max <= min) return 0
  return Math.max(0, Math.min(1, (value - min) / (max - min)))
}

export default function EnvLayerCompositeMap({
  buildings,
  provinces,
  initialType = '民居',
}: EnvLayerCompositeMapProps) {
  const [layers, setLayers] = useState({
    terrain: true,
    rivers: true,
    rainfall: true,
    routes: false,
    points: true,
  })
  const [selectedTypes, setSelectedTypes] = useState<Record<string, boolean>>({
    民居: initialType === '民居',
    官府: initialType === '官府',
    皇宫: initialType === '皇宫',
    桥梁: initialType === '桥梁',
  })

  const width = 860
  const height = 540
  const padding = 24

  const projection = useMemo(() => {
    return d3
      .geoMercator()
      .fitExtent(
        [
          [padding, padding],
          [width - padding, height - padding],
        ],
        provinces as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, GeoJSON.GeoJsonProperties>,
      )
  }, [provinces])

  const mapPath = useMemo(() => d3.geoPath(projection), [projection])
  const contourPath = useMemo(() => d3.geoPath(d3.geoIdentity()), [])

  const projectedPoints = useMemo(() => {
    const elevExtent = d3.extent(buildings.features, (feature) => Number(feature.properties?.elevation ?? 0))
    const rainExtent = d3.extent(buildings.features, (feature) => Number(feature.properties?.precipitation ?? 0))
    const elevMin = elevExtent[0] ?? 0
    const elevMax = elevExtent[1] ?? 1
    const rainMin = rainExtent[0] ?? 0
    const rainMax = rainExtent[1] ?? 1

    return buildings.features
      .map((feature) => {
        const item = feature.properties
        if (!item || !selectedTypes[item.bld_type]) return null
        const projected = projection([item.longitude, item.latitude])
        if (!projected) return null

        const elevation = normalize(Number(item.elevation ?? 0), elevMin, elevMax)
        const precipitation = normalize(Number(item.precipitation ?? 0), rainMin, rainMax)

        return {
          x: projected[0],
          y: projected[1],
          type: item.bld_type,
          elevation,
          precipitation,
        } as ProjectedPoint
      })
      .filter((item): item is ProjectedPoint => Boolean(item))
  }, [buildings.features, projection, selectedTypes])

  const terrainContours = useMemo(() => {
    if (projectedPoints.length < 4) return []
    return d3
      .contourDensity<ProjectedPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => 0.45 + d.elevation * 1.2)
      .size([width, height])
      .bandwidth(26)
      .thresholds(9)(projectedPoints)
  }, [projectedPoints])

  const rainContours = useMemo(() => {
    if (projectedPoints.length < 4) return []
    return d3
      .contourDensity<ProjectedPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => 0.4 + d.precipitation * 1.3)
      .size([width, height])
      .bandwidth(30)
      .thresholds(8)(projectedPoints)
  }, [projectedPoints])

  const projectedRivers = useMemo(() => {
    return RIVER_LINES.map((line) =>
      line
        .map((point) => projection(point as [number, number]))
        .filter((point): point is [number, number] => Boolean(point)),
    )
  }, [projection])

  const projectedRoutes = useMemo(() => {
    return ROUTE_LINES.map((line) =>
      line
        .map((point) => projection(point as [number, number]))
        .filter((point): point is [number, number] => Boolean(point)),
    )
  }, [projection])

  const layerStory = useMemo(() => {
    if (layers.rivers && layers.points && selectedTypes.桥梁) return '河流 + 桥梁：桥梁样本沿水系骨架聚集。'
    if (layers.rainfall && layers.points && selectedTypes.民居) return '降水 + 民居：高降水带与民居密集区高度重叠。'
    if (layers.routes && layers.points && selectedTypes.官府) return '驿道 + 官府：官府节点集中于干线组织轴。'
    return '自由开关图层，验证“环境条件如何塑造建筑分布”。'
  }, [layers.points, layers.rainfall, layers.rivers, layers.routes, selectedTypes])

  return (
    <div className="env-layer-map">
      <div className="env-layer-map__head">
        <p className="env-layer-map__kicker">Installation 08 · Layered Environment Map</p>
        <h4>环境因子叠加地图</h4>
        <p>{layerStory}</p>
      </div>

      <div className="env-layer-map__toolbar">
        <div className="env-layer-map__layer-toggles">
          {[
            ['terrain', '地形'],
            ['rivers', '河流'],
            ['rainfall', '降水'],
            ['routes', '驿道'],
            ['points', '建筑点'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`env-layer-toggle ${layers[key as keyof typeof layers] ? 'is-active' : ''}`}
              onClick={() =>
                setLayers((prev) => ({
                  ...prev,
                  [key]: !prev[key as keyof typeof prev],
                }))
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="env-layer-map__type-toggles">
          {TYPE_META.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`env-type-toggle ${selectedTypes[item.key] ? 'is-active' : ''}`}
              style={{ '--type-color': item.color } as React.CSSProperties}
              onClick={() =>
                setSelectedTypes((prev) => ({
                  ...prev,
                  [item.key]: !prev[item.key],
                }))
              }
            >
              {item.key}
            </button>
          ))}
        </div>
      </div>

      <div className="env-layer-map__stage">
        <svg className="viz-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="环境因子叠加地图">
          <rect x={0} y={0} width={width} height={height} fill="rgba(255,255,255,0.56)" />

          <g>
            {provinces.features.map((feature, index) => (
              <path
                key={`province-base-${index}`}
                d={mapPath(feature as unknown as GeoJSON.Feature) ?? ''}
                fill="rgba(236,227,201,0.55)"
                stroke="rgba(61,51,41,0.24)"
                strokeWidth={0.8}
              />
            ))}
          </g>

          {layers.terrain ? (
            <g>
              {terrainContours.map((contour, index) => (
                <path
                  key={`terrain-${index}`}
                  d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                  fill="rgba(92,84,74,0.08)"
                  stroke="rgba(61,51,41,0.28)"
                  strokeWidth={0.8}
                />
              ))}
            </g>
          ) : null}

          {layers.rainfall ? (
            <g>
              {rainContours.map((contour, index) => (
                <path
                  key={`rainfall-${index}`}
                  d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                  fill="rgba(46,82,102,0.08)"
                  stroke="rgba(46,82,102,0.46)"
                  strokeWidth={0.8}
                />
              ))}
            </g>
          ) : null}

          {layers.rivers ? (
            <g>
              {projectedRivers.map((line, index) => (
                <path
                  key={`river-${index}`}
                  d={`M ${line.map((point) => `${point[0]},${point[1]}`).join(' L ')}`}
                  fill="none"
                  stroke="rgba(46,82,102,0.68)"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          ) : null}

          {layers.routes ? (
            <g>
              {projectedRoutes.map((line, index) => (
                <path
                  key={`route-${index}`}
                  d={`M ${line.map((point) => `${point[0]},${point[1]}`).join(' L ')}`}
                  fill="none"
                  stroke="rgba(176,58,46,0.74)"
                  strokeWidth={1.8}
                  strokeDasharray="6 5"
                />
              ))}
            </g>
          ) : null}

          {layers.points ? (
            <g>
              {projectedPoints.map((point, index) => (
                <circle
                  key={`point-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r={2.1}
                  fill={TYPE_META.find((item) => item.key === point.type)?.color ?? '#8B7355'}
                  opacity={0.7}
                />
              ))}
            </g>
          ) : null}
        </svg>
      </div>
    </div>
  )
}
