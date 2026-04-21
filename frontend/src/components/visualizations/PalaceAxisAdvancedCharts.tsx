import React, { useMemo } from 'react'
import * as d3 from 'd3'
import { sankey, sankeyJustify, sankeyLinkHorizontal } from 'd3-sankey'
import { DESIGN_TOKENS } from '../../theme/tokens'
import type { PalaceAxisItem } from '../../types/data'
import { ChartCard } from './DenseCharts'

interface PalaceAxisAdvancedChartsProps {
  items: PalaceAxisItem[]
}

interface StageDefinition {
  key: 'outer-gates' | 'meridian-gate' | 'outer-court' | 'inner-court'
  label: string
  shortLabel: string
  color: string
}

interface EnrichedPalaceItem extends PalaceAxisItem {
  order: number
  shortName: string
  roofGroup: string
  roofScore: number
  stage: StageDefinition
  displayYear: number
  rebuildGap: number | null
}

interface PalaceSankeyNode {
  id: string
  label: string
  column: 'stage' | 'roof' | 'rank'
  color: string
  order: number
}

interface PalaceSankeyLink {
  source: string
  target: string
  value: number
  color: string
}

const STAGE_DEFINITIONS: StageDefinition[] = [
  { key: 'outer-gates', label: '皇城外门', shortLabel: '外门', color: '#C14B3A' },
  { key: 'meridian-gate', label: '宫城正门', shortLabel: '宫门', color: '#B08D4C' },
  { key: 'outer-court', label: '外朝礼殿', shortLabel: '外朝', color: '#6B8E6B' },
  { key: 'inner-court', label: '内廷起点', shortLabel: '内廷', color: '#2E5266' },
]

const ROOF_COLORS: Record<string, string> = {
  庑殿: '#B08D4C',
  歇山: '#C14B3A',
  攒尖: '#2E5266',
  其他: '#8B7355',
}

const PROFILE_COLORS: Record<string, string> = {
  礼制等级: '#B08D4C',
  开间数: '#B03A2E',
  台基层数: '#2E5266',
  屋顶等级: '#6B8E6B',
}

const RANK_COLORS: Record<number, string> = {
  6: '#8B7355',
  7: '#6B8E6B',
  8: '#C14B3A',
  9: '#B08D4C',
}

const ROOF_ORDER = ['庑殿', '歇山', '攒尖', '其他'] as const

function classifyRoofGroup(roofForm: string) {
  if (roofForm.includes('庑殿')) return '庑殿'
  if (roofForm.includes('歇山')) return '歇山'
  if (roofForm.includes('攒尖')) return '攒尖'
  return '其他'
}

function roofScoreFromGroup(roofGroup: string) {
  if (roofGroup === '庑殿') return 4
  if (roofGroup === '歇山') return 3
  if (roofGroup === '攒尖') return 2
  return 1
}

function classifyStage(index: number) {
  if (index <= 1) return STAGE_DEFINITIONS[0]
  if (index === 2) return STAGE_DEFINITIONS[1]
  if (index <= 6) return STAGE_DEFINITIONS[2]
  return STAGE_DEFINITIONS[3]
}

function normalize(value: number, max: number) {
  if (!Number.isFinite(value) || max <= 0) return 0
  return (value / max) * 100
}

function stageBoundary(items: EnrichedPalaceItem[]) {
  return items.reduce<Array<{ start: number; end: number; stage: StageDefinition }>>((acc, item, index) => {
    const last = acc[acc.length - 1]
    if (!last || last.stage.key !== item.stage.key) {
      acc.push({ start: index, end: index, stage: item.stage })
      return acc
    }

    last.end = index
    return acc
  }, [])
}

