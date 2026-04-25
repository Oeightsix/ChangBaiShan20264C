import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type {
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
  YamenTimeMachineData,
} from '../../types/data'

interface YamenTimeMachineProps {
  data: YamenTimeMachineData
  provinces: GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>
  activeSiteId: string
  onSelectSite: (siteId: string) => void
  expandLabel?: string
  onExpand?: () => void
  initialYear?: number
  initialTypeFilter?: string
  initialStatusFilter?: string
}

type ProvinceFeature = GeoJSON.Feature<GeoJSON.Geometry, ChinaProvinceFeatureProperties>
type TimeMachineRecord = YamenTimeMachineData['records'][number]
type EventRecord = YamenTimeMachineData['events'][number]

const TYPE_GROUPS = [
  {
    id: 'county',
    label: '县级治所',
    shortLabel: '县治',
    types: ['县', '侨县'],
    color: '#5A8C66',
  },
  {
    id: 'prefecture',
    label: '州厅府治',
    shortLabel: '州府',
    types: ['州', '厅', '府', '军', '监'],
    color: '#447A8A',
  },
  {
    id: 'native',
    label: '土司羁縻',
    shortLabel: '土司',
    types: ['土司', '土州', '羁縻州', '长官司', '安抚司', '宣抚司', '宣慰司', '御夷州', '部', '赕', '甸', '诏'],
    color: '#8A6B8E',
  },
  {
    id: 'military',
    label: '军卫屯所',
    shortLabel: '军卫',
    types: ['卫', '所', '千户', '千户所', '城', '寨', '砦', '亭'],
    color: '#8A5B44',
  },
  {
    id: 'enfeoffment',
    label: '封国侯国',
    shortLabel: '封国',
    types: ['国', '侯国'],
    color: '#4C6B9C',
  },
  {
    id: 'other',
    label: '其他建制',
    shortLabel: '其他',
    types: [],
    color: '#7E756A',
  },
] as const
type TypeGroup = (typeof TYPE_GROUPS)[number]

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

const TYPE_GROUP_ORDER = TYPE_GROUPS.map((group) => group.id)
const TYPE_GROUP_BY_ID = new Map<string, TypeGroup>(TYPE_GROUPS.map((group) => [group.id, group]))
const TYPE_GROUP_BY_RAW = new Map<string, TypeGroup>()

TYPE_GROUPS.forEach((group) => {
  group.types.forEach((type) => {
    TYPE_GROUP_BY_RAW.set(type, group)
  })
})

const STATUS_ORDER = ['active', 'renamed', 'moved', 'abolished', 'historical'] as const

const STATUS_LABELS: Record<string, string> = {
  active: '在治',
  historical: '历史段',
  abolished: '终止',
  moved: '迁治',
  renamed: '更名',
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  established: '设置',
  abolished: '废止',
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
  if (year < 0) return `前 ${Math.abs(year)}`
  return `${year}`
}

function formatYearRange(startYear: number | null, endYear: number | null) {
  if (typeof startYear !== 'number' && typeof endYear !== 'number') return '年代待补'
  return `${typeof startYear === 'number' ? formatYear(startYear) : '?'} - ${
    typeof endYear === 'number' ? formatYear(endYear) : '未定'
  }`
}

function buildYearMarks(data: YamenTimeMachineData, activeSiteId: string) {
  const range = toYearRange(data)
  const marks = new Set<number>()
  const step = range.max - range.min > 1800 ? 25 : 10
  const selectedRecord = data.records.find((record) => record.site_id === activeSiteId) ?? null
  const selectedFeatureId = selectedRecord?.featured_site_ids?.[0] ?? null

  for (let year = Math.floor(range.min / step) * step; year <= range.max; year += step) {
    marks.add(year)
  }

  data.records.forEach((record) => {
    if (
      record.site_id === activeSiteId ||
      (selectedFeatureId && record.featured_site_ids?.includes(selectedFeatureId))
    ) {
      if (typeof record.start_year === 'number') marks.add(record.start_year)
      if (typeof record.end_year === 'number') marks.add(record.end_year)
    }
  })

  data.events.forEach((event) => {
    if (
      event.site_id === activeSiteId ||
      (selectedFeatureId && event.featured_site_ids?.includes(selectedFeatureId))
    ) {
      marks.add(event.year)
    }
  })

  return [...marks].sort((left, right) => left - right)
}

