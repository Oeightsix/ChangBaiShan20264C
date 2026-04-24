import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { BookItem, ChapterRelationItem, ScientistItem } from '../../types/data'

type DynastyKey =
  | '先秦'
  | '汉'
  | '北魏'
  | '隋'
  | '唐'
  | '五代'
  | '宋'
  | '金'
  | '元'
  | '明'
  | '清'
  | '近现代'
  | '其他'

type NodeKind = 'book' | 'person' | 'building'
type RelationGroup = 'all' | 'writing' | 'construction' | 'evidence'
type LinkGroup = Exclude<RelationGroup, 'all'>

interface KnowledgeNodeDatum {
  id: string
  label: string
  kind: NodeKind
  dynasty: string
  dynastyKey: DynastyKey
  focusTypes: string[]
  detailTitle: string
  detailMeta: string
  detailBody: string
  sourceType: string
  normalizedName: string
  yearStart: number | null
  degree: number
  relationDescriptions: string[]
}

interface KnowledgeLinkDatum {
  id: string
  source: string
  target: string
  relation: string
  relationGroup: LinkGroup
  description: string
}

type SimNode = d3.SimulationNodeDatum & KnowledgeNodeDatum
type SimLink = d3.SimulationLinkDatum<SimNode> & KnowledgeLinkDatum

const SLIDER_ORDER: DynastyKey[] = ['先秦', '汉', '北魏', '隋', '唐', '五代', '宋', '金', '元', '明', '清', '近现代']

const RELATION_MODES: Array<{ id: RelationGroup; label: string; hint: string }> = [
  { id: 'all', label: '全部', hint: '全量传承证据' },
  { id: 'writing', label: '著述链', hint: '人物与典籍的写作/编纂关系' },
  { id: 'construction', label: '营造链', hint: '典籍、人物到建筑实践' },
  { id: 'evidence', label: '证据链', hint: '测绘、保护、史学定性与研究收录' },
]

const KIND_LABEL: Record<NodeKind, string> = {
  person: '人物',
  book: '著作',
  building: '建筑',
}

function normalizeDynasty(raw: string): DynastyKey {
  if (!raw) return '其他'
  if (raw.includes('春秋') || raw.includes('战国') || raw.includes('周')) return '先秦'
  if (raw.includes('汉')) return '汉'
  if (raw.includes('北魏') || raw.includes('魏')) return '北魏'
  if (raw.includes('隋')) return '隋'
  if (raw.includes('唐')) return '唐'
  if (raw.includes('五代')) return '五代'
  if (raw.includes('北宋') || raw.includes('南宋') || raw.includes('宋')) return '宋'
  if (raw.includes('金')) return '金'
  if (raw.includes('元')) return '元'
  if (raw.includes('明')) return '明'
  if (raw.includes('清')) return '清'
  if (raw.includes('民国') || raw.includes('近代') || raw.includes('现代') || raw.includes('当代')) return '近现代'
  return '其他'
}

function sliderOrderValue(key: DynastyKey) {
  if (key === '其他') return SLIDER_ORDER.length - 1
  const index = SLIDER_ORDER.indexOf(key)
  return index >= 0 ? index : SLIDER_ORDER.length - 1
}

function normalizeName(value: string) {
  return value
    .replace(/[《》「」『』]/g, '')
    .replace(/[（）()\[\]【】]/g, '')
    .replace(/[·・•\s,，、:：;；.。-]/g, '')
    .replace(/（.*?）/g, '')
    .trim()
    .toLowerCase()
}

