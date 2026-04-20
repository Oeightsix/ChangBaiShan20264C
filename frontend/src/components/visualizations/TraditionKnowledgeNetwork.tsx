import React, { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { BookItem, ScientistItem } from '../../types/data'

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
  | '其他'

type NodeKind = 'book' | 'person' | 'building'
type RelationType = '参编' | '指导' | '总结'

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
  relatedPersonId?: string
}

interface KnowledgeLinkDatum {
  id: string
  source: string
  target: string
  relation: RelationType
}

type SimNode = d3.SimulationNodeDatum & KnowledgeNodeDatum
type SimLink = d3.SimulationLinkDatum<SimNode> & KnowledgeLinkDatum

const PERSON_TARGET = 18
const BUILDING_TARGET = 12
const NODE_TARGET = 52

const DYNASTY_ORDER: DynastyKey[] = [
  '先秦',
  '汉',
  '北魏',
  '隋',
  '唐',
  '五代',
  '宋',
  '金',
  '元',
  '明',
  '清',
  '其他',
]

const FOCUS_WEIGHT: Record<string, number> = {
  民居: 2,
  官府: 2,
  皇宫: 2,
  桥梁: 2,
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
  return '其他'
}

function dynastyOrderValue(key: DynastyKey) {
  const index = DYNASTY_ORDER.indexOf(key)
  return index >= 0 ? index : DYNASTY_ORDER.length
}

function slug(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')
}

function surname(name: string) {
  return name.replace(/（.*?）/g, '').trim().slice(0, 1)
}

