import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type {
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
  YamenTimeMachineData,
} from '../../types/data'

interface YamenTimeMachineProps {
  data: YamenTimeMachineData
  provinces: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  activeFeaturedSiteId: string
  onSelectFeaturedSite: (siteId: string) => void
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>
type EventRecord = YamenTimeMachineData['events'][number]

const TYPE_ORDER = ['县', '州', '厅', '府', '长官司', '羁縻州', '土司', '安抚司', '宣抚司'] as const

const TYPE_COLORS: Record<string, string> = {
  县: '#5A8C66',
  州: '#447A8A',
  厅: '#4C6B9C',
  府: '#8A5B44',
  长官司: '#786B59',
  羁縻州: '#8A6B8E',
  土司: '#7E756A',
  安抚司: '#8B7355',
  宣抚司: '#716091',
}

const STATUS_ORDER = ['active', 'renamed', 'moved', 'abolished', 'historical'] as const

const STATUS_LABELS: Record<string, string> = {
  active: '在置',
  historical: '历史段',
  abolished: '终止',
  moved: '迁治',
  renamed: '更名',
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  established: '设置',
  abolished: '建制终止',
  moved: '迁治',
  renamed: '更名',
}

const EVENT_TYPE_COLORS: Record<string, { border: string; background: string; text: string }> = {
  established: {
    border: 'rgba(90, 140, 102, 0.35)',
    background: 'rgba(90, 140, 102, 0.10)',
    text: '#395d43',
  },
  abolished: {
    border: 'rgba(138, 91, 68, 0.32)',
    background: 'rgba(138, 91, 68, 0.11)',
    text: '#734632',
  },
  moved: {
    border: 'rgba(68, 122, 138, 0.34)',
    background: 'rgba(68, 122, 138, 0.10)',
    text: '#356373',
  },
  renamed: {
    border: 'rgba(76, 107, 156, 0.30)',
    background: 'rgba(76, 107, 156, 0.10)',
    text: '#425a84',
  },
}

const MAP_WIDTH = 980
const MAP_HEIGHT = 640
const MAP_EXTENT: [[number, number], [number, number]] = [
  [30, 46],
  [MAP_WIDTH - 30, MAP_HEIGHT - 18],
]
const EVENT_WINDOW_RADIUS = 24
const EVENT_GROUP_LIMIT = 6
const EVENT_ITEM_PREVIEW_LIMIT = 4
const HEMISPHERE_AREA = 2 * Math.PI
const HAINAN_ISLAND_LATITUDE_CUTOFF = 16

function reverseRing(ring: GeoJSON.Position[]) {
  return [...ring].reverse()
}

function maxLatitudeFromPolygon(polygon: GeoJSON.Position[][]) {
  return Math.max(...polygon.flat().map((position) => position[1]))
}

function pruneSouthernIslands(feature: ProvinceFeature): ProvinceFeature {
  if (feature.properties.name !== '海南省') {
    return feature
  }

  if (feature.geometry.type !== 'MultiPolygon') {
    return feature
  }

  return {
    ...feature,
    geometry: {
      ...feature.geometry,
      coordinates: feature.geometry.coordinates.filter(
        (polygon) => maxLatitudeFromPolygon(polygon) >= HAINAN_ISLAND_LATITUDE_CUTOFF,
      ),
    },
  }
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

function toYearRange(data: YamenTimeMachineData) {
  const minYear = data.year_range.min
  const maxYear = data.year_range.max
  if (typeof minYear === 'number' && typeof maxYear === 'number' && minYear <= maxYear) {
    return { min: minYear, max: maxYear }
  }

  const years = data.records
    .flatMap((record) => [record.start_year, record.end_year])
    .filter((value): value is number => typeof value === 'number')

  if (years.length === 0) {
    return { min: 1300, max: 1915 }
  }

  return { min: Math.min(...years), max: Math.max(...years) }
}

function formatStatus(status: string) {
  return STATUS_LABELS[status] ?? status
}

function formatEventType(eventType: string) {
  return EVENT_TYPE_LABELS[eventType] ?? '事件'
}

function formatYear(year: number) {
  if (year < 0) return `前${Math.abs(year)}`
  return `${year}`
}

function formatYearRange(startYear: number | null, endYear: number | null) {
  if (typeof startYear !== 'number' && typeof endYear !== 'number') return '年代待补'
  return `${typeof startYear === 'number' ? formatYear(startYear) : '?'} - ${
    typeof endYear === 'number' ? formatYear(endYear) : '今'
  }`
}

function buildYearMarks(data: YamenTimeMachineData) {
  const range = toYearRange(data)
  const featuredIds = new Set((data.featured_sites ?? []).map((site) => site.id))
  const marks = new Set<number>()
  const step = range.max - range.min > 1800 ? 25 : 10

  for (let year = Math.floor(range.min / step) * step; year <= range.max; year += step) {
    marks.add(year)
  }

  data.records.forEach((record) => {
    if (record.featured_site_ids?.some((id) => featuredIds.has(id))) {
      if (typeof record.start_year === 'number') marks.add(record.start_year)
      if (typeof record.end_year === 'number') marks.add(record.end_year)
    }
  })

  data.events.forEach((event) => {
    if (event.featured_site_ids?.some((id) => featuredIds.has(id))) {
      marks.add(event.year)
    }
  })

  return [...marks].sort((left, right) => left - right)
}

function getEventTypeStyle(eventType: string) {
  return (
    EVENT_TYPE_COLORS[eventType] ?? {
      border: 'rgba(26, 22, 18, 0.14)',
      background: 'rgba(255, 255, 255, 0.72)',
      text: '#403930',
    }
  )
}

function hasBrokenEventTitle(title: string) {
  return !title.trim() || /[?？]{2,}/.test(title)
}

function formatEventTitle(
  event: Pick<EventRecord, 'event_type' | 'site_id' | 'title' | 'featured_site_ids'>,
  siteName?: string,
  featureNameById?: Map<string, string>,
) {
  if (!hasBrokenEventTitle(event.title)) {
    return event.title
  }

  const featuredName =
    event.featured_site_ids
      ?.map((featureId) => featureNameById?.get(featureId) ?? '')
      .find((value) => value.trim().length > 0) ?? ''
  const baseName = siteName?.trim() || featuredName || event.site_id
  return `${baseName}${formatEventType(event.event_type)}`
}

function sortTypes(values: string[]) {
  return values.slice().sort((left, right) => {
    const leftIndex = TYPE_ORDER.indexOf(left as (typeof TYPE_ORDER)[number])
    const rightIndex = TYPE_ORDER.indexOf(right as (typeof TYPE_ORDER)[number])
    const safeLeft = leftIndex === -1 ? 999 : leftIndex
    const safeRight = rightIndex === -1 ? 999 : rightIndex
    if (safeLeft !== safeRight) return safeLeft - safeRight
    return left.localeCompare(right, 'zh-CN')
  })
}

export default function YamenTimeMachine({
  data,
  provinces,
  activeFeaturedSiteId,
  onSelectFeaturedSite,
}: YamenTimeMachineProps) {
  const [playing, setPlaying] = useState(false)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const yearMarks = useMemo(() => buildYearMarks(data), [data])
  const [yearIndex, setYearIndex] = useState(0)

  const year = yearMarks[yearIndex] ?? toYearRange(data).min
  const selectedFeature = data.featured_sites?.find((site) => site.id === activeFeaturedSiteId) ?? null

  useEffect(() => {
    setYearIndex(0)
  }, [yearMarks.length])

  useEffect(() => {
    if (!playing || yearMarks.length <= 1) return
    const timer = window.setInterval(() => {
      setYearIndex((current) => (current >= yearMarks.length - 1 ? 0 : current + 1))
    }, 680)
    return () => window.clearInterval(timer)
  }, [playing, yearMarks.length])

  const mainlandGeo = useMemo(() => {
    return {
      type: 'FeatureCollection',
      features: provinces.features
        .filter((feature) => {
          const properties = feature.properties
          return properties.level === 'province' && properties.adcode < 710000
        })
        .map((feature) => pruneSouthernIslands(feature as ProvinceFeature))
        .map((feature) => normalizeProvinceFeature(feature as ProvinceFeature)),
    } as GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  }, [provinces])

  const projection = useMemo(() => {
    return d3.geoMercator().fitExtent(MAP_EXTENT, mainlandGeo as never)
  }, [mainlandGeo])

  const path = useMemo(() => d3.geoPath(projection), [projection])

  const allTypes = useMemo(
    () => sortTypes(Array.from(new Set(data.records.map((record) => record.level).filter(Boolean)))),
    [data.records],
  )

  const allStatus = useMemo(() => {
    const values = Array.from(new Set(data.records.map((record) => record.status).filter(Boolean)))
    return [
      ...STATUS_ORDER.filter((value) => values.includes(value)),
      ...values.filter((value) => !STATUS_ORDER.includes(value as (typeof STATUS_ORDER)[number])),
    ]
  }, [data.records])

  const visibleRecords = useMemo(() => {
    return data.records
      .filter((record) => {
        if (typeof record.lon !== 'number' || typeof record.lat !== 'number') return false
        const startYear = typeof record.start_year === 'number' ? record.start_year : year
        const endYear = typeof record.end_year === 'number' ? record.end_year : year
        if (year < startYear || year > endYear) return false
        if (typeFilter !== 'all' && record.level !== typeFilter) return false
        if (statusFilter !== 'all' && record.status !== statusFilter) return false
        return true
      })
      .sort((left, right) => {
        const leftIndex = TYPE_ORDER.indexOf(left.level as (typeof TYPE_ORDER)[number])
        const rightIndex = TYPE_ORDER.indexOf(right.level as (typeof TYPE_ORDER)[number])
        return (leftIndex === -1 ? 999 : leftIndex) - (rightIndex === -1 ? 999 : rightIndex)
      })
  }, [data.records, statusFilter, typeFilter, year])

  const selectedLineageRecords = useMemo(() => {
    if (!selectedFeature) return []

    return data.records.filter((record) => {
      if (!record.featured_site_ids?.includes(selectedFeature.id)) return false
      const startYear = typeof record.start_year === 'number' ? record.start_year : year
      const endYear = typeof record.end_year === 'number' ? record.end_year : year
      return year >= startYear && year <= endYear
    })
  }, [data.records, selectedFeature, year])

  const projectedRecords = useMemo(() => {
    return visibleRecords
      .map((record) => {
        const point = projection([record.lon as number, record.lat as number])
        if (!point) return null
        return {
          ...record,
          x: point[0],
          y: point[1],
        }
      })
      .filter((record): record is typeof visibleRecords[number] & { x: number; y: number } => record !== null)
  }, [projection, visibleRecords])

  const backgroundPoints = useMemo(
    () => projectedRecords.filter((record) => !record.featured_site_ids || record.featured_site_ids.length === 0),
    [projectedRecords],
  )

  const featuredPoints = useMemo(
    () => projectedRecords.filter((record) => record.featured_site_ids && record.featured_site_ids.length > 0),
    [projectedRecords],
  )

  const selectedPoints = useMemo(
    () => featuredPoints.filter((record) => record.featured_site_ids?.includes(activeFeaturedSiteId)),
    [activeFeaturedSiteId, featuredPoints],
  )

  const focusEvents = useMemo(() => {
    const candidateEvents = selectedFeature
      ? data.events.filter((event) => event.featured_site_ids?.includes(selectedFeature.id))
      : data.events

    const scoped = candidateEvents
      .filter((event) => Math.abs(event.year - year) <= EVENT_WINDOW_RADIUS)
      .sort((left, right) => {
        const distance = Math.abs(left.year - year) - Math.abs(right.year - year)
        if (distance !== 0) return distance
        return left.year - right.year
      })

    if (scoped.length > 0) {
      return scoped.slice(0, 18)
    }

    return data.events
      .filter((event) => Math.abs(event.year - year) <= EVENT_WINDOW_RADIUS)
      .sort((left, right) => Math.abs(left.year - year) - Math.abs(right.year - year))
      .slice(0, 18)
  }, [data.events, selectedFeature, year])

  const recentEventGroups = useMemo(() => {
    const grouped = new Map<number, EventRecord[]>()

    focusEvents.forEach((event) => {
      const current = grouped.get(event.year) ?? []
      current.push(event)
      grouped.set(event.year, current)
    })

    return Array.from(grouped.entries())
      .sort((left, right) => Math.abs(left[0] - year) - Math.abs(right[0] - year))
      .slice(0, EVENT_GROUP_LIMIT)
      .map(([eventYear, items]) => ({
        year: eventYear,
        count: items.length,
        preview: items.slice(0, EVENT_ITEM_PREVIEW_LIMIT),
        hiddenCount: Math.max(0, items.length - EVENT_ITEM_PREVIEW_LIMIT),
      }))
  }, [focusEvents, year])

  const nameBySiteId = useMemo(() => {
    const map = new Map<string, string>()
    data.records.forEach((record) => {
      map.set(record.site_id, record.name)
    })
    return map
  }, [data.records])

  const featureNameById = useMemo(() => {
    const map = new Map<string, string>()
    ;(data.featured_sites ?? []).forEach((site) => {
      map.set(site.id, site.name)
    })
    return map
  }, [data.featured_sites])

  const typeStats = useMemo(() => {
    const counts = new Map<string, number>()
    visibleRecords.forEach((record) => {
      counts.set(record.level, (counts.get(record.level) ?? 0) + 1)
    })

    return sortTypes(Array.from(counts.keys()))
      .map((type) => ({
        type,
        count: counts.get(type) ?? 0,
        color: TYPE_COLORS[type] ?? '#7E756A',
      }))
      .filter((item) => item.count > 0)
      .slice(0, 8)
  }, [visibleRecords])

  const selectedCurrentRecord = selectedLineageRecords
    .slice()
    .sort((left, right) => (right.start_year ?? -9999) - (left.start_year ?? -9999))[0]

  return (
    <div className="yamen-time-machine">
      <div className="yamen-time-machine__head">
        <p className="yamen-time-machine__kicker">Installation · County Network Time Machine</p>
        <h4 className="yamen-time-machine__title">县治网络时光机</h4>
        <p className="yamen-time-machine__desc">
          以 CHGIS 县级时序点为底层网络，把精选县衙样本叠加到全国治所演变上。看的是一座县衙，也是在看它背后的行政网络如何铺开、迁移与延续。
        </p>
      </div>

      {(data.featured_sites ?? []).length > 0 ? (
        <div className="yamen-time-machine__feature-tabs" role="tablist" aria-label="精选县衙切换">
          {(data.featured_sites ?? []).map((site) => {
            const isActive = site.id === activeFeaturedSiteId
            return (
              <button
                key={site.id}
                type="button"
                className={`yamen-time-machine__feature-tab${isActive ? ' is-active' : ''}`}
                onClick={() => onSelectFeaturedSite(site.id)}
              >
                <span>{site.name}</span>
                <strong>{site.province}</strong>
              </button>
            )
          })}
        </div>
      ) : null}

      <div className="yamen-time-machine__controls">
        <button
          type="button"
          className="yamen-time-machine__play"
          onClick={() => setPlaying((value) => !value)}
        >
          {playing ? '暂停' : '播放'}
        </button>

        <label className="yamen-time-machine__slider-wrap">
          <span>{`当前年份 ${formatYear(year)}`}</span>
          <input
            className="yamen-time-machine__slider"
            type="range"
            min={0}
            max={Math.max(0, yearMarks.length - 1)}
            value={yearIndex}
            onChange={(event) => {
              setPlaying(false)
              setYearIndex(Number(event.target.value))
            }}
          />
        </label>

        <label className="yamen-time-machine__select-wrap">
          <span>建制类型</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">全部</option>
            {allTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="yamen-time-machine__select-wrap">
          <span>状态</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">全部</option>
            {allStatus.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="yamen-time-machine__layout">
        <div className="yamen-time-machine__map-wrap">
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="yamen-time-machine__svg"
            role="img"
            aria-label="中国县治网络时光机地图"
          >
            <defs>
              <linearGradient id="yamenMapBg" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
                <stop offset="100%" stopColor="rgba(238,230,210,0.88)" />
              </linearGradient>
            </defs>

            <rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#yamenMapBg)" />

            <g>
              {mainlandGeo.features.map((feature) => (
                <path
                  key={feature.properties.adcode}
                  d={path(feature as never) ?? ''}
                  className="yamen-time-machine__province"
                />
              ))}
            </g>

            <g>
              {backgroundPoints.map((record) => {
                const color = TYPE_COLORS[record.level] ?? '#7E756A'
                const radius = record.status === 'active' ? 2.65 : 2.1
                return (
                  <circle
                    key={`${record.site_id}-${year}`}
                    cx={record.x}
                    cy={record.y}
                    r={radius}
                    fill={color}
                    fillOpacity={record.status === 'active' ? 0.42 : 0.24}
                    className="yamen-time-machine__point yamen-time-machine__point--network"
                  />
                )
              })}
            </g>

            <g>
              {featuredPoints.map((record) => {
                const color = TYPE_COLORS[record.level] ?? '#7E756A'
                const isSelected = record.featured_site_ids?.includes(activeFeaturedSiteId)
                const targetFeatureId = isSelected
                  ? activeFeaturedSiteId
                  : record.featured_site_ids?.[0] ?? activeFeaturedSiteId

                return (
                  <g
                    key={`${record.site_id}-${year}`}
                    className={`yamen-time-machine__featured${isSelected ? ' is-selected' : ''}`}
                    onClick={() => onSelectFeaturedSite(targetFeatureId)}
                  >
                    <circle
                      cx={record.x}
                      cy={record.y}
                      r={isSelected ? 10.8 : 8.6}
                      fill="rgba(255,255,255,0.16)"
                      stroke={color}
                      strokeOpacity={isSelected ? 0.72 : 0.34}
                      strokeWidth={isSelected ? 2.4 : 1.6}
                    />
                    <circle
                      cx={record.x}
                      cy={record.y}
                      r={isSelected ? 5.6 : 4.8}
                      fill={color}
                      fillOpacity={0.96}
                      stroke="rgba(26,22,18,0.64)"
                      strokeWidth={1}
                      className="yamen-time-machine__point"
                    >
                      <title>{`${record.name}｜${record.level}｜${formatYearRange(
                        record.start_year,
                        record.end_year,
                      )}`}</title>
                    </circle>
                  </g>
                )
              })}
            </g>

            {selectedPoints.slice(0, 1).map((record) => (
              <g key={`label-${record.site_id}`}>
                <line
                  x1={record.x + 10}
                  x2={record.x + 60}
                  y1={record.y - 10}
                  y2={record.y - 28}
                  stroke="rgba(61,51,41,0.54)"
                  strokeWidth="1.2"
                />
                <text x={record.x + 66} y={record.y - 32} className="yamen-time-machine__focus-label">
                  {selectedFeature?.name ?? record.name}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <aside className="yamen-time-machine__panel">
          {selectedFeature ? (
            <div className="yamen-time-machine__focus-card">
              <p className="yamen-time-machine__focus-kicker">精选样本</p>
              <h5>{selectedFeature.name}</h5>
              <p>{selectedFeature.description}</p>
              <div className="yamen-time-machine__focus-meta">
                <span>{selectedFeature.emphasis}</span>
                {selectedCurrentRecord ? (
                  <strong>
                    {`${selectedCurrentRecord.level} · ${formatYearRange(
                      selectedCurrentRecord.start_year,
                      selectedCurrentRecord.end_year,
                    )}`}
                  </strong>
                ) : (
                  <strong>当前年份暂无对应县治记录</strong>
                )}
                {selectedCurrentRecord?.present_location ? (
                  <em>{selectedCurrentRecord.present_location}</em>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="yamen-time-machine__stats">
            <div>
              <span>可见节点</span>
              <strong>{projectedRecords.length}</strong>
            </div>
            <div>
              <span>精选关联</span>
              <strong>{selectedLineageRecords.length}</strong>
            </div>
            <div>
              <span>窗口事件</span>
              <strong>{focusEvents.length}</strong>
            </div>
          </div>

          <div className="yamen-time-machine__chips">
            {typeStats.length > 0 ? (
              typeStats.map((item) => (
                <span key={item.type} style={{ borderColor: item.color }}>
                  {`${item.type} ${item.count}`}
                </span>
              ))
            ) : (
              <span>当前筛选下暂无节点</span>
            )}
          </div>

          <div className="yamen-time-machine__events">
            <h5>{`事件窗口（±${EVENT_WINDOW_RADIUS}年）`}</h5>
            {recentEventGroups.length > 0 ? (
              <div className="yamen-time-machine__event-groups">
                {recentEventGroups.map((group) => (
                  <section key={group.year} className="yamen-time-machine__event-group">
                    <div className="yamen-time-machine__event-group-head">
                      <strong>{formatYear(group.year)}</strong>
                      <span>{`${group.count} 条`}</span>
                    </div>

                    <ul>
                      {group.preview.map((event, index) => {
                        const eventStyle = getEventTypeStyle(event.event_type)
                        const siteName =
                          nameBySiteId.get(event.site_id) ??
                          event.featured_site_ids
                            ?.map((featureId) => featureNameById.get(featureId) ?? '')
                            .find((value) => value.trim().length > 0)

                        return (
                          <li key={`${event.site_id}-${event.year}-${index}`}>
                            <span
                              className="yamen-time-machine__event-tag"
                              style={{
                                borderColor: eventStyle.border,
                                background: eventStyle.background,
                                color: eventStyle.text,
                              }}
                            >
                              {formatEventType(event.event_type)}
                            </span>
                            <div className="yamen-time-machine__event-copy">
                              <p>{formatEventTitle(event, siteName, featureNameById)}</p>
                              <small>
                                {siteName ?? event.site_id}
                                {event.source ? ` · ${event.source}` : ''}
                              </small>
                            </div>
                          </li>
                        )
                      })}
                    </ul>

                    {group.hiddenCount > 0 ? (
                      <p className="yamen-time-machine__event-more">
                        {`其余 ${group.hiddenCount} 条同年事件已折叠`}
                      </p>
                    ) : null}
                  </section>
                ))}
              </div>
            ) : (
              <p className="yamen-time-machine__empty">当前年份窗口内暂无事件。</p>
            )}
          </div>

          <p className="yamen-time-machine__meta">
            {`时间范围 ${formatYear(yearMarks[0] ?? year)} - ${formatYear(
              yearMarks[yearMarks.length - 1] ?? year,
            )}`}
          </p>
        </aside>
      </div>
    </div>
  )
}
