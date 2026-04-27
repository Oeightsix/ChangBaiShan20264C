import React, { useMemo, useState } from 'react'
import type { ImperialPalaceItem } from '../../types/data'

// ─── constants ──────────────────────────────────────────────────────────────

const PX_PER_M = 0.09

const DYNASTY_PALETTE: Record<string, string> = {
  西汉: '#C4834B',
  隋唐: '#5B7B8F',
  唐: '#4A7B6B',
  明: '#8B7355',
  明清: '#A33528',
  清: '#7B6B9E',
}

const AXIS_RANK: Record<string, number> = { 无: 0, 弱: 1, 中: 2, 强: 3, 极强: 4 }

// Footprint theater grid (2 rows × 3 cols)
const COLS = 3
const CELL_W = 380
const CELL_H = 270
const GAP_X = 20
const GAP_Y = 30
const MARGIN = 24
const LABEL_TOP = 48    // dynasty + name labels
const AREA_LABEL_H = 18 // area text at bottom
const INNER_W = CELL_W - 60         // 320
const INNER_H = CELL_H - LABEL_TOP - AREA_LABEL_H  // 204
const SVG_W = MARGIN * 2 + COLS * CELL_W + (COLS - 1) * GAP_X   // 1228
const SVG_H = MARGIN * 2 + 2 * CELL_H + GAP_Y                    // 618

// Axis evolution chart
const AX_W = 900
const AX_H = 150
const AX_PAD_X = 80
const AX_PAD_Y = 18
const AX_INNER_W = AX_W - AX_PAD_X * 2   // 740
const AX_INNER_H = AX_H - AX_PAD_Y * 2 - 30  // 84 (30px reserved for labels)
const MAX_RANK = 4

// ─── helpers ────────────────────────────────────────────────────────────────

function cellOrigin(index: number) {
  const col = index % COLS
  const row = Math.floor(index / COLS)
  return {
    x: MARGIN + col * (CELL_W + GAP_X),
    y: MARGIN + row * (CELL_H + GAP_Y),
  }
}

function getPalaceColor(dynasty: string) {
  return DYNASTY_PALETTE[dynasty] ?? '#8B7355'
}

function formatHectares(m2: number) {
  return `${(m2 / 10000).toFixed(0)} 公顷`
}

function stripCitations(text: string) {
  return text.replace(/ :contentReference\[.*?\]\{.*?\}/g, '')
}

// ─── functional ratios ──────────────────────────────────────────────────────

interface Ratio {
  label: string
  value: number
  color: string
}

function buildRatios(palace: ImperialPalaceItem): Ratio[] {
  const sf = palace.system_features as Record<string, unknown>
  const landscape = typeof sf.landscape_ratio === 'number' ? sf.landscape_ratio : null
  const residential = typeof sf.residential_ratio === 'number' ? sf.residential_ratio : null
  const administrative = typeof sf.administrative_ratio === 'number' ? sf.administrative_ratio : null

  if (landscape !== null) {
    const admin = administrative ?? 0
    const res = residential ?? 0
    const pol = Math.max(0, 1 - landscape - res - admin)
    return [
      { label: '政治行政', value: pol + admin, color: '#A33528' },
      { label: '居住', value: res, color: '#5B7B8F' },
      { label: '景观园林', value: landscape, color: '#4A7B6B' },
    ].filter((r) => r.value > 0.01)
  }

  const zones = palace.spatial_structure.zones
  const n = zones.length || 1
  const groups = [
    { label: '政治行政', keys: ['政治', '行政', '朝会'], color: '#A33528' },
    { label: '居住', keys: ['居住'], color: '#5B7B8F' },
    { label: '景观园林', keys: ['景观', '园林', '生态'], color: '#4A7B6B' },
    { label: '生产其他', keys: ['生产'], color: '#8B7355' },
  ]
  return groups
    .map((g) => ({
      ...g,
      value: zones.filter((z) => g.keys.some((k) => z.function.includes(k))).length / n,
    }))
    .filter((r) => r.value > 0.01)
}

// ─── axis gauge ─────────────────────────────────────────────────────────────

function AxisGauge({ strength, color }: { strength: string; color: string }) {
  const rank = AXIS_RANK[strength] ?? 0
  return (
    <div className="imperial-axis-gauge">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="imperial-axis-gauge__dot"
          style={{ background: i <= rank ? color : '#DDD' }}
        />
      ))}
      <span className="imperial-axis-gauge__label">{strength}</span>
    </div>
  )
}

// ─── zone bar ───────────────────────────────────────────────────────────────

