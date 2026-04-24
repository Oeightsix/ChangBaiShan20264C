import React, { useMemo } from 'react'
import type { YamenTimeMachineData } from '../../types/data'

interface GovernanceEventStripProps {
  data: YamenTimeMachineData
  activeSiteId: string
}

const EVENT_COLORS: Record<string, string> = {
  established: '#5A8C66',
  moved: '#447A8A',
  renamed: '#6F6AA8',
  abolished: '#8A5B44',
  historical: '#7E756A',
  active: '#5A8C66',
}

function formatYear(year: number) {
  if (year < 0) return `前 ${Math.abs(year)}`
  return `${year}`
}

function clampText(text: string, fallback: string) {
  const value = text.trim()
  return value || fallback
}

function makeTicks(min: number, max: number) {
  const span = max - min
  const step = span > 1600 ? 200 : span > 900 ? 100 : 50
  const start = Math.floor(min / step) * step
  const ticks: number[] = []

  for (let year = start; year <= max; year += step) {
    ticks.push(year)
  }

  if (!ticks.includes(max)) ticks.push(max)
  return ticks
}

export default function GovernanceEventStrip({
  data,
  activeSiteId,
}: GovernanceEventStripProps) {
  const selectedRecord = data.records.find((record) => record.site_id === activeSiteId) ?? null
  const selectedFeatureId = selectedRecord?.featured_site_ids?.[0] ?? null
  const featured = data.featured_sites?.find((item) => item.id === selectedFeatureId) ?? null

  const siteRecords = useMemo(() => {
    return data.records
      .filter((record) =>
        selectedFeatureId
          ? record.featured_site_ids?.includes(selectedFeatureId)
          : record.site_id === activeSiteId,
      )
      .sort((left, right) => (left.start_year ?? 9999) - (right.start_year ?? 9999))
  }, [activeSiteId, data.records, selectedFeatureId])

  const siteEvents = useMemo(() => {
    return data.events
      .filter((event) =>
        selectedFeatureId
          ? event.featured_site_ids?.includes(selectedFeatureId)
          : event.site_id === activeSiteId,
      )
      .sort((left, right) => left.year - right.year)
  }, [activeSiteId, data.events, selectedFeatureId])

  if (!selectedRecord || siteRecords.length === 0) {
    return <div className="viz-empty-state">当前点位还没有可展示的时序事件带。</div>
  }

  const years = [
    ...siteRecords.flatMap((record) => [record.start_year, record.end_year]),
    ...siteEvents.map((event) => event.year),
  ].filter((value): value is number => typeof value === 'number')

  const minYear = Math.min(...years)
  const maxYear = Math.max(...years)
  const ticks = makeTicks(minYear, maxYear)

  const width = 1080
  const leftPad = 118
  const rightPad = 36
  const topPad = 92
  const eventBandHeight = 70
  const rowGap = 58
  const bottomPad = 52
  const svgHeight = topPad + eventBandHeight + siteRecords.length * rowGap + bottomPad
  const innerWidth = width - leftPad - rightPad

  const scaleX = (year: number) => leftPad + ((year - minYear) / Math.max(1, maxYear - minYear)) * innerWidth
  const subjectName = featured?.name ?? selectedRecord.name
  const subjectMeta = featured?.province ?? selectedRecord.present_location ?? selectedRecord.source_ref
  const scopeLabel = featured ? '县衙谱系' : '单点位记录'

  return (
    <div className="governance-strip">
      <div className="governance-strip__head">
        <div>
          <p className="governance-strip__kicker">Installation · County Event Strip</p>
          <h4 className="governance-strip__title">单县迁治事件带</h4>
          <p className="governance-strip__desc">
            点击一个点位后，这里会把它对应的时序记录拉成一条横向事件带。若该点位属于已建档县衙，就展示整条县治谱系；否则展示当前点位本身的事件线。
          </p>
        </div>

        <div className="governance-strip__stats">
          <div>
            <span>当前对象</span>
            <strong>{subjectName}</strong>
          </div>
          <div>
            <span>联动范围</span>
            <strong>{scopeLabel}</strong>
          </div>
          <div>
            <span>事件数量</span>
            <strong>{siteEvents.length}</strong>
          </div>
        </div>
      </div>

      <div className="governance-strip__stage">
        <svg
          viewBox={`0 0 ${width} ${svgHeight}`}
          className="governance-strip__svg"
          role="img"
          aria-label={`${subjectName}时间事件带`}
        >
          <rect x="0" y="0" width={width} height={svgHeight} fill="rgba(255,255,255,0.54)" />

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={scaleX(tick)}
                x2={scaleX(tick)}
                y1={topPad - 18}
                y2={svgHeight - bottomPad + 6}
                stroke="rgba(26,22,18,0.08)"
                strokeWidth="1"
              />
              <text x={scaleX(tick)} y={topPad - 26} textAnchor="middle" className="governance-strip__tick">
                {formatYear(tick)}
              </text>
            </g>
          ))}

          <line
            x1={leftPad}
            x2={width - rightPad}
            y1={topPad + eventBandHeight - 12}
            y2={topPad + eventBandHeight - 12}
            stroke="rgba(26,22,18,0.16)"
            strokeWidth="1.5"
          />

          {siteEvents.map((event, index) => {
            const x = scaleX(event.year)
            const y = topPad + 18 + (index % 3) * 14
            const color = EVENT_COLORS[event.event_type] ?? '#7E756A'
            const fallbackName = subjectName

            return (
              <g key={`${event.site_id}-${event.year}-${index}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={y + 4}
                  y2={topPad + eventBandHeight - 12}
                  stroke={color}
                  strokeOpacity="0.5"
                  strokeWidth="1.4"
                />
                <circle cx={x} cy={y} r="5.5" fill={color} />
                <text x={x + 8} y={y + 4} className="governance-strip__event-label">
                  {clampText(event.title, fallbackName)}
                </text>
              </g>
            )
          })}

          {siteRecords.map((record, index) => {
            const y = topPad + eventBandHeight + index * rowGap
            const start = record.start_year ?? minYear
            const end = record.end_year ?? maxYear
            const barColor = EVENT_COLORS[record.status] ?? '#8B7355'
            const locationLabel = clampText(
              record.present_location ?? '',
              `${record.name}相关治所`,
            ).replace(/^今/, '')

            return (
              <g key={record.site_id}>
                <text x={leftPad - 14} y={y + 4} textAnchor="end" className="governance-strip__row-label">
                  {locationLabel}
                </text>
                <line
                  x1={leftPad}
                  x2={width - rightPad}
                  y1={y}
                  y2={y}
                  stroke="rgba(26,22,18,0.08)"
                  strokeWidth="1"
                />
                <rect
                  x={scaleX(start)}
                  y={y - 11}
                  width={Math.max(6, scaleX(end) - scaleX(start))}
                  height="22"
                  rx="11"
                  fill={barColor}
                  fillOpacity="0.84"
                />
                <text x={scaleX(start)} y={y - 18} className="governance-strip__range-label">
                  {`${formatYear(start)} - ${formatYear(end)}`}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="governance-strip__legend">
        <span>
          <i style={{ background: 'rgba(26,22,18,0.72)' }} />
          {subjectMeta}
        </span>
        {Object.entries(EVENT_COLORS)
          .filter(([key]) => ['established', 'moved', 'renamed', 'abolished'].includes(key))
          .map(([key, color]) => (
            <span key={key}>
              <i style={{ background: color }} />
              {key === 'established'
                ? '设置'
                : key === 'moved'
                  ? '迁治'
                  : key === 'renamed'
                    ? '更名'
                    : '终止'}
            </span>
          ))}
      </div>
    </div>
  )
}
