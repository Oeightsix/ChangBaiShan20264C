import React, { useMemo } from 'react'
import type { ForbiddenCityEventItem, PalaceAxisItem } from '../../types/data'

interface PalaceAxisDataAtlasProps {
  items: PalaceAxisItem[]
  events: ForbiddenCityEventItem[]
}

const EVENT_COLORS: Record<string, string> = {
  construction: '#B08D4C',
  rebuild: '#6B8E6B',
  disaster: '#B03A2E',
  political: '#2E5266',
  modern: '#8B7355',
}

const EVENT_LABELS: Record<string, string> = {
  construction: '营建',
  rebuild: '重修',
  disaster: '灾损',
  political: '政权',
  modern: '近现代',
}

function formatNumber(value: number | undefined, suffix = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${suffix}`
}

function metricValue(item: PalaceAxisItem, key: 'building_area_sqm' | 'height_m' | 'interior_pillars') {
  const value = item[key]
  return Number.isFinite(value) ? (value as number) : 0
}

export default function PalaceAxisDataAtlas({ items, events }: PalaceAxisDataAtlasProps) {
  const prepared = useMemo(() => {
    const maxArea = Math.max(...items.map((item) => metricValue(item, 'building_area_sqm')), 1)
    const maxHeight = Math.max(...items.map((item) => metricValue(item, 'height_m')), 1)
    const maxPillars = Math.max(...items.map((item) => metricValue(item, 'interior_pillars')), 1)

    return items.map((item, index) => ({
      ...item,
      order: index + 1,
      areaRatio: metricValue(item, 'building_area_sqm') / maxArea,
      heightRatio: metricValue(item, 'height_m') / maxHeight,
      pillarRatio: metricValue(item, 'interior_pillars') / maxPillars,
    }))
  }, [items])

  const eventSummary = useMemo(() => {
    const validEvents = events
      .filter((event) => Number.isFinite(event.year))
      .slice()
      .sort((a, b) => a.year - b.year)
    const minYear = Math.min(...validEvents.map((event) => event.year), 1406)
    const maxYear = Math.max(...validEvents.map((event) => event.year), 2002)
    const span = Math.max(maxYear - minYear, 1)
    const counts = validEvents.reduce<Record<string, number>>((acc, event) => {
      acc[event.type] = (acc[event.type] ?? 0) + 1
      return acc
    }, {})

    return { validEvents, minYear, maxYear, span, counts }
  }, [events])

  if (prepared.length === 0) {
    return <div className="viz-empty-state">紫禁城中轴数据为空。</div>
  }

  return (
    <div className="palace-data-atlas">
      <section className="palace-data-atlas__panel palace-data-atlas__panel--wide">
        <div className="palace-data-atlas__head">
          <span>Axis Metrics</span>
          <h4>中轴节点实测指标矩阵</h4>
        </div>
        <div className="palace-metric-matrix">
          {prepared.map((item) => (
            <article key={item.id} className="palace-metric-row">
              <div className="palace-metric-row__label">
                <span>{String(item.order).padStart(2, '0')}</span>
                <strong>{item.name_zh}</strong>
              </div>
              <div className="palace-metric-row__bars">
                <span style={{ '--bar-width': `${item.areaRatio * 100}%` } as React.CSSProperties}>
                  <i />
                  <em>{formatNumber(item.building_area_sqm, ' m²')}</em>
                </span>
                <span style={{ '--bar-width': `${item.heightRatio * 100}%` } as React.CSSProperties}>
                  <i />
                  <em>{formatNumber(item.height_m, ' m')}</em>
                </span>
                <span style={{ '--bar-width': `${item.pillarRatio * 100}%` } as React.CSSProperties}>
                  <i />
                  <em>{formatNumber(item.interior_pillars, ' 柱')}</em>
                </span>
              </div>
            </article>
          ))}
        </div>
        <div className="palace-metric-legend" aria-hidden="true">
          <span><i className="is-area" />面积</span>
          <span><i className="is-height" />高度</span>
          <span><i className="is-pillar" />柱数</span>
        </div>
      </section>

      <section className="palace-data-atlas__panel">
        <div className="palace-data-atlas__head">
          <span>Ritual Grade</span>
          <h4>屋顶与礼制等级</h4>
        </div>
        <div className="palace-roof-stack">
          {prepared.map((item) => (
            <article key={`${item.id}-roof`}>
              <strong>{item.name_zh}</strong>
              <p>{item.roof_form}</p>
              <div>
                {Array.from({ length: 9 }).map((_, index) => (
                  <span key={index} className={index < (item.ritual_rank ?? 0) ? 'is-lit' : ''} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="palace-data-atlas__panel">
        <div className="palace-data-atlas__head">
          <span>Chronology</span>
          <h4>事件密度与类型</h4>
        </div>
        <div className="palace-event-ribbon" aria-label="紫禁城事件时间轴">
          {eventSummary.validEvents.map((event) => {
            const left = ((event.year - eventSummary.minYear) / eventSummary.span) * 100
            const color = EVENT_COLORS[event.type] ?? '#8B7355'
            return (
              <span
                key={`${event.id ?? event.event}-${event.year}`}
                title={`${event.year} ${event.event}`}
                style={{ '--event-left': `${left}%`, '--event-color': color } as React.CSSProperties}
              />
            )
          })}
        </div>
        <div className="palace-event-years">
          <span>{eventSummary.minYear}</span>
          <span>{eventSummary.maxYear}</span>
        </div>
        <div className="palace-event-types">
          {Object.entries(eventSummary.counts).map(([type, count]) => (
            <article key={type}>
              <i style={{ '--event-color': EVENT_COLORS[type] ?? '#8B7355' } as React.CSSProperties} />
              <strong>{EVENT_LABELS[type] ?? type}</strong>
              <span>{count} 件</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
