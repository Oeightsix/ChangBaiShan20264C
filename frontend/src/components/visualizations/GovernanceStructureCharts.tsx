import React, { useMemo } from 'react'
import * as d3 from 'd3'
import type { YamenTimeMachineData, YamenTimeMachineRecord } from '../../types/data'

interface GovernanceStructureChartsProps {
  data: YamenTimeMachineData
}

interface Period {
  id: string
  label: string
  start: number
  end: number
}

interface Region {
  id: string
  label: string
  test: (record: YamenTimeMachineRecord) => boolean
}

const PERIODS: Period[] = [
  { id: 'pre-qin', label: '先秦', start: -800, end: -221 },
  { id: 'qin-han', label: '秦汉', start: -221, end: 220 },
  { id: 'wei-jin', label: '魏晋', start: 220, end: 589 },
  { id: 'sui-tang', label: '隋唐', start: 589, end: 907 },
  { id: 'song-liao-jin', label: '宋辽金', start: 907, end: 1279 },
  { id: 'yuan', label: '元', start: 1279, end: 1368 },
  { id: 'ming', label: '明', start: 1368, end: 1644 },
  { id: 'qing', label: '清', start: 1644, end: 1912 },
]

const REGIONS: Region[] = [
  { id: 'north', label: '华北', test: (record) => inBox(record, 105, 122.5, 34, 42.5) },
  { id: 'east', label: '华东', test: (record) => inBox(record, 115, 123.5, 27, 34) },
  { id: 'central', label: '华中', test: (record) => inBox(record, 108, 116, 27, 34.5) },
  { id: 'south', label: '华南', test: (record) => inBox(record, 108, 122, 18, 27) },
  { id: 'southwest', label: '西南', test: (record) => inBox(record, 97, 108.5, 21, 34) },
  { id: 'northwest', label: '西北', test: (record) => inBox(record, 73, 108, 34, 50) },
  { id: 'northeast', label: '东北', test: (record) => inBox(record, 119, 135, 39, 54) },
]

const LEVEL_GROUPS = [
  {
    id: 'county',
    label: '县治',
    color: '#5A8C66',
    match: (level: string) => level.includes('县') || level.includes('侯国') || level.includes('国'),
  },
  {
    id: 'zhou',
    label: '州治',
    color: '#8A6B8E',
    match: (level: string) => level.includes('州') && !level.includes('土') && !level.includes('羁縻'),
  },
  {
    id: 'prefecture',
    label: '府厅',
    color: '#447A8A',
    match: (level: string) => level.includes('府') || level.includes('厅') || level.includes('军'),
  },
  {
    id: 'military',
    label: '军卫',
    color: '#8A5B44',
    match: (level: string) => level.includes('卫') || level.includes('所') || level.includes('千户'),
  },
  {
    id: 'native',
    label: '土司羁縻',
    color: '#B08D4C',
    match: (level: string) =>
      level.includes('土') ||
      level.includes('司') ||
      level.includes('羁縻') ||
      level.includes('安抚') ||
      level.includes('宣抚') ||
      level.includes('宣慰'),
  },
  {
    id: 'other',
    label: '其他',
    color: '#7E756A',
    match: () => true,
  },
] as const

function inBox(record: YamenTimeMachineRecord, minLon: number, maxLon: number, minLat: number, maxLat: number) {
  return typeof record.lon === 'number' &&
    typeof record.lat === 'number' &&
    record.lon >= minLon &&
    record.lon < maxLon &&
    record.lat >= minLat &&
    record.lat < maxLat
}

function overlaps(record: YamenTimeMachineRecord, start: number, end: number) {
  const recordStart = typeof record.start_year === 'number' ? record.start_year : start
  const recordEnd = typeof record.end_year === 'number' ? record.end_year : end
  return recordStart <= end && recordEnd >= start
}

function activeInYear(record: YamenTimeMachineRecord, year: number) {
  const start = typeof record.start_year === 'number' ? record.start_year : year
  const end = typeof record.end_year === 'number' ? record.end_year : year
  return start <= year && end >= year
}

