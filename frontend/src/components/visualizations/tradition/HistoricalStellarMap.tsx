import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BookItem, ChapterRelationItem, ScientistItem } from '../../../types/data'

type NodeKind = 'person' | 'book' | 'building'

interface StellarNode {
  id: string
  label: string
  kind: NodeKind
  year: number | null
  dynasty: string
  meta: string
  body: string
  degree: number
  // layout
  x: number
  y: number
  r: number
  // lane y fraction [0,1]
  yf: number
}

interface StellarLink {
  id: string
  source: string
  target: string
  relation: string
  description: string
  // rendering
  path: string
  accent: 'writing' | 'construction' | 'evidence'
}

interface DynastySegment {
  key: string
  label: string
  latin: string
  yearFrom: number
  yearTo: number
}

// Piecewise time map: each dynasty gets equal vertical share, so dense eras don't cramp.
const SEGMENTS: DynastySegment[] = [
  { key: 'pre-qin', label: '先秦', latin: 'Pre-Qin', yearFrom: -700, yearTo: -221 },
  { key: 'qin-han', label: '秦汉', latin: 'Qin–Han', yearFrom: -221, yearTo: 220 },
  { key: 'wei-sui', label: '魏·隋', latin: 'Wei–Sui', yearFrom: 220, yearTo: 618 },
  { key: 'tang', label: '唐·五代', latin: 'Tang', yearFrom: 618, yearTo: 960 },
  { key: 'song-jin', label: '宋·金', latin: 'Song', yearFrom: 960, yearTo: 1279 },
  { key: 'yuan', label: '元', latin: 'Yuan', yearFrom: 1279, yearTo: 1368 },
  { key: 'ming', label: '明', latin: 'Ming', yearFrom: 1368, yearTo: 1644 },
  { key: 'qing', label: '清', latin: 'Qing', yearFrom: 1644, yearTo: 1912 },
  { key: 'modern', label: '近现代', latin: 'Modern', yearFrom: 1912, yearTo: 1990 },
]

function normName(v: string) {
  return v
    .replace(/[《》「」『』()（）\[\]【】·・•,，、:：;；.。\-\s]/g, '')
    .toLowerCase()
}

function hash01(key: string) {
  let h = 2166136261
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 100000) / 100000
}

function yearToFraction(year: number | null): number | null {
  if (year == null || Number.isNaN(year)) return null
  for (let i = 0; i < SEGMENTS.length; i += 1) {
    const seg = SEGMENTS[i]
    if (year >= seg.yearFrom && year < seg.yearTo) {
      const localT = (year - seg.yearFrom) / (seg.yearTo - seg.yearFrom)
      return (i + localT) / SEGMENTS.length
    }
  }
  if (year < SEGMENTS[0].yearFrom) return 0
  return 1
}

function classifyLink(relation: ChapterRelationItem): 'writing' | 'construction' | 'evidence' {
  const text = `${relation.relation_type} ${relation.description}`
  const hasBuilding = relation.source_type === '建筑' || relation.target_type === '建筑'
  if (hasBuilding && /(测绘|保护|发掘|研究|收录|考察|注释|破译|史学|学术)/.test(text)) return 'evidence'
  if (hasBuilding) return 'construction'
  if (relation.source_type === '人物' && relation.target_type === '著作') return 'writing'
  return 'evidence'
}

function buildingHint(name: string) {
  if (/桥|廊桥|舟桥/.test(name)) return '桥梁'
  if (/(宫|殿|城|门|坛|庙)/.test(name)) return '皇家 / 宗祠'
  if (/(居|宅|村|围|院|窑|土楼|院落)/.test(name)) return '民居'
  if (/(寺|塔|经|刹)/.test(name)) return '寺观'
  return '营造实例'
}

interface Props {
  scientists: ScientistItem[]
  books: BookItem[]
  relations: ChapterRelationItem[]
}

