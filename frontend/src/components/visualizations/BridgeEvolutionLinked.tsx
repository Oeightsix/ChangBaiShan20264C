import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem } from '../../types/data'

type StructureType = '梁' | '拱' | '浮' | '索'

interface BridgePoint {
  id: string
  name: string
  dynasty: string
  province: string
  structure: StructureType
  span: number
  year: number
  material: string
  breakthrough: string
  note: string
}

interface TreeDatum {
  id: string
  label: string
  kind: 'root' | 'structure' | 'breakthrough' | 'bridge'
  structure?: StructureType
  bridgeId?: string
  children?: TreeDatum[]
}

interface BridgeEvolutionLinkedProps {
  items: BridgeDetailItem[]
}

const STRUCTURE_ORDER: StructureType[] = ['梁', '拱', '浮', '索']

const STRUCTURE_COLORS: Record<StructureType, string> = {
  梁: 'var(--viz-5)',
  拱: 'var(--viz-1)',
  浮: 'var(--viz-2)',
  索: 'var(--viz-3)',
}

const DYNASTY_YEAR: Array<[string, number]> = [
  ['隋', 605],
  ['唐', 760],
  ['北宋', 1050],
  ['南宋', 1180],
  ['宋', 1100],
  ['金', 1200],
  ['元', 1320],
  ['明', 1560],
  ['清', 1770],
]

function estimateYear(dynasty: string) {
  const matched = DYNASTY_YEAR.find(([key]) => dynasty.includes(key))
  return matched ? matched[1] : 1500
}

function normalizeStructure(value: string): StructureType {
  if (value === '梁' || value === '拱' || value === '浮' || value === '索') return value
  return '梁'
}

function inferBreakthrough(item: BridgeDetailItem, structure: StructureType) {
  if (structure === '梁') {
    if (item.material.includes('木')) return '木梁廊桥与伸臂体系'
    if (item.arch_count >= 20 || item.span_m >= 20) return '多孔长石梁跨水体系'
    return '常规交通梁桥'
  }

  if (structure === '拱') {
    if (item.material.includes('木')) return '木拱廊桥工艺'
    if (item.arch_count >= 5) return '多孔联拱通航体系'
    if (item.span_m >= 30) return '敞肩单孔大跨突破'
    return '中跨石拱标准化'
  }

  if (structure === '浮') return '梁浮组合与启闭技术'
  return '铁链悬索跨峡突破'
}

function slug(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')
}

function intersects(setA: Set<string>, setB: Set<string>) {
  if (setA.size > setB.size) return intersects(setB, setA)
  for (const value of setA) {
    if (setB.has(value)) return true
  }
  return false
}