function ZoneBar({ ratios }: { ratios: Ratio[] }) {
  return (
    <div className="imperial-zone-bar">
      <div className="imperial-zone-bar__track">
        {ratios.map((r) => (
          <div
            key={r.label}
            className="imperial-zone-bar__segment"
            style={{ width: `${r.value * 100}%`, background: r.color }}
          />
        ))}
      </div>
      <div className="imperial-zone-bar__legend">
        {ratios.map((r) => (
          <div key={r.label} className="imperial-zone-bar__item">
            <span className="imperial-zone-bar__swatch" style={{ background: r.color }} />
            <span>{r.label}</span>
            <strong>{Math.round(r.value * 100)}%</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── axis evolution chart ───────────────────────────────────────────────────

function AxisEvolutionChart({
  palaces,
  activeId,
  onSelect,
}: {
  palaces: ImperialPalaceItem[]
  activeId: string
  onSelect: (id: string) => void
}) {
  const n = palaces.length

  const points = palaces.map((p, i) => {
    const rank = AXIS_RANK[p.spatial_structure.axis.strength] ?? 0
    return {
      x: AX_PAD_X + (i / (n - 1)) * AX_INNER_W,
      y: AX_PAD_Y + ((MAX_RANK - rank) / MAX_RANK) * AX_INNER_H,
      palace: p,
      rank,
      color: getPalaceColor(p.dynasty),
    }
  })

  const pathD = points.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    const prev = points[i - 1]
    const cpx = (prev.x + pt.x) / 2
    return `${acc} C ${cpx.toFixed(1)} ${prev.y.toFixed(1)}, ${cpx.toFixed(1)} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
  }, '')

  const rankLabels = ['无', '弱', '中', '强', '极强']

  return (
    <svg
      viewBox={`0 0 ${AX_W} ${AX_H}`}
      className="imperial-evolution-chart"
      aria-label="中轴强度演变曲线"
    >
      {/* Y-axis labels */}
      {rankLabels.map((label, i) => {
        const y = AX_PAD_Y + ((MAX_RANK - i) / MAX_RANK) * AX_INNER_H
        return (
          <g key={label}>
            <line x1={AX_PAD_X - 5} y1={y} x2={AX_PAD_X} y2={y} stroke="#CCC" strokeWidth={0.8} />
            <text x={AX_PAD_X - 8} y={y + 3.5} textAnchor="end" fontSize={9} fill="#BBB">
              {label}
            </text>
          </g>
        )
      })}

      {/* Horizontal grid */}
      {[1, 2, 3].map((i) => {
        const y = AX_PAD_Y + ((MAX_RANK - i) / MAX_RANK) * AX_INNER_H
        return (
          <line
            key={i}
            x1={AX_PAD_X}
            y1={y}
            x2={AX_W - AX_PAD_X}
            y2={y}
            stroke="#EBEBEB"
            strokeWidth={0.5}
          />
        )
      })}

      {/* Baseline */}
      <line
        x1={AX_PAD_X}
        y1={AX_PAD_Y + AX_INNER_H}
        x2={AX_W - AX_PAD_X}
        y2={AX_PAD_Y + AX_INNER_H}
        stroke="#DDD"
        strokeWidth={0.8}
      />

      {/* Curve */}
      <path d={pathD} fill="none" stroke="#C4834B" strokeWidth={1.5} opacity={0.45} />

      {/* Filled area */}
      <path
        d={`${pathD} L ${points[n - 1].x} ${AX_PAD_Y + AX_INNER_H} L ${points[0].x} ${AX_PAD_Y + AX_INNER_H} Z`}
        fill="#C4834B"
        opacity={0.07}
      />

      {/* Points + drop-lines + labels */}
      {points.map((pt) => {
        const isActive = pt.palace.id === activeId
        const labelY = AX_PAD_Y + AX_INNER_H + 20
        return (
          <g key={pt.palace.id} onClick={() => onSelect(pt.palace.id)} style={{ cursor: 'pointer' }}>
            <line
              x1={pt.x}
              y1={pt.y + 5}
              x2={pt.x}
              y2={labelY - 11}
              stroke={pt.color}
              strokeWidth={0.6}
              strokeDasharray="2 2"
              opacity={0.35}
            />
            <circle cx={pt.x} cy={pt.y} r={isActive ? 7 : 5} fill={pt.color} opacity={isActive ? 1 : 0.55} />
            {isActive && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={11}
                fill="none"
                stroke={pt.color}
                strokeWidth={1}
                opacity={0.35}
              />
            )}
            <text
              x={pt.x}
              y={labelY}
              textAnchor="middle"
              fontSize={9}
              fill={isActive ? pt.color : '#AAA'}
              fontWeight={isActive ? 700 : 400}
            >
              {pt.palace.name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ─── detail panel ───────────────────────────────────────────────────────────

function DetailPanel({
  palace,
  ratios,
}: {
  palace: ImperialPalaceItem
  ratios: Ratio[]
}) {
  const color = getPalaceColor(palace.dynasty)
  const mainHall =
    palace.architecture.main_hall ?? palace.architecture.main_halls?.[0] ?? '—'
  const hallCount =
    palace.architecture.hall_count ?? palace.architecture.building_count ?? null
  const courtyardCount = palace.architecture.courtyard_count ?? null

  const stats = [
    { label: '总面积', value: formatHectares(palace.area.total_m2) },
    palace.area.length_m
      ? { label: '尺度', value: `${palace.area.length_m} × ${palace.area.width_m ?? '?'} m` }
      : null,
    { label: '空间布局', value: palace.spatial_structure.layout },
    { label: '主殿', value: mainHall },
    hallCount !== null ? { label: '殿堂数', value: `${hallCount} 座` } : null,
    courtyardCount !== null ? { label: '院落数', value: `${courtyardCount} 处` } : null,
    palace.architecture.room_count
      ? { label: '房间数', value: `约 ${palace.architecture.room_count} 间` }
      : null,
  ].filter((s): s is { label: string; value: string } => s !== null)

  return (
    <div className="imperial-detail" style={{ borderColor: color }}>
      <div className="imperial-detail__header">
        <span className="imperial-detail__dynasty" style={{ color }}>
          {palace.dynasty} · {palace.location}
        </span>
        <h4 className="imperial-detail__name">{palace.name}</h4>
        <p className="imperial-detail__type">{palace.type}</p>
      </div>

      <div className="imperial-detail__body">
        <div className="imperial-detail__col">
          <ul className="imperial-detail__stats">
            {stats.map((s) => (
              <li key={s.label} className="imperial-detail__stat">
                <span>{s.label}</span>
                <strong>{s.value}</strong>
              </li>
            ))}
          </ul>

          <div className="imperial-detail__meta-label">中轴强度</div>
          <AxisGauge strength={palace.spatial_structure.axis.strength} color={color} />
        </div>

        <div className="imperial-detail__col">
          <div className="imperial-detail__meta-label">功能分区构成</div>
          <ZoneBar ratios={ratios} />

          {palace.spatial_structure.zones.length > 0 && (
            <>
              <div className="imperial-detail__meta-label" style={{ marginTop: 16 }}>
                功能分区
              </div>
              <div className="imperial-detail__zones">
                {palace.spatial_structure.zones.map((z) => (
                  <div key={z.name} className="imperial-detail__zone">
                    <span>{z.name}</span>
                    <em>{z.function}</em>
                  </div>
                ))}
              </div>
            </>
          )}

          {(palace.architecture.building_features ?? []).length > 0 && (
            <>
              <div className="imperial-detail__meta-label" style={{ marginTop: 14 }}>
                建筑特征
              </div>
              <div className="imperial-detail__chips">
                {palace.architecture.building_features!.map((f) => (
                  <span key={f} className="imperial-detail__chip" style={{ borderColor: color, color }}>
                    {f}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {palace.notes && (
        <p className="imperial-detail__notes">{stripCitations(palace.notes)}</p>
      )}
    </div>
  )
}

// ─── footprint theater ──────────────────────────────────────────────────────

function FootprintTheater({
  palaces,
  activeId,
  onSelect,
}: {
  palaces: ImperialPalaceItem[]
  activeId: string
  onSelect: (id: string) => void
}) {
  return (
    <div className="imperial-theater-wrap">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="imperial-theater"
        aria-label="六座皇宫平面尺度同比对照"
      >
        {/* 1 km scale bar */}
        <g transform={`translate(${MARGIN}, ${SVG_H - 20})`}>
          <line x1={0} y1={0} x2={90} y2={0} stroke="#BBB" strokeWidth={1} />
          <line x1={0} y1={-4} x2={0} y2={4} stroke="#BBB" strokeWidth={1} />
          <line x1={90} y1={-4} x2={90} y2={4} stroke="#BBB" strokeWidth={1} />
          <text x={45} y={-7} textAnchor="middle" fontSize={9} fill="#CCC">
            1 km
          </text>
        </g>

        {palaces.map((palace, index) => {
          const { x: cx, y: cy } = cellOrigin(index)
          const rawW = (palace.area.length_m ?? 1000) * PX_PER_M
          const rawH = (palace.area.width_m ?? 1000) * PX_PER_M
          const clamp = Math.min(INNER_W / rawW, INNER_H / rawH, 1)
          const fw = rawW * clamp
          const fh = rawH * clamp
          const drawX = cx + 30 + (INNER_W - fw) / 2
          const drawY = cy + LABEL_TOP + (INNER_H - fh) / 2
          const isActive = palace.id === activeId
          const color = getPalaceColor(palace.dynasty)
          const axisRank = AXIS_RANK[palace.spatial_structure.axis.strength] ?? 0
          const hasWater = palace.spatial_structure.water_system?.exists ?? false
          const waterDominant = palace.spatial_structure.water_system?.dominant ?? false

          return (
            <g key={palace.id} onClick={() => onSelect(palace.id)} style={{ cursor: 'pointer' }}>
              {/* Cell background */}
              <rect
                className="imperial-theater__cell"
                x={cx}
                y={cy}
                width={CELL_W}
                height={CELL_H}
                fill={isActive ? `${color}0D` : 'transparent'}
                stroke={isActive ? color : 'rgba(86, 68, 45, 0.14)'}
                strokeWidth={isActive ? 1.5 : 0.5}
                rx={1}
              />

              {/* Footprint rectangle */}
              <rect
                x={drawX}
                y={drawY}
                width={fw}
                height={fh}
                fill={`${color}20`}
                stroke={color}
                strokeWidth={isActive ? 1.5 : 0.8}
                opacity={isActive ? 1 : 0.6}
              />

              {/* Axis line (if exists) */}
              {palace.spatial_structure.axis.exists && axisRank > 0 && (
                <line
                  x1={drawX + fw / 2}
                  y1={drawY - 3}
                  x2={drawX + fw / 2}
                  y2={drawY + fh + 3}
                  stroke={color}
                  strokeWidth={0.8 + axisRank * 0.45}
                  strokeDasharray="5 3"
                  opacity={0.14 + axisRank * 0.17}
                />
              )}

              {/* Water indicator blob */}
              {hasWater && (
                <ellipse
                  cx={drawX + fw * (waterDominant ? 0.5 : 0.72)}
                  cy={drawY + fh * (waterDominant ? 0.5 : 0.7)}
                  rx={Math.max(6, fw * (waterDominant ? 0.28 : 0.12))}
                  ry={Math.max(4, fh * (waterDominant ? 0.22 : 0.1))}
                  fill="#5B7B8F"
                  opacity={waterDominant ? 0.22 : 0.18}
                />
              )}

              {/* Dynasty label */}
              <text
                x={cx + CELL_W / 2}
                y={cy + 18}
                textAnchor="middle"
                fontSize={9}
                fontWeight={600}
                letterSpacing="0.08em"
                fill={color}
                opacity={isActive ? 1 : 0.7}
              >
                {palace.dynasty}
              </text>

              {/* Palace name */}
              <text
                x={cx + CELL_W / 2}
                y={cy + 36}
                textAnchor="middle"
                fontSize={13}
                fontWeight={isActive ? 700 : 400}
                fill={isActive ? '#1A1A18' : '#6A6258'}
              >
                {palace.name}
              </text>

              {/* Area */}
              <text
                x={cx + CELL_W / 2}
                y={cy + CELL_H - 6}
                textAnchor="middle"
                fontSize={9}
                fill="#BBBBBB"
              >
                {formatHectares(palace.area.total_m2)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ─── main component ──────────────────────────────────────────────────────────

export interface ImperialPalaceCompassProps {
  palaces: ImperialPalaceItem[]
}

export default function ImperialPalaceCompass({ palaces }: ImperialPalaceCompassProps) {
  const defaultId = useMemo(
    () => palaces.find((p) => p.name === '北京故宫')?.id ?? palaces[0]?.id ?? '',
    [palaces],
  )
  const [activeId, setActiveId] = useState(defaultId)

  const activePalace = useMemo(
    () => palaces.find((p) => p.id === activeId) ?? palaces[0],
    [palaces, activeId],
  )

  const ratios = useMemo(
    () => (activePalace ? buildRatios(activePalace) : []),
    [activePalace],
  )

  if (!activePalace) return <div className="viz-empty-state">皇宫对照数据加载中。</div>

  return (
    <div className="imperial-compass">
      {/* 1 · Footprint scale theater */}
      <FootprintTheater palaces={palaces} activeId={activeId} onSelect={setActiveId} />

      {/* 2 · Axis evolution timeline */}
      <div className="imperial-compass__section">
        <p className="imperial-compass__section-label">中轴强度演变 · 西汉→清</p>
        <AxisEvolutionChart palaces={palaces} activeId={activeId} onSelect={setActiveId} />
      </div>

      {/* 3 · Selected palace detail */}
      <DetailPanel palace={activePalace} ratios={ratios} />
    </div>
  )
}
