import React, { useEffect, useMemo, useState } from 'react'
import type { ForbiddenCityEventItem } from '../../types/data'

interface ForbiddenCityEventTimelineProps {
  events: ForbiddenCityEventItem[]
}

const TYPE_META: Record<string, { label: string; color: string; lane: number }> = {
  construction: { label: '建造', color: '#B08D4C', lane: 0 },
  rebuild: { label: '重建', color: '#6B8E6B', lane: 1 },
  disaster: { label: '灾害', color: '#B03A2E', lane: 2 },
}

function labelForType(type: string) {
  return TYPE_META[type]?.label ?? type
}

export default function ForbiddenCityEventTimeline({ events }: ForbiddenCityEventTimelineProps) {
  const prepared = useMemo(() => {
    return events
      .filter((event) => Number.isFinite(event.year))
      .filter((event) => event.type === 'construction' || event.type === 'rebuild' || event.type === 'disaster')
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
  const minYear = Math.min(...prepared.map((event) => event.year))
  const maxYear = Math.max(...prepared.map((event) => event.year))
  const span = Math.max(maxYear - minYear, 1)
  const width = 920
  const height = 410
  const margin = { left: 72, right: 44, top: 70, bottom: 86 }
  const innerW = width - margin.left - margin.right
  const lanes = [
    { key: 'construction', label: '建造' },
    { key: 'rebuild', label: '重建' },
    { key: 'disaster', label: '灾害' },
  ]
  const activeMeta = TYPE_META[activeEvent.type] ?? TYPE_META.construction
  const activeX = ((activeEvent.year - minYear) / span) * innerW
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

  return (
    <div className="forbidden-event-timeline">
      <div className="forbidden-event-timeline__stage">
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
          <rect width={width} height={height} fill="rgba(255,255,255,0.56)" />
          <g transform={`translate(${margin.left},${margin.top})`}>
            <line
              x1={activeX}
              y1={-38}
              x2={activeX}
              y2={240}
              className="forbidden-event-timeline__playhead"
              stroke={activeMeta.color}
            />
            {lanes.map((lane, index) => {
              const y = index * 82 + 28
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
              const x = ((event.year - minYear) / span) * innerW
              const y = meta.lane * 82 + 28
              const active = index === activeIndex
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
                  <line y1={-20} y2={20} stroke={meta.color} strokeWidth={active ? 3 : 1.4} strokeOpacity={active ? 0.95 : 0.58} />
                  <circle r={active ? 10 : 6} fill={meta.color} stroke="#fff" strokeWidth={active ? 3 : 2} />
                  {active ? (
                    <>
                      <circle r={18} fill="none" stroke={meta.color} strokeOpacity="0.26" className="forbidden-event-timeline__pulse" />
                      <text y={-26} textAnchor="middle" className="forbidden-event-timeline__year">
                        {event.year}
                      </text>
                    </>
                  ) : null}
                </g>
              )
            })}

            <line x1={0} y1={250} x2={innerW} y2={250} stroke="rgba(61,51,41,0.28)" />
            <text x={0} y={278} className="viz-axis-label">{minYear}</text>
            <text x={innerW} y={278} textAnchor="end" className="viz-axis-label">{maxYear}</text>

            <g transform="translate(0,300)">
              {decadeEntries.map((entry) => {
                const x = ((entry.year - minYear) / span) * innerW
                const barHeight = (entry.count / maxBucket) * 38
                return (
                  <rect
                    key={entry.year}
                    x={x - 4}
                    y={42 - barHeight}
                    width={8}
                    height={barHeight}
                    rx={4}
                    fill="rgba(176,141,76,0.42)"
                  />
                )
              })}
            </g>
          </g>
        </svg>
      </div>

      <aside className="forbidden-event-timeline__panel">
        <span>Echoes of Time</span>
        <h4>{activeEvent.year}</h4>
        <strong>{activeEvent.event}</strong>
        <p>{activeEvent.description || '暂无详细描述。'}</p>
        <dl>
          <div><dt>事件类型</dt><dd>{labelForType(activeEvent.type)}</dd></div>
          <div><dt>关联区域</dt><dd>{activeEvent.zone_id || activeEvent.entity_id || '全域'}</dd></div>
          <div><dt>来源</dt><dd>{activeEvent.source || '待补'}</dd></div>
        </dl>
        <div className="forbidden-event-timeline__legend">
          {Object.entries(TYPE_META).map(([type, meta]) => (
            <span key={type}>
              <i style={{ '--event-color': meta.color } as React.CSSProperties} />
              {meta.label} · {counts[type] ?? 0}
            </span>
          ))}
        </div>
      </aside>
    </div>
  )
}
