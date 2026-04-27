import React, { useEffect, useMemo, useState } from 'react'
import type { ForbiddenCityEventItem } from '../../types/data'

interface ForbiddenCityEventTimelineProps {
  events: ForbiddenCityEventItem[]
}

const TYPE_META: Record<string, { label: string; color: string; lane: number; symbol: string }> = {
  construction: { label: '建造', color: '#B08D4C', lane: 0, symbol: '■' },
  rebuild: { label: '修复', color: '#6B8E6B', lane: 1, symbol: '◆' },
  disaster: { label: '灾害', color: '#B03A2E', lane: 2, symbol: '▲' },
  political: { label: '政权', color: '#6E5A9A', lane: 3, symbol: '●' },
  modern: { label: '开放保护', color: '#4B8C9C', lane: 4, symbol: '✦' },
}

const PERIOD_BANDS = [
  { label: '明代营建', start: 1406, end: 1644, color: 'rgba(176, 141, 76, 0.12)' },
  { label: '清代修缮', start: 1644, end: 1911, color: 'rgba(107, 142, 107, 0.12)' },
]

const ZONE_LABELS: Record<string, string> = {
  inner_city: '宫城核心',
  outer_court: '外朝',
  inner_court: '内廷',
  whole_forbidden: '全域',
  west_court: '西部宫苑',
  taihedian: '太和殿',
  daqingmen: '大清门',
  tiananmen: '天安门',
  wumen: '午门',
  taihemen: '太和门',
  zhonghedian: '中和殿',
  baohedian: '保和殿',
  qianqinggong: '乾清宫',
}

function labelForType(type: string) {
  return TYPE_META[type]?.label ?? type
}

function labelForZone(event: ForbiddenCityEventItem) {
  const key = event.zone_id || event.entity_id || ''
  return ZONE_LABELS[key] ?? key ?? '全域'
}

function imageForEvent(event: ForbiddenCityEventItem) {
  const key = event.entity_id || event.zone_id || ''
  const imageMap: Record<string, string> = {
    daqingmen: '/images/palace/大清门.jpg',
    tiananmen: '/images/palace/天安门.jpg',
    wumen: '/images/palace/午门.jpg',
    taihemen: '/images/palace/太和门.jpg',
    taihedian: '/images/palace/太和殿匾额.jpg',
    zhonghedian: '/images/palace/中和殿.jpg',
    baohedian: '/images/palace/保和殿.jpg',
    qianqinggong: '/images/palace/乾清宫.jpg',
    outer_court: '/images/palace/太和门.jpg',
    inner_court: '/images/palace/乾清宫.jpg',
    inner_city: '/images/palace/紫禁城俯瞰.jpg',
    whole_forbidden: '/images/palace/紫禁城俯瞰.jpg',
    west_court: '/images/hero/宫城整体远景.jpg',
  }

  return imageMap[key] ?? '/images/palace/紫禁城俯瞰.jpg'
}

