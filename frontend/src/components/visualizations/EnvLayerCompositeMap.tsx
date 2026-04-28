import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../../types/data'

interface EnvLayerCompositeMapProps {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  provinces: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  rivers?: GeoJsonFeatureCollection | null
  initialType?: string
}

interface ProjectedPoint {
  x: number
  y: number
  type: string
  elevation: number
  precipitation: number
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>

const TYPE_META: Array<{ key: string; color: string }> = [
  { key: '民居', color: '#E9C46A' }, // Gold/Yellow
  { key: '官府', color: '#2A9D8F' }, // Jade/Teal
  { key: '皇宫', color: '#E76F51' }, // Vermilion/Coral
  { key: '桥梁', color: '#457B9D' }, // Steel Blue
]

const HEMISPHERE_AREA = 2 * Math.PI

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

const RIVER_ORDER_COLORS: Record<number, string> = {
  7: '#1D3557', // Deep Prussian Blue
  6: '#457B9D',
  5: '#7692A7',
  4: '#A8DADC',
}

function normalize(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return 0
  if (max <= min) return 0
  return Math.max(0, Math.min(1, (value - min) / (max - min)))
}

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

export default function EnvLayerCompositeMap({
  buildings,
  provinces,
  rivers = null,
  initialType = '民居',
}: EnvLayerCompositeMapProps) {
  const normalizedProvinces = useMemo(
    () =>
      ({
        ...provinces,
        features: provinces.features.map((feature) =>
          normalizeProvinceFeature(feature as ProvinceFeature),
        ),
      }) as GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>,
    [provinces],
  )

  const provinceFeatureCount = normalizedProvinces.features.length
  const buildingFeatureCount = buildings.features.length

  const availableTypes = useMemo(() => {
    const typeSet = new Set<string>()
    buildings.features.forEach((feature) => {
      const t = feature.properties?.bld_type
      if (typeof t === 'string' && t.trim()) {
        typeSet.add(t)
      }
    })

    const preferredOrder = TYPE_META.map((item) => item.key)
    const orderedKnown = preferredOrder.filter((key) => typeSet.has(key))
    const extras = Array.from(typeSet).filter((key) => !preferredOrder.includes(key))
    return [...orderedKnown, ...extras]
  }, [buildings.features])

  const [layers, setLayers] = useState({
    terrain: true,
    rivers: true,
    rainfall: true,
    routes: false,
    points: true,
  })
  const [selectedTypes, setSelectedTypes] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (availableTypes.length === 0) {
      setSelectedTypes({})
      return
    }

    setSelectedTypes((prev) => {
      const next: Record<string, boolean> = {}
      availableTypes.forEach((type) => {
        next[type] = prev[type] ?? (type === initialType)
      })

      if (!Object.values(next).some(Boolean)) {
        next[availableTypes[0]] = true
      }

      return next
    })
  }, [availableTypes, initialType])

  const width = 860
  const height = 540

  const projection = useMemo(() => {
    const fallbackProjection = d3
      .geoMercator()
      .center([104.5, 38.2])
      .scale(880)
      .translate([width / 2, height / 2 + 10])

    if (!normalizedProvinces?.features?.length) {
      return fallbackProjection
    }

    const fitted = d3
      .geoMercator()
      .fitExtent(
        [
          [12, 12],
          [width - 12, height - 12],
        ],
        normalizedProvinces as unknown as GeoJSON.GeoJSON,
      )

    // Apply a slight downward offset to the fitted projection to center it better vertically
    const [currX, currY] = fitted.translate()
    fitted.translate([currX, currY + 12])

    const fittedPath = d3.geoPath(fitted)
    const bounds = fittedPath.bounds(normalizedProvinces as unknown as GeoJSON.GeoJSON)
    const [[minX, minY], [maxX, maxY]] = bounds
    const isFiniteBounds =
      Number.isFinite(minX) &&
      Number.isFinite(minY) &&
      Number.isFinite(maxX) &&
      Number.isFinite(maxY)
    const boundsWidth = maxX - minX
    const boundsHeight = maxY - minY
    const hasRenderableBounds =
      isFiniteBounds &&
      boundsWidth > 8 &&
      boundsHeight > 8 &&
      minX < width - 1 &&
      minY < height - 1 &&
      maxX > 1 &&
      maxY > 1

    return hasRenderableBounds ? fitted : fallbackProjection
  }, [height, normalizedProvinces, width])

  const mapPath = useMemo(() => d3.geoPath(projection), [projection])
  const contourPath = useMemo(() => d3.geoPath(d3.geoIdentity()), [])

  const filteredPoints = useMemo(() => {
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

  const allPoints = useMemo(() => {
    const elevExtent = d3.extent(buildings.features, (feature) => Number(feature.properties?.elevation ?? 0))
    const rainExtent = d3.extent(buildings.features, (feature) => Number(feature.properties?.precipitation ?? 0))
    const elevMin = elevExtent[0] ?? 0
    const elevMax = elevExtent[1] ?? 1
    const rainMin = rainExtent[0] ?? 0
    const rainMax = rainExtent[1] ?? 1

    return buildings.features
      .map((feature) => {
        const item = feature.properties
        if (!item) return null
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
  }, [buildings.features, projection])

  const terrainContours = useMemo(() => {
    const source = filteredPoints.length >= 4 ? filteredPoints : allPoints
    if (source.length < 4) return []
    return d3
      .contourDensity<ProjectedPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => 0.35 + d.elevation * 0.95)
      .size([width, height])
      .bandwidth(38)
      .thresholds(6)(source)
  }, [allPoints, filteredPoints])

  const rainContours = useMemo(() => {
    const source = filteredPoints.length >= 4 ? filteredPoints : allPoints
    if (source.length < 4) return []
    return d3
      .contourDensity<ProjectedPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => 0.46 + d.precipitation * 1.45)
      .size([width, height])
      .bandwidth(26)
      .thresholds(9)(source)
  }, [allPoints, filteredPoints])

  const projectedRivers = useMemo(() => {
    if (rivers?.features?.length) {
      return rivers.features
        .map((feature, index) => {
          const props = feature.properties as Record<string, unknown> | undefined
          const orderRaw = props?.ORDER_
          const order = typeof orderRaw === 'number' && Number.isFinite(orderRaw) ? orderRaw : null
          if (!order || order < 4) return null

          const d = mapPath(feature as unknown as GeoJSON.Feature)
          if (!d) return null

          const strokeWidth = order >= 7 ? 3.6 : order === 6 ? 3.0 : order === 5 ? 2.4 : 1.9
          const stroke = RIVER_ORDER_COLORS[order] ?? '#457B9D'
          const opacity = order >= 6 ? 0.86 : 0.72

          return {
            key: `river-network-${index}`,
            d,
            strokeWidth,
            stroke,
            opacity,
          }
        })
        .filter(
          (
            item,
          ): item is { key: string; d: string; strokeWidth: number; stroke: string; opacity: number } =>
            Boolean(item),
        )
    }

    return RIVER_LINES.map((line, index) => {
      const projected = line
        .map((point) => projection(point as [number, number]))
        .filter((point): point is [number, number] => Boolean(point))
      if (projected.length < 2) return null
      return {
        key: `river-fallback-${index}`,
        d: `M ${projected.map((point) => `${point[0]},${point[1]}`).join(' L ')}`,
        strokeWidth: 2.2,
        stroke: 'rgba(69,123,157,0.68)',
        opacity: 1,
      }
    }).filter(
      (
        item,
      ): item is { key: string; d: string; strokeWidth: number; stroke: string; opacity: number } =>
        Boolean(item),
    )
  }, [mapPath, projection, rivers])

  const projectedRoutes = useMemo(() => {
    return ROUTE_LINES.map((line) =>
      line
        .map((point) => projection(point as [number, number]))
        .filter((point): point is [number, number] => Boolean(point)),
    ).filter((line) => line.length >= 2)
  }, [projection])

  const routeContours = useMemo(() => {
    const source = filteredPoints.length >= 4 ? filteredPoints : allPoints
    if (source.length < 4) return []
    return d3
      .contourDensity<ProjectedPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .weight((d) => 0.32 + d.elevation * 0.5 + d.precipitation * 0.5)
      .size([width, height])
      .bandwidth(44)
      .thresholds(4)(source)
  }, [allPoints, filteredPoints])

  const provincePaths = useMemo(() => {
    return normalizedProvinces.features
      .map((feature, index) => ({
        key: `province-base-${index}`,
        d: mapPath(feature as unknown as GeoJSON.Feature),
      }))
      .filter((item): item is { key: string; d: string } => typeof item.d === 'string' && item.d.length > 0)
  }, [mapPath, normalizedProvinces.features])

  const mapRenderable = provincePaths.length > 0

  return (
    <div className="env-layer-map premium-museum-viz">
      <div className="env-layer-map__header">
        <div className="env-layer-map__toolbar">
          <div className="env-layer-map__group">
            <span className="env-layer-map__label">数据层 / Layers</span>
            <div className="env-layer-map__layer-toggles">
              {([
                ['terrain', '地形', '△'],
                ['rivers', '河流', '〜'],
                ['rainfall', '降水', '◇'],
                ['routes', '驿道', '─'],
                ['points', '建筑点', '●'],
              ] as const).map(([key, label, icon]) => (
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
                  <span className="env-toggle-icon">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="env-layer-map__group">
            <span className="env-layer-map__label">样本类型 / Typology</span>
            <div className="env-layer-map__type-toggles">
              {availableTypes.map((typeKey) => {
                const meta = TYPE_META.find((item) => item.key === typeKey)
                const color = meta?.color ?? '#E9C46A'
                return (
                  <button
                    key={typeKey}
                    type="button"
                    className={`env-type-toggle ${selectedTypes[typeKey] ? 'is-active' : ''}`}
                    style={{ '--type-color': color } as React.CSSProperties}
                    onClick={() =>
                      setSelectedTypes((prev) => ({
                        ...prev,
                        [typeKey]: !prev[typeKey],
                      }))
                    }
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" className="env-type-dot">
                      <circle cx="5" cy="5" r="4.5" fill={selectedTypes[typeKey] ? color : 'transparent'} stroke={color} strokeWidth="1.2" />
                    </svg>
                    {typeKey}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="env-layer-map__meta-bar">
        <div className="env-meta-item">
          <span className="env-meta-label">省域规模</span>
          <span className="env-meta-value">{provinceFeatureCount}</span>
        </div>
        <div className="env-meta-divider" />
        <div className="env-meta-item">
          <span className="env-meta-label">原始样本</span>
          <span className="env-meta-value">{buildingFeatureCount}</span>
        </div>
        <div className="env-meta-divider" />
        <div className="env-meta-item is-highlight">
          <span className="env-meta-label">当前呈现</span>
          <span className="env-meta-value">{filteredPoints.length}</span>
        </div>
      </div>

      <div
        className="env-layer-map__stage-wrapper"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div className="env-layer-map__grain-overlay" />
        <div className="env-layer-map__stage">
        <svg
          className="viz-svg env-layer-map__svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="环境因子叠加地图"
        >
          <defs>
            <filter id="point-shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0.5" stdDeviation="0.6" floodOpacity="0.15" />
            </filter>
          </defs>
          <rect x={0} y={0} width={width} height={height} fill="transparent" />

          {mapRenderable ? (
            <g>
              {provincePaths.map((province) => (
                <path
                  key={province.key}
                  d={province.d}
                  fill="#F2EEE2"
                  stroke="rgba(26,22,18,0.12)"
                  strokeWidth={0.8}
                />
              ))}
            </g>
          ) : null}

          {layers.rivers ? (
            <g>
              {projectedRivers.map((river) => (
                <path
                  key={river.key}
                  d={river.d}
                  fill="none"
                  stroke={river.stroke}
                  strokeWidth={river.strokeWidth}
                  opacity={river.opacity}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          ) : null}

          {layers.rainfall ? (
            <g opacity={0.4}>
              {rainContours.map((contour, index) => (
                <path
                  key={`rain-contour-${index}`}
                  d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                  fill="none"
                  stroke="#457B9D"
                  strokeWidth={0.6 + index * 0.2}
                  opacity={0.3 + index * 0.1}
                />
              ))}
            </g>
          ) : null}

          {layers.terrain ? (
            <g opacity={0.35}>
              {terrainContours.map((contour, index) => (
                <path
                  key={`terrain-contour-${index}`}
                  d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                  fill="none"
                  stroke="#8B7355"
                  strokeWidth={0.5 + index * 0.15}
                  opacity={0.25 + index * 0.08}
                />
              ))}
            </g>
          ) : null}

          {layers.routes ? (
            <g>
              <g opacity={0.2}>
                {routeContours.map((contour, index) => (
                  <path
                    key={`route-contour-${index}`}
                    d={contourPath(contour as unknown as GeoJSON.GeometryObject) ?? ''}
                    fill="none"
                    stroke="#E76F51"
                    strokeWidth={0.8 + index * 0.3}
                  />
                ))}
              </g>
              {projectedRoutes.map((line, index) => (
                <path
                  key={`route-path-${index}`}
                  d={`M ${line.map((p) => `${p[0]},${p[1]}`).join(' L ')}`}
                  fill="none"
                  stroke="#A67C52"
                  strokeWidth={1.5}
                  opacity={0.6}
                  strokeDasharray="6 4"
                />
              ))}
            </g>
          ) : null}

          {layers.points ? (
            <g>
              {filteredPoints.map((point, index) => (
                <circle
                  key={`point-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r={2.8}
                  fill={TYPE_META.find((item) => item.key === point.type)?.color ?? '#E9C46A'}
                  stroke="rgba(255,255,255,0.9)"
                  strokeWidth={0.8}
                  filter="url(#point-shadow)"
                  className="env-map-point"
                  style={{ pointerEvents: 'all' }}
                >
                  <title>{point.type}</title>
                </circle>
              ))}
            </g>
          ) : null}
        </svg>
      </div>
    </div>
  </div>
  )
}
