import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type {
  BridgeDetailItem,
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../../types/data'
import { formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'
import {
  BRIDGE_STRUCTURE_COLORS,
  estimateBridgeYearFromDynasty,
  formatBridgeFamilyLabel,
  normalizeBridgeName,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
  parseBridgeBuiltYear,
} from '../../utils/bridgeUtils'

type StructureType = BridgeStructureFamily

interface RelayPoint {
  id: string
  name: string
  province: string
  provinceKey: string | null
  structure: StructureType
  span: number
  year: number
  lon: number
  lat: number
  dynasty: string
  material: string
  engineeringFeature: string
  totalLength: number | null
  imageSrc: string | null
  imageAlt: string
  description: string
}

interface RelayLink {
  id: string
  structure: StructureType
  source: RelayPoint
  target: RelayPoint
}

interface StructureSummary {
  structure: StructureType
  count: number
}

interface LayoutPoint extends RelayPoint {
  anchorX: number
  anchorY: number
  x: number
  y: number
  dotRadius: number
}

interface BridgeRelayMapProps {
  items: BridgeDetailItem[]
  catalog: BuildingPointProperties[]
  activeProvince?: string | null
  provinces?: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null
  rivers?: GeoJsonFeatureCollection | null
}

const STRUCTURE_COLORS: Record<StructureType, string> = BRIDGE_STRUCTURE_COLORS

function buildFallbackGeoJson(points: RelayPoint[]): GeoJsonFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: points.map((point) => ({
      type: 'Feature',
      properties: { id: point.id, name: point.name },
      geometry: {
        type: 'Point',
        coordinates: [point.lon, point.lat],
      },
    })),
  }
}

function getFeatureBounds(feature: GeoJSON.Feature): [[number, number], [number, number]] | null {
  const geometry = feature.geometry
  if (!geometry) return null

  const points: Array<[number, number]> = []

  const visit = (value: unknown) => {
    if (!Array.isArray(value)) return
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      points.push([value[0], value[1]])
      return
    }
    value.forEach(visit)
  }

  visit((geometry as { coordinates?: unknown }).coordinates)

  if (points.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  points.forEach(([x, y]) => {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  })

  return [[minX, minY], [maxX, maxY]]
}

