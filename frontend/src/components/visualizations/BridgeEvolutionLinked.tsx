import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem, BuildingPointProperties } from '../../types/data'

type StructureType = '梁' | '拱' | '浮' | '索'
type ScatterMode = 'measured' | 'all' | 'estimated'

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
  explanation: string
  note: string
  sourceType: 'measured' | 'estimated'
}

interface TreeDatum {
  id: string
  label: string
  kind: 'root' | 'structure' | 'breakthrough' | 'bridge'
  structure?: StructureType
  bridgeId?: string
  summary?: string
  children?: TreeDatum[]
}

interface BridgeEvolutionLinkedProps {
  items: BridgeDetailItem[]
  catalog: BuildingPointProperties[]
}

const STRUCTURE_ORDER: StructureType[] = ['梁', '拱', '浮', '索']
const TARGET_SCATTER_POINTS = 68
const LEAVES_PER_BREAKTHROUGH = 3

const STRUCTURE_COLORS: Record<StructureType, string> = {
  梁: 'var(--viz-5)',
  拱: 'var(--viz-1)',
  浮: 'var(--viz-2)',
  索: 'var(--viz-3)',
}

const BREAKTHROUGH_EXPLANATIONS: Record<string, string> = {
  木梁廊桥与伸臂体系: '伸臂叠梁增跨',
  多孔长石梁跨水体系: '多孔石梁越海',
  常规交通梁桥: '常规跨水梁制',
  木拱廊桥工艺: '编木拱肋受压',
  多孔联拱通航体系: '联拱分洪通航',
  敞肩单孔大跨突破: '首创敞肩减载',
  中跨石拱标准化: '石券拱制成熟',
  梁浮组合与启闭技术: '浮舟可启闭',
  铁链悬索跨峡突破: '铁链跨峡长索',
}