function displayName(value: string) {
  return value
    .replace(/[《》]/g, '')
    .replace(/（.*?）/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function slug(value: string) {
  return normalizeName(value).replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')
}

function inferBuildingFocus(name: string) {
  if (name.includes('桥')) return ['桥梁']
  if (name.includes('宫') || name.includes('殿') || name.includes('门') || name.includes('城') || name.includes('楼')) {
    return ['皇宫', '官府']
  }
  if (name.includes('园') || name.includes('亭') || name.includes('居') || name.includes('宅') || name.includes('村')) {
    return ['民居']
  }
  return ['官府']
}

function classifyRelation(relation: ChapterRelationItem): LinkGroup {
  const relationText = `${relation.relation_type} ${relation.description}`
  const hasBuilding = relation.source_type === '建筑' || relation.target_type === '建筑'
  const evidencePattern = /(学术|考察|测绘|保护|史学|研究|收录|品鉴|定性|发掘|注释|破译)/

  if (hasBuilding && evidencePattern.test(relationText)) return 'evidence'
  if (hasBuilding) return 'construction'
  if (relation.source_type === '人物' && relation.target_type === '著作') return 'writing'
  return 'evidence'
}

function nodeKindFromType(type: string): NodeKind {
  if (type === '人物') return 'person'
  if (type === '著作') return 'book'
  return 'building'
}

function hashUnit(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 10000) / 10000
}

function findScientist(name: string, scientists: ScientistItem[]) {
  const normalized = normalizeName(name)
  return scientists.find((item) => {
    const itemName = normalizeName(item.name)
    return itemName === normalized || itemName.includes(normalized) || normalized.includes(itemName)
  })
}

function findBook(name: string, books: BookItem[]) {
  const normalized = normalizeName(name)
  return books.find((item) => {
    const itemTitle = normalizeName(item.title)
    return itemTitle === normalized || itemTitle.includes(normalized) || normalized.includes(itemTitle)
  })
}

function relationEndpointId(name: string, type: string, scientists: ScientistItem[], books: BookItem[]) {
  if (type === '人物') {
    const scientist = findScientist(name, scientists)
    return scientist ? `person-${scientist.id}` : `person-${slug(name)}`
  }

  if (type === '著作') {
    const book = findBook(name, books)
    return book ? `book-${book.id}` : `book-${slug(name)}`
  }

  return `building-${slug(name)}`
}

function createNode(name: string, type: string, scientists: ScientistItem[], books: BookItem[]): KnowledgeNodeDatum {
  const kind = nodeKindFromType(type)

  if (kind === 'person') {
    const scientist = findScientist(name, scientists)
    if (scientist) {
      return {
        id: `person-${scientist.id}`,
        label: displayName(scientist.name),
        kind,
        dynasty: scientist.dynasty,
        dynastyKey: normalizeDynasty(scientist.dynasty),
        focusTypes: scientist.focusTypes.length > 0 ? scientist.focusTypes : ['营造'],
        detailTitle: scientist.name,
        detailMeta: `${scientist.dynasty} · ${scientist.role}`,
        detailBody: `${scientist.achievement} 代表项目：${scientist.projects.slice(0, 3).join('、') || '未标注'}。`,
        sourceType: type,
        normalizedName: normalizeName(name),
        yearStart: scientist.startYear,
        degree: 0,
        relationDescriptions: [],
      }
    }
  }

  if (kind === 'book') {
    const book = findBook(name, books)
    if (book) {
      return {
        id: `book-${book.id}`,
        label: displayName(name),
        kind,
        dynasty: book.dynasty,
        dynastyKey: normalizeDynasty(book.dynasty),
        focusTypes: book.focusTypes.length > 0 ? book.focusTypes : [book.typeDivision || '营造'],
        detailTitle: book.title,
        detailMeta: `${book.dynasty} · ${book.author}`,
        detailBody: `${book.category}。核心内容：${book.coreContent}`,
        sourceType: type,
        normalizedName: normalizeName(name),
        yearStart: book.yearStart,
        degree: 0,
        relationDescriptions: [],
      }
    }
  }

  const label = displayName(name)
  return {
    id: relationEndpointId(name, type, scientists, books),
    label,
    kind,
    dynasty: kind === 'building' ? '由关联证据推定' : '未标注',
    dynastyKey: '其他',
    focusTypes: kind === 'building' ? inferBuildingFocus(label) : ['营造'],
    detailTitle: label,
    detailMeta: `${type} · 关系数据端点`,
    detailBody: kind === 'building'
      ? '该建筑节点来自 chapter5_relations 的真实关系端点，用于呈现典籍与营造实践之间的落地链路。'
      : '该节点来自 chapter5_relations 的真实关系端点，尚未在人物或著作主表中匹配到完整档案。',
    sourceType: type,
    normalizedName: normalizeName(name),
    yearStart: null,
    degree: 0,
    relationDescriptions: [],
  }
}

function inheritBuildingDynasty(node: KnowledgeNodeDatum, peer: KnowledgeNodeDatum) {
  if (node.kind !== 'building') return node
  if (node.dynastyKey !== '其他' || peer.dynastyKey === '其他') return node
  return {
    ...node,
    dynasty: `${peer.dynasty} 关联`,
    dynastyKey: peer.dynastyKey,
    yearStart: peer.yearStart,
  }
}

function buildGraph(scientistsRaw: ScientistItem[], booksRaw: BookItem[], relationsRaw: ChapterRelationItem[]) {
  const nodeMap = new Map<string, KnowledgeNodeDatum>()
  const links: KnowledgeLinkDatum[] = []

  relationsRaw.forEach((relation, index) => {
    const sourceId = relationEndpointId(relation.source_id, relation.source_type, scientistsRaw, booksRaw)
    const targetId = relationEndpointId(relation.target_id, relation.target_type, scientistsRaw, booksRaw)

    if (!nodeMap.has(sourceId)) {
      nodeMap.set(sourceId, createNode(relation.source_id, relation.source_type, scientistsRaw, booksRaw))
    }
    if (!nodeMap.has(targetId)) {
      nodeMap.set(targetId, createNode(relation.target_id, relation.target_type, scientistsRaw, booksRaw))
    }

    let sourceNode = nodeMap.get(sourceId)!
    let targetNode = nodeMap.get(targetId)!

    sourceNode = inheritBuildingDynasty(sourceNode, targetNode)
    targetNode = inheritBuildingDynasty(targetNode, sourceNode)
    nodeMap.set(sourceId, sourceNode)
    nodeMap.set(targetId, targetNode)

    const relationGroup = classifyRelation(relation)
    const id = `${sourceId}__${targetId}__${relation.relation_type}__${index}`
    links.push({
      id,
      source: sourceId,
      target: targetId,
      relation: relation.relation_type,
      relationGroup,
      description: relation.description,
    })

    const sourceDescriptions = sourceNode.relationDescriptions
    const targetDescriptions = targetNode.relationDescriptions
    sourceDescriptions.push(`${relation.relation_type}：${relation.description}`)
    targetDescriptions.push(`${relation.relation_type}：${relation.description}`)
  })

  const degreeMap = new Map<string, number>()
  links.forEach((link) => {
    degreeMap.set(link.source, (degreeMap.get(link.source) ?? 0) + 1)
    degreeMap.set(link.target, (degreeMap.get(link.target) ?? 0) + 1)
  })

  const nodes = Array.from(nodeMap.values())
    .map((node) => ({ ...node, degree: degreeMap.get(node.id) ?? 0 }))
    .sort((a, b) => sliderOrderValue(a.dynastyKey) - sliderOrderValue(b.dynastyKey) || b.degree - a.degree)

  return { nodes, links }
}

function nodeRadius(kind: NodeKind, degree = 0) {
  const base = kind === 'person' ? 8.5 : kind === 'book' ? 8 : 9
  return Math.min(21, base + Math.sqrt(Math.max(0, degree)) * 2.65)
}

function shapePath(kind: NodeKind, size = 8) {
  if (kind === 'person') return ''
  if (kind === 'book') {
    return `M ${-size} ${-size} L ${size} ${-size} L ${size} ${size} L ${-size} ${size} Z`
  }
  return `M 0 ${-size * 1.25} L ${size * 1.22} ${size} L ${-size * 1.22} ${size} Z`
}

function linkPath(link: SimLink) {
  const source = link.source as SimNode
  const target = link.target as SimNode
  const sx = source.x ?? 0
  const sy = source.y ?? 0
  const tx = target.x ?? 0
  const ty = target.y ?? 0
  const dx = tx - sx
  const dy = ty - sy
  const distance = Math.sqrt(dx * dx + dy * dy) || 1
  const bend = link.relationGroup === 'writing' ? 10 : link.relationGroup === 'construction' ? 16 : 7
  const sign = hashUnit(link.id) > 0.5 ? 1 : -1
  const mx = (sx + tx) / 2 - (dy / distance) * bend * sign
  const my = (sy + ty) / 2 + (dx / distance) * bend * sign
  return `M ${sx} ${sy} Q ${mx} ${my} ${tx} ${ty}`
}

function fitTransform(nodes: SimNode[], width: number, height: number) {
  if (nodes.length === 0) return { x: 0, y: 0, scale: 1 }

  const minX = d3.min(nodes, (node) => (node.x ?? 0) - nodeRadius(node.kind, node.degree) - 56) ?? 0
  const maxX = d3.max(nodes, (node) => (node.x ?? 0) + nodeRadius(node.kind, node.degree) + 120) ?? width
  const minY = d3.min(nodes, (node) => (node.y ?? 0) - nodeRadius(node.kind, node.degree) - 42) ?? 0
  const maxY = d3.max(nodes, (node) => (node.y ?? 0) + nodeRadius(node.kind, node.degree) + 42) ?? height

  const boxW = Math.max(1, maxX - minX)
  const boxH = Math.max(1, maxY - minY)
  const padding = width < 760 ? 34 : 62
  const scale = Math.min(2.15, Math.max(0.72, Math.min((width - padding * 2) / boxW, (height - padding * 2) / boxH)))
  const x = (width - boxW * scale) / 2 - minX * scale
  const y = (height - boxH * scale) / 2 - minY * scale

  return { x, y, scale }
}

function relationGroupLabel(group: LinkGroup) {
  if (group === 'writing') return '著述链'
  if (group === 'construction') return '营造链'
  return '证据链'
}

export default function TraditionKnowledgeNetwork({
  scientists,
  books,
  relations,
}: {
  scientists: ScientistItem[]
  books: BookItem[]
  relations: ChapterRelationItem[]
}) {
  const graphRef = useRef<HTMLDivElement | null>(null)
  const [wrapWidth, setWrapWidth] = useState(980)
  const [sliderIndex, setSliderIndex] = useState(SLIDER_ORDER.length - 1)
  const [relationMode, setRelationMode] = useState<RelationGroup>('all')
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [simNodes, setSimNodes] = useState<SimNode[]>([])
  const [simLinks, setSimLinks] = useState<SimLink[]>([])

  const { nodes: allNodes, links: allLinks } = useMemo(
    () => buildGraph(scientists, books, relations),
    [books, relations, scientists],
  )

  const filtered = useMemo(() => {
    const baseNodes = allNodes.filter((node) => sliderOrderValue(node.dynastyKey) <= sliderIndex)
    const baseIds = new Set(baseNodes.map((item) => item.id))
    const links = allLinks.filter((link) => {
      if (!baseIds.has(link.source) || !baseIds.has(link.target)) return false
      if (relationMode === 'all') return true
      return link.relationGroup === relationMode
    })
    const connectedIds = new Set<string>()
    links.forEach((link) => {
      connectedIds.add(link.source)
      connectedIds.add(link.target)
    })

    const nodes = baseNodes
      .filter((node) => connectedIds.has(node.id))
      .map((node) => ({
        ...node,
        degree: links.reduce((sum, link) => sum + (link.source === node.id || link.target === node.id ? 1 : 0), 0),
      }))
      .sort((a, b) => b.degree - a.degree || sliderOrderValue(a.dynastyKey) - sliderOrderValue(b.dynastyKey))

    return { nodes, links }
  }, [allLinks, allNodes, relationMode, sliderIndex])

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>()
    filtered.nodes.forEach((node) => {
      map.set(node.id, new Set())
    })
    filtered.links.forEach((link) => {
      map.get(link.source)?.add(link.target)
      map.get(link.target)?.add(link.source)
    })
    return map
  }, [filtered.links, filtered.nodes])

  const nodeMap = useMemo(() => new Map(filtered.nodes.map((node) => [node.id, node])), [filtered.nodes])

  const activeNodeId = hoverNodeId ?? selectedNodeId
  const activeNode = activeNodeId ? nodeMap.get(activeNodeId) ?? null : null
  const activeNeighbors = useMemo(() => {
    if (!activeNodeId) return new Set<string>()
    return adjacency.get(activeNodeId) ?? new Set<string>()
  }, [activeNodeId, adjacency])

  const activeRelations = useMemo(() => {
    if (!activeNodeId) return []
    return filtered.links.filter((link) => link.source === activeNodeId || link.target === activeNodeId)
  }, [activeNodeId, filtered.links])

  const topNodes = useMemo(() => filtered.nodes.slice(0, 6), [filtered.nodes])

  useEffect(() => {
    const updateSize = () => {
      const width = graphRef.current?.getBoundingClientRect().width ?? 0
      if (width > 0) setWrapWidth(Math.max(560, Math.floor(width)))
    }

    updateSize()
    if (typeof ResizeObserver !== 'undefined' && graphRef.current) {
      const observer = new ResizeObserver(updateSize)
      observer.observe(graphRef.current)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  useEffect(() => {
    const width = Math.max(560, wrapWidth)
    const height = width < 700 ? 680 : 735
    const centerX = width / 2
    const centerY = height / 2

    const typeBand = d3
      .scalePoint<NodeKind>()
      .domain(['person', 'book', 'building'])
      .range([width * 0.2, width * 0.52, width * 0.82])

    const dynastyBand = d3
      .scalePoint<number>()
      .domain(d3.range(SLIDER_ORDER.length))
      .range([height * 0.16, height * 0.84])

    const nodes: SimNode[] = filtered.nodes.map((node) => {
      const jitterX = (hashUnit(`${node.id}-x`) - 0.5) * 96
      const jitterY = (hashUnit(`${node.id}-y`) - 0.5) * 64
      return {
        ...node,
        x: (typeBand(node.kind) ?? centerX) + jitterX,
        y: (dynastyBand(sliderOrderValue(node.dynastyKey)) ?? centerY) + jitterY,
      }
    })

    const links: SimLink[] = filtered.links.map((link) => ({
      ...link,
      source: link.source,
      target: link.target,
    }))

    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((node) => node.id)
          .distance((link) => {
            if (link.relationGroup === 'writing') return 128
            if (link.relationGroup === 'construction') return 148
            return 118
          })
          .strength((link) => (link.relationGroup === 'construction' ? 0.46 : 0.38)),
      )
      .force('charge', d3.forceManyBody<SimNode>().strength((node) => -260 - node.degree * 34))
      .force('center', d3.forceCenter(centerX, centerY).strength(0.02))
      .force('x', d3.forceX<SimNode>((node) => typeBand(node.kind) ?? centerX).strength(0.23))
      .force('y', d3.forceY<SimNode>((node) => dynastyBand(sliderOrderValue(node.dynastyKey)) ?? centerY).strength(0.18))
      .force('collide', d3.forceCollide<SimNode>((node) => nodeRadius(node.kind, node.degree) + 15).strength(0.88))
      .alpha(1)
      .alphaDecay(0.036)

    simulation.tick(190)
    simulation.stop()

    setSimNodes(nodes)
    setSimLinks(links)
  }, [filtered.links, filtered.nodes, wrapWidth])

  useEffect(() => {
    if (selectedNodeId && !filtered.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(null)
    }
  }, [filtered.nodes, selectedNodeId])

  const width = Math.max(560, wrapWidth)
  const height = width < 700 ? 680 : 735
  const currentDynasty = SLIDER_ORDER[sliderIndex]
  const transform = fitTransform(simNodes, width, height)
  const selectedMode = RELATION_MODES.find((mode) => mode.id === relationMode) ?? RELATION_MODES[0]

  return (
    <div className="tradition-network-wrap">
      <div className="tradition-network-stage">
        <div className="tradition-network-canvas" ref={graphRef}>
          <div className="tradition-network-hud">
            <div className="tradition-hud__summary">
              <span>Primary Visual · Knowledge Engine</span>
              <strong>先秦 → {currentDynasty}</strong>
              <em>{filtered.nodes.length} nodes / {filtered.links.length} relations</em>
            </div>

            <div className="tradition-hud__slider" aria-label="朝代范围筛选">
              <input
                type="range"
                min={0}
                max={SLIDER_ORDER.length - 1}
                value={sliderIndex}
                className="tradition-filter-slider"
                onChange={(event) => setSliderIndex(Number(event.target.value))}
              />
              <div className="tradition-filter-ticks" aria-hidden="true">
                {SLIDER_ORDER.map((dynasty, index) => (
                  <span key={dynasty} className={index <= sliderIndex ? 'is-active' : ''}>
                    {dynasty}
                  </span>
                ))}
              </div>
            </div>

            <div className="tradition-relation-mode" aria-label="关系类型筛选">
              {RELATION_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.hint}
                  className={`tradition-relation-mode__button${relationMode === mode.id ? ' is-active' : ''}`}
                  onClick={() => setRelationMode(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="tradition-reset-button"
              onClick={() => {
                setHoverNodeId(null)
                setSelectedNodeId(null)
              }}
            >
              Reset View
            </button>
          </div>

          <div className="tradition-network-legend" aria-label="图例">
            <span><i className="shape-circle" />人物</span>
            <span><i className="shape-square" />著作</span>
            <span><i className="shape-triangle" />建筑</span>
            <span><i className="line-writing" />著述链</span>
            <span><i className="line-construction" />营造链</span>
            <span><i className="line-evidence" />证据链</span>
          </div>

          <svg className="tradition-network-svg" viewBox={`0 0 ${width} ${height}`} aria-label="营造知识网络图">
            <defs>
              <radialGradient id="tradition-star-core" cx="50%" cy="46%" r="68%">
                <stop offset="0%" stopColor="rgba(232, 202, 122, 0.22)" />
                <stop offset="48%" stopColor="rgba(70, 53, 30, 0.08)" />
                <stop offset="100%" stopColor="rgba(8, 9, 10, 0)" />
              </radialGradient>
            </defs>

            <rect width={width} height={height} className="tradition-sky-bg" />
            <rect width={width} height={height} fill="url(#tradition-star-core)" />

            <g className="tradition-dynasty-guides" aria-hidden="true">
              {SLIDER_ORDER.map((dynasty, index) => {
                const y = d3.scalePoint<number>().domain(d3.range(SLIDER_ORDER.length)).range([height * 0.16, height * 0.84])(index) ?? 0
                return (
                  <g key={dynasty} transform={`translate(0,${y})`} className={index <= sliderIndex ? 'is-active' : ''}>
                    <line x1={34} x2={width - 34} y1={0} y2={0} />
                    <text x={38} y={-7}>{dynasty}</text>
                  </g>
                )
              })}
            </g>

            <g transform={`translate(${transform.x},${transform.y}) scale(${transform.scale})`}>
              <g className="tradition-link-layer">
                {simLinks.map((link) => {
                  const source = link.source as SimNode
                  const target = link.target as SimNode
                  if (!source || !target) return null

                  const isActive = activeNodeId !== null && (source.id === activeNodeId || target.id === activeNodeId)
                  const isDimmed = activeNodeId !== null && !isActive

                  return (
                    <path
                      key={link.id}
                      d={linkPath(link)}
                      className={`tradition-link tradition-link--${link.relationGroup} ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                    />
                  )
                })}
              </g>

              <g className="tradition-node-layer">
                {simNodes.map((node) => {
                  const isActive = activeNodeId !== null && (node.id === activeNodeId || activeNeighbors.has(node.id))
                  const isDimmed = activeNodeId !== null && !isActive
                  const radius = nodeRadius(node.kind, node.degree)
                  const path = shapePath(node.kind, radius)
                  const shouldShowLabel = activeNodeId !== null || node.kind === 'person' || node.degree >= 3

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x ?? width / 2},${node.y ?? height / 2})`}
                      className={`tradition-node tradition-node--${node.kind} ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                      onMouseEnter={() => setHoverNodeId(node.id)}
                      onMouseLeave={() => setHoverNodeId(null)}
                      onClick={() => setSelectedNodeId((prev) => (prev === node.id ? null : node.id))}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                        }
                      }}
                    >
                      <circle r={radius + 8} className="tradition-node-aura" />
                      {node.kind === 'person' ? <circle r={radius} className="tradition-node-shape tradition-node-shape--person" /> : null}
                      {node.kind !== 'person' ? <path d={path} className={`tradition-node-shape tradition-node-shape--${node.kind}`} /> : null}
                      {node.degree >= 4 ? <circle r={radius + 4} className="tradition-node-ring" /> : null}
                      {shouldShowLabel ? (
                        <text x={radius + 9} y={4} className="tradition-node-label">
                          {node.label}
                        </text>
                      ) : null}
                    </g>
                  )
                })}
              </g>
            </g>
          </svg>
        </div>

        <aside className="tradition-archive" aria-label="节点证据面板">
          {activeNode ? (
            <article className="tradition-archive-card">
              <p className="tradition-archive-cat">Evidence Panel</p>
              <h5>{activeNode.detailTitle}</h5>
              <p className="tradition-archive-meta">{KIND_LABEL[activeNode.kind]} · {activeNode.dynasty} · {activeNode.degree} 条关系</p>
              <p className="tradition-archive-body">{activeNode.detailBody}</p>

              <div className="tradition-archive-tags" aria-label="邻接节点">
                {Array.from(activeNeighbors).slice(0, 10).map((neighborId) => {
                  const neighbor = nodeMap.get(neighborId)
                  if (!neighbor) return null
                  return <button key={neighborId} type="button" onClick={() => setSelectedNodeId(neighborId)}>{neighbor.label}</button>
                })}
              </div>

              <dl className="tradition-archive-kv">
                <div>
                  <dt>节点类型</dt>
                  <dd>{KIND_LABEL[activeNode.kind]}</dd>
                </div>
                <div>
                  <dt>朝代锚点</dt>
                  <dd>{activeNode.dynasty}</dd>
                </div>
                <div>
                  <dt>知识领域</dt>
                  <dd>{activeNode.focusTypes.join(' / ')}</dd>
                </div>
              </dl>

              <div className="tradition-evidence-list">
                <span>真实关系证据</span>
                {activeRelations.slice(0, 8).map((relation) => {
                  const source = nodeMap.get(relation.source)
                  const target = nodeMap.get(relation.target)
                  const neighbor = relation.source === activeNode.id ? target : source
                  return (
                    <article key={relation.id}>
                      <em>{relationGroupLabel(relation.relationGroup)} · {relation.relation}</em>
                      <strong>{neighbor?.label ?? '未知节点'}</strong>
                      <p>{relation.description}</p>
                    </article>
                  )
                })}
              </div>
            </article>
          ) : (
            <article className="tradition-archive-card is-empty">
              <p className="tradition-archive-cat">Evidence Panel</p>
              <h5>选择节点以查看传承证据</h5>
              <p className="tradition-archive-body">
                当前显示 {selectedMode.label}：{selectedMode.hint}。高亮任意节点后，可直接查看它连接到哪些人物、典籍或建筑。
              </p>
              <div className="tradition-empty-rank">
                <span>当前高连接节点</span>
                {topNodes.map((node) => (
                  <button key={node.id} type="button" onClick={() => setSelectedNodeId(node.id)}>
                    <strong>{node.label}</strong>
                    <em>{node.degree}</em>
                  </button>
                ))}
              </div>
            </article>
          )}
        </aside>
      </div>
    </div>
  )
}