function findNearestYearIndex(yearMarks: number[], targetYear: number) {
  if (yearMarks.length === 0) return 0

  return yearMarks.reduce((bestIndex, currentYear, currentIndex) => {
    const currentDistance = Math.abs(currentYear - targetYear)
    const bestDistance = Math.abs(yearMarks[bestIndex] - targetYear)
    return currentDistance < bestDistance ? currentIndex : bestIndex
  }, 0)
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
  return !title.trim() || /\?{2,}/.test(title)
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

function getRecordType(record: TimeMachineRecord) {
  return record.admin_type?.trim() || record.level?.trim() || '未标注'
}

function getTypeGroup(type: string) {
  return TYPE_GROUP_BY_RAW.get(type) ?? TYPE_GROUP_BY_ID.get('other') ?? TYPE_GROUPS[TYPE_GROUPS.length - 1]
}

function getRecordTypeGroup(record: TimeMachineRecord) {
  return getTypeGroup(getRecordType(record))
}

function getTypeFilterLabel(filter: string) {
  if (filter === 'all') return '全部'
  return TYPE_GROUP_BY_ID.get(filter)?.label ?? filter
}

function sortTypeGroups(values: string[]) {
  return values.slice().sort((left, right) => {
    const leftIndex = TYPE_GROUP_ORDER.indexOf(left as (typeof TYPE_GROUP_ORDER)[number])
    const rightIndex = TYPE_GROUP_ORDER.indexOf(right as (typeof TYPE_GROUP_ORDER)[number])
    const safeLeft = leftIndex === -1 ? 999 : leftIndex
    const safeRight = rightIndex === -1 ? 999 : rightIndex
    if (safeLeft !== safeRight) return safeLeft - safeRight
    return left.localeCompare(right, 'zh-CN')
  })
}

function isRecordVisibleInYear(record: TimeMachineRecord, year: number) {
  const startYear = typeof record.start_year === 'number' ? record.start_year : year
  const endYear = typeof record.end_year === 'number' ? record.end_year : year
  return year >= startYear && year <= endYear
}

function getRecordWeight(record: TimeMachineRecord) {
  const kindBoost = record.record_kind === 'curated_yamen' ? 1.1 : 0
  const statusBoost = record.status === 'active' ? 0.55 : 0
  return 2.05 + kindBoost + statusBoost
}

export default function YamenTimeMachine({
  data,
  provinces,
  activeSiteId,
  onSelectSite,
  expandLabel = '新页面查看',
  onExpand,
  initialYear,
  initialTypeFilter = 'all',
  initialStatusFilter = 'all',
}: YamenTimeMachineProps) {
  const [playing, setPlaying] = useState(false)
  const [typeFilter, setTypeFilter] = useState<string>(initialTypeFilter)
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter)
  const yearMarks = useMemo(() => buildYearMarks(data, activeSiteId), [activeSiteId, data])
  const [yearIndex, setYearIndex] = useState(0)
  const lastStableYearRef = useRef<number | null>(null)
  const pendingSelectionYearRef = useRef<number | null>(null)

  const year = yearMarks[yearIndex] ?? toYearRange(data).min
  const selectedRecord = data.records.find((record) => record.site_id === activeSiteId) ?? null
  const selectedFeatureId = selectedRecord?.featured_site_ids?.[0] ?? null
  const selectedFeature =
    data.featured_sites?.find((site) => site.id === selectedFeatureId) ?? null

  useEffect(() => {
    setTypeFilter(initialTypeFilter)
  }, [initialTypeFilter])

  useEffect(() => {
    setStatusFilter(initialStatusFilter)
  }, [initialStatusFilter])

  useEffect(() => {
    if (yearMarks.length === 0) return

    const targetYear =
      typeof initialYear === 'number'
        ? initialYear
        : pendingSelectionYearRef.current ?? lastStableYearRef.current ?? year

    pendingSelectionYearRef.current = null
    setYearIndex(findNearestYearIndex(yearMarks, targetYear))
  }, [initialYear, yearMarks])

  useEffect(() => {
    lastStableYearRef.current = year
  }, [year])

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

  const allTypes = useMemo(() => {
    const counts = new Map<string, number>()
    data.records.forEach((record) => {
      const group = getRecordTypeGroup(record)
      counts.set(group.id, (counts.get(group.id) ?? 0) + 1)
    })

    return sortTypeGroups(Array.from(counts.keys())).map((id) => {
      const group = TYPE_GROUP_BY_ID.get(id) ?? getTypeGroup('')
      return {
        id,
        label: group.label,
        count: counts.get(id) ?? 0,
      }
    })
  }, [data.records])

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
        if (!isRecordVisibleInYear(record, year)) return false
        if (
          typeFilter !== 'all' &&
          getRecordTypeGroup(record).id !== typeFilter &&
          getRecordType(record) !== typeFilter
        ) {
          return false
        }
        if (statusFilter !== 'all' && record.status !== statusFilter) return false
        return true
      })
      .sort((left, right) => getRecordWeight(left) - getRecordWeight(right))
  }, [data.records, statusFilter, typeFilter, year])

  const selectedLineageRecords = useMemo(() => {
    if (!selectedRecord) return []

    return data.records.filter((record) => {
      if (selectedFeatureId) {
        return record.featured_site_ids?.includes(selectedFeatureId)
      }

      return record.site_id === selectedRecord.site_id
    })
  }, [data.records, selectedFeatureId, selectedRecord])

  const selectedVisibleRecords = useMemo(() => {
    return selectedLineageRecords.filter((record) => isRecordVisibleInYear(record, year))
  }, [selectedLineageRecords, year])

  const projectedRecords = useMemo(() => {
    return visibleRecords
      .map((record) => {
        const point = projection([record.lon as number, record.lat as number])
        if (!point) return null
        const isSelected = selectedFeatureId
          ? record.featured_site_ids?.includes(selectedFeatureId) ?? false
          : record.site_id === activeSiteId

        return {
          ...record,
          x: point[0],
          y: point[1],
          isSelected,
        }
      })
      .filter(
        (
          record,
        ): record is typeof visibleRecords[number] & {
          x: number
          y: number
          isSelected: boolean
        } => record !== null,
      )
      .sort((left, right) => Number(left.isSelected) - Number(right.isSelected))
  }, [activeSiteId, projection, selectedFeatureId, visibleRecords])

  const selectedPoints = useMemo(
    () => projectedRecords.filter((record) => record.isSelected),
    [projectedRecords],
  )

  const focusEvents = useMemo(() => {
    const candidateEvents = selectedRecord
      ? data.events.filter((event) =>
          selectedFeatureId
            ? event.featured_site_ids?.includes(selectedFeatureId)
            : event.site_id === selectedRecord.site_id,
        )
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

    return candidateEvents
      .sort((left, right) => Math.abs(left.year - year) - Math.abs(right.year - year))
      .slice(0, 18)
  }, [data.events, selectedFeatureId, selectedRecord, year])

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
      const group = getRecordTypeGroup(record)
      counts.set(group.id, (counts.get(group.id) ?? 0) + 1)
    })

    return sortTypeGroups(Array.from(counts.keys()))
      .map((id) => {
        const group = TYPE_GROUP_BY_ID.get(id) ?? getTypeGroup('')
        return {
          type: group.shortLabel,
          count: counts.get(id) ?? 0,
          color: group.color,
        }
      })
      .filter((item) => item.count > 0)
      .slice(0, 8)
  }, [visibleRecords])

  const selectedCurrentRecord =
    selectedVisibleRecords
      .slice()
      .sort((left, right) => (right.start_year ?? -9999) - (left.start_year ?? -9999))[0] ??
    selectedRecord

  const focusTitle = selectedFeature?.name ?? selectedCurrentRecord?.name ?? '县治节点'
  const focusLead = selectedFeature
    ? selectedFeature.description
    : selectedCurrentRecord
      ? `当前联动点位来自 ${selectedCurrentRecord.source_ref}，只会在 ${formatYearRange(
          selectedCurrentRecord.start_year,
          selectedCurrentRecord.end_year,
        )} 这个时间段内出现在地图上。`
      : '点击地图中的任意点位，可以联动县衙游览与事件带。'

  const handleSelectSite = (siteId: string) => {
    pendingSelectionYearRef.current = year
    setPlaying(false)
    onSelectSite(siteId)
  }

  return (
    <div className="yamen-time-machine">
      <div className="yamen-time-machine__head">
        <div className="yamen-time-machine__head-main">
          <p className="yamen-time-machine__kicker">Installation · County Network Time Machine</p>
          <h4 className="yamen-time-machine__title">县治网络时光机</h4>
          <p className="yamen-time-machine__desc">
            dataverse 县治点位和你原来整理的 30 个官府点位现在都在同一层里显示。旧 30 点会按各自的起止年份显隐，不会常驻；点击任意一点时，时间播放会自动暂停，避免点位抖动。
          </p>
        </div>

        {onExpand ? (
          <div className="yamen-time-machine__head-actions">
            <button type="button" className="yamen-time-machine__expand" onClick={onExpand}>
              {expandLabel}
            </button>
          </div>
        ) : null}
      </div>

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
          <span>建制分类</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">全部</option>
            {allTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {`${type.label}（${type.count}）`}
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
              {projectedRecords.map((record) => {
                const rawType = getRecordType(record)
                const typeGroup = getRecordTypeGroup(record)
                const color = typeGroup.color ?? TYPE_COLORS[rawType] ?? '#7E756A'
                const radius = record.isSelected
                  ? 6
                  : record.record_kind === 'curated_yamen'
                    ? 3.9
                    : record.status === 'active'
                      ? 2.8
                      : 2.25

                return (
                  <circle
                    key={`${record.site_id}-${year}`}
                    cx={record.x}
                    cy={record.y}
                    r={radius}
                    fill={color}
                    fillOpacity={record.isSelected ? 0.96 : record.record_kind === 'curated_yamen' ? 0.72 : 0.34}
                    stroke={record.isSelected ? 'rgba(26,22,18,0.72)' : 'rgba(255,255,255,0.44)'}
                    strokeWidth={record.isSelected ? 1.3 : record.record_kind === 'curated_yamen' ? 0.9 : 0.35}
                    className={`yamen-time-machine__point${record.isSelected ? ' is-selected' : ''}`}
                    onClick={() => handleSelectSite(record.site_id)}
                  >
                    <title>{`${record.name} · ${typeGroup.label} / ${rawType} · ${formatYearRange(
                      record.start_year,
                      record.end_year,
                    )}`}</title>
                  </circle>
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
                  {focusTitle}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <aside className="yamen-time-machine__panel">
          <div className="yamen-time-machine__focus-card">
            <p className="yamen-time-machine__focus-kicker">
              {selectedFeature ? '县衙谱系联动' : '当前点位联动'}
            </p>
            <h5>{focusTitle}</h5>
            <p>{focusLead}</p>
            <div className="yamen-time-machine__focus-meta">
              {selectedFeature?.emphasis ? <span>{selectedFeature.emphasis}</span> : null}
              {selectedCurrentRecord ? (
                <strong>
                  {`${getRecordTypeGroup(selectedCurrentRecord).label} / ${getRecordType(selectedCurrentRecord)} · ${formatYearRange(
                    selectedCurrentRecord.start_year,
                    selectedCurrentRecord.end_year,
                  )}`}
                </strong>
              ) : (
                <strong>当前年份暂无对应县治记录</strong>
              )}
              {selectedCurrentRecord?.present_location ? <em>{selectedCurrentRecord.present_location}</em> : null}
            </div>
          </div>

          <div className="yamen-time-machine__stats">
            <div>
              <span>可见节点</span>
              <strong>{projectedRecords.length}</strong>
            </div>
            <div>
              <span>当前分类</span>
              <strong>{getTypeFilterLabel(typeFilter)}</strong>
            </div>
            <div>
              <span>联动记录</span>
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
            <h5>{`事件窗口（±${EVENT_WINDOW_RADIUS} 年）`}</h5>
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