const DYNASTY_YEAR: Array<[string, number]> = [
  ['东汉', 120],
  ['汉', 80],
  ['南朝', 500],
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

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function estimateYear(dynasty: string) {
  const matched = DYNASTY_YEAR.find(([key]) => dynasty.includes(key))
  return matched ? matched[1] : 1500
}

function normalizeStructure(value: string): StructureType {
  if (value === '梁' || value === '拱' || value === '浮' || value === '索') return value
  return '梁'
}

function slug(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')
}

function normalizeName(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/[·•]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function evenlySample<T>(items: T[], target: number) {
  if (items.length <= target) return items
  const used = new Set<number>()
  const result: T[] = []

  for (let index = 0; index < target; index += 1) {
    const next = Math.round((index * (items.length - 1)) / (target - 1))
    if (used.has(next)) continue
    used.add(next)
    result.push(items[next])
  }

  return result
}

function extractSpanFromText(note: string) {
  const matched =
    note.match(/(?:主孔最大跨径约|中孔跨径约|最大跨径约|主跨约|单孔跨径|主孔跨径|跨径约|跨径|最大跨度)(\d+(?:\.\d+)?)\s*(?:m|米)/) ??
    note.match(/长(\d+(?:\.\d+)?)\s*(?:m|米)/)

  return matched ? Number(matched[1]) : null
}

function inferStructureFromCatalog(item: BuildingPointProperties): StructureType {
  const name = item.name ?? ''
  const material = item.material ?? ''

  if (/[索链]/.test(name)) return '索'
  if (name.includes('浮桥')) return '浮'
  if (name.includes('风雨桥') || name.includes('廊桥') || name.includes('桥亭') || name.includes('桥楼')) return '梁'
  if (name.includes('堰') || name.includes('坝') || name.includes('闸')) return '梁'
  if (material.includes('木') || material.includes('砖木')) return '梁'
  if (name.includes('月') || name.includes('拱') || name.includes('瓮')) return '拱'
  if (material.includes('石') || material.includes('土砖')) return '拱'
  return '梁'
}

function inferBreakthrough(
  structure: StructureType,
  material: string,
  span: number,
  archCount: number,
  name: string,
) {
  if (structure === '梁') {
    if (material.includes('木') || name.includes('风雨桥') || name.includes('廊桥')) return '木梁廊桥与伸臂体系'
    if (archCount >= 10 || span >= 16 || name.includes('桥群') || name.includes('大桥')) return '多孔长石梁跨水体系'
    return '常规交通梁桥'
  }

  if (structure === '拱') {
    if (material.includes('木')) return '木拱廊桥工艺'
    if (archCount >= 5) return '多孔联拱通航体系'
    if (span >= 28) return '敞肩单孔大跨突破'
    return '中跨石拱标准化'
  }

  if (structure === '浮') return '梁浮组合与启闭技术'
  return '铁链悬索跨峡突破'
}

function estimateBridgeSpan(item: BuildingPointProperties, structure: StructureType) {
  const name = item.name ?? ''
  const material = item.material ?? ''
  const year = typeof item.year_start === 'number' ? item.year_start : estimateYear(item.dynasty)
  const precipitation = typeof item.precipitation === 'number' ? item.precipitation : 800
  const elevation = typeof item.elevation === 'number' ? item.elevation : 180

  if (structure === '梁') {
    let span = material.includes('木') ? 10.5 : 8.4
    if (name.includes('风雨桥') || name.includes('廊桥')) span += 7
    if (name.includes('大桥') || name.includes('桥群') || name.includes('江')) span += 3
    span += clamp((year - 700) / 260, 0, 6)
    span += precipitation > 1200 ? 2 : 0
    return clamp(span, 4.5, 27.8)
  }

  if (structure === '拱') {
    let span = material.includes('石') ? 12.4 : 10.5
    if (name.includes('月') || name.includes('石桥') || name.includes('安济') || name.includes('惠济')) span += 3
    if (name.includes('大桥') || name.includes('古桥') || name.includes('七桥瓮')) span += 2
    span += clamp((year - 600) / 180, 0, 8)
    span += elevation > 800 ? 1.5 : 0
    return clamp(span, 6, 34.5)
  }

  if (structure === '浮') {
    let span = 58 + clamp((year - 900) / 80, 0, 28)
    if (name.includes('海') || name.includes('江')) span += 6
    return clamp(span, 42, 102)
  }

  return clamp(66 + clamp((year - 1200) / 60, 0, 24), 58, 108)
}

function intersects(setA: Set<string>, setB: Set<string>) {
  if (setA.size > setB.size) return intersects(setB, setA)
  for (const value of setA) {
    if (setB.has(value)) return true
  }
  return false
}

export default function BridgeEvolutionLinked({ items, catalog }: BridgeEvolutionLinkedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [chartWidth, setChartWidth] = useState(1120)
  const [scatterMode, setScatterMode] = useState<ScatterMode>('measured')
  const [hoverBridgeId, setHoverBridgeId] = useState<string | null>(null)
  const [selectedBridgeId, setSelectedBridgeId] = useState<string | null>(null)
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const resizeObserver = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0
      if (next > 0) setChartWidth(Math.max(720, Math.floor(next)))
    })

    resizeObserver.observe(node)
    return () => resizeObserver.disconnect()
  }, [])

  const {
    scatterPoints,
    measuredCount,
    estimatedCount,
    structureCounts,
    pointById,
    bridgePathMap,
    treeNodes,
    treeLinks,
    descendantBridgeMap,
    leafNodeByBridgeId,
  } = useMemo(() => {
    const catalogByName = new Map<string, BuildingPointProperties>()
    catalog.forEach((item) => {
      const key = normalizeName(item.name)
      if (!catalogByName.has(key)) catalogByName.set(key, item)
    })

    const measuredPoints: BridgePoint[] = items.map((item, index) => {
      const key = normalizeName(item.name)
      const matchedCatalog = catalogByName.get(key)
      const structure = normalizeStructure(item.structure_type)
      const span = item.span_m || extractSpanFromText(item.note) || 0
      const year = typeof matchedCatalog?.year_start === 'number' ? matchedCatalog.year_start : estimateYear(item.dynasty)
      const breakthrough = inferBreakthrough(structure, item.material, span, item.arch_count, item.name)

      return {
        id: `bridge-${slug(item.name)}-${index}`,
        name: item.name,
        dynasty: item.dynasty,
        province: item.province,
        structure,
        span,
        year,
        material: item.material,
        breakthrough,
        explanation: BREAKTHROUGH_EXPLANATIONS[breakthrough] ?? '结构突破',
        note: item.note,
        sourceType: 'measured',
      }
    })

    const measuredNames = new Set(measuredPoints.map((item) => normalizeName(item.name)))
    const supplementalPool = catalog
      .filter((item) => !measuredNames.has(normalizeName(item.name)))
      .sort((a, b) => {
        const ay = typeof a.year_start === 'number' ? a.year_start : estimateYear(a.dynasty)
        const by = typeof b.year_start === 'number' ? b.year_start : estimateYear(b.dynasty)
        return ay - by
      })

    const sampledSupplemental = evenlySample(
      supplementalPool,
      Math.max(0, Math.min(TARGET_SCATTER_POINTS - measuredPoints.length, supplementalPool.length)),
    )

    const supplementalPoints: BridgePoint[] = sampledSupplemental.map((item, index) => {
      const structure = inferStructureFromCatalog(item)
      const span = estimateBridgeSpan(item, structure)
      const breakthrough = inferBreakthrough(structure, item.material ?? '', span, 1, item.name)

      return {
        id: `catalog-${slug(item.name)}-${index}`,
        name: item.name,
        dynasty: item.dynasty,
        province: item.province ?? '未知地区',
        structure,
        span,
        year: typeof item.year_start === 'number' ? item.year_start : estimateYear(item.dynasty),
        material: item.material ?? '未标注',
        breakthrough,
        explanation: BREAKTHROUGH_EXPLANATIONS[breakthrough] ?? '结构突破',
        note: `国保桥例补点：${item.material ?? '材料未标注'} / ${item.province ?? '地区未标注'}，用于增密跨径年代分布。`,
        sourceType: 'estimated',
      }
    })

    const bridgePoints = [...measuredPoints, ...supplementalPoints].sort((a, b) => a.year - b.year || a.span - b.span)
    const groupedByStructure = d3.group(bridgePoints, (item) => item.structure)

    const descendantMap = new Map<string, Set<string>>()
    const leafMap = new Map<string, string>()
    const pathMap = new Map<string, string[]>()
    const nodeLookup = new Map<string, string>()
    const treeData: TreeDatum = {
      id: 'bridge-root',
      label: '中国桥梁结构演化',
      kind: 'root',
      children: STRUCTURE_ORDER.map((structure) => {
        const structureItems = groupedByStructure.get(structure) ?? []
        const structureNodeId = `structure-${structure}`
        const byBreakthrough = d3.group(structureItems, (item) => item.breakthrough)

        descendantMap.set(structureNodeId, new Set(structureItems.map((item) => item.id)))

        return {
          id: structureNodeId,
          label: `${structure}桥`,
          kind: 'structure',
          structure,
          children: Array.from(byBreakthrough.entries()).map(([breakthrough, bridges], index) => {
            const breakNodeId = `break-${structure}-${index}`
            descendantMap.set(breakNodeId, new Set(bridges.map((bridge) => bridge.id)))

            const leafBridges = bridges
              .filter((bridge) => bridge.sourceType === 'measured')
              .sort((a, b) => b.span - a.span || a.year - b.year)
              .slice(0, LEAVES_PER_BREAKTHROUGH)

            leafBridges.forEach((bridge) => {
              const leafId = `leaf-${bridge.id}`
              leafMap.set(bridge.id, leafId)
              descendantMap.set(leafId, new Set([bridge.id]))
            })

            bridges.forEach((bridge) => {
              pathMap.set(bridge.id, ['bridge-root', structureNodeId, breakNodeId])
            })

            return {
              id: breakNodeId,
              label: breakthrough,
              kind: 'breakthrough',
              structure,
              summary: BREAKTHROUGH_EXPLANATIONS[breakthrough] ?? '结构突破',
              children: leafBridges.map((bridge) => ({
                id: `leaf-${bridge.id}`,
                label: bridge.name,
                kind: 'bridge',
                structure,
                bridgeId: bridge.id,
              })),
            }
          }),
        }
      }),
    }

    descendantMap.set('bridge-root', new Set(bridgePoints.map((item) => item.id)))

    const treeHeight = 390
    const treeWidth = Math.max(860, chartWidth - 24)
    const hierarchyRoot = d3.hierarchy<TreeDatum>(treeData)
    const laidOutRoot = d3
      .tree<TreeDatum>()
      .size([treeHeight - 72, treeWidth - 320])
      .separation((a, b) => (a.parent === b.parent ? 1.06 : 1.3))(hierarchyRoot)

    const nodes = laidOutRoot.descendants()
    const links = laidOutRoot.links()
    nodes.forEach((node) => {
      nodeLookup.set(node.data.id, node.data.id)
    })

    const structureCountRows = STRUCTURE_ORDER.map((structure) => ({
      structure,
      count: bridgePoints.filter((item) => item.structure === structure).length,
    }))

    const pointMap = new Map(bridgePoints.map((item) => [item.id, item]))

    return {
      scatterPoints: bridgePoints,
      measuredCount: measuredPoints.length,
      estimatedCount: supplementalPoints.length,
      structureCounts: structureCountRows,
      pointById: pointMap,
      bridgePathMap: pathMap,
      treeNodes: nodes,
      treeLinks: links,
      descendantBridgeMap: descendantMap,
      leafNodeByBridgeId: leafMap,
    }
  }, [catalog, chartWidth, items])

  const activeBridgeId = hoverBridgeId ?? selectedBridgeId
  const activeNodeId = hoverNodeId ?? selectedNodeId
  const activeFilterBridgeSet = activeNodeId ? descendantBridgeMap.get(activeNodeId) ?? null : null

  const modeFilteredScatter = useMemo(() => {
    if (scatterMode === 'measured') {
      return scatterPoints.filter((item) => item.sourceType === 'measured')
    }

    if (scatterMode === 'estimated') {
      return scatterPoints.filter((item) => item.sourceType === 'estimated')
    }

    return scatterPoints
  }, [scatterMode, scatterPoints])

  const activeBridgePathIds = useMemo(() => {
    if (!activeBridgeId) return null
    const leafId = leafNodeByBridgeId.get(activeBridgeId)
    if (leafId) {
      const leafNode = treeNodes.find((node) => node.data.id === leafId)
      if (leafNode) {
        const pathIds = new Set<string>()
        leafNode.ancestors().forEach((ancestor) => {
          pathIds.add(ancestor.data.id)
        })
        return pathIds
      }
    }

    const fallbackPath = bridgePathMap.get(activeBridgeId)
    if (!fallbackPath) return null
    return new Set(fallbackPath)
  }, [activeBridgeId, bridgePathMap, leafNodeByBridgeId, treeNodes])

  const visibleScatter = useMemo(() => {
    if (!activeFilterBridgeSet) return modeFilteredScatter
    return modeFilteredScatter.filter((item) => activeFilterBridgeSet.has(item.id))
  }, [activeFilterBridgeSet, modeFilteredScatter])

  useEffect(() => {
    if (selectedBridgeId && !modeFilteredScatter.some((item) => item.id === selectedBridgeId)) {
      setSelectedBridgeId(null)
    }

    if (hoverBridgeId && !modeFilteredScatter.some((item) => item.id === hoverBridgeId)) {
      setHoverBridgeId(null)
    }
  }, [hoverBridgeId, modeFilteredScatter, selectedBridgeId])

  const scatter = useMemo(() => {
    const width = Math.max(840, chartWidth - 24)
    const height = 344
    const margin = { top: 20, right: 20, bottom: 44, left: 64 }
    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom
    const xDomain = d3.extent(scatterPoints, (item) => item.year) as [number, number]
    const yMax = d3.max(scatterPoints, (item) => item.span) ?? 100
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
  }, [chartWidth, scatterPoints])

  const treeWidth = Math.max(860, chartWidth - 24)
  const treeHeight = 390
  const scatterModeLabel =
    scatterMode === 'measured'
      ? '仅实测锚点'
      : scatterMode === 'estimated'
        ? '仅补点估算'
        : '实测 + 补点'

  return (
    <div className="bridge-evolution-wrap" ref={containerRef}>
      <div className="bridge-evolution-toolbar">
        <div className="bridge-evolution-mode">
          <button
            type="button"
            className={`bridge-evolution-mode__button${scatterMode === 'measured' ? ' is-active' : ''}`}
            onClick={() => setScatterMode('measured')}
          >
            仅实测 {measuredCount}
          </button>
          <button
            type="button"
            className={`bridge-evolution-mode__button${scatterMode === 'all' ? ' is-active' : ''}`}
            onClick={() => setScatterMode('all')}
          >
            全部对照 {scatterPoints.length}
          </button>
          <button
            type="button"
            className={`bridge-evolution-mode__button${scatterMode === 'estimated' ? ' is-active' : ''}`}
            onClick={() => setScatterMode('estimated')}
          >
            仅补点 {estimatedCount}
          </button>
        </div>

        <p className="bridge-evolution-toolbar__meta">
          当前散点模式：{scatterModeLabel}。结构树维持完整技术路径，散点可切换证据层与补点层。
        </p>
      </div>

      <div className="bridge-evolution-stage">
        <section className="bridge-evolution-panel bridge-evolution-panel--tree">
          <div className="bridge-evolution-head">
            <p className="t-over">Evolution Tree</p>
            <h4>结构演化树：四支主干 + 技术突破短注</h4>
          </div>

          <svg className="bridge-evolution-svg" viewBox={`0 0 ${treeWidth} ${treeHeight}`}>
            <g transform="translate(118, 28)">
              {treeLinks.map((link) => {
                const sourceId = link.source.data.id
                const targetId = link.target.data.id
                const targetBridgeSet = descendantBridgeMap.get(targetId) ?? new Set<string>()
                const focusedByBridge = activeBridgePathIds ? activeBridgePathIds.has(targetId) : false
                const focusedByFilter = activeFilterBridgeSet ? intersects(targetBridgeSet, activeFilterBridgeSet) : false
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
                const focusedByFilter = activeFilterBridgeSet ? intersects(nodeBridgeSet, activeFilterBridgeSet) : false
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
                      <>
                        <text x={8} y={node.data.kind === 'breakthrough' ? -1 : 4} className={labelClass}>
                          {node.data.label}
                        </text>
                        {node.data.kind === 'breakthrough' && node.data.summary ? (
                          <text x={8} y={13} className="bridge-tree-summary">
                            {node.data.summary}
                          </text>
                        ) : null}
                      </>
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
            <h4>跨径年代散点：{scatterModeLabel}</h4>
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
                const fill = bridge.sourceType === 'measured' ? STRUCTURE_COLORS[bridge.structure] : 'var(--paper-100)'

                return (
                  <g key={bridge.id} transform={`translate(${scatter.x(bridge.year)},${scatter.y(bridge.span)})`}>
                    <circle
                      r={isFocused ? 5.2 : bridge.sourceType === 'measured' ? 4.1 : 3.6}
                      fill={fill}
                      stroke={STRUCTURE_COLORS[bridge.structure]}
                      strokeWidth={bridge.sourceType === 'measured' ? 1.2 : 1.4}
                      className={`bridge-scatter-dot ${bridge.sourceType === 'estimated' ? 'is-estimated' : ''}`}
                      onMouseEnter={() => setHoverBridgeId(bridge.id)}
                      onMouseLeave={() => setHoverBridgeId(null)}
                      onClick={() => {
                        setSelectedBridgeId((prev) => (prev === bridge.id ? null : bridge.id))
                        setSelectedNodeId(null)
                      }}
                    >
                      <title>{`${bridge.name}｜${bridge.dynasty}｜跨径 ${bridge.span.toFixed(1)}m｜${bridge.sourceType === 'measured' ? '实测' : '补点估算'}`}</title>
                    </circle>
                    {isFocused ? (
                      <text x={8} y={bridge.sourceType === 'estimated' ? -10 : -8} className="bridge-scatter-label">
                        {bridge.name}
                      </text>
                    ) : null}
                  </g>
                )
              })}

              <text x={scatter.innerWidth / 2} y={scatter.innerHeight + 36} textAnchor="middle" className="bridge-scatter-title">
                建成年代（实年或朝代中位年）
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
        交互提示：悬停散点可追踪树上技术路径；悬停或点击树节点可过滤散点。实心点为 {measuredCount} 座实测桥例，空心点为 {estimatedCount} 处国保桥例补点。
      </p>
      <p className="bridge-evolution-note t-small">
        数据源：<code>data/chapter4_bridges_detail.json</code> + <code>data/buildings_points.geojson</code>。补点跨径依据桥名关键词、材料与年代区间估算，仅用于增强时间密度比较，不应与实测锚点等权解读。
      </p>
    </div>
  )
}