function boundsIntersects(
  boundsA: [[number, number], [number, number]],
  boundsB: [[number, number], [number, number]],
) {
  return !(
    boundsA[1][0] < boundsB[0][0] ||
    boundsA[0][0] > boundsB[1][0] ||
    boundsA[1][1] < boundsB[0][1] ||
    boundsA[0][1] > boundsB[1][1]
  )
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export default function BridgeRelayMap({
  items,
  catalog,
  activeProvince = null,
  provinces = null,
  rivers = null,
}: BridgeRelayMapProps) {
  const focusProvince = activeProvince ? normalizeProvinceName(activeProvince) : null

  const { points, links, pointProvinceKeys } = useMemo(() => {
    const catalogByName = new Map<string, BuildingPointProperties>()

    catalog.forEach((item) => {
      const key = normalizeBridgeName(item.name)
      if (!catalogByName.has(key)) {
        catalogByName.set(key, item)
      }
    })

    const measuredPoints = items
      .map((item, index) => {
        const matched = catalogByName.get(normalizeBridgeName(item.name))
        const lon =
          typeof item.longitude === 'number'
            ? item.longitude
            : typeof matched?.longitude === 'number'
              ? matched.longitude
              : null
        const lat =
          typeof item.latitude === 'number'
            ? item.latitude
            : typeof matched?.latitude === 'number'
              ? matched.latitude
              : null

        if (lon === null || lat === null) {
          return null
        }

        return {
          id: item.id || `relay-${index}`,
          name: item.name,
          province: item.province,
          provinceKey: normalizeProvinceName(item.province),
          structure: normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
          span: item.span_m ?? item.total_length_m ?? 12,
          year:
            item.built_year
              ? parseBridgeBuiltYear(item.built_year, item.dynasty)
              : typeof matched?.year_start === 'number'
                ? matched.year_start
                : estimateBridgeYearFromDynasty(item.dynasty),
          lon,
          lat,
          dynasty: item.dynasty,
          material: item.material,
          engineeringFeature: item.engineering_feature ?? '',
          totalLength: item.total_length_m ?? null,
          imageSrc: item.image_src ?? null,
          imageAlt: item.image_alt ?? item.name,
          description: item.archive_intro || item.description || item.archive_story || item.note,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.year - b.year || a.span - b.span)

    const relayLinks: RelayLink[] = []
    const grouped = d3.group(measuredPoints, (item) => item.structure)

    grouped.forEach((group, structure) => {
      group
        .sort((a, b) => a.year - b.year || a.span - b.span)
        .forEach((point, index) => {
          const next = group[index + 1]
          if (!next) return
          relayLinks.push({
            id: `${structure}-${point.id}-${next.id}`,
            structure,
            source: point,
            target: next,
          })
        })
    })

    return {
      points: measuredPoints,
      links: relayLinks,
      pointProvinceKeys: new Set(measuredPoints.map((item) => item.provinceKey).filter(Boolean)),
    }
  }, [catalog, items])

  const filteredPoints = useMemo(() => {
    if (!focusProvince) return points
    return points.filter((item) => item.provinceKey === focusProvince)
  }, [focusProvince, points])

  const structureSummaries = useMemo(() => {
    const source = filteredPoints.length > 0 ? filteredPoints : points
    return d3
      .rollups(
        source,
        (group) => group.length,
        (item) => item.structure,
      )
      .map(([structure, count]) => ({ structure, count }))
      .sort((a, b) => b.count - a.count)
  }, [filteredPoints, points])

  const dominantStructure = structureSummaries[0]?.structure ?? null
  const [activeStructure, setActiveStructure] = useState<StructureType | null>(dominantStructure)
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)

  useEffect(() => {
    if (!activeStructure || !structureSummaries.some((item) => item.structure === activeStructure)) {
      setActiveStructure(dominantStructure)
    }
  }, [activeStructure, dominantStructure, structureSummaries])

  const structureScopedPoints = useMemo(() => {
    if (!activeStructure) return filteredPoints
    const scoped = filteredPoints.filter((item) => item.structure === activeStructure)
    return scoped.length > 0 ? scoped : filteredPoints
  }, [activeStructure, filteredPoints])

  useEffect(() => {
    const fallbackPoint =
      structureScopedPoints.slice().sort((a, b) => b.span - a.span || a.year - b.year)[0] ??
      filteredPoints.slice().sort((a, b) => b.span - a.span || a.year - b.year)[0] ??
      points.slice().sort((a, b) => b.span - a.span || a.year - b.year)[0] ??
      null

    setSelectedPointId((previous) => {
      if (previous && structureScopedPoints.some((item) => item.id === previous)) {
        return previous
      }
      return fallbackPoint?.id ?? null
    })
  }, [filteredPoints, points, structureScopedPoints])

  const selectedPoint =
    structureScopedPoints.find((item) => item.id === selectedPointId) ??
    filteredPoints.find((item) => item.id === selectedPointId) ??
    points.find((item) => item.id === selectedPointId) ??
    structureScopedPoints[0] ??
    filteredPoints[0] ??
    points[0] ??
    null

  const effectiveStructure = selectedPoint?.structure ?? activeStructure ?? dominantStructure
  const activePointIds = new Set(structureScopedPoints.map((item) => item.id))

  const provinceFeatures =
    provinces?.features?.filter((feature) => {
      const key = normalizeProvinceName(feature.properties?.name)
      return key ? pointProvinceKeys.has(key) : false
    }) ?? []

  const spatialSource =
    provinceFeatures.length > 0
      ? ({ ...provinces, features: provinceFeatures } as GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>)
      : buildFallbackGeoJson(points)

  const width = 760
  const height = 560
  const mapPadding = { top: 28, right: 28, bottom: 24, left: 28 }
  const projection = d3.geoMercator().fitExtent(
    [
      [mapPadding.left, mapPadding.top],
      [width - mapPadding.right, height - mapPadding.bottom],
    ],
    spatialSource as d3.GeoPermissibleObjects,
  )
  const path = d3.geoPath(projection)

  const sampleBounds = useMemo(() => {
    if (points.length === 0) return null
    const lons = points.map((item) => item.lon)
    const lats = points.map((item) => item.lat)

    return [
      [Math.min(...lons) - 2.2, Math.min(...lats) - 2.2],
      [Math.max(...lons) + 2.2, Math.max(...lats) + 2.2],
    ] as [[number, number], [number, number]]
  }, [points])

  const visibleRivers = useMemo(() => {
    if (!rivers?.features || !sampleBounds) return []

    return rivers.features
      .map((feature) => ({
        feature,
        bounds: getFeatureBounds(feature),
        order: Number((feature.properties as { ORDER_?: number } | undefined)?.ORDER_ ?? 0),
        hasName: Boolean((feature.properties as { NAME_CH?: string } | undefined)?.NAME_CH),
      }))
      .filter((item) => item.bounds && boundsIntersects(item.bounds, sampleBounds))
      .sort((a, b) => {
        const namedWeight = Number(b.hasName) - Number(a.hasName)
        if (namedWeight !== 0) return namedWeight
        return b.order - a.order
      })
      .slice(0, 16)
      .map((item) => item.feature)
  }, [rivers, sampleBounds])

  const radius = useMemo(
    () =>
      d3
        .scaleSqrt()
        .domain(d3.extent(points, (item) => item.span) as [number, number])
        .range([4.5, 12]),
    [points],
  )

  const layoutPoints = useMemo(() => {
    const nodes = points
      .map((point) => {
        const projected = projection([point.lon, point.lat])
        if (!projected) return null
        const dotRadius = radius(point.span)

        return {
          ...point,
          anchorX: projected[0],
          anchorY: projected[1],
          x: projected[0],
          y: projected[1],
          dotRadius,
        } as LayoutPoint & d3.SimulationNodeDatum
      })
      .filter((node): node is LayoutPoint & d3.SimulationNodeDatum => node !== null)

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'x',
        d3.forceX<LayoutPoint & d3.SimulationNodeDatum>((node) => node.anchorX).strength(0.32),
      )
      .force(
        'y',
        d3.forceY<LayoutPoint & d3.SimulationNodeDatum>((node) => node.anchorY).strength(0.32),
      )
      .force(
        'collide',
        d3
          .forceCollide<LayoutPoint & d3.SimulationNodeDatum>((node) =>
            node.structure === effectiveStructure ? node.dotRadius + 8 : node.dotRadius + 5,
          )
          .iterations(3),
      )
      .stop()

    for (let tick = 0; tick < 180; tick += 1) {
      simulation.tick()
    }

    nodes.forEach((node) => {
      node.x = clamp(node.x ?? node.anchorX, node.dotRadius + 8, width - node.dotRadius - 8)
      node.y = clamp(node.y ?? node.anchorY, node.dotRadius + 8, height - node.dotRadius - 8)
    })

    const focusNodes = nodes.filter((node) => node.structure === effectiveStructure)
    const centerSource = focusNodes.length > 0 ? focusNodes : nodes

    if (centerSource.length > 0) {
      const minX = Math.min(...centerSource.map((node) => node.x))
      const maxX = Math.max(...centerSource.map((node) => node.x))
      const minY = Math.min(...centerSource.map((node) => node.y))
      const maxY = Math.max(...centerSource.map((node) => node.y))
      const currentCenterX = (minX + maxX) / 2
      const currentCenterY = (minY + maxY) / 2
      const shiftX = width / 2 - currentCenterX
      const shiftY = height / 2 + 10 - currentCenterY

      nodes.forEach((node) => {
        node.x = clamp(node.x + shiftX, node.dotRadius + 8, width - node.dotRadius - 8)
        node.y = clamp(node.y + shiftY * 0.42, node.dotRadius + 8, height - node.dotRadius - 8)
      })
    }

    return nodes
  }, [effectiveStructure, height, points, projection, radius, width])

  const pointById = useMemo(() => new Map(layoutPoints.map((point) => [point.id, point])), [layoutPoints])

  const visibleLinks = useMemo(() => {
    if (!effectiveStructure) return []
    return links.filter((link) => link.structure === effectiveStructure)
  }, [effectiveStructure, links])

  const relaySeries = useMemo(() => {
    if (!effectiveStructure) return []
    return points
      .filter((point) => point.structure === effectiveStructure)
      .slice()
      .sort((a, b) => a.year - b.year || a.span - b.span)
  }, [effectiveStructure, points])

  const relayExcerpt = useMemo(() => {
    if (relaySeries.length <= 7) return relaySeries
    const selectedIndex = selectedPoint ? relaySeries.findIndex((item) => item.id === selectedPoint.id) : -1

    if (selectedIndex === -1) {
      return relaySeries.slice(0, 7)
    }

    const start = clamp(selectedIndex - 3, 0, Math.max(0, relaySeries.length - 7))
    return relaySeries.slice(start, start + 7)
  }, [relaySeries, selectedPoint])

  const labelPoints = useMemo(() => {
    const labels: LayoutPoint[] = []
    if (selectedPoint) {
      const target = pointById.get(selectedPoint.id)
      if (target) labels.push(target)
    }

    relayExcerpt.forEach((item) => {
      const target = pointById.get(item.id)
      if (!target || labels.some((label) => label.id === target.id)) return
      labels.push(target)
    })

    return labels.slice(0, 6)
  }, [pointById, relayExcerpt, selectedPoint])

  const longestBridge = filteredPoints
    .slice()
    .sort((a, b) => b.span - a.span || (b.totalLength ?? 0) - (a.totalLength ?? 0))[0]

  const relayStart = relaySeries[0]
  const relayEnd = relaySeries[relaySeries.length - 1]

  return (
    <div className="bridge-relay-map">
      <section className="bridge-relay-map__canvas">
        <div className="bridge-relay-map__canvas-head">
          <div>
            <p className="bridge-relay-map__canvas-kicker">Geo Relay</p>
            <h4>地图定位 + 节点避让 + 结构接力链</h4>
          </div>
          <p className="bridge-relay-map__canvas-meta">
            {focusProvince ? `${formatProvinceLabel(focusProvince)}样本` : '全国样本'} ·
            {effectiveStructure ? ` ${formatBridgeFamilyLabel(effectiveStructure)}` : ' 桥型'}
          </p>
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} className="bridge-relay-map__svg" aria-label="桥梁空间接力地图">
          <defs>
            <radialGradient id="bridge-relay-glow" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.84)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            <clipPath id="bridge-relay-clip">
              <rect x="14" y="14" width={width - 28} height={height - 28} rx="18" />
            </clipPath>
          </defs>

          <rect x="0" y="0" width={width} height={height} rx="22" fill="rgba(255,255,255,0.56)" />
          <rect x="14" y="14" width={width - 28} height={height - 28} rx="18" fill="url(#bridge-relay-glow)" />

          {provinceFeatures.map((feature, index) => {
            const featureProvince = normalizeProvinceName(feature.properties?.name)
            const isActive = !focusProvince || featureProvince === focusProvince

            return (
              <path
                key={`province-${feature.properties?.adcode ?? index}`}
                d={path(feature as d3.GeoPermissibleObjects) ?? ''}
                className={`bridge-relay-map__province${isActive ? ' is-active' : ''}`}
              />
            )
          })}

          <g clipPath="url(#bridge-relay-clip)">
            {visibleRivers.map((feature, index) => (
              <path
                key={`river-${index}`}
                d={path(feature as d3.GeoPermissibleObjects) ?? ''}
                className="bridge-relay-map__river"
              />
            ))}

            {layoutPoints.map((point) => {
              const distance = Math.hypot(point.x - point.anchorX, point.y - point.anchorY)
              if (distance < 2.8) return null

              return (
                <line
                  key={`leader-${point.id}`}
                  x1={point.anchorX}
                  y1={point.anchorY}
                  x2={point.x}
                  y2={point.y}
                  className="bridge-relay-map__leader"
                />
              )
            })}

            {visibleLinks.map((link) => {
              const source = pointById.get(link.source.id)
              const target = pointById.get(link.target.id)
              if (!source || !target) return null

              const sourceActive = activePointIds.has(source.id)
              const targetActive = activePointIds.has(target.id)
              const isFocused = sourceActive || targetActive || !focusProvince
              const controlX = (source.x + target.x) / 2
              const controlY = Math.min(source.y, target.y) - Math.max(16, Math.abs(source.x - target.x) * 0.1)

              return (
                <path
                  key={link.id}
                  d={`M ${source.x} ${source.y} Q ${controlX} ${controlY} ${target.x} ${target.y}`}
                  stroke={STRUCTURE_COLORS[link.structure]}
                  strokeOpacity={isFocused ? 0.4 : 0.12}
                  strokeWidth={isFocused ? 2.3 : 1.1}
                  fill="none"
                  className="bridge-relay-map__link"
                />
              )
            })}

            {layoutPoints.map((point) => {
              const isStructureActive = point.structure === effectiveStructure
              const isProvinceActive = !focusProvince || point.provinceKey === focusProvince
              const isSelected = selectedPoint?.id === point.id

              return (
                <g
                  key={point.id}
                  transform={`translate(${point.x}, ${point.y})`}
                  className={`bridge-relay-map__point${isSelected ? ' is-selected' : ''}`}
                  onMouseEnter={() => {
                    setSelectedPointId(point.id)
                    setActiveStructure(point.structure)
                  }}
                  onClick={() => {
                    setSelectedPointId(point.id)
                    setActiveStructure(point.structure)
                  }}
                >
                  <circle
                    r={point.dotRadius + (isSelected ? 8 : 4)}
                    fill={STRUCTURE_COLORS[point.structure]}
                    opacity={isProvinceActive && isStructureActive ? 0.16 : 0.05}
                  />
                  <circle
                    r={point.dotRadius}
                    fill={STRUCTURE_COLORS[point.structure]}
                    fillOpacity={isProvinceActive ? (isStructureActive ? 0.9 : 0.34) : 0.14}
                    stroke="rgba(247, 241, 225, 0.96)"
                    strokeWidth={isSelected ? 2.3 : 1.1}
                  >
                    <title>{`${point.name} · ${point.dynasty} · 跨径 ${point.span.toFixed(1)}m`}</title>
                  </circle>
                </g>
              )
            })}

            {labelPoints.map((point) => (
              <text
                key={`label-${point.id}`}
                x={point.x + point.dotRadius + 6}
                y={point.y + 3}
                className="bridge-relay-map__label"
              >
                {point.name}
              </text>
            ))}
          </g>
        </svg>
      </section>

      <div className="bridge-relay-map__panel">
        <div className="bridge-relay-map__panel-main">
          <div className="bridge-relay-map__structure-tabs">
            {structureSummaries.map((item) => (
              <button
                key={item.structure}
                type="button"
                className={`bridge-relay-map__structure-btn${item.structure === effectiveStructure ? ' is-active' : ''}`}
                onClick={() => setActiveStructure(item.structure)}
              >
                <i style={{ background: STRUCTURE_COLORS[item.structure] }} />
                <span>{formatBridgeFamilyLabel(item.structure)}</span>
                <em>{item.count}</em>
              </button>
            ))}
          </div>

          <div className="bridge-relay-map__focus">
            <p className="bridge-relay-map__focus-kicker">
              {focusProvince ? formatProvinceLabel(focusProvince) : '全国桥梁视野'}
            </p>
            <h4 className="bridge-relay-map__focus-title">{selectedPoint?.name ?? '桥梁空间接力'}</h4>

            {selectedPoint?.imageSrc ? (
              <img
                className="bridge-relay-map__focus-image"
                src={selectedPoint.imageSrc}
                alt={selectedPoint.imageAlt}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="bridge-relay-map__focus-image bridge-relay-map__focus-image--placeholder">
                <span>{selectedPoint ? formatBridgeFamilyLabel(selectedPoint.structure) : '桥梁'}</span>
              </div>
            )}

            {selectedPoint ? (
              <>
                <div className="bridge-relay-map__focus-tags">
                  <span>{selectedPoint.dynasty}</span>
                  <span>{selectedPoint.province}</span>
                  <span>{formatBridgeFamilyLabel(selectedPoint.structure)}</span>
                  <span>{selectedPoint.material}</span>
                </div>

                <dl className="bridge-relay-map__focus-metrics">
                  <div>
                    <dt>跨径</dt>
                    <dd>{selectedPoint.span.toFixed(1)}m</dd>
                  </div>
                  <div>
                    <dt>年代</dt>
                    <dd>{selectedPoint.year}</dd>
                  </div>
                  <div>
                    <dt>全长</dt>
                    <dd>{selectedPoint.totalLength ? `${selectedPoint.totalLength.toFixed(0)}m` : '未标注'}</dd>
                  </div>
                </dl>

                <p className="bridge-relay-map__focus-desc">
                  {selectedPoint.engineeringFeature || selectedPoint.description || '当前桥例的工程说明正在补充。'}
                </p>
              </>
            ) : null}
          </div>
        </div>

        <div className="bridge-relay-map__panel-side">
          <div className="bridge-relay-map__relay-card">
            <div className="bridge-relay-map__relay-head">
              <p>Relay Chain</p>
              <strong>{relayStart && relayEnd ? `${relayStart.year} - ${relayEnd.year}` : '暂无接力链'}</strong>
            </div>

            <ol className="bridge-relay-map__relay-list">
              {relayExcerpt.map((item) => (
                <li
                  key={item.id}
                  className={item.id === selectedPoint?.id ? 'is-active' : ''}
                  onMouseEnter={() => setSelectedPointId(item.id)}
                  onClick={() => setSelectedPointId(item.id)}
                >
                  <span>{item.year}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.province}</small>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="bridge-relay-map__summary">
            <div>
              <span>当前样本</span>
              <strong>{filteredPoints.length} 座</strong>
            </div>
            <div>
              <span>接力桥型</span>
              <strong>{effectiveStructure ? formatBridgeFamilyLabel(effectiveStructure) : '待补充'}</strong>
            </div>
            <div>
              <span>最大跨径</span>
              <strong>{longestBridge ? `${longestBridge.name} · ${longestBridge.span.toFixed(1)}m` : '待补充'}</strong>
            </div>
            <div>
              <span>时间覆盖</span>
              <strong>{relayStart && relayEnd ? `${relayStart.year} - ${relayEnd.year}` : '待补充'}</strong>
            </div>
          </div>
        </div>
      </div>

      <p className="bridge-relay-map__note">
        地图中的细线表示桥点从真实位置到避让后节点的位置映射，彩色曲线只展示当前桥型的接力链，下面同步给出桥型切换、桥例说明与接力序列。
      </p>
    </div>
  )
}