function getRegion(record: YamenTimeMachineRecord) {
  return REGIONS.find((region) => region.test(record))?.id ?? 'other'
}

function getLevelGroup(record: YamenTimeMachineRecord) {
  const level = `${record.admin_type ?? ''}${record.level ?? ''}`
  return LEVEL_GROUPS.find((group) => group.match(level)) ?? LEVEL_GROUPS[LEVEL_GROUPS.length - 1]
}

function formatYear(year: number) {
  return year < 0 ? `前${Math.abs(year)}` : `${year}`
}

function GovernanceHeatmap({ records }: { records: YamenTimeMachineRecord[] }) {
  const prepared = useMemo(() => {
    const cells = REGIONS.flatMap((region) =>
      PERIODS.map((period) => {
        const count = records.filter((record) => getRegion(record) === region.id && overlaps(record, period.start, period.end)).length
        return { region, period, count }
      }),
    )
    const max = d3.max(cells, (cell) => cell.count) ?? 1
    return { cells, max }
  }, [records])

  const width = 1080
  const height = 430
  const margin = { top: 56, right: 28, bottom: 52, left: 92 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const x = d3.scaleBand<string>().domain(PERIODS.map((period) => period.id)).range([0, innerWidth]).padding(0.08)
  const y = d3.scaleBand<string>().domain(REGIONS.map((region) => region.id)).range([0, innerHeight]).padding(0.12)
  const color = d3
    .scaleSequential((value: number) => d3.interpolateRgbBasis(['#f8f1df', '#d6b56b', '#9a5a3b', '#4f6f60'])(value))
    .domain([0, Math.sqrt(prepared.max)])

  return (
    <div className="governance-structure__panel">
      <div className="governance-structure__panel-head">
        <span>Dynasty Heatmap</span>
        <strong>朝代更替热力图</strong>
      </div>
      <svg className="governance-structure__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="官府节点朝代区域热力图">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {PERIODS.map((period) => (
            <g key={period.id} transform={`translate(${(x(period.id) ?? 0) + x.bandwidth() / 2},0)`}>
              <text y={-24} textAnchor="middle" className="governance-structure__axis">
                {period.label}
              </text>
              <text y={-8} textAnchor="middle" className="governance-structure__subaxis">
                {formatYear(period.start)}-{formatYear(period.end)}
              </text>
            </g>
          ))}

          {REGIONS.map((region) => (
            <text key={region.id} x={-16} y={(y(region.id) ?? 0) + y.bandwidth() / 2 + 5} textAnchor="end" className="governance-structure__axis">
              {region.label}
            </text>
          ))}

          {prepared.cells.map((cell) => {
            const xPos = x(cell.period.id) ?? 0
            const yPos = y(cell.region.id) ?? 0
            const fill = color(Math.sqrt(cell.count))
            const isHot = cell.count > prepared.max * 0.42

            return (
              <g key={`${cell.region.id}-${cell.period.id}`} transform={`translate(${xPos},${yPos})`}>
                <rect width={x.bandwidth()} height={y.bandwidth()} rx="4" fill={fill} stroke="rgba(26,22,18,0.1)">
                  <title>{`${cell.region.label} ${cell.period.label}: ${cell.count} 条治所记录`}</title>
                </rect>
                <text
                  x={x.bandwidth() / 2}
                  y={y.bandwidth() / 2 + 5}
                  textAnchor="middle"
                  className={isHot ? 'governance-structure__cell-value is-hot' : 'governance-structure__cell-value'}
                >
                  {cell.count}
                </text>
              </g>
            )
          })}

          <text x={innerWidth / 2} y={innerHeight + 38} textAnchor="middle" className="governance-structure__caption">
            按时间段内发生重叠的治所记录计数，区域由经纬度粗分。
          </text>
        </g>
      </svg>
    </div>
  )
}

