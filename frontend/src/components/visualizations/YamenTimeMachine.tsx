import React, { useEffect, useMemo, useState } from 'react'
import type { YamenTimeMachineData } from '../../types/data'

interface YamenTimeMachineProps {
  data: YamenTimeMachineData
}

const LEVEL_ORDER = ['县', '府', '省', '督抚'] as const

const LEVEL_COLORS: Record<string, string> = {
  县: '#5A8C66',
  府: '#447A8A',
  省: '#4C6B9C',
  督抚: '#8A5B44',
}

const STATUS_LABELS: Record<string, string> = {
  active: '在置',
  abolished: '废止',
  moved: '迁治',
  renamed: '更名',
}

const MAP_BOUNDS = {
  minLon: 73,
  maxLon: 135,
  minLat: 18,
  maxLat: 54,
  width: 860,
  height: 520,
  padding: 30,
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

function projectPoint(lon: number, lat: number) {
  const { minLon, maxLon, minLat, maxLat, width, height, padding } = MAP_BOUNDS
  const innerWidth = width - padding * 2
  const innerHeight = height - padding * 2
  const clampedLon = Math.min(maxLon, Math.max(minLon, lon))
  const clampedLat = Math.min(maxLat, Math.max(minLat, lat))
  const x = padding + ((clampedLon - minLon) / (maxLon - minLon)) * innerWidth
  const y = padding + (1 - (clampedLat - minLat) / (maxLat - minLat)) * innerHeight
  return { x, y }
}

function formatStatus(status: string) {
  return STATUS_LABELS[status] ?? status
}

export default function YamenTimeMachine({ data }: YamenTimeMachineProps) {
  const [playing, setPlaying] = useState(false)
  const [levelFilter, setLevelFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [year, setYear] = useState<number>(() => toYearRange(data).min)

  const range = useMemo(() => toYearRange(data), [data])
  const allLevels = useMemo(() => Array.from(new Set(data.records.map((record) => record.level))), [data.records])
  const allStatus = useMemo(() => Array.from(new Set(data.records.map((record) => record.status))), [data.records])

  useEffect(() => {
    setYear(range.min)
  }, [range.min])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setYear((current) => (current >= range.max ? range.min : current + 1))
    }, 560)
    return () => window.clearInterval(timer)
  }, [playing, range.max, range.min])

  const visibleRecords = useMemo(() => {
    return data.records
      .filter((record) => {
        if (typeof record.lon !== 'number' || typeof record.lat !== 'number') return false
        const startYear = typeof record.start_year === 'number' ? record.start_year : range.min
        const endYear = typeof record.end_year === 'number' ? record.end_year : range.max
        if (year < startYear || year > endYear) return false
        if (levelFilter !== 'all' && record.level !== levelFilter) return false
        if (statusFilter !== 'all' && record.status !== statusFilter) return false
        return true
      })
      .sort((left, right) => {
        const leftOrder = LEVEL_ORDER.indexOf(left.level as (typeof LEVEL_ORDER)[number])
        const rightOrder = LEVEL_ORDER.indexOf(right.level as (typeof LEVEL_ORDER)[number])
        return (leftOrder === -1 ? 99 : leftOrder) - (rightOrder === -1 ? 99 : rightOrder)
      })
  }, [data.records, levelFilter, range.max, range.min, statusFilter, year])

  const recentEvents = useMemo(() => {
    return data.events
      .filter((event) => Math.abs(event.year - year) <= 2)
      .sort((left, right) => Math.abs(left.year - year) - Math.abs(right.year - year))
      .slice(0, 10)
  }, [data.events, year])

  const nameBySiteId = useMemo(() => {
    const map = new Map<string, string>()
    data.records.forEach((record) => {
      map.set(record.site_id, record.name)
    })
    return map
  }, [data.records])

  const levelStats = useMemo(() => {
    const counts = new Map<string, number>()
    visibleRecords.forEach((record) => {
      counts.set(record.level, (counts.get(record.level) ?? 0) + 1)
    })
    return LEVEL_ORDER.map((level) => ({
      level,
      count: counts.get(level) ?? 0,
      color: LEVEL_COLORS[level],
    })).filter((item) => item.count > 0)
  }, [visibleRecords])

  return (
    <div className="yamen-time-machine">
      <div className="yamen-time-machine__head">
        <p className="yamen-time-machine__kicker">Installation · Governance Time Machine</p>
        <h4 className="yamen-time-machine__title">官府点位时光机</h4>
        <p className="yamen-time-machine__desc">
          以朝代时序驱动官府点位显隐，观察行政网络在时空中的建立、延续与消退。
        </p>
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
          <span>{`当前年份 ${year}`}</span>
          <input
            className="yamen-time-machine__slider"
            type="range"
            min={range.min}
            max={range.max}
            value={year}
            onChange={(event) => {
              setPlaying(false)
              setYear(Number(event.target.value))
            }}
          />
        </label>

        <label className="yamen-time-machine__select-wrap">
          <span>等级</span>
          <select value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}>
            <option value="all">全部</option>
            {allLevels.map((level) => (
              <option key={level} value={level}>
                {level}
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
            viewBox={`0 0 ${MAP_BOUNDS.width} ${MAP_BOUNDS.height}`}
            className="yamen-time-machine__svg"
            role="img"
            aria-label="官府点位时光机地图"
          >
            <defs>
              <linearGradient id="yamenMapBg" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(238,230,210,0.86)" />
              </linearGradient>
            </defs>
            <rect x={0} y={0} width={MAP_BOUNDS.width} height={MAP_BOUNDS.height} fill="url(#yamenMapBg)" />

            {[20, 25, 30, 35, 40, 45, 50].map((lat) => {
              const y = projectPoint(100, lat).y
              return (
                <g key={`lat-${lat}`}>
                  <line
                    x1={MAP_BOUNDS.padding}
                    y1={y}
                    x2={MAP_BOUNDS.width - MAP_BOUNDS.padding}
                    y2={y}
                    className="yamen-time-machine__grid"
                  />
                  <text x={12} y={y + 4} className="yamen-time-machine__axis-label">
                    {`${lat}°N`}
                  </text>
                </g>
              )
            })}

            {[80, 90, 100, 110, 120, 130].map((lon) => {
              const x = projectPoint(lon, 30).x
              return (
                <g key={`lon-${lon}`}>
                  <line
                    x1={x}
                    y1={MAP_BOUNDS.padding}
                    x2={x}
                    y2={MAP_BOUNDS.height - MAP_BOUNDS.padding}
                    className="yamen-time-machine__grid"
                  />
                  <text x={x - 13} y={MAP_BOUNDS.height - 8} className="yamen-time-machine__axis-label">
                    {`${lon}°E`}
                  </text>
                </g>
              )
            })}

            {visibleRecords.map((record) => {
              const { x, y } = projectPoint(record.lon as number, record.lat as number)
              const color = LEVEL_COLORS[record.level] ?? '#7A7A7A'
              const radius = record.status === 'active' ? 6.6 : 5.1
              return (
                <g key={`${record.site_id}-${year}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={color}
                    fillOpacity={record.status === 'active' ? 0.9 : 0.56}
                    stroke="rgba(26,22,18,0.64)"
                    strokeWidth={1}
                    className="yamen-time-machine__point"
                  >
                    <title>{`${record.name}｜${record.level}｜${record.dynasty}｜${record.start_year ?? '?'}-${record.end_year ?? '?'}`}</title>
                  </circle>
                </g>
              )
            })}
          </svg>
        </div>

        <aside className="yamen-time-machine__panel">
          <div className="yamen-time-machine__stats">
            <div>
              <span>可见点位</span>
              <strong>{visibleRecords.length}</strong>
            </div>
            <div>
              <span>记录总量</span>
              <strong>{data.records.length}</strong>
            </div>
            <div>
              <span>时间窗口事件</span>
              <strong>{recentEvents.length}</strong>
            </div>
          </div>

          <div className="yamen-time-machine__chips">
            {levelStats.length > 0 ? (
              levelStats.map((item) => (
                <span key={item.level} style={{ borderColor: item.color }}>
                  {`${item.level} ${item.count}`}
                </span>
              ))
            ) : (
              <span>当前筛选下无点位</span>
            )}
          </div>

          <div className="yamen-time-machine__events">
            <h5>事件窗口（±2年）</h5>
            {recentEvents.length > 0 ? (
              <ul>
                {recentEvents.map((event, index) => (
                  <li key={`${event.site_id}-${event.year}-${index}`}>
                    <strong>{event.year}</strong>
                    <p>{event.title}</p>
                    <small>
                      {nameBySiteId.get(event.site_id) ?? event.site_id}
                      {event.source ? ` · ${event.source}` : ''}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="yamen-time-machine__empty">当前年份窗口内暂无事件。</p>
            )}
          </div>

          <p className="yamen-time-machine__meta">
            时间范围：{range.min} - {range.max}
          </p>
        </aside>
      </div>
    </div>
  )
}