export default function BridgeEvolutionLinked({ items }: BridgeEvolutionLinkedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [chartWidth, setChartWidth] = useState(1120)
  const [hoverBridgeId, setHoverBridgeId] = useState<string | null>(null)
  const [selectedBridgeId, setSelectedBridgeId] = useState<string | null>(null)
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const resizeObserver = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0
      if (next > 0) setChartWidth(Math.max(680, Math.floor(next)))
    })

    resizeObserver.observe(node)
    return () => resizeObserver.disconnect()
  }, [])

  const bridgePoints = useMemo(() => {
    const raw = items.map((item, index) => {
      const structure = normalizeStructure(item.structure_type)
      const baseYear = estimateYear(item.dynasty)
      return {
        id: `${slug(item.name)}-${index}`,
        name: item.name,
        dynasty: item.dynasty,
        province: item.province,
        structure,
        span: item.span_m,
        material: item.material,
        note: item.note,
        baseYear,
        breakthrough: inferBreakthrough(item, structure),
      }
    })

    const byYear = d3.group(raw, (item) => item.baseYear)
    const offsetById = new Map<string, number>()

    byYear.forEach((group) => {
      const sorted = [...group].sort((a, b) => a.span - b.span)
      sorted.forEach((item, index) => {
        const jitter = (index - (sorted.length - 1) / 2) * 6
        offsetById.set(item.id, jitter)
      })
    })

    return raw.map((item) => ({
      id: item.id,
      name: item.name,
      dynasty: item.dynasty,
      province: item.province,
      structure: item.structure,
      span: item.span,
      year: item.baseYear + (offsetById.get(item.id) ?? 0),
      material: item.material,
      breakthrough: item.breakthrough,
      note: item.note,
    }))
  }, [items])

  const {
    treeNodes,
    treeLinks,
    descendantBridgeMap,
    leafNodeByBridgeId,
  } = useMemo(() => {
    const groupedByStructure = d3.group(bridgePoints, (item) => item.structure)
    const structureNodes = STRUCTURE_ORDER.map((structure) => {
      const structureItems = groupedByStructure.get(structure) ?? []
      const byBreakthrough = d3.group(structureItems, (item) => item.breakthrough)

      const breakthroughNodes: TreeDatum[] = Array.from(byBreakthrough.entries()).map(
        ([breakthrough, bridges], index) => {
          const maxSpan = d3.max(bridges, (item) => item.span) ?? 0
          return {
            id: `break-${structure}-${index}`,
            label: `${breakthrough} · ${maxSpan.toFixed(1)}m`,
            kind: 'breakthrough',
            structure,
            children: bridges.map((bridge) => ({
              id: `leaf-${bridge.id}`,
              label: bridge.name,
              kind: 'bridge',
              structure,
              bridgeId: bridge.id,
            })),
          }
        },
      )

      return {
        id: `structure-${structure}`,
        label: `${structure}桥`,
        kind: 'structure' as const,
        structure,
        children: breakthroughNodes,
      }
    })

    const treeData: TreeDatum = {
      id: 'bridge-root',
      label: '中国桥梁结构演化',
      kind: 'root',
      children: structureNodes,
    }

    const treeHeight = 360
    const treeWidth = Math.max(820, chartWidth - 24)
    const hierarchyRoot = d3.hierarchy<TreeDatum>(treeData)
    const laidOutRoot = d3
      .tree<TreeDatum>()
      .size([treeHeight - 56, treeWidth - 300])
      .separation((a, b) => (a.parent === b.parent ? 1.08 : 1.35))(hierarchyRoot)

    const nodes = laidOutRoot.descendants()
    const links = laidOutRoot.links()

    const descendants = new Map<string, Set<string>>()
    const leafMap = new Map<string, string>()

    nodes.forEach((node) => {
      const leaves = node.leaves()
      const bridgeIds = new Set<string>()
      leaves.forEach((leaf) => {
        const id = leaf.data.bridgeId
        if (id) bridgeIds.add(id)
      })
      descendants.set(node.data.id, bridgeIds)
      if (node.data.kind === 'bridge' && node.data.bridgeId) {
        leafMap.set(node.data.bridgeId, node.data.id)
      }
    })

    return {
      treeNodes: nodes,
      treeLinks: links,
      descendantBridgeMap: descendants,
      leafNodeByBridgeId: leafMap,
    }
  }, [bridgePoints, chartWidth])

  const activeBridgeId = hoverBridgeId ?? selectedBridgeId
  const activeNodeId = hoverNodeId ?? selectedNodeId
  const activeFilterBridgeSet = activeNodeId ? descendantBridgeMap.get(activeNodeId) ?? null : null
  const activeBridgePathIds = useMemo(() => {
    if (!activeBridgeId) return null
    const leafId = leafNodeByBridgeId.get(activeBridgeId)
    if (!leafId) return null
    const leafNode = treeNodes.find((node) => node.data.id === leafId)
    if (!leafNode) return null
    const pathIds = new Set<string>()
    leafNode.ancestors().forEach((ancestor) => {
      pathIds.add(ancestor.data.id)
    })
    return pathIds
  }, [activeBridgeId, leafNodeByBridgeId, treeNodes])

  const visibleScatter = useMemo(() => {
    if (!activeFilterBridgeSet) return bridgePoints
    return bridgePoints.filter((item) => activeFilterBridgeSet.has(item.id))
  }, [activeFilterBridgeSet, bridgePoints])

  const scatter = useMemo(() => {
    const width = Math.max(820, chartWidth - 24)
    const height = 320
    const margin = { top: 20, right: 20, bottom: 44, left: 64 }
    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom
    const xDomain = d3.extent(bridgePoints, (item) => item.year) as [number, number]
    const yMax = d3.max(bridgePoints, (item) => item.span) ?? 100
    const x = d3.scaleLinear().domain([xDomain[0] - 20, xDomain[1] + 20]).nice().range([0, innerWidth])
    const y = d3.scaleLinear().domain([0, yMax * 1.12]).nice().range([innerHeight, 0])

    return {
      width,
      height,
      margin,
      innerWidth,
      innerHeight,
      x,
      y,
      xTicks: x.ticks(6),
      yTicks: y.ticks(5),
    }
  }, [bridgePoints, chartWidth])

  const treeWidth = Math.max(820, chartWidth - 24)
  const treeHeight = 360
  const structureCounts = useMemo(() => {
    return STRUCTURE_ORDER.map((structure) => ({
      structure,
      count: bridgePoints.filter((item) => item.structure === structure).length,
    }))
  }, [bridgePoints])

  return (
    <div className="bridge-evolution-wrap" ref={containerRef}>
      <div className="bridge-evolution-stage">
        <section className="bridge-evolution-panel bridge-evolution-panel--tree">
          <div className="bridge-evolution-head">
            <p className="t-over">Evolution Tree</p>
            <h4>结构演化树：梁 / 拱 / 浮 / 索四支主干</h4>
          </div>

          <svg className="bridge-evolution-svg" viewBox={`0 0 ${treeWidth} ${treeHeight}`}>
            <g transform="translate(110, 24)">
              {treeLinks.map((link) => {
                const sourceId = link.source.data.id
                const targetId = link.target.data.id
                const targetBridgeSet = descendantBridgeMap.get(targetId) ?? new Set<string>()
                const focusedByBridge = activeBridgePathIds ? activeBridgePathIds.has(targetId) : false
                const focusedByFilter = activeFilterBridgeSet
                  ? intersects(targetBridgeSet, activeFilterBridgeSet)
                  : false
                const isActive = focusedByBridge || (!activeBridgePathIds && focusedByFilter)
                const isDimmed =
                  (activeBridgePathIds && !focusedByBridge) ||
                  (!activeBridgePathIds && activeFilterBridgeSet !== null && !focusedByFilter)

                return (
                  <path
                    key={`${sourceId}-${targetId}`}
                    d={`
                      M ${link.source.y},${link.source.x}
                      C ${(link.source.y + link.target.y) / 2},${link.source.x}
                        ${(link.source.y + link.target.y) / 2},${link.target.x}
                        ${link.target.y},${link.target.x}
                    `}
                    className={`bridge-tree-link ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                  />
                )
              })}

              {treeNodes.map((node) => {
                const nodeBridgeSet = descendantBridgeMap.get(node.data.id) ?? new Set<string>()
                const focusedByBridge = activeBridgeId ? nodeBridgeSet.has(activeBridgeId) : false
                const focusedByFilter = activeFilterBridgeSet
                  ? intersects(nodeBridgeSet, activeFilterBridgeSet)
                  : false
                const isActive = focusedByBridge || (!activeBridgeId && focusedByFilter)
                const isDimmed =
                  (activeBridgeId !== null && !focusedByBridge) ||
                  (activeBridgeId === null && activeFilterBridgeSet !== null && !focusedByFilter)

                const labelClass =
                  node.data.kind === 'structure'
                    ? 'bridge-tree-label bridge-tree-label--structure'
                    : node.data.kind === 'breakthrough'
                      ? 'bridge-tree-label bridge-tree-label--break'
                      : 'bridge-tree-label'

                return (
                  <g
                    key={node.data.id}
                    transform={`translate(${node.y},${node.x})`}
                    className={`bridge-tree-node ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                    onMouseEnter={() => setHoverNodeId(node.data.id)}
                    onMouseLeave={() => setHoverNodeId(null)}
                    onClick={() => {
                      setSelectedNodeId((prev) => (prev === node.data.id ? null : node.data.id))
                      if (node.data.kind === 'bridge' && node.data.bridgeId) {
                        setSelectedBridgeId(node.data.bridgeId)
                      } else {
                        setSelectedBridgeId(null)
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedNodeId((prev) => (prev === node.data.id ? null : node.data.id))
                        if (node.data.kind === 'bridge' && node.data.bridgeId) {
                          setSelectedBridgeId(node.data.bridgeId)
                        } else {
                          setSelectedBridgeId(null)
                        }
                      }
                    }}
                  >
                    <circle r={node.data.kind === 'root' ? 2.2 : 3.6} className="bridge-tree-dot" />
                    {node.data.kind !== 'root' ? (
                      <text x={8} y={4} className={labelClass}>
                        {node.data.label}
                      </text>
                    ) : null}
                  </g>
                )
              })}
            </g>
          </svg>
        </section>

        <section className="bridge-evolution-panel bridge-evolution-panel--scatter">
          <div className="bridge-evolution-head">
            <p className="t-over">Span vs Time</p>
            <h4>跨径突破散点：X=建成年代（朝代估计） · Y=跨径(m)</h4>
          </div>

          <svg className="bridge-evolution-svg" viewBox={`0 0 ${scatter.width} ${scatter.height}`}>
            <g transform={`translate(${scatter.margin.left},${scatter.margin.top})`}>
              {scatter.xTicks.map((tick) => (
                <g key={`x-${tick}`} transform={`translate(${scatter.x(tick)},0)`}>
                  <line y1={0} y2={scatter.innerHeight} className="bridge-scatter-grid" />
                  <text y={scatter.innerHeight + 18} textAnchor="middle" className="bridge-scatter-axis">
                    {Math.round(tick)}
                  </text>
                </g>
              ))}

              {scatter.yTicks.map((tick) => (
                <g key={`y-${tick}`} transform={`translate(0,${scatter.y(tick)})`}>
                  <line x1={0} x2={scatter.innerWidth} className="bridge-scatter-grid" />
                  <text x={-10} y={4} textAnchor="end" className="bridge-scatter-axis">
                    {tick.toFixed(0)}
                  </text>
                </g>
              ))}

              <line x1={0} x2={scatter.innerWidth} y1={scatter.innerHeight} y2={scatter.innerHeight} className="bridge-scatter-axis-line" />
              <line x1={0} x2={0} y1={0} y2={scatter.innerHeight} className="bridge-scatter-axis-line" />

              {visibleScatter.map((bridge) => {
                const isFocused = activeBridgeId === bridge.id
                return (
                  <g key={bridge.id} transform={`translate(${scatter.x(bridge.year)},${scatter.y(bridge.span)})`}>
                    <circle
                      r={isFocused ? 5.2 : 3.8}
                      fill={STRUCTURE_COLORS[bridge.structure]}
                      className="bridge-scatter-dot"
                      onMouseEnter={() => setHoverBridgeId(bridge.id)}
                      onMouseLeave={() => setHoverBridgeId(null)}
                      onClick={() => {
                        setSelectedBridgeId((prev) => (prev === bridge.id ? null : bridge.id))
                        setSelectedNodeId(null)
                      }}
                    >
                      <title>{`${bridge.name}｜${bridge.dynasty}｜跨径 ${bridge.span}m`}</title>
                    </circle>
                    {isFocused ? (
                      <text x={8} y={-8} className="bridge-scatter-label">
                        {bridge.name}
                      </text>
                    ) : null}
                  </g>
                )
              })}

              <text x={scatter.innerWidth / 2} y={scatter.innerHeight + 36} textAnchor="middle" className="bridge-scatter-title">
                建成年代（按朝代中位年估计）
              </text>
              <text transform={`translate(${-48},${scatter.innerHeight / 2}) rotate(-90)`} textAnchor="middle" className="bridge-scatter-title">
                跨径（m）
              </text>
            </g>
          </svg>
        </section>
      </div>

      <div className="bridge-evolution-legend">
        {structureCounts.map((item) => (
          <div key={item.structure} className="bridge-evolution-legend__item">
            <span className="bridge-evolution-legend__dot" style={{ background: STRUCTURE_COLORS[item.structure] }} />
            <span>{item.structure}桥</span>
            <em>{item.count} 例</em>
          </div>
        ))}
      </div>

      <p className="bridge-evolution-note t-small">
        交互提示：悬停散点可高亮演化树路径；悬停或点击树节点可过滤散点，点击叶节点可聚焦单桥技术语义。
      </p>
      <p className="bridge-evolution-note t-small">
        数据源：<code>data/chapter4_bridges_detail.json</code>，散点年代按朝代中位年估计用于比较结构突破节奏。
      </p>
    </div>
  )
}