function cleanProjectName(project: string) {
  const noBracket = project
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/（.*/g, '')
    .replace(/\(.*/g, '')
  return noBracket
    .replace(/[，,、；;].*/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function inferBuildingFocus(name: string, fallback: string[]) {
  if (name.includes('桥')) return ['桥梁']
  if (name.includes('宫') || name.includes('殿') || name.includes('门') || name.includes('城')) return ['皇宫', '官府']
  if (name.includes('园') || name.includes('居') || name.includes('宅')) return ['民居']
  if (fallback.length > 0) return fallback
  return ['官府']
}

function sharesFocus(a: string[], b: string[]) {
  const set = new Set(a)
  return b.some((item) => set.has(item))
}

function focusScore(a: string[], b: string[]) {
  const set = new Set(a)
  return b.reduce((sum, item) => sum + (set.has(item) ? FOCUS_WEIGHT[item] ?? 1 : 0), 0)
}

function buildGraph(scientistsRaw: ScientistItem[], booksRaw: BookItem[]) {
  const scientists = [...scientistsRaw]
    .sort((a, b) => {
      const ay = a.startYear ?? Number.MAX_SAFE_INTEGER
      const by = b.startYear ?? Number.MAX_SAFE_INTEGER
      return ay - by || a.id - b.id
    })
    .slice(0, PERSON_TARGET)

  const selectedBooksBase = [...booksRaw]
    .sort((a, b) => {
      const ay = a.yearStart ?? Number.MAX_SAFE_INTEGER
      const by = b.yearStart ?? Number.MAX_SAFE_INTEGER
      return ay - by || a.id - b.id
    })

  const buildingCandidates = scientists
    .flatMap((scientist) =>
      scientist.projects.map((project) => ({
        name: cleanProjectName(project),
        dynasty: scientist.dynasty,
        dynastyKey: normalizeDynasty(scientist.dynasty),
        scientistId: scientist.id,
        focusTypes: scientist.focusTypes,
        personName: scientist.name,
      })),
    )
    .filter((item) => item.name.length >= 2 && item.name.length <= 16)
    .filter(
      (item) =>
        !item.name.includes('无直接工程') &&
        !item.name.includes('建筑理论总结') &&
        !item.name.includes('图档整理归档') &&
        !item.name.includes('多处') &&
        !item.name.includes('全部'),
    )

  const buildingUnique = new Map<string, (typeof buildingCandidates)[number]>()
  buildingCandidates.forEach((candidate) => {
    if (!buildingUnique.has(candidate.name)) {
      buildingUnique.set(candidate.name, candidate)
    }
  })

  const buildingNodesBase = Array.from(buildingUnique.values())
    .slice(0, BUILDING_TARGET)
    .map((item, index) => {
      const focus = inferBuildingFocus(item.name, item.focusTypes)
      return {
        id: `building-${slug(item.name)}-${index}`,
        label: item.name,
        kind: 'building' as const,
        dynasty: item.dynasty,
        dynastyKey: item.dynastyKey,
        focusTypes: focus,
        detailTitle: item.name,
        detailMeta: `${item.dynasty} · 代表建筑`,
        detailBody: `该建筑由人物网络中的${item.personName}相关项目提取，作为“营造知识落地”的代表样本。`,
        relatedPersonId: `person-${item.scientistId}`,
      }
    })

  const bookTarget = Math.max(16, Math.min(26, NODE_TARGET - scientists.length - buildingNodesBase.length))
  const selectedBooks = selectedBooksBase.slice(0, bookTarget)

  const personNodes: KnowledgeNodeDatum[] = scientists.map((item) => ({
    id: `person-${item.id}`,
    label: item.name.replace(/（.*?）/g, ''),
    kind: 'person',
    dynasty: item.dynasty,
    dynastyKey: normalizeDynasty(item.dynasty),
    focusTypes: item.focusTypes.length > 0 ? item.focusTypes : ['官府'],
    detailTitle: item.name,
    detailMeta: `${item.dynasty} · ${item.role}`,
    detailBody: `${item.achievement} 代表项目：${item.projects.slice(0, 3).join('、') || '未标注'}。`,
  }))

  const bookNodes: KnowledgeNodeDatum[] = selectedBooks.map((item) => ({
    id: `book-${item.id}`,
    label: item.title.replace(/（.*?）/g, ''),
    kind: 'book',
    dynasty: item.dynasty,
    dynastyKey: normalizeDynasty(item.dynasty),
    focusTypes: item.focusTypes.length > 0 ? item.focusTypes : [item.typeDivision || '官府'],
    detailTitle: item.title,
    detailMeta: `${item.dynasty} · ${item.author}`,
    detailBody: `${item.category}。核心内容：${item.coreContent}`,
  }))

  const buildingNodes: KnowledgeNodeDatum[] = buildingNodesBase

  const links: KnowledgeLinkDatum[] = []
  const pushLink = (source: string, target: string, relation: RelationType) => {
    const id = `${source}__${target}__${relation}`
    if (links.some((item) => item.id === id)) return
    links.push({ id, source, target, relation })
  }

  const personById = new Map(scientists.map((item) => [item.id, item]))
  const personNodeById = new Map(personNodes.map((item) => [item.id, item]))

  bookNodes.forEach((book) => {
    const matched = personNodes
      .map((personNode) => {
        const scientist = personById.get(Number(personNode.id.replace('person-', '')))
        if (!scientist) return null

        let score = 0
        let relation: RelationType = '总结'
        const bookRaw = selectedBooks.find((item) => `book-${item.id}` === book.id)
        if (!bookRaw) return null

        const pName = personNode.label
        const pSurname = surname(pName)
        const author = bookRaw.author
        const workJoined = scientist.works.join(' ')

        if (author.includes(pName) || (pSurname && author.includes(pSurname))) {
          score += 8
          relation = '参编'
        }

        if (workJoined.includes(bookRaw.title) || bookRaw.title.includes(scientist.name.replace(/（.*?）/g, ''))) {
          score += 6
          relation = '参编'
        }

        if (book.dynastyKey === personNode.dynastyKey) score += 3

        const fScore = focusScore(book.focusTypes, personNode.focusTypes)
        score += fScore

        if (relation !== '参编' && fScore >= 2 && book.dynastyKey === personNode.dynastyKey) {
          relation = '指导'
        }

        if (relation !== '参编' && fScore === 0 && score >= 3) {
          relation = '总结'
        }

        return { personId: personNode.id, score, relation }
      })
      .filter((item): item is { personId: string; score: number; relation: RelationType } => Boolean(item))
      .filter((item) => item.score >= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)

    matched.forEach((item) => pushLink(item.personId, book.id, item.relation))
  })

  buildingNodes.forEach((buildingNode) => {
    if (buildingNode.relatedPersonId && personNodeById.has(buildingNode.relatedPersonId)) {
      pushLink(buildingNode.relatedPersonId, buildingNode.id, '指导')
    }

    const candidateBooks = bookNodes
      .map((bookNode) => {
        let score = 0
        if (bookNode.dynastyKey === buildingNode.dynastyKey) score += 2
        if (sharesFocus(bookNode.focusTypes, buildingNode.focusTypes)) score += 3
        return { bookId: bookNode.id, score }
      })
      .filter((item) => item.score >= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)

    candidateBooks.forEach((item) => {
      pushLink(item.bookId, buildingNode.id, '总结')
    })
  })

  const nodes = [...personNodes, ...bookNodes, ...buildingNodes]

  return {
    nodes,
    links,
  }
}

function shapePath(kind: NodeKind, size = 6) {
  if (kind === 'person') {
    return ''
  }

  if (kind === 'book') {
    return `M ${-size} ${-size} L ${size} ${-size} L ${size} ${size} L ${-size} ${size} Z`
  }

  return `M 0 ${-size * 1.1} L ${size * 1.1} ${size} L ${-size * 1.1} ${size} Z`
}

export default function TraditionKnowledgeNetwork({
  scientists,
  books,
}: {
  scientists: ScientistItem[]
  books: BookItem[]
}) {
  const [wrapWidth, setWrapWidth] = useState(980)
  const [dynastyFilter, setDynastyFilter] = useState<'全部' | DynastyKey>('全部')
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [simNodes, setSimNodes] = useState<SimNode[]>([])
  const [simLinks, setSimLinks] = useState<SimLink[]>([])

  const { nodes: allNodes, links: allLinks } = useMemo(
    () => buildGraph(scientists, books),
    [books, scientists],
  )

  const dynastyTabs = useMemo(() => {
    const tabs = Array.from(new Set(allNodes.map((item) => item.dynastyKey))).sort(
      (a, b) => dynastyOrderValue(a) - dynastyOrderValue(b),
    )
    return ['全部', ...tabs] as Array<'全部' | DynastyKey>
  }, [allNodes])

  const filtered = useMemo(() => {
    if (dynastyFilter === '全部') {
      return { nodes: allNodes, links: allLinks }
    }

    const filteredNodes = allNodes.filter((node) => node.dynastyKey === dynastyFilter)
    const filteredIds = new Set(filteredNodes.map((item) => item.id))
    const filteredLinks = allLinks.filter(
      (link) => filteredIds.has(link.source) && filteredIds.has(link.target),
    )

    if (filteredNodes.length < 8) {
      return { nodes: allNodes, links: allLinks }
    }

    return { nodes: filteredNodes, links: filteredLinks }
  }, [allLinks, allNodes, dynastyFilter])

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

  useEffect(() => {
    const resize = () => {
      const root = document.querySelector('.tradition-network-wrap')
      if (!root) return
      const width = root.getBoundingClientRect().width
      if (width > 0) setWrapWidth(Math.max(720, Math.floor(width)))
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    const width = Math.max(760, wrapWidth - 8)
    const height = 660
    const centerX = width / 2
    const centerY = height / 2

    const nodes: SimNode[] = filtered.nodes.map((node) => ({
      ...node,
      x: centerX + (Math.random() - 0.5) * 120,
      y: centerY + (Math.random() - 0.5) * 120,
    }))

    const links: SimLink[] = filtered.links.map((link) => ({
      ...link,
      source: link.source,
      target: link.target,
    }))

    const typeBand = d3
      .scalePoint<NodeKind>()
      .domain(['book', 'person', 'building'])
      .range([width * 0.2, width * 0.5, width * 0.8])

    const dynastyBand = d3
      .scalePoint<DynastyKey>()
      .domain(DYNASTY_ORDER)
      .range([100, height - 100])

    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((link) => {
            if (link.relation === '参编') return 86
            if (link.relation === '指导') return 94
            return 104
          })
          .strength(0.42),
      )
      .force('charge', d3.forceManyBody().strength(-175))
      .force('center', d3.forceCenter(centerX, centerY))
      .force(
        'x',
        d3
          .forceX<SimNode>((node) => typeBand(node.kind) ?? centerX)
          .strength(0.12),
      )
      .force(
        'y',
        d3
          .forceY<SimNode>((node) => dynastyBand(node.dynastyKey) ?? centerY)
          .strength(0.1),
      )
      .force('collide', d3.forceCollide<SimNode>(13))
      .alpha(1)
      .alphaDecay(0.03)

    simulation.on('tick', () => {
      setSimNodes([...nodes])
      setSimLinks([...links])
    })

    return () => {
      simulation.stop()
    }
  }, [filtered.links, filtered.nodes, wrapWidth])

  useEffect(() => {
    if (selectedNodeId && !filtered.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(null)
    }
  }, [filtered.nodes, selectedNodeId])

  const activeNodeId = hoverNodeId ?? selectedNodeId
  const activeNode = useMemo(
    () => filtered.nodes.find((node) => node.id === activeNodeId) ?? null,
    [activeNodeId, filtered.nodes],
  )

  const activeNeighbors = useMemo(() => {
    if (!activeNodeId) return new Set<string>()
    return adjacency.get(activeNodeId) ?? new Set<string>()
  }, [activeNodeId, adjacency])

  const width = Math.max(760, wrapWidth - 8)
  const height = 660

  return (
    <div className="tradition-network-wrap">
      <div className="tradition-filter-bar">
        {dynastyTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tradition-filter-btn ${dynastyFilter === tab ? 'is-active' : ''}`}
            onClick={() => setDynastyFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="tradition-network-stage">
        <svg className="tradition-network-svg" viewBox={`0 0 ${width} ${height}`} aria-label="营造知识网络图">
          <g>
            {simLinks.map((link) => {
              const source = link.source as SimNode
              const target = link.target as SimNode
              if (!source || !target) return null

              const isActive =
                activeNodeId !== null &&
                (source.id === activeNodeId || target.id === activeNodeId)
              const isDimmed =
                activeNodeId !== null &&
                !isActive &&
                !activeNeighbors.has(source.id) &&
                !activeNeighbors.has(target.id)

              return (
                <line
                  key={link.id}
                  x1={source.x ?? 0}
                  y1={source.y ?? 0}
                  x2={target.x ?? 0}
                  y2={target.y ?? 0}
                  className={`tradition-link tradition-link--${link.relation} ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                />
              )
            })}
          </g>

          <g>
            {simNodes.map((node) => {
              const isActive =
                activeNodeId !== null && (node.id === activeNodeId || activeNeighbors.has(node.id))
              const isDimmed = activeNodeId !== null && !isActive
              const path = shapePath(node.kind, 6)

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x ?? width / 2},${node.y ?? height / 2})`}
                  className={`tradition-node ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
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
                  {node.kind === 'person' ? <circle r={5.8} className="tradition-node-shape" /> : null}
                  {node.kind !== 'person' ? <path d={path} className="tradition-node-shape" /> : null}
                  <text x={8} y={4} className="tradition-node-label">
                    {node.label}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        <aside className="tradition-archive">
          {activeNode ? (
            <article className="tradition-archive-card">
              <p className="tradition-archive-cat">Node Archive</p>
              <h5>{activeNode.detailTitle}</h5>
              <p className="tradition-archive-meta">{activeNode.detailMeta}</p>
              <p className="tradition-archive-body">{activeNode.detailBody}</p>
              <dl className="tradition-archive-kv">
                <div>
                  <dt>节点类型</dt>
                  <dd>
                    {activeNode.kind === 'person' ? '人物（圆）' : null}
                    {activeNode.kind === 'book' ? '著作（方）' : null}
                    {activeNode.kind === 'building' ? '代表建筑（三角）' : null}
                  </dd>
                </div>
                <div>
                  <dt>朝代</dt>
                  <dd>{activeNode.dynasty}</dd>
                </div>
                <div>
                  <dt>关联类型</dt>
                  <dd>{activeNode.focusTypes.join(' / ')}</dd>
                </div>
              </dl>
            </article>
          ) : (
            <article className="tradition-archive-card is-empty">
              <p className="tradition-archive-cat">Node Archive</p>
              <h5>点击节点查看档案</h5>
              <p className="tradition-archive-body">
                边关系分为“参编 / 指导 / 总结”。可先用顶部朝代过滤，再点击节点读取该人物、著作或建筑在知识网络中的位置。
              </p>
            </article>
          )}
        </aside>
      </div>

      <div className="tradition-network-legend">
        <span><i className="shape-circle" />人物</span>
        <span><i className="shape-square" />著作</span>
        <span><i className="shape-triangle" />代表建筑</span>
        <span><i className="line-solid" />参编</span>
        <span><i className="line-dash" />指导</span>
        <span><i className="line-dot" />总结</span>
      </div>

      <p className="tradition-network-note t-small">
        当前网络节点 {filtered.nodes.length} 个（全量 {allNodes.length} 个），边 {filtered.links.length} 条。
      </p>
    </div>
  )
}