function prepareItems(items: PalaceAxisItem[]) {
  return items.slice(0, 8).map<EnrichedPalaceItem>((item, index) => {
    const roofGroup = classifyRoofGroup(item.roof_form)
    const displayYear = item.rebuilt_year ?? item.built_year ?? 0

    return {
      ...item,
      order: index + 1,
      shortName: item.name_zh,
      roofGroup,
      roofScore: roofScoreFromGroup(roofGroup),
      stage: classifyStage(index),
      displayYear,
      rebuildGap:
        typeof item.built_year === 'number' && typeof item.rebuilt_year === 'number'
          ? item.rebuilt_year - item.built_year
          : null,
    }
  })
}

function PalaceMetricScatter({ items }: { items: EnrichedPalaceItem[] }) {
  const W = 560
  const H = 360
  const margin = { top: 24, right: 22, bottom: 58, left: 54 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const bayExtent = d3.extent(items, (item) => item.bay_count) as [number, number]
  const rankValues = items
    .map((item) => item.ritual_rank)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  const rankExtent = d3.extent(rankValues) as [number, number]
  const maxTerrace = d3.max(items, (item) => item.terrace_tiers) ?? 1

  const x = d3
    .scaleLinear()
    .domain([Math.max(0, bayExtent[0] - 1), bayExtent[1] + 1])
    .nice()
    .range([0, innerW])
  const y = d3
    .scaleLinear()
    .domain([Math.max(0, rankExtent[0] - 0.8), rankExtent[1] + 0.6])
    .nice()
    .range([innerH, 0])
  const radius = d3.scaleSqrt().domain([1, maxTerrace]).range([8, 20])

  return (
    <div className="palace-chart-block">
      <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {x.ticks(5).map((tick) => (
            <g key={`x-${tick}`} transform={`translate(${x(tick)},0)`}>
              <line y1={0} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
              <text y={innerH + 18} textAnchor="middle" className="viz-axis-text">
                {tick}
              </text>
            </g>
          ))}

          {y.ticks(5).map((tick) => (
            <g key={`y-${tick}`} transform={`translate(0,${y(tick)})`}>
              <line x1={0} x2={innerW} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
              <text x={-10} y={4} textAnchor="end" className="viz-axis-text">
                {tick}
              </text>
            </g>
          ))}

          <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} />
          <line x1={0} x2={0} y1={0} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} />

          {items.map((item, index) => {
            const cy = y(item.ritual_rank ?? rankExtent[0])
            const cx = x(item.bay_count)
            const r = radius(item.terrace_tiers)
            const textDx = index % 2 === 0 ? 10 : -10
            const anchor = index % 2 === 0 ? 'start' : 'end'

            return (
              <g key={item.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={ROOF_COLORS[item.roofGroup] ?? DESIGN_TOKENS.colors.accents.earth}
                  fillOpacity="0.72"
                  stroke={item.stage.color}
                  strokeWidth="2.2"
                >
                  <title>
                    {`${item.name_zh}｜开间 ${item.bay_count}｜礼制等级 ${item.ritual_rank ?? '未定'}｜台基 ${
                      item.terrace_tiers
                    } 层｜${item.roof_form}`}
                  </title>
                </circle>
                <text
                  x={cx + textDx}
                  y={cy - r - 6}
                  textAnchor={anchor}
                  className="viz-meta-text"
                  fill={DESIGN_TOKENS.colors.ink[700]}
                >
                  {item.shortName}
                </text>
              </g>
            )
          })}

          <g transform={`translate(${innerW - 84},${innerH - 54})`}>
            {[1, maxTerrace].map((tier, index) => {
              const r = radius(tier)
              const offsetY = index === 0 ? 26 : 0
              return (
                <g key={tier} transform={`translate(0,${offsetY})`}>
                  <circle
                    cx={r}
                    cy={0}
                    r={r}
                    fill="rgba(176, 141, 76, 0.18)"
                    stroke="rgba(176, 141, 76, 0.72)"
                  />
                  <text x={r * 2 + 8} y={4} className="viz-meta-text">
                    {tier} 层台基
                  </text>
                </g>
              )
            })}
          </g>

          <text x={innerW / 2} y={innerH + 40} textAnchor="middle" className="viz-axis-title">
            开间数
          </text>
          <text
            transform={`translate(${-42},${innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="viz-axis-title"
          >
            礼制等级
          </text>
        </g>
      </svg>

      <div className="palace-chart-legend">
        <div className="palace-chart-legend__row">
          <span className="palace-chart-legend__title">填充</span>
          {ROOF_ORDER.map((roof) => (
            <span key={roof} className="palace-chip">
              <i className="palace-chip__dot" style={{ '--chip-color': ROOF_COLORS[roof] } as React.CSSProperties} />
              {roof}
            </span>
          ))}
        </div>

        <div className="palace-chart-legend__row">
          <span className="palace-chart-legend__title">描边</span>
          {STAGE_DEFINITIONS.map((stage) => (
            <span key={stage.key} className="palace-chip">
              <i
                className="palace-chip__dot palace-chip__dot--outline"
                style={{ '--chip-color': stage.color } as React.CSSProperties}
              />
              {stage.shortLabel}
            </span>
          ))}
        </div>
      </div>

      <p className="palace-chart-note">
        X 轴读开间数，Y 轴读礼制等级，圆面积对应台基层数，填充区分屋顶形制，描边表示按中轴顺序推导出的空间阶段。
      </p>
    </div>
  )
}

function PalaceSequenceProfile({ items }: { items: EnrichedPalaceItem[] }) {
  const W = 560
  const H = 360
  const margin = { top: 52, right: 20, bottom: 74, left: 48 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom
  const stageBands = stageBoundary(items)

  const maxBay = d3.max(items, (item) => item.bay_count) ?? 1
  const maxTerrace = d3.max(items, (item) => item.terrace_tiers) ?? 1
  const maxRank =
    d3.max(items, (item) => (typeof item.ritual_rank === 'number' ? item.ritual_rank : 0)) ?? 1

  const series = [
    {
      label: '礼制等级',
      color: PROFILE_COLORS['礼制等级'],
      points: items.map((item) => ({
        id: item.id,
        value: normalize(item.ritual_rank ?? 0, maxRank),
      })),
    },
    {
      label: '开间数',
      color: PROFILE_COLORS['开间数'],
      points: items.map((item) => ({
        id: item.id,
        value: normalize(item.bay_count, maxBay),
      })),
    },
    {
      label: '台基层数',
      color: PROFILE_COLORS['台基层数'],
      points: items.map((item) => ({
        id: item.id,
        value: normalize(item.terrace_tiers, maxTerrace),
      })),
    },
    {
      label: '屋顶等级',
      color: PROFILE_COLORS['屋顶等级'],
      points: items.map((item) => ({
        id: item.id,
        value: normalize(item.roofScore, 4),
      })),
    },
  ]

  const x = d3.scalePoint<string>().domain(items.map((item) => item.id)).range([0, innerW]).padding(0.5)
  const y = d3.scaleLinear().domain([0, 100]).range([innerH, 0])
  const line = d3
    .line<{ id: string; value: number }>()
    .x((point) => x(point.id) ?? 0)
    .y((point) => y(point.value))
    .curve(d3.curveMonotoneX)

  const step =
    items.length > 1 ? (x(items[1].id) ?? innerW / 2) - (x(items[0].id) ?? 0) : innerW

  return (
    <div className="palace-chart-block">
      <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {stageBands.map((band) => {
            const startX = Math.max(0, (x(items[band.start].id) ?? 0) - step / 2)
            const endX = Math.min(innerW, (x(items[band.end].id) ?? innerW) + step / 2)

            return (
              <g key={band.stage.key}>
                <rect
                  x={startX}
                  y={0}
                  width={Math.max(0, endX - startX)}
                  height={innerH}
                  fill={band.stage.color}
                  fillOpacity="0.06"
                />
                <text
                  x={(startX + endX) / 2}
                  y={-12}
                  textAnchor="middle"
                  className="viz-meta-text"
                  fill={band.stage.color}
                >
                  {band.stage.label}
                </text>
              </g>
            )
          })}

          {[0, 25, 50, 75, 100].map((tick) => (
            <g key={tick} transform={`translate(0,${y(tick)})`}>
              <line x1={0} x2={innerW} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
              <text x={-10} y={4} textAnchor="end" className="viz-axis-text">
                {tick}
              </text>
            </g>
          ))}

          {series.map((item) => (
            <g key={item.label}>
              <path d={line(item.points) ?? ''} fill="none" stroke={item.color} strokeWidth="2.4" />
              {item.points.map((point) => (
                <circle
                  key={`${item.label}-${point.id}`}
                  cx={x(point.id) ?? 0}
                  cy={y(point.value)}
                  r="3.3"
                  fill={item.color}
                />
              ))}
            </g>
          ))}

          {items.map((item) => (
            <text
              key={item.id}
              x={x(item.id) ?? 0}
              y={innerH + 18}
              textAnchor="end"
              className="viz-axis-text"
              transform={`rotate(-28 ${x(item.id) ?? 0} ${innerH + 18})`}
            >
              {item.shortName}
            </text>
          ))}

          <text x={innerW / 2} y={innerH + 54} textAnchor="middle" className="viz-axis-title">
            中轴推进顺序
          </text>
          <text
            transform={`translate(${-38},${innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="viz-axis-title"
          >
            统一归一化指数
          </text>
        </g>
      </svg>

      <div className="palace-profile-legend">
        {series.map((item) => (
          <span key={item.label} className="palace-profile-legend__item">
            <i className="palace-profile-legend__line" style={{ '--chip-color': item.color } as React.CSSProperties} />
            {item.label}
          </span>
        ))}
      </div>

      <p className="palace-chart-note">
        以 0-100 的统一比例阅读礼序抬升过程，可直接比较礼制等级、开间尺度、台基层次与屋顶等级在中轴推进中的同步变化。
      </p>
    </div>
  )
}

function PalaceRitualSankey({ items }: { items: EnrichedPalaceItem[] }) {
  const W = 560
  const H = 360

  const graph = useMemo(() => {
    const stageNodes = STAGE_DEFINITIONS.map<PalaceSankeyNode>((stage, index) => ({
      id: `stage-${stage.key}`,
      label: stage.label,
      column: 'stage',
      color: stage.color,
      order: index,
    }))

    const roofNodes = ROOF_ORDER.filter((roof) => items.some((item) => item.roofGroup === roof)).map<PalaceSankeyNode>(
      (roof, index) => ({
        id: `roof-${roof}`,
        label: roof,
        column: 'roof',
        color: ROOF_COLORS[roof],
        order: index,
      }),
    )

    const rankValues = Array.from(
      new Set(
        items
          .map((item) => item.ritual_rank)
          .filter((value): value is number => typeof value === 'number' && Number.isFinite(value)),
      ),
    ).sort((a, b) => a - b)

    const rankNodes = rankValues.map<PalaceSankeyNode>((rank, index) => ({
      id: `rank-${rank}`,
      label: `${rank} 级`,
      column: 'rank',
      color: RANK_COLORS[rank] ?? DESIGN_TOKENS.colors.accents.imperial,
      order: index,
    }))

    const stageRoofTotals = d3.rollups(
      items,
      (group) => d3.sum(group, (item) => item.bay_count),
      (item) => item.stage.key,
      (item) => item.roofGroup,
    )

    const roofRankTotals = d3.rollups(
      items.filter((item) => typeof item.ritual_rank === 'number'),
      (group) => d3.sum(group, (item) => item.bay_count),
      (item) => item.roofGroup,
      (item) => item.ritual_rank as number,
    )

    const links: PalaceSankeyLink[] = []

    stageRoofTotals.forEach(([stageKey, roofEntries]) => {
      const stage = STAGE_DEFINITIONS.find((entry) => entry.key === stageKey)
      roofEntries.forEach(([roof, total]) => {
        if (!stage || total <= 0) return
        links.push({
          source: `stage-${stageKey}`,
          target: `roof-${roof}`,
          value: total,
          color: stage.color,
        })
      })
    })

    roofRankTotals.forEach(([roof, rankEntries]) => {
      rankEntries.forEach(([rank, total]) => {
        if (total <= 0) return
        links.push({
          source: `roof-${roof}`,
          target: `rank-${rank}`,
          value: total,
          color: ROOF_COLORS[roof] ?? DESIGN_TOKENS.colors.accents.earth,
        })
      })
    })

    const layout = sankey<PalaceSankeyNode, PalaceSankeyLink>()
      .nodeId((node) => node.id)
      .nodeAlign(sankeyJustify)
      .nodeWidth(14)
      .nodePadding(18)
      .nodeSort((a, b) => a.order - b.order)
      .extent([
        [20, 18],
        [W - 20, H - 18],
      ])({
        nodes: [...stageNodes, ...roofNodes, ...rankNodes].map((node) => ({ ...node })),
        links: links.map((link) => ({ ...link })),
      })

    return layout
  }, [items])

  const linkPath = sankeyLinkHorizontal<PalaceSankeyNode, PalaceSankeyLink>()

  return (
    <div className="palace-chart-block">
      <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
        <g>
          {graph.links.map((link, index) => (
            <path
              key={`${String(link.source)}-${String(link.target)}-${index}`}
              d={linkPath(link) ?? ''}
              fill="none"
              stroke={link.color}
              strokeOpacity="0.28"
              strokeWidth={Math.max(1, link.width ?? 0)}
            />
          ))}

          {graph.nodes.map((node) => {
            const x0 = node.x0 ?? 0
            const x1 = node.x1 ?? 0
            const y0 = node.y0 ?? 0
            const y1 = node.y1 ?? 0
            const width = Math.max(4, x1 - x0)
            const height = Math.max(6, y1 - y0)
            const centerX = (x0 + x1) / 2
            const centerY = (y0 + y1) / 2
            const total = Math.round(node.value ?? 0)
            const isLeft = node.column === 'stage'
            const isMiddle = node.column === 'roof'

            return (
              <g key={node.id}>
                <rect
                  x={x0}
                  y={y0}
                  width={width}
                  height={height}
                  fill={node.color}
                  fillOpacity="0.88"
                  stroke={DESIGN_TOKENS.colors.paper[100]}
                  strokeWidth="1"
                  rx="2"
                />

                {isLeft ? (
                  <text x={x0 - 8} y={centerY + 4} textAnchor="end" className="viz-meta-text">
                    {`${node.label} · ${total} 间`}
                  </text>
                ) : null}

                {isMiddle ? (
                  <text x={centerX} y={y0 - 8} textAnchor="middle" className="viz-meta-text">
                    {`${node.label} · ${total} 间`}
                  </text>
                ) : null}

                {node.column === 'rank' ? (
                  <text x={x1 + 8} y={centerY + 4} textAnchor="start" className="viz-meta-text">
                    {`${node.label} · ${total} 间`}
                  </text>
                ) : null}
              </g>
            )
          })}
        </g>
      </svg>

      <p className="palace-chart-note">
        以“总开间数”作为连线宽度，把轴线位置、屋顶形制与礼制等级三层关系串成一张流向图，读出哪些空间阶段承载了更强的礼制尺度。
      </p>
    </div>
  )
}

function PalaceRebuildTimeline({ items }: { items: EnrichedPalaceItem[] }) {
  const W = 560
  const H = 360
  const margin = { top: 24, right: 28, bottom: 44, left: 102 }
  const innerW = W - margin.left - margin.right
  const innerH = H - margin.top - margin.bottom

  const startYear = d3.min(items, (item) => item.built_year ?? item.displayYear) ?? 1400
  const endYear = d3.max(items, (item) => item.displayYear) ?? 1900

  const x = d3
    .scaleLinear()
    .domain([Math.floor(startYear / 50) * 50, Math.ceil(endYear / 50) * 50])
    .range([0, innerW])
  const y = d3.scaleBand<string>().domain(items.map((item) => item.id)).range([0, innerH]).padding(0.42)

  return (
    <div className="palace-chart-block">
      <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`}>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {x.ticks(6).map((tick) => (
            <g key={tick} transform={`translate(${x(tick)},0)`}>
              <line y1={0} y2={innerH} stroke={DESIGN_TOKENS.colors.semantic.borderRule} strokeDasharray="3 6" />
              <text y={innerH + 18} textAnchor="middle" className="viz-axis-text">
                {tick}
              </text>
            </g>
          ))}

          {items.map((item) => {
            const cy = (y(item.id) ?? 0) + y.bandwidth() / 2
            const builtYear = item.built_year ?? item.displayYear
            const displayYear = item.displayYear
            const hasRebuild = typeof item.rebuilt_year === 'number'

            return (
              <g key={item.id}>
                <text x={-12} y={cy + 4} textAnchor="end" className="viz-axis-text">
                  {item.shortName}
                </text>

                <line
                  x1={x(builtYear)}
                  x2={x(displayYear)}
                  y1={cy}
                  y2={cy}
                  stroke={item.stage.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                <circle
                  cx={x(builtYear)}
                  cy={cy}
                  r="4.2"
                  fill={DESIGN_TOKENS.colors.paper[100]}
                  stroke={item.stage.color}
                  strokeWidth="1.8"
                />

                {hasRebuild ? (
                  <rect
                    x={x(displayYear) - 4}
                    y={cy - 4}
                    width="8"
                    height="8"
                    fill={item.stage.color}
                    transform={`rotate(45 ${x(displayYear)} ${cy})`}
                  />
                ) : (
                  <circle cx={x(displayYear)} cy={cy} r="4.2" fill={item.stage.color} />
                )}

                <text x={x(builtYear)} y={cy - 10} textAnchor="middle" className="viz-meta-text">
                  {builtYear}
                </text>

                {hasRebuild ? (
                  <text x={x(displayYear) + 8} y={cy + 4} className="viz-meta-text">
                    {`重修 +${item.rebuildGap ?? 0} 年`}
                  </text>
                ) : null}
              </g>
            )
          })}

          <text x={innerW / 2} y={innerH + 36} textAnchor="middle" className="viz-axis-title">
            营建与重修年代
          </text>
        </g>
      </svg>

      <p className="palace-chart-note">
        用营建年与重修年构成节点寿命谱。除大清门外，其余 7 个节点都留下了明确的重修锚点，显示礼制核心部位持续被修护与重申。
      </p>
    </div>
  )
}

export default function PalaceAxisAdvancedCharts({ items }: PalaceAxisAdvancedChartsProps) {
  const enrichedItems = useMemo(() => prepareItems(items), [items])

  if (enrichedItems.length === 0) return null

  return (
    <div className="viz-grid palace-advanced-grid">
      <ChartCard eyebrow="Multi-Dimensional Scatter" title="开间 × 礼级 × 台基 × 屋顶四维散点谱" accent="var(--accent-gold)">
        <PalaceMetricScatter items={enrichedItems} />
      </ChartCard>

      <ChartCard eyebrow="Axis Profile" title="中轴礼序能级剖面" accent="var(--accent-red)">
        <PalaceSequenceProfile items={enrichedItems} />
      </ChartCard>

      <ChartCard eyebrow="Ritual Flow" title="按总开间折算的礼制流向图" accent="var(--accent-blue)">
        <PalaceRitualSankey items={enrichedItems} />
      </ChartCard>

      <ChartCard eyebrow="Build & Rebuild" title="营建-重修年代谱" accent="var(--accent-green)">
        <PalaceRebuildTimeline items={enrichedItems} />
      </ChartCard>
    </div>
  )
}