export default function HistoricalStellarMap({ scientists, books, relations }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 1080, h: 1400 })
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [pinId, setPinId] = useState<string | null>(null)

  useEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const measure = () => {
      const rect = node.getBoundingClientRect()
      const w = Math.max(780, Math.floor(rect.width))
      const h = Math.max(1200, Math.round(w * 1.05))
      setSize({ w, h })
    }
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure)
      ro.observe(node)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const { nodes, links } = useMemo(() => {
    const nodeMap = new Map<string, StellarNode>()
    const scientistByName = new Map<string, ScientistItem>()
    const bookByName = new Map<string, BookItem>()
    scientists.forEach((p) => scientistByName.set(normName(p.name), p))
    books.forEach((b) => bookByName.set(normName(b.title), b))

    function addOrGet(name: string, kind: NodeKind): StellarNode {
      const keyBase = `${kind}-${normName(name)}`
      const existing = nodeMap.get(keyBase)
      if (existing) return existing

      if (kind === 'person') {
        const p = scientistByName.get(normName(name))
        if (p) {
          const year = p.startYear ?? null
          const n: StellarNode = {
            id: keyBase,
            label: p.name.replace(/（.*?）/g, '').trim(),
            kind,
            year,
            dynasty: p.dynasty || '—',
            meta: `${p.dynasty || '—'} · ${p.role || '工匠 / 学者'}`,
            body: p.achievement || '',
            degree: 0,
            x: 0, y: 0, r: 6.5, yf: yearToFraction(year) ?? 0.5,
          }
          nodeMap.set(keyBase, n)
          return n
        }
      }

      if (kind === 'book') {
        const b = bookByName.get(normName(name))
        if (b) {
          const year = b.yearStart ?? null
          const n: StellarNode = {
            id: keyBase,
            label: b.title.replace(/（.*?）/g, '').trim(),
            kind,
            year,
            dynasty: b.dynasty || '—',
            meta: `${b.dynasty || '—'} · ${b.author || '佚名'}`,
            body: b.coreContent || '',
            degree: 0,
            x: 0, y: 0, r: 6.0, yf: yearToFraction(year) ?? 0.5,
          }
          nodeMap.set(keyBase, n)
          return n
        }
      }

      // fallback / building
      const n: StellarNode = {
        id: keyBase,
        label: name.replace(/[《》]/g, '').replace(/（.*?）/g, '').trim(),
        kind,
        year: null,
        dynasty: '关系推定',
        meta: `${kind === 'building' ? buildingHint(name) : '—'}`,
        body: kind === 'building'
          ? '来自关系表的建筑端点，以连线时间锚点推定其在星图上的轨道。'
          : '来自关系表的端点节点。',
        degree: 0,
        x: 0, y: 0, r: 6.5, yf: 0.5,
      }
      nodeMap.set(keyBase, n)
      return n
    }

    // 1. seed nodes from relations
    relations.forEach((rel) => {
      const sKind: NodeKind = rel.source_type === '人物' ? 'person'
        : rel.source_type === '著作' ? 'book' : 'building'
      const tKind: NodeKind = rel.target_type === '人物' ? 'person'
        : rel.target_type === '著作' ? 'book' : 'building'
      addOrGet(rel.source_id, sKind)
      addOrGet(rel.target_id, tKind)
    })

    // 2. inherit year for buildings from connected person/book (min year)
    relations.forEach((rel) => {
      const s = addOrGet(rel.source_id, rel.source_type === '人物' ? 'person' : rel.source_type === '著作' ? 'book' : 'building')
      const t = addOrGet(rel.target_id, rel.target_type === '人物' ? 'person' : rel.target_type === '著作' ? 'book' : 'building')
      if (s.kind === 'building' && s.year == null && t.year != null) {
        s.year = t.year
        s.yf = yearToFraction(t.year) ?? s.yf
      }
      if (t.kind === 'building' && t.year == null && s.year != null) {
        t.year = s.year
        t.yf = yearToFraction(s.year) ?? t.yf
      }
    })

    const nodes = Array.from(nodeMap.values())

    // 3. layout: y = yf, x = deterministic scatter biased by kind
    nodes.forEach((n) => {
      const sideSeed = hash01(`${n.id}-x`)
      const kindBias = n.kind === 'person' ? -0.18 : n.kind === 'book' ? 0.18 : 0
      // center-cluster with wide distribution; use tanh-like curve
      const raw = (sideSeed - 0.5) * 1.8 + kindBias
      const clipped = Math.max(-0.9, Math.min(0.9, raw))
      n.x = 0.5 + clipped * 0.42
      n.y = n.yf
      n.r = n.kind === 'book' ? 6.2 : n.kind === 'building' ? 7.0 : 6.8
    })

    // 4. build links
    const links: StellarLink[] = []
    relations.forEach((rel, idx) => {
      const sId = `${rel.source_type === '人物' ? 'person' : rel.source_type === '著作' ? 'book' : 'building'}-${normName(rel.source_id)}`
      const tId = `${rel.target_type === '人物' ? 'person' : rel.target_type === '著作' ? 'book' : 'building'}-${normName(rel.target_id)}`
      if (!nodeMap.has(sId) || !nodeMap.has(tId)) return
      const accent = classifyLink(rel)
      links.push({
        id: `lk-${idx}`,
        source: sId,
        target: tId,
        relation: rel.relation_type,
        description: rel.description,
        path: '',
        accent,
      })
    })

    // 5. degree
    const degree = new Map<string, number>()
    links.forEach((l) => {
      degree.set(l.source, (degree.get(l.source) ?? 0) + 1)
      degree.set(l.target, (degree.get(l.target) ?? 0) + 1)
    })
    nodes.forEach((n) => {
      n.degree = degree.get(n.id) ?? 0
      // pump size by degree a bit
      n.r += Math.min(4, Math.sqrt(n.degree) * 1.2)
    })

    return { nodes, links }
  }, [books, relations, scientists])

  const nodeIndex = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  // 6. compute absolute pixel positions
  const { cx, cy, linkPaths } = useMemo(() => {
    const padL = 140
    const padR = 120
    const padT = 100
    const padB = 100
    const innerW = size.w - padL - padR
    const innerH = size.h - padT - padB
    const cxMap = new Map<string, number>()
    const cyMap = new Map<string, number>()
    nodes.forEach((n) => {
      cxMap.set(n.id, padL + n.x * innerW)
      cyMap.set(n.id, padT + n.y * innerH)
    })
    const paths = new Map<string, string>()
    links.forEach((l) => {
      const sx = cxMap.get(l.source) ?? 0
      const sy = cyMap.get(l.source) ?? 0
      const tx = cxMap.get(l.target) ?? 0
      const ty = cyMap.get(l.target) ?? 0
      const dx = tx - sx
      const dy = ty - sy
      // control point pulled toward spine (center) for "river of ink" effect
      const spineX = padL + innerW / 2
      const midX = (sx + tx) / 2
      const pull = 0.55
      const cpX = midX * (1 - pull) + spineX * pull
      const cpY = (sy + ty) / 2 + (Math.abs(dx) < 40 ? Math.sign(dy || 1) * 28 : 0)
      paths.set(l.id, `M ${sx} ${sy} Q ${cpX} ${cpY} ${tx} ${ty}`)
    })
    return { cx: cxMap, cy: cyMap, linkPaths: paths }
  }, [nodes, links, size])

  // hover / neighbor
  const activeId = hoverId ?? pinId
  const activeNode = activeId ? nodeIndex.get(activeId) ?? null : null
  const activeLinks = useMemo(() => {
    if (!activeId) return new Set<string>()
    const s = new Set<string>()
    links.forEach((l) => {
      if (l.source === activeId || l.target === activeId) s.add(l.id)
    })
    return s
  }, [activeId, links])
  const activeNeighbors = useMemo(() => {
    if (!activeId) return new Set<string>()
    const s = new Set<string>([activeId])
    links.forEach((l) => {
      if (l.source === activeId) s.add(l.target)
      if (l.target === activeId) s.add(l.source)
    })
    return s
  }, [activeId, links])

  // top nodes for the side panel default state
  const topNodes = useMemo(
    () => [...nodes].sort((a, b) => b.degree - a.degree).slice(0, 6),
    [nodes],
  )

  const activeRelations = useMemo(() => {
    if (!activeId) return []
    return links
      .filter((l) => l.source === activeId || l.target === activeId)
      .slice(0, 12)
      .map((l) => {
        const peerId = l.source === activeId ? l.target : l.source
        return { link: l, peer: nodeIndex.get(peerId) ?? null }
      })
  }, [activeId, links, nodeIndex])

  return (
    <section className="t-stellar">
      <header className="t-stellar__head">
        <div>
          <p className="t-stellar__kicker">Act II · Historical Stellar Map</p>
          <h2 className="t-stellar__title">历史星晷</h2>
          <p className="t-stellar__desc">
            垂直时间如墨斗线自春秋垂至近现代。 {nodes.length} 枚节点—— 人物、典籍、建筑—— 在同一时间行上左右
            错落， {links.length} 条关系以水墨曲线跨越千年。悬停任意节点，其知识血脉骤亮，其余世界归寂。
          </p>
        </div>
        <dl className="t-stellar__legend" aria-label="图例">
          <div><dt><i className="shape circle" /></dt><dd>人物 · Scholar</dd></div>
          <div><dt><i className="shape square" /></dt><dd>著作 · Codex</dd></div>
          <div><dt><i className="shape tri" /></dt><dd>建筑 · Monument</dd></div>
          <div><dt><i className="line writing" /></dt><dd>著述</dd></div>
          <div><dt><i className="line construction" /></dt><dd>营造</dd></div>
          <div><dt><i className="line evidence" /></dt><dd>考证</dd></div>
        </dl>
      </header>

      <div className="t-stellar__stage">
        <div className="t-stellar__canvas" ref={wrapRef}>
          <svg
            viewBox={`0 0 ${size.w} ${size.h}`}
            width="100%"
            height={size.h}
            role="img"
            aria-label="历史星晷"
            className="t-stellar__svg"
          >
            <defs>
              <linearGradient id="stellar-spine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(26,22,18,0.02)" />
                <stop offset="12%" stopColor="rgba(26,22,18,0.14)" />
                <stop offset="88%" stopColor="rgba(26,22,18,0.14)" />
                <stop offset="100%" stopColor="rgba(26,22,18,0.02)" />
              </linearGradient>
              <filter id="stellar-ink-blur" x="-5%" y="-5%" width="110%" height="110%">
                <feGaussianBlur stdDeviation="0.35" />
              </filter>
            </defs>

            {/* era row guides */}
            <g className="t-stellar__eras">
              {SEGMENTS.map((seg, i) => {
                const yTop = 100 + (size.h - 200) * (i / SEGMENTS.length)
                const yBot = 100 + (size.h - 200) * ((i + 1) / SEGMENTS.length)
                const yMid = (yTop + yBot) / 2
                const isEven = i % 2 === 0
                return (
                  <g key={seg.key}>
                    {isEven ? (
                      <rect x={30} y={yTop} width={size.w - 60} height={yBot - yTop} className="t-stellar__era-band" />
                    ) : null}
                    <line x1={30} x2={size.w - 30} y1={yTop} y2={yTop} className="t-stellar__era-rule" />
                    <text x={44} y={yMid - 3} className="t-stellar__era-label">{seg.label}</text>
                    <text x={44} y={yMid + 14} className="t-stellar__era-latin">{seg.latin}</text>
                    <text x={size.w - 44} y={yMid - 3} className="t-stellar__era-year" textAnchor="end">
                      {seg.yearFrom < 0 ? `${Math.abs(seg.yearFrom)} BC` : `${seg.yearFrom} CE`}
                    </text>
                    <text x={size.w - 44} y={yMid + 14} className="t-stellar__era-year-sub" textAnchor="end">
                      → {seg.yearTo < 0 ? `${Math.abs(seg.yearTo)} BC` : seg.yearTo}
                    </text>
                  </g>
                )
              })}
              <line
                x1={size.w / 2}
                x2={size.w / 2}
                y1={60}
                y2={size.h - 60}
                stroke="url(#stellar-spine)"
                strokeWidth={1.2}
              />
            </g>

            {/* links */}
            <g className="t-stellar__links" style={{ mixBlendMode: 'multiply' }}>
              {links.map((l) => {
                const isActive = activeId ? activeLinks.has(l.id) : false
                const dimmed = activeId && !isActive
                return (
                  <path
                    key={l.id}
                    d={linkPaths.get(l.id) ?? ''}
                    className={[
                      't-stellar__link',
                      `is-${l.accent}`,
                      isActive ? 'is-active' : '',
                      dimmed ? 'is-dimmed' : '',
                    ].join(' ')}
                    filter="url(#stellar-ink-blur)"
                  />
                )
              })}
            </g>

            {/* nodes */}
            <g className="t-stellar__nodes">
              {nodes.map((n) => {
                const x = cx.get(n.id) ?? 0
                const y = cy.get(n.id) ?? 0
                const isActive = activeId === n.id
                const isNeighbor = activeNeighbors.has(n.id) && !isActive
                const dimmed = activeId && !activeNeighbors.has(n.id)
                const r = n.r
                const showLabel = activeId ? (activeNeighbors.has(n.id)) : n.degree >= 3
                const labelAnchor = x < size.w / 2 ? 'end' : 'start'
                const labelX = labelAnchor === 'end' ? x - r - 6 : x + r + 6

                return (
                  <g
                    key={n.id}
                    transform={`translate(${x},${y})`}
                    className={[
                      't-stellar__node',
                      `kind-${n.kind}`,
                      isActive ? 'is-active' : '',
                      isNeighbor ? 'is-neighbor' : '',
                      dimmed ? 'is-dimmed' : '',
                    ].join(' ')}
                    onMouseEnter={() => setHoverId(n.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onClick={() => setPinId((p) => (p === n.id ? null : n.id))}
                    role="button"
                    tabIndex={0}
                  >
                    {/* halo on active */}
                    <circle r={r + 14} className="t-stellar__node-halo" />
                    {n.kind === 'person' ? (
                      <circle r={r} className="t-stellar__node-shape" />
                    ) : null}
                    {n.kind === 'book' ? (
                      <rect x={-r} y={-r} width={r * 2} height={r * 2} className="t-stellar__node-shape" />
                    ) : null}
                    {n.kind === 'building' ? (
                      <path
                        d={`M 0 ${-r * 1.15} L ${r * 1.1} ${r * 0.9} L ${-r * 1.1} ${r * 0.9} Z`}
                        className="t-stellar__node-shape"
                      />
                    ) : null}
                    {showLabel ? (
                      <text
                        x={labelX}
                        y={4}
                        textAnchor={labelAnchor as 'start' | 'end'}
                        className="t-stellar__node-label"
                      >
                        {n.label}
                      </text>
                    ) : null}
                  </g>
                )
              })}
            </g>
          </svg>

          {activeNode ? (
            <button
              type="button"
              className="t-stellar__pin-cue"
              onClick={() => setPinId(null)}
            >
              {pinId ? '已固定 · 点击释放' : '悬停中 · 点击固定'}
            </button>
          ) : null}
        </div>

        <aside className="t-stellar__panel">
          {activeNode ? (
            <article className="t-stellar__card is-active">
              <p className="t-stellar__card-cat">Evidence · {activeNode.kind === 'person' ? '人物' : activeNode.kind === 'book' ? '著作' : '建筑'}</p>
              <h3>{activeNode.label}</h3>
              <p className="t-stellar__card-meta">{activeNode.meta}</p>
              {activeNode.year != null ? (
                <p className="t-stellar__card-year">
                  {activeNode.year < 0 ? `约公元前 ${Math.abs(activeNode.year)}` : `约公元 ${activeNode.year}`}
                </p>
              ) : null}
              <p className="t-stellar__card-body">{activeNode.body}</p>
              <div className="t-stellar__card-degree">
                <span>关系血脉</span>
                <strong>{activeNode.degree}</strong>
                <em>条</em>
              </div>

              <ul className="t-stellar__card-list">
                {activeRelations.map(({ link, peer }) => (
                  <li key={link.id} className={`acc-${link.accent}`}>
                    <span className="t-stellar__card-list-rel">{link.relation}</span>
                    <strong>{peer?.label ?? '未知'}</strong>
                    <em>{link.description}</em>
                  </li>
                ))}
              </ul>
            </article>
          ) : (
            <article className="t-stellar__card">
              <p className="t-stellar__card-cat">How to read</p>
              <h3>悬停一颗节点，点亮一条血脉</h3>
              <p className="t-stellar__card-body">
                每颗节点都是一个真实的人、一部真实的典籍、或一座真实的建筑。默认状态下，所有连线都暗淡
                如远山 —— 只有当你停留在它上方，从它出发的所有传承血脉才会骤然亮起。
              </p>
              <p className="t-stellar__card-hint">
                当前推荐的高连接节点：
              </p>
              <ul className="t-stellar__card-ranks">
                {topNodes.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => setPinId(n.id)}>
                      <span className={`sym sym-${n.kind}`} />
                      <strong>{n.label}</strong>
                      <em>{n.degree}</em>
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </aside>
      </div>
    </section>
  )
}
