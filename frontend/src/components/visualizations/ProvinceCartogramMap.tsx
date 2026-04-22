import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { PROVINCE_CARTOGRAM_TILES, formatProvinceLabel, normalizeProvinceName } from '../../utils/provinceUtils'

interface ProvinceMetric {
  province: string
  value: number
}

interface ProvinceCartogramMapProps {
  values: ProvinceMetric[]
  activeProvince?: string | null
  onSelectProvince?: (province: string | null) => void
  accent?: string
  valueFormatter?: (value: number) => string
  emptyLabel?: string
}

const TILE_WIDTH = 52
const TILE_HEIGHT = 40
const TILE_GAP = 10
const MAP_PADDING_X = 28
const MAP_PADDING_Y = 20
const MAP_COLS = 11
const MAP_ROWS = 11
const DEFAULT_ACCENT = '#B08D4C'

export default function ProvinceCartogramMap({
  values,
  activeProvince = null,
  onSelectProvince,
  accent = DEFAULT_ACCENT,
  valueFormatter,
  emptyLabel = '点击省域可筛选',
}: ProvinceCartogramMapProps) {
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null)

  const prepared = useMemo(() => {
    const metricMap = new Map<string, number>()

    values.forEach((item) => {
      const key = normalizeProvinceName(item.province)
      if (!key) return
      metricMap.set(key, (metricMap.get(key) ?? 0) + item.value)
    })

    const ranked = Array.from(metricMap.entries())
      .map(([province, value]) => ({ province, value }))
      .sort((a, b) => b.value - a.value)

    return {
      metricMap,
      ranked,
      maxValue: Math.max(...metricMap.values(), 0),
    }
  }, [values])

  const colorScale = useMemo(() => {
    const domainMax = Math.max(1, prepared.maxValue)
    return d3
      .scaleLinear<string>()
      .domain([0, domainMax * 0.55, domainMax])
      .range(['rgba(255,255,255,0.18)', 'rgba(212, 168, 75, 0.34)', accent])
      .interpolate(d3.interpolateRgb.gamma(2.2))
  }, [accent, prepared.maxValue])

  const selectedProvince = activeProvince ? normalizeProvinceName(activeProvince) : null
  const focusProvince = hoveredProvince ?? selectedProvince
  const focusValue = focusProvince ? prepared.metricMap.get(focusProvince) ?? 0 : null
  const chartWidth = MAP_PADDING_X * 2 + MAP_COLS * TILE_WIDTH + (MAP_COLS - 1) * TILE_GAP + 96
  const chartHeight = MAP_PADDING_Y * 2 + MAP_ROWS * TILE_HEIGHT + (MAP_ROWS - 1) * TILE_GAP

  return (
    <div className="province-cartogram">
      <div className="province-cartogram__head">
        <div>
          <p className="t-over">{focusProvince ? 'Province Focus' : 'National View'}</p>
          <strong>
            {focusProvince
              ? `${formatProvinceLabel(focusProvince)} · ${valueFormatter ? valueFormatter(focusValue ?? 0) : focusValue ?? 0}`
              : emptyLabel}
          </strong>
        </div>
        {onSelectProvince ? (
          <button
            type="button"
            className={`province-cartogram__clear${selectedProvince ? ' is-active' : ''}`}
            onClick={() => onSelectProvince(null)}
          >
            清除筛选
          </button>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="province-cartogram__svg"
        aria-label="中国省域分布简图"
      >
        <defs>
          <linearGradient id="province-cartogram-legend" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
          </linearGradient>
        </defs>

        <g transform={`translate(${MAP_PADDING_X}, ${MAP_PADDING_Y})`}>
          {PROVINCE_CARTOGRAM_TILES.map((tile) => {
            const value = prepared.metricMap.get(tile.key) ?? 0
            const x = tile.gridX * (TILE_WIDTH + TILE_GAP)
            const y = tile.gridY * (TILE_HEIGHT + TILE_GAP)
            const isActive = selectedProvince === tile.key
            const isHovered = hoveredProvince === tile.key
            const hasValue = value > 0

            return (
              <g
                key={tile.key}
                className={`province-cartogram__tile${hasValue ? ' has-value' : ''}${isActive ? ' is-active' : ''}${isHovered ? ' is-hovered' : ''}`}
                onMouseEnter={() => setHoveredProvince(tile.key)}
                onMouseLeave={() => setHoveredProvince(null)}
                onClick={() => {
                  if (!onSelectProvince || !hasValue) return
                  onSelectProvince(isActive ? null : tile.key)
                }}
                role={onSelectProvince && hasValue ? 'button' : undefined}
                tabIndex={onSelectProvince && hasValue ? 0 : undefined}
                onKeyDown={(event) => {
                  if (!onSelectProvince || !hasValue) return
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelectProvince(isActive ? null : tile.key)
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={TILE_WIDTH}
                  height={TILE_HEIGHT}
                  rx={12}
                  fill={hasValue ? colorScale(value) : 'rgba(255,255,255,0.16)'}
                  stroke={isActive ? accent : 'rgba(26, 22, 18, 0.12)'}
                  strokeWidth={isActive ? 2.2 : 1.1}
                  strokeDasharray={!hasValue ? '4 4' : undefined}
                />
                <text
                  x={x + 12}
                  y={y + 17}
                  className="province-cartogram__label"
                >
                  {tile.shortLabel}
                </text>
                <text
                  x={x + TILE_WIDTH - 10}
                  y={y + TILE_HEIGHT - 10}
                  textAnchor="end"
                  className="province-cartogram__value"
                >
                  {hasValue ? (valueFormatter ? valueFormatter(value) : value) : '—'}
                </text>
                <title>{`${tile.fullLabel}：${valueFormatter ? valueFormatter(value) : value}`}</title>
              </g>
            )
          })}
        </g>

        <g transform={`translate(${chartWidth - 58}, ${MAP_PADDING_Y + 8})`}>
          <rect x={0} y={0} width={14} height={160} rx={7} fill="url(#province-cartogram-legend)" />
          <text x={26} y={10} className="province-cartogram__legend-label">
            高
          </text>
          <text x={26} y={156} className="province-cartogram__legend-label">
            低
          </text>
        </g>
      </svg>

      <div className="province-cartogram__rank">
        {prepared.ranked.slice(0, 5).map((item, index) => {
          const isActive = selectedProvince === item.province
          return (
            <button
              key={item.province}
              type="button"
              className={`province-cartogram__chip${isActive ? ' is-active' : ''}`}
              onClick={() => onSelectProvince?.(isActive ? null : item.province)}
            >
              <span>{`${String(index + 1).padStart(2, '0')} · ${formatProvinceLabel(item.province)}`}</span>
              <strong>{valueFormatter ? valueFormatter(item.value) : item.value}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
