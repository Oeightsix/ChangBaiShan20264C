import React, { useMemo } from 'react'
import * as d3 from 'd3'
import { DESIGN_TOKENS } from '../../theme/tokens'

type Point = { x: number; y: number }

export function ChartCard({
  eyebrow,
  title,
  description,
  accent,
  children,
}: {
  eyebrow?: string
  title?: string
  description?: string
  accent?: string
  children: React.ReactNode
}) {
  void description
  return (
    <article 
      className="viz-card premium-museum-viz" 
      style={{ '--viz-accent': accent ?? 'var(--accent-gold)' } as React.CSSProperties}
    >
      <div className="viz-card__border-accent" />
      {eyebrow || title ? (
        <div className="viz-card__header">
          <div className="viz-card__header-info">
            {eyebrow ? <span className="viz-card__eyebrow">{eyebrow}</span> : null}
            {title ? <h4 className="viz-card__title">{title}</h4> : null}
          </div>
          <div className="viz-card__header-line" />
        </div>
      ) : null}
      <div className="viz-card__content">{children}</div>
    </article>
  )
}

export function HeatmapChart({
  rows,
  cols,
  values,
  height = 260,
  minColor = DESIGN_TOKENS.colors.paper[100],
  maxColor = DESIGN_TOKENS.colors.accents.vermilion,
  valueFormatter,
}: {
  rows: string[]
  cols: string[]
  values: Array<{ row: string; col: string; value: number }>
  height?: number
  minColor?: string
  maxColor?: string
  valueFormatter?: (value: number) => string
}) {
  const W = 520
  const H = height
  const margin = { top: 38, right: 18, bottom: 24, left: 90 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const x = d3.scaleBand<string>().domain(cols).range([0, innerW]).padding(0.08)
  const y = d3.scaleBand<string>().domain(rows).range([0, innerH]).padding(0.08)
  const maxValue = d3.max(values, (d) => d.value) ?? 1
  const color = d3.scaleLinear<string>().domain([0, maxValue]).range([minColor, maxColor])

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {cols.map((col) => (
          <text key={col} x={(x(col) ?? 0) + x.bandwidth() / 2} y={-12} textAnchor="middle" className="viz-axis-text">
            {col}
          </text>
        ))}

        {rows.map((row) => (
          <text key={row} x={-12} y={(y(row) ?? 0) + y.bandwidth() / 2 + 4} textAnchor="end" className="viz-axis-text">
            {row}
          </text>
        ))}

        {values.map((cell) => {
          const cellX = x(cell.col) ?? 0
          const cellY = y(cell.row) ?? 0
          const fill = color(cell.value)
          const textColor = cell.value > maxValue * 0.45 ? DESIGN_TOKENS.colors.paper[100] : DESIGN_TOKENS.colors.ink[700]
          return (
            <g key={`${cell.row}-${cell.col}`} transform={`translate(${cellX},${cellY})`}>
              <rect
                width={x.bandwidth()}
                height={y.bandwidth()}
                rx={8}
                fill={fill}
                stroke={DESIGN_TOKENS.colors.semantic.borderRule}
              />
              <text
                x={x.bandwidth() / 2}
                y={y.bandwidth() / 2 + 4}
                textAnchor="middle"
                fill={textColor}
                fontSize="11"
                fontWeight="600"
              >
                {valueFormatter ? valueFormatter(cell.value) : cell.value}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

export function LollipopChart({
  items,
  color = DESIGN_TOKENS.colors.accents.vermilion,
  height = 300,
  valueFormatter,
}: {
  items: Array<{ label: string; value: number; sublabel?: string }>
  color?: string
  height?: number
  valueFormatter?: (value: number) => string
}) {
  const W = 520
  const H = height
  const margin = { top: 20, right: 55, bottom: 20, left: 132 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom
  const max = d3.max(items, (d) => d.value) ?? 1
  const x = d3.scaleLinear().domain([0, max]).range([0, innerW])
  const y = d3.scaleBand<string>().domain(items.map((item) => item.label)).range([0, innerH]).padding(0.44)

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {items.map((item) => {
          const cy = (y(item.label) ?? 0) + y.bandwidth() / 2
          const cx = x(item.value)
          return (
            <g key={item.label}>
              <text x={-12} y={cy + 4} textAnchor="end" className="viz-axis-text">
                {item.label}
              </text>
              <line x1={0} x2={cx} y1={cy} y2={cy} stroke={DESIGN_TOKENS.colors.semantic.highlightWash} strokeWidth="2.2" />
              <circle cx={cx} cy={cy} r="6.5" fill={color} />
              <text x={cx + 12} y={cy + 4} className="viz-value-text">
                {valueFormatter ? valueFormatter(item.value) : item.value}
              </text>
              {item.sublabel ? (
                <text x={0} y={cy - 10} className="viz-meta-text">
                  {item.sublabel}
                </text>
              ) : null}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

export function ScatterPlotChart({
  data,
  xLabel,
  yLabel,
  xDomain,
  yDomain,
  height = 320,
}: {
  data: Array<{ x: number; y: number; r: number; fill: string; label?: string; opacity?: number }>
  xLabel: string
  yLabel: string
  xDomain?: [number, number]
  yDomain?: [number, number]
  height?: number
}) {
  const W = 540
  const H = height
  const margin = { top: 20, right: 18, bottom: 46, left: 58 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom
  const x = d3.scaleLinear().domain(xDomain ?? d3.extent(data, (d) => d.x) as [number, number]).nice().range([0, innerW])
  const y = d3.scaleLinear().domain(yDomain ?? d3.extent(data, (d) => d.y) as [number, number]).nice().range([innerH, 0])
  const xTicks = x.ticks(5)
  const yTicks = y.ticks(5)

  return (
    <svg className="viz-svg scatter-plot-viz" viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <filter id="dot-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {xTicks.map((tick) => (
          <g key={tick} transform={`translate(${x(tick)},0)`}>
            <line y1={0} y2={innerH} stroke="rgba(26,22,18,0.06)" strokeDasharray="2 4" />
            <text y={innerH + 18} textAnchor="middle" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}
        {yTicks.map((tick) => (
          <g key={tick} transform={`translate(0,${y(tick)})`}>
            <line x1={0} x2={innerW} stroke="rgba(26,22,18,0.06)" strokeDasharray="2 4" />
            <text x={-12} y={4} textAnchor="end" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}

        <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="rgba(26,22,18,0.12)" />
        <line x1={0} x2={0} y1={0} y2={innerH} stroke="rgba(26,22,18,0.12)" />

        <g filter="url(#dot-glow)">
          {data.map((point, index) => (
            <circle
              key={`${point.x}-${point.y}-${index}`}
              cx={x(point.x)}
              cy={y(point.y)}
              r={point.r}
              fill={point.fill}
              fillOpacity={point.opacity ?? 0.72}
              stroke="rgba(255,255,255,0.8)"
              strokeWidth="1.2"
              style={{ transition: 'all 300ms ease-out' }}
            >
              {point.label ? <title>{point.label}</title> : null}
            </circle>
          ))}
        </g>

        <text x={innerW / 2} y={innerH + 42} textAnchor="middle" className="viz-axis-title">
          {xLabel}
        </text>
        <text transform={`translate(${-48},${innerH / 2}) rotate(-90)`} textAnchor="middle" className="viz-axis-title">
          {yLabel}
        </text>
      </g>
    </svg>
  )
}

export function MultiLineChart({
  series,
  xLabel,
  yLabel,
  height = 300,
}: {
  series: Array<{ label: string; color: string; points: Point[] }>
  xLabel: string
  yLabel: string
  height?: number
}) {
  const W = 540
  const H = height
  const margin = { top: 22, right: 20, bottom: 46, left: 58 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom
  const allPoints = series.flatMap((item) => item.points)
  const x = d3.scaleLinear().domain(d3.extent(allPoints, (d) => d.x) as [number, number]).nice().range([0, innerW])
  const y = d3.scaleLinear().domain([0, d3.max(allPoints, (d) => d.y) ?? 1]).nice().range([innerH, 0])
  const line = d3.line<Point>().x((d) => x(d.x)).y((d) => y(d.y)).curve(d3.curveMonotoneX)
  const xTicks = x.ticks(5)
  const yTicks = y.ticks(5)

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {xTicks.map((tick) => (
          <g key={tick} transform={`translate(${x(tick)},0)`}>
            <line y1={0} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
            <text y={innerH + 18} textAnchor="middle" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}
        {yTicks.map((tick) => (
          <g key={tick} transform={`translate(0,${y(tick)})`}>
            <line x1={0} x2={innerW} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
            <text x={-10} y={4} textAnchor="end" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}

        {series.map((item) => (
          <g key={item.label}>
            <path d={line(item.points) ?? ''} fill="none" stroke={item.color} strokeWidth="2.5" />
            {item.points.map((point, index) => (
              <circle key={`${item.label}-${index}`} cx={x(point.x)} cy={y(point.y)} r="3.2" fill={item.color} />
            ))}
          </g>
        ))}

        <g transform={`translate(${innerW - 10},8)`}>
          {series.map((item, index) => (
            <g key={item.label} transform={`translate(0,${index * 18})`}>
              <line x1={-70} x2={-54} y1={0} y2={0} stroke={item.color} strokeWidth="2.5" />
              <text x={-48} y={4} className="viz-meta-text">
                {item.label}
              </text>
            </g>
          ))}
        </g>

        <text x={innerW / 2} y={innerH + 38} textAnchor="middle" className="viz-axis-title">
          {xLabel}
        </text>
        <text transform={`translate(${-42},${innerH / 2}) rotate(-90)`} textAnchor="middle" className="viz-axis-title">
          {yLabel}
        </text>
      </g>
    </svg>
  )
}

export function RidgelineChart({
  series,
  xLabel,
  height = 320,
}: {
  series: Array<{ label: string; values: number[]; color: string }>
  xLabel: string
  height?: number
}) {
  const W = 560
  const H = height
  const margin = { top: 24, right: 18, bottom: 42, left: 108 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const flatValues = series.flatMap((item) => item.values)
  const domain = d3.extent(flatValues) as [number, number]
  const x = d3.scaleLinear().domain(domain).nice().range([0, innerW])
  const y = d3.scalePoint<string>().domain(series.map((item) => item.label)).range([0, innerH]).padding(0.8)
  const bins = d3.range(x.domain()[0], x.domain()[1], (x.domain()[1] - x.domain()[0]) / 28)

  const prepared = useMemo(() => {
    return series.map((item) => {
      const histogram = d3
        .bin<number, number>()
        .domain(x.domain() as [number, number])
        .thresholds(bins)(item.values)

      const maxBin = d3.max(histogram, (d) => d.length) ?? 1
      const ridgeScale = d3.scaleLinear().domain([0, maxBin]).range([0, 42])

      const points = histogram.map((bin) => ({
        x: ((bin.x0 ?? 0) + (bin.x1 ?? 0)) / 2,
        y: ridgeScale(bin.length),
      }))

      const area = d3
        .area<Point>()
        .x((d) => x(d.x))
        .y0(y(item.label) ?? 0)
        .y1((d) => (y(item.label) ?? 0) - d.y)
        .curve(d3.curveCatmullRom.alpha(0.5))

      return { ...item, path: area(points) ?? '' }
    })
  }, [bins, series, x, y])

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {x.ticks(6).map((tick) => (
          <g key={tick} transform={`translate(${x(tick)},0)`}>
            <line y1={0} y2={innerH + 4} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
            <text y={innerH + 20} textAnchor="middle" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}

        {prepared.map((item) => {
          const baseY = y(item.label) ?? 0
          return (
            <g key={item.label}>
              <line x1={0} x2={innerW} y1={baseY} y2={baseY} stroke={DESIGN_TOKENS.colors.semantic.borderRule} />
              <path d={item.path} fill={item.color} fillOpacity="0.72" stroke={item.color} strokeWidth="1.2" />
              <text x={-12} y={baseY + 4} textAnchor="end" className="viz-axis-text">
                {item.label}
              </text>
            </g>
          )
        })}

        <text x={innerW / 2} y={innerH + 36} textAnchor="middle" className="viz-axis-title">
          {xLabel}
        </text>
      </g>
    </svg>
  )
}

export function DataTable({
  columns,
  rows,
}: {
  columns: Array<{ key: string; label: string; align?: 'left' | 'right' }>
  rows: Array<Record<string, React.ReactNode>>
}) {
  return (
    <div className="viz-table-wrap">
      <table className="viz-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} style={{ textAlign: column.align ?? 'left' }}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {columns.map((column) => (
                <td key={column.key} style={{ textAlign: column.align ?? 'left' }}>
                  {row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function HorizontalBarRankChart({
  items,
  accent = DESIGN_TOKENS.colors.accents.imperial,
  height,
  valueFormatter,
}: {
  items: Array<{ label: string; value: number; sub?: string }>
  accent?: string
  height?: number
  valueFormatter?: (v: number) => string
}) {
  const ITEM_H = 40
  const W = 520
  const ml = 114
  const mr = 68
  const mt = 8
  const H = height ?? items.length * ITEM_H + mt + 20
  const innerW = W - ml - mr
  const max = d3.max(items, (d) => d.value) ?? 1
  const x = d3.scaleLinear().domain([0, max]).range([0, innerW])

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${ml},${mt})`}>
        {items.map((item, i) => {
          const cy = i * ITEM_H + ITEM_H / 2
          const bw = x(item.value)
          const alpha = 0.72 - 0.32 * (i / Math.max(items.length - 1, 1))
          return (
            <g key={item.label}>
              <text
                x={-ml + 6}
                y={cy}
                dy="0.35em"
                fill="var(--text-muted)"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {`${i + 1 < 10 ? '0' : ''}${i + 1}`}
              </text>
              <text x={-12} y={cy} dy="0.35em" textAnchor="end" className="viz-axis-text">
                {item.label}
              </text>
              <rect x={0} y={cy - 8} width={innerW} height={16} rx={3} fill={DESIGN_TOKENS.colors.semantic.borderRule} />
              <rect x={0} y={cy - 8} width={bw} height={16} rx={3} fill={accent} fillOpacity={alpha} />
              <text x={bw + 9} y={cy} dy="0.35em" className="viz-value-text">
                {valueFormatter ? valueFormatter(item.value) : item.value}
              </text>
              {item.sub ? (
                <text x={0} y={cy - 12} className="viz-meta-text">
                  {item.sub}
                </text>
              ) : null}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

export function StackedBarChart({
  groups,
  keys,
  colors,
  height = 320,
  yLabel,
  normalized = false,
  valueFormatter,
}: {
  groups: Array<{ label: string; values: Record<string, number> }>
  keys: string[]
  colors: Record<string, string>
  height?: number
  yLabel?: string
  normalized?: boolean
  valueFormatter?: (v: number) => string
}) {
  const W = 540
  const H = height
  const margin = { top: 28, right: 130, bottom: 36, left: 52 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const processed = useMemo(() => {
    return groups.map((g) => {
      const total = keys.reduce((s, k) => s + (g.values[k] ?? 0), 0)
      let cum = 0
      return {
        label: g.label,
        total,
        segments: keys.map((k) => {
          const raw = g.values[k] ?? 0
          const val = normalized && total > 0 ? raw / total : raw
          const seg = { key: k, y0: cum, y1: cum + val, raw }
          cum += val
          return seg
        }),
      }
    })
  }, [groups, keys, normalized])

  const maxY = d3.max(processed, (g) => g.segments[g.segments.length - 1]?.y1 ?? 0) ?? 1
  const x = d3.scaleBand<string>().domain(groups.map((g) => g.label)).range([0, innerW]).padding(0.3)
  const y = d3.scaleLinear().domain([0, maxY]).nice().range([innerH, 0])
  const yTicks = y.ticks(5)

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {yTicks.map((tick) => (
          <g key={tick} transform={`translate(0,${y(tick)})`}>
            <line x1={0} x2={innerW} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
            <text x={-8} y={4} textAnchor="end" className="viz-axis-text">
              {normalized ? `${(tick * 100).toFixed(0)}%` : (valueFormatter ? valueFormatter(tick) : tick)}
            </text>
          </g>
        ))}

        <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} />

        {processed.map((g) => (
          <g key={g.label} transform={`translate(${x(g.label) ?? 0},0)`}>
            {g.segments.map((seg) => (
              <rect
                key={seg.key}
                x={0}
                y={y(seg.y1)}
                width={x.bandwidth()}
                height={Math.max(0, y(seg.y0) - y(seg.y1))}
                fill={colors[seg.key] ?? DESIGN_TOKENS.colors.accents.earth}
                rx={2}
              />
            ))}
            <text x={x.bandwidth() / 2} y={innerH + 18} textAnchor="middle" className="viz-axis-text">
              {g.label}
            </text>
          </g>
        ))}

        {yLabel && (
          <text
            transform={`translate(${-38},${innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="viz-axis-title"
          >
            {yLabel}
          </text>
        )}

        <g transform={`translate(${innerW + 12},0)`}>
          {keys.map((k, i) => (
            <g key={k} transform={`translate(0,${i * 18})`}>
              <rect x={0} y={-7} width={12} height={12} rx={2} fill={colors[k] ?? DESIGN_TOKENS.colors.accents.earth} />
              <text x={16} y={4} className="viz-meta-text">
                {k}
              </text>
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

export function ViolinLiteChart({
  series,
  height = 340,
  xLabel,
}: {
  series: Array<{ label: string; values: number[]; color: string }>
  height?: number
  xLabel?: string
}) {
  const W = 520
  const H = height
  const margin = { top: 24, right: 24, bottom: 46, left: 100 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const allValues = series.flatMap((s) => s.values)
  const xDomain = d3.extent(allValues) as [number, number]
  const x = d3.scaleLinear().domain(xDomain).nice().range([0, innerW])
  const bandH = innerH / series.length

  const prepared = useMemo(() => {
    return series.map((s, i) => {
      const sorted = [...s.values].sort(d3.ascending)
      const q1 = d3.quantile(sorted, 0.25) ?? 0
      const median = d3.quantile(sorted, 0.5) ?? 0
      const q3 = d3.quantile(sorted, 0.75) ?? 0
      const mean = d3.mean(sorted) ?? 0

      const binner = d3.bin<number, number>().domain(xDomain).thresholds(20)
      const bins = binner(s.values)
      const maxCount = d3.max(bins, (b) => b.length) ?? 1
      const halfH = bandH * 0.38
      const vy = d3.scaleLinear().domain([0, maxCount]).range([0, halfH])

      const cy = i * bandH + bandH / 2

      const areaFn = d3
        .area<d3.Bin<number, number>>()
        .x((b) => x(((b.x0 ?? 0) + (b.x1 ?? 0)) / 2))
        .y0((b) => cy + vy(b.length))
        .y1((b) => cy - vy(b.length))
        .curve(d3.curveCatmullRom.alpha(0.5))

      return { ...s, cy, q1, q3, median, mean, path: areaFn(bins) ?? '' }
    })
  }, [series, bandH, x, xDomain])

  const xTicks = x.ticks(6)

  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {xTicks.map((tick) => (
          <g key={tick} transform={`translate(${x(tick)},0)`}>
            <line y1={0} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
            <text y={innerH + 18} textAnchor="middle" className="viz-axis-text">
              {tick}
            </text>
          </g>
        ))}

        {prepared.map((s) => (
          <g key={s.label}>
            <text x={-12} y={s.cy + 4} textAnchor="end" className="viz-axis-text">
              {s.label}
            </text>
            <path d={s.path} fill={s.color} fillOpacity="0.55" stroke={s.color} strokeWidth="1.2" />
            <rect
              x={x(s.q1)}
              y={s.cy - 6}
              width={Math.max(0, x(s.q3) - x(s.q1))}
              height={12}
              fill={s.color}
              fillOpacity="0.28"
              rx={2}
            />
            <line
              x1={x(s.median)}
              x2={x(s.median)}
              y1={s.cy - 9}
              y2={s.cy + 9}
              stroke={s.color}
              strokeWidth="2.2"
            />
            <circle cx={x(s.mean)} cy={s.cy} r="3" fill={DESIGN_TOKENS.colors.paper[100]} stroke={s.color} strokeWidth="1.5" />
          </g>
        ))}

        {xLabel && (
          <text x={innerW / 2} y={innerH + 38} textAnchor="middle" className="viz-axis-title">
            {xLabel}
          </text>
        )}
      </g>
    </svg>
  )
}