export default function ForbiddenCityEventTimeline({ events }: ForbiddenCityEventTimelineProps) {
  const prepared = useMemo(() => {
    return events
      .filter((event) => Number.isFinite(event.year))
      .filter((event) => event.year <= 1911)
      .sort((a, b) => a.year - b.year)
  }, [events])
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, prepared.length - 1)))
  }, [prepared.length])

  useEffect(() => {
    if (!isPlaying || prepared.length <= 1) return
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current >= prepared.length - 1 ? 0 : current + 1))
    }, 1300)

    return () => window.clearInterval(timer)
  }, [isPlaying, prepared.length])

  if (prepared.length === 0) {
    return <div className="viz-empty-state">紫禁城营建事件为空。</div>
  }

  const activeEvent = prepared[Math.max(0, Math.min(activeIndex, prepared.length - 1))]
  const activeImage = imageForEvent(activeEvent)
  const minYear = Math.min(...prepared.map((event) => event.year))
  const maxYear = Math.max(...prepared.map((event) => event.year))
  const span = Math.max(maxYear - minYear, 1)
  const width = 1180
  const height = 470
  const margin = { left: 94, right: 54, top: 66, bottom: 78 }
  const innerW = width - margin.left - margin.right
  const xForIndex = (index: number) => {
    if (prepared.length <= 1) return innerW / 2
    return (index / (prepared.length - 1)) * innerW
  }
  const xForYearMarker = (year: number) => {
    const firstIndex = prepared.findIndex((event) => event.year >= year)
    if (firstIndex < 0) return innerW
    return xForIndex(firstIndex)
  }
  const lanes = Object.entries(TYPE_META)
    .filter(([key]) => key !== 'modern')
    .map(([key, meta]) => ({ key, label: meta.label }))
  const activeMeta = TYPE_META[activeEvent.type] ?? TYPE_META.construction
  const activeX = xForIndex(activeIndex)
  const counts = prepared.reduce<Record<string, number>>((acc, event) => {
    acc[event.type] = (acc[event.type] ?? 0) + 1
    return acc
  }, {})
  const eventDecades = prepared.reduce<Record<number, number>>((acc, event) => {
    const bucket = Math.floor(event.year / 50) * 50
    acc[bucket] = (acc[bucket] ?? 0) + 1
    return acc
  }, {})
  const decadeEntries = Object.entries(eventDecades)
    .map(([year, count]) => ({ year: Number(year), count }))
    .sort((a, b) => a.year - b.year)
  const maxBucket = Math.max(...decadeEntries.map((entry) => entry.count), 1)
  const preQingCount = prepared.filter((event) => event.year < 1644).length
  const qingCount = prepared.length - preQingCount
  const zoneCounts = prepared.reduce<Record<string, number>>((acc, event) => {
    const zone = labelForZone(event)
    acc[zone] = (acc[zone] ?? 0) + 1
    return acc
  }, {})
  const topZones = Object.entries(zoneCounts)
    .map(([zone, count]) => ({ zone, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  const nearbyEvents = prepared
    .map((event, index) => ({ event, index, distance: Math.abs(event.year - activeEvent.year) }))
    .filter((item) => item.index !== activeIndex)
    .sort((a, b) => a.distance - b.distance || a.event.year - b.event.year)
    .slice(0, 3)

  return (
    <div className="forbidden-event-timeline">
      <div className="forbidden-event-timeline__stage">
        <div className="forbidden-event-timeline__summary">
          <span>事件总数 <strong>{prepared.length}</strong></span>
          <span>时间跨度 <strong>{minYear}-{maxYear}</strong></span>
          <span>高频区域 <strong>{topZones[0]?.zone ?? '全域'}</strong></span>
        </div>
        <div className="forbidden-event-timeline__controls">
          <button type="button" onClick={() => setIsPlaying((current) => !current)}>
            {isPlaying ? '暂停' : '播放'}
          </button>
          <input
            type="range"
            min={0}
            max={prepared.length - 1}
            value={activeIndex}
            onChange={(event) => {
              setIsPlaying(false)
              setActiveIndex(Number(event.target.value))
            }}
            aria-label="选择历史事件"
          />
          <span>{activeEvent.year}</span>
        </div>
        <svg className="viz-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="紫禁城营建与灾毁历史时间轴">
          <defs>
            <linearGradient id="forbiddenTimelineWash" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.78)" />
              <stop offset="100%" stopColor="rgba(244,236,214,0.58)" />
            </linearGradient>
          </defs>
          <rect width={width} height={height} fill="url(#forbiddenTimelineWash)" />
          <g transform={`translate(${margin.left},${margin.top})`}>
            {PERIOD_BANDS.map((period) => {
              const periodIndexes = prepared
                .map((event, index) => ({ year: event.year, index }))
                .filter((item) => item.year >= period.start && item.year <= period.end)
                .map((item) => item.index)
              if (periodIndexes.length === 0) return null
              const x1 = xForIndex(Math.min(...periodIndexes))
              const x2 = xForIndex(Math.max(...periodIndexes))
              return (
                <g key={period.label}>
                  <rect x={x1} y={-40} width={Math.max(x2 - x1, 18)} height={348} fill={period.color} />
                  <text x={x1 + 10} y={-18} className="forbidden-event-timeline__period">
                    {period.label}
                  </text>
                </g>
              )
            })}
            <line
              x1={activeX}
              y1={-32}
              x2={activeX}
              y2={304}
              className="forbidden-event-timeline__playhead"
              stroke={activeMeta.color}
            />
            {lanes.map((lane, index) => {
              const y = index * 56 + 24
              return (
                <g key={lane.key}>
                  <text x={-18} y={y + 4} textAnchor="end" className="forbidden-event-timeline__lane">
                    {lane.label}
                  </text>
                  <line x1={0} y1={y} x2={innerW} y2={y} stroke="rgba(61,51,41,0.14)" />
                </g>
              )
            })}

            {prepared.map((event, index) => {
              const meta = TYPE_META[event.type] ?? TYPE_META.construction
              const x = xForIndex(index)
              const y = meta.lane * 56 + 24
              const active = index === activeIndex
              const zoneWeight = Math.min(zoneCounts[labelForZone(event)] ?? 1, 6)
              return (
                <g
                  key={`${event.id ?? event.event}-${event.year}`}
                  transform={`translate(${x},${y})`}
                  className="forbidden-event-timeline__node"
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => {
                    setIsPlaying(false)
                    setActiveIndex(index)
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <line y1={-18} y2={18} stroke={meta.color} strokeWidth={active ? 3 : 1.2} strokeOpacity={active ? 0.95 : 0.5} />
                  <circle r={active ? 12 : 4 + zoneWeight} fill={meta.color} fillOpacity={active ? 0.96 : 0.74} stroke="#fff" strokeWidth={active ? 3 : 1.8} />
                  <text y={4} textAnchor="middle" className="forbidden-event-timeline__symbol">
                    {meta.symbol}
                  </text>
                  {active ? (
                    <>
                      <circle r={23} fill="none" stroke={meta.color} strokeOpacity="0.26" className="forbidden-event-timeline__pulse" />
                      <text y={-30} textAnchor="middle" className="forbidden-event-timeline__year">
                        {event.year}
                      </text>
                    </>
                  ) : null}
                </g>
              )
            })}

            <line x1={0} y1={304} x2={innerW} y2={304} stroke="rgba(61,51,41,0.28)" />
            {[minYear, 1644, maxYear].map((year) => {
              if (year < minYear || year > maxYear) return null
              const x = year === minYear ? 0 : year === maxYear ? innerW : xForYearMarker(year)
              return (
                <g key={year}>
                  <line x1={x} x2={x} y1={294} y2={312} stroke="rgba(61,51,41,0.28)" />
                  <text x={x} y={336} textAnchor={year === minYear ? 'start' : year === maxYear ? 'end' : 'middle'} className="viz-axis-label">
                    {year}
                  </text>
                </g>
              )
            })}

            <g transform="translate(0,336)">
              {decadeEntries.map((entry) => {
                const x = ((entry.year - minYear) / span) * innerW
                const barHeight = (entry.count / maxBucket) * 40
                return (
                  <rect
                    key={entry.year}
                    x={x - 5}
                    y={42 - barHeight}
                    width={10}
                    height={barHeight}
                    rx={5}
                    fill="rgba(176,141,76,0.38)"
                  />
                )
              })}
              <text x={0} y={60} className="forbidden-event-timeline__density">每 50 年事件密度</text>
            </g>
          </g>
        </svg>
      </div>

      <aside className="forbidden-event-timeline__panel">
        <figure className="forbidden-event-timeline__photo">
          <img src={activeImage} alt={labelForZone(activeEvent)} />
          <figcaption>
            <span>{labelForZone(activeEvent)}</span>
            <strong>{activeEvent.year}</strong>
          </figcaption>
        </figure>
        <div className="forbidden-event-timeline__focus">
          <span>Echoes of Time</span>
          <h4>{activeEvent.year}</h4>
          <strong>{activeEvent.event}</strong>
          <p>{activeEvent.description || '暂无详细描述。'}</p>
          <dl>
            <div><dt>事件类型</dt><dd>{labelForType(activeEvent.type)}</dd></div>
            <div><dt>关联区域</dt><dd>{labelForZone(activeEvent)}</dd></div>
            <div><dt>来源</dt><dd>{activeEvent.source || '待补'}</dd></div>
            <div><dt>置信度</dt><dd>{activeEvent.ai_confidence || '待补'}</dd></div>
          </dl>
        </div>
        <div className="forbidden-event-timeline__stats">
          <article>
            <span>明代节点</span>
            <strong>{preQingCount}</strong>
            <p>1644 年以前</p>
          </article>
          <article>
            <span>清代节点</span>
            <strong>{qingCount}</strong>
            <p>1644-1911</p>
          </article>
          <article>
            <span>密度峰值</span>
            <strong>{maxBucket}</strong>
            <p>每 50 年事件数</p>
          </article>
          <article>
            <span>区域覆盖</span>
            <strong>{Object.keys(zoneCounts).length}</strong>
            <p>宫殿与区域</p>
          </article>
        </div>
        <div className="forbidden-event-timeline__distribution">
          <span>事件类型</span>
          {Object.entries(TYPE_META)
            .filter(([type]) => (counts[type] ?? 0) > 0)
            .map(([type, meta]) => (
              <div key={type}>
                <i style={{ '--event-color': meta.color } as React.CSSProperties} />
                <em>{meta.label}</em>
                <b style={{ width: `${((counts[type] ?? 0) / prepared.length) * 100}%` }} />
                <strong>{counts[type] ?? 0}</strong>
              </div>
            ))}
        </div>
        <div className="forbidden-event-timeline__zones">
          <span>区域热度</span>
          {topZones.map((entry) => (
            <div key={entry.zone}>
              <em>{entry.zone}</em>
              <b style={{ width: `${(entry.count / Math.max(topZones[0]?.count ?? 1, 1)) * 100}%` }} />
              <strong>{entry.count}</strong>
            </div>
          ))}
        </div>
        <div className="forbidden-event-timeline__nearby">
          <span>相邻节点</span>
          {nearbyEvents.map(({ event, index }) => (
            <button
              key={`${event.id ?? event.event}-${event.year}`}
              type="button"
              onClick={() => {
                setIsPlaying(false)
                setActiveIndex(index)
              }}
            >
              <small>{event.year}</small>
              <strong>{event.event}</strong>
            </button>
          ))}
        </div>
      </aside>
    </div>
  )
}