function GovernanceStream({ records }: { records: YamenTimeMachineRecord[] }) {
  const prepared = useMemo(() => {
    const years = d3.range(-700, 1920, 50)
    const rows = years.map((year) => {
      const row: Record<string, number> & { year: number } = { year }

      LEVEL_GROUPS.forEach((group) => {
        const count = records.filter((record) => activeInYear(record, year) && getLevelGroup(record).id === group.id).length
        row[group.id] = Math.sqrt(count)
      })

      return row
    })

    const keys = LEVEL_GROUPS.map((group) => group.id)
    const stacked = d3.stack<Record<string, number> & { year: number }>().keys(keys).offset(d3.stackOffsetWiggle)(rows)
    return { rows, stacked }
  }, [records])

  const width = 1080
  const height = 460
  const margin = { top: 30, right: 32, bottom: 58, left: 54 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom
  const x = d3.scaleLinear().domain([-700, 1915]).range([0, innerWidth])
  const yExtent = d3.extent(prepared.stacked.flat(2)) as [number, number]
  const y = d3.scaleLinear().domain(yExtent).range([innerHeight, 0]).nice()
  const area = d3
    .area<d3.SeriesPoint<Record<string, number> & { year: number }>>()
    .x((point) => x(point.data.year))
    .y0((point) => y(point[0]))
    .y1((point) => y(point[1]))
    .curve(d3.curveCatmullRom.alpha(0.35))
  const ticks = [-700, -221, 220, 589, 907, 1279, 1368, 1644, 1912]

  return (
    <div className="governance-structure__panel">
      <div className="governance-structure__panel-head">
        <span>Rank Stream</span>
        <strong>行政层级演化河流图</strong>
      </div>
      <svg className="governance-structure__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="官府行政层级演化河流图">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {ticks.map((tick) => (
            <g key={tick} transform={`translate(${x(tick)},0)`}>
              <line y1={0} y2={innerHeight} stroke="rgba(26,22,18,0.08)" strokeDasharray="4 7" />
              <text y={innerHeight + 22} textAnchor="middle" className="governance-structure__subaxis">
                {formatYear(tick)}
              </text>
            </g>
          ))}

          {prepared.stacked.map((series) => {
            const group = LEVEL_GROUPS.find((item) => item.id === series.key) ?? LEVEL_GROUPS[LEVEL_GROUPS.length - 1]
            return (
              <path key={series.key} d={area(series) ?? ''} fill={group.color} fillOpacity="0.78" stroke={group.color} strokeWidth="1.2">
                <title>{group.label}</title>
              </path>
            )
          })}

          <line x1={0} x2={innerWidth} y1={y(0)} y2={y(0)} stroke="rgba(26,22,18,0.2)" />
          <text x={innerWidth / 2} y={innerHeight + 48} textAnchor="middle" className="governance-structure__caption">
            每 50 年取一次活跃记录，河流面积使用平方根压缩以保留小层级可见性。
          </text>
        </g>
      </svg>

      <div className="governance-structure__legend">
        {LEVEL_GROUPS.map((group) => (
          <span key={group.id}>
            <i style={{ background: group.color }} />
            {group.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function GovernanceStructureCharts({ data }: GovernanceStructureChartsProps) {
  const records = useMemo(
    () => data.records.filter((record) => typeof record.lon === 'number' && typeof record.lat === 'number'),
    [data.records],
  )

  return (
    <div className="governance-structure">
      <div className="governance-structure__head">
        <p className="governance-structure__kicker">Installation · Governance Structure Atlas</p>
        <h4 className="governance-structure__title">从点位时光机读出制度结构</h4>
        <p className="governance-structure__desc">
          同一批县治网络数据被重新折叠成两张图：一张看朝代与区域的密度更替，一张看县、州、府厅、军卫与土司羁縻层级的历史涨落。
        </p>
      </div>

      <GovernanceHeatmap records={records} />
      <GovernanceStream records={records} />
    </div>
  )
}
