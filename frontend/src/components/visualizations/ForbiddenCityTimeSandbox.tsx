import React, { useEffect, useMemo, useState } from 'react'
import type { ForbiddenCityEventItem, PalaceAxisItem } from '../../types/data'

interface ForbiddenCityTimeSandboxProps {
  items: PalaceAxisItem[]
  events: ForbiddenCityEventItem[]
}

const EVENT_TYPE_META: Record<string, { label: string; color: string }> = {
  construction: { label: '营建', color: '#8B7355' },
  rebuild: { label: '重建', color: '#2E5266' },
  disaster: { label: '灾害', color: '#B03A2E' },
  political: { label: '政局', color: '#6B8E6B' },
  modern: { label: '近现代', color: '#5A6762' },
}

function buildingOpacity(item: PalaceAxisItem, year: number) {
  const builtYear = item.built_year ?? Number.MAX_SAFE_INTEGER
  const rebuiltYear = item.rebuilt_year

  if (year < builtYear) return 0.08
  if (rebuiltYear && year < rebuiltYear) return 0.46
  return 0.9
}

function eventColor(eventType: string) {
  return EVENT_TYPE_META[eventType]?.color ?? '#8B7355'
}

export default function ForbiddenCityTimeSandbox({
  items,
  events,
}: ForbiddenCityTimeSandboxProps) {
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const ay = a.built_year ?? 0
      const by = b.built_year ?? 0
      return ay - by
    })
  }, [items])

  const filteredEvents = useMemo(() => {
    return events
      .filter((event) => Number.isFinite(event.year))
      .sort((a, b) => a.year - b.year)
  }, [events])

  const yearRange = useMemo(() => {
    if (filteredEvents.length === 0) return { min: 1406, max: 2002 }
    return {
      min: Math.min(...filteredEvents.map((event) => event.year)),
      max: Math.max(...filteredEvents.map((event) => event.year)),
    }
  }, [filteredEvents])

  const keyYears = useMemo(() => {
    const candidates = [1406, 1420, 1644, 1695, 1889, 1912, 1925, 2002]
    return candidates.filter((year) => year >= yearRange.min && year <= yearRange.max)
  }, [yearRange.max, yearRange.min])

  const [year, setYear] = useState(yearRange.min)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    setYear((current) => Math.min(Math.max(current, yearRange.min), yearRange.max))
  }, [yearRange.max, yearRange.min])

  const activeEvents = useMemo(() => {
    const exact = filteredEvents.filter((event) => event.year === year)
    if (exact.length > 0) return exact
    return filteredEvents.filter((event) => Math.abs(event.year - year) <= 1).slice(0, 3)
  }, [filteredEvents, year])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setYear((prev) => (prev >= yearRange.max ? yearRange.min : prev + 1))
    }, 110)
    return () => window.clearInterval(timer)
  }, [playing, yearRange.max, yearRange.min])

  if (sortedItems.length === 0) {
    return <div className="viz-empty-state">中轴建筑数据为空，无法渲染时间沙盘。</div>
  }

  return (
    <div className="palace-time-sandbox">
      <div className="palace-time-sandbox__controls">
        <button type="button" onClick={() => setPlaying((prev) => !prev)}>
          {playing ? '暂停播放' : '播放时间'}
        </button>
        {keyYears.map((keyYear) => (
          <button key={keyYear} type="button" onClick={() => setYear(keyYear)}>
            {keyYear}
          </button>
        ))}
        <label htmlFor="palace-time-year">{`拖动年份：${year}`}</label>
        <input
          id="palace-time-year"
          type="range"
          min={yearRange.min}
          max={yearRange.max}
          step={1}
          value={year}
          onChange={(event) => setYear(Number(event.target.value))}
        />
      </div>

      <div className="palace-time-sandbox__stage">
        <svg className="viz-svg" viewBox="0 0 860 360" role="img" aria-label="紫禁城营建时间沙盘">
          <rect x="0" y="0" width="860" height="360" fill="rgba(255,255,255,0.58)" />

          <g opacity="0.54">
            <rect x="90" y="64" width="680" height="228" fill="none" stroke="rgba(61,51,41,0.22)" strokeWidth="1.4" />
            <rect x="150" y="108" width="560" height="144" fill="none" stroke="rgba(61,51,41,0.18)" strokeWidth="1.1" />
            <line x1="430" y1="48" x2="430" y2="308" stroke="rgba(176,58,46,0.42)" strokeWidth="2.2" />
          </g>

          {sortedItems.map((item, index) => {
            const x = 130 + index * 86
            const width = 38 + item.bay_count * 3
            const height = 20 + item.terrace_tiers * 12
            const opacity = buildingOpacity(item, year)
            const isEventRelated = activeEvents.some((event) => {
              if (event.entity_id) return event.entity_id === item.id
              return event.event.includes(item.name_zh.slice(0, 2))
            })

            return (
              <g key={item.id} transform={`translate(${x},${210 - height})`}>
                <rect
                  x={-width / 2}
                  y={0}
                  width={width}
                  height={height}
                  fill="rgba(139,115,85,0.24)"
                  stroke={isEventRelated ? '#B03A2E' : 'rgba(61,51,41,0.7)'}
                  strokeWidth={isEventRelated ? 2.3 : 1.2}
                  opacity={opacity}
                  rx={1}
                />
                <rect
                  x={-width / 2 + 4}
                  y={-8}
                  width={width - 8}
                  height={8}
                  fill="rgba(176,141,76,0.28)"
                  stroke="rgba(61,51,41,0.5)"
                  strokeWidth="0.8"
                  opacity={opacity}
                />
                <text x={0} y={height + 16} textAnchor="middle" className="palace-time-sandbox__label">
                  {item.name_zh}
                </text>
                {isEventRelated ? (
                  <circle cx={0} cy={-12} r={6} className="palace-time-sandbox__pulse" />
                ) : null}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="palace-time-sandbox__events">
        {activeEvents.length > 0 ? (
          activeEvents.map((event, index) => (
            <article key={`${event.year}-${event.event}-${index}`} style={{ '--event-color': eventColor(event.type) } as React.CSSProperties}>
              <span>{event.year}</span>
              <strong>{event.event}</strong>
              <em>{EVENT_TYPE_META[event.type]?.label ?? '事件'}</em>
              {event.description ? <p>{event.description}</p> : null}
            </article>
          ))
        ) : (
          <article className="is-empty">
            <span>{year}</span>
            <strong>该年份无核心事件卡，继续拖动时间轴查看营建、重建与保护节点。</strong>
          </article>
        )}
      </div>
    </div>
  )
}
