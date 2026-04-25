import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BookItem, ChapterNodeMediaItem, ChapterRelationItem, ScientistItem } from '../../../types/data'

type NodeKind = 'person' | 'book' | 'building'

interface StellarNode {
  id: string
  label: string
  kind: NodeKind
  year: number | null
  dynasty: string
  meta: string
  body: string
  media?: ChapterNodeMediaItem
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
  nodeMedia?: ChapterNodeMediaItem[]
}

function mediaKey(type: string, name: string) {
  return `${type}-${normName(name)}`
}

function mediaTypeForKind(kind: NodeKind) {
  if (kind === 'person') return 'person'
  if (kind === 'book') return 'book'
  return 'building'
}

export default function HistoricalStellarMap({ scientists, books, relations, nodeMedia = [] }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 1080, h: 1400 })
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [pinId, setPinId] = useState<string | null>(null)
  const [linkMode, setLinkMode] = useState<'mainline' | 'all'>('mainline')

  useEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const measure = () => {
      const rect = node.getBoundingClientRect()
      const w = Math.max(780, Math.floor(rect.width))
      const viewportH = window.innerHeight || 900
      const h = Math.round(Math.max(760, Math.min(1040, w * 0.92, viewportH * 0.96)))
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
    const mediaByKey = new Map<string, ChapterNodeMediaItem>()
    scientists.forEach((p) => scientistByName.set(normName(p.name), p))
    books.forEach((b) => bookByName.set(normName(b.title), b))
    nodeMedia.forEach((item) => {
      mediaByKey.set(mediaKey(item.nodeType, item.nodeName), item)
    })

    function addOrGet(name: string, kind: NodeKind): StellarNode {
      const keyBase = `${kind}-${normName(name)}`
      const existing = nodeMap.get(keyBase)
      if (existing) return existing
      const media = mediaByKey.get(mediaKey(mediaTypeForKind(kind), name))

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
            meta: media?.shortIdentity ?? `${p.dynasty || '—'} · ${p.role || '工匠 / 学者'}`,
            body: media?.keyContribution ?? p.achievement ?? '',
            media,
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
            meta: media?.shortIdentity ?? `${b.dynasty || '—'} · ${b.author || '佚名'}`,
            body: media?.keyContribution ?? b.coreContent ?? '',
            media,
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
        meta: media?.shortIdentity ?? `${kind === 'building' ? buildingHint(name) : '—'}`,
        body: media?.keyContribution ?? (kind === 'building'
          ? '来自关系表的建筑端点，以连线时间锚点推定其在星图上的轨道。'
          : '来自关系表的端点节点。'),
        media,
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
  }, [books, nodeMedia, relations, scientists])

  const nodeIndex = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  // 6. compute absolute pixel positions once per resize/data change. The canvas
  // render loop consumes these cached coordinates without React drawing nodes.
  const { renderNodes, renderLinks } = useMemo(() => {
    const padL = 140
    const padR = 120
    const padT = 100
    const padB = 100
    const innerW = size.w - padL - padR
    const innerH = size.h - padT - padB
    const positionedNodes = nodes.map((n) => ({
      ...n,
      cx: padL + n.x * innerW,
      cy: padT + n.y * innerH,
    }))
    const nodePos = new Map(positionedNodes.map((n) => [n.id, n]))
    const positionedLinks = links.map((l) => {
      const source = nodePos.get(l.source)
      const target = nodePos.get(l.target)
      const sx = source?.cx ?? 0
      const sy = source?.cy ?? 0
      const tx = target?.cx ?? 0
      const ty = target?.cy ?? 0
      const dx = tx - sx
      const dy = ty - sy
      // control point pulled toward spine (center) for "river of ink" effect
      const spineX = padL + innerW / 2
      const midX = (sx + tx) / 2
      const pull = 0.55
      const cpX = midX * (1 - pull) + spineX * pull
      const cpY = (sy + ty) / 2 + (Math.abs(dx) < 40 ? Math.sign(dy || 1) * 28 : 0)
      return { ...l, sx, sy, tx, ty, cpX, cpY }
    })
    return { renderNodes: positionedNodes, renderLinks: positionedLinks }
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

  const mainlineLinkIds = useMemo(() => {
    if (links.length === 0) return new Set<string>()
    const scores = links.map((link) => {
      const source = nodeIndex.get(link.source)
      const target = nodeIndex.get(link.target)
      const degreeScore = (source?.degree ?? 0) + (target?.degree ?? 0)
      const mediaScore = (source?.media?.priority ?? 0) + (target?.media?.priority ?? 0)
      const accentBoost = link.accent === 'construction' ? 2.6 : link.accent === 'writing' ? 2.2 : 1.3
      const keywordBoost = /(营造法式|工程做法|考工记|园冶|样式雷|开创|奠基|主导|编修|营建|都城|法典|重修)/.test(
        `${link.relation} ${link.description}`,
      )
        ? 3.2
        : 0
      const score = degreeScore * 1.25 + mediaScore * 2 + accentBoost + keywordBoost
      return { id: link.id, score }
    })
    const keepCount = Math.min(28, Math.max(16, Math.round(links.length * 0.24)))
    return new Set(
      scores
        .sort((a, b) => b.score - a.score)
        .slice(0, keepCount)
        .map((item) => item.id),
    )
  }, [links, nodeIndex])

  const mainlineNodeIds = useMemo(() => {
    const ids = new Set<string>()
    links.forEach((link) => {
      if (!mainlineLinkIds.has(link.id)) return
      ids.add(link.source)
      ids.add(link.target)
    })
    return ids
  }, [links, mainlineLinkIds])

  const visibleLinkCount = useMemo(() => {
    const ids = new Set<string>()
    links.forEach((link) => {
      if (linkMode === 'all' || mainlineLinkIds.has(link.id)) {
        ids.add(link.id)
      }
    })
    activeLinks.forEach((id) => ids.add(id))
    return ids.size
  }, [activeLinks, linkMode, links, mainlineLinkIds])

  // top nodes for the side panel default state
  const topNodes = useMemo(() => {
    const scoreOf = (node: StellarNode) => node.degree * 100 + (node.media?.priority ?? 0) * 5
    return [...nodes]
      .sort((a, b) => scoreOf(b) - scoreOf(a))
      .slice(0, 6)
  }, [nodes])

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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(size.w * dpr)
    canvas.height = Math.round(size.h * dpr)
    canvas.style.width = '100%'
    canvas.style.height = `${size.h}px`

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)

    const ink900 = '#1a1612'
    const ink700 = '#443629'
    const ink500 = '#7a6d5f'
    const paper100 = '#f7f1e1'
    const paper200 = '#ece3c9'
    const viz1 = '#8f211c'
    const viz2 = '#b7832d'
    const viz3 = '#2e5266'

    const background = ctx.createLinearGradient(0, 0, 0, size.h)
    background.addColorStop(0, 'rgba(247,241,225,0.96)')
    background.addColorStop(1, 'rgba(236,227,201,0.72)')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, size.w, size.h)

    ctx.save()
    ctx.globalCompositeOperation = 'multiply'
    SEGMENTS.forEach((seg, i) => {
      const yTop = 100 + (size.h - 200) * (i / SEGMENTS.length)
      const yBot = 100 + (size.h - 200) * ((i + 1) / SEGMENTS.length)
      const yMid = (yTop + yBot) / 2
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(236,227,201,0.55)'
        ctx.fillRect(30, yTop, size.w - 60, yBot - yTop)
      }
      ctx.strokeStyle = 'rgba(26,22,18,0.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(30, yTop)
      ctx.lineTo(size.w - 30, yTop)
      ctx.stroke()

      ctx.fillStyle = ink700
      ctx.font = '700 15px "Noto Serif SC", "Songti SC", serif'
      ctx.textAlign = 'left'
      ctx.fillText(seg.label, 44, yMid - 3)
      ctx.fillStyle = ink500
      ctx.font = '10px "Cinzel", "Times New Roman", serif'
      ctx.fillText(seg.latin.toUpperCase(), 44, yMid + 14)
      ctx.textAlign = 'right'
      ctx.font = '12px "Cinzel", "Times New Roman", serif'
      ctx.fillText(seg.yearFrom < 0 ? `${Math.abs(seg.yearFrom)} BC` : `${seg.yearFrom} CE`, size.w - 44, yMid - 3)
      ctx.font = '10px "Cinzel", "Times New Roman", serif'
      ctx.fillText(`-> ${seg.yearTo < 0 ? `${Math.abs(seg.yearTo)} BC` : seg.yearTo}`, size.w - 44, yMid + 14)
    })

    const spine = ctx.createLinearGradient(0, 60, 0, size.h - 60)
    spine.addColorStop(0, 'rgba(26,22,18,0.02)')
    spine.addColorStop(0.12, 'rgba(26,22,18,0.18)')
    spine.addColorStop(0.88, 'rgba(26,22,18,0.18)')
    spine.addColorStop(1, 'rgba(26,22,18,0.02)')
    ctx.strokeStyle = spine
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(size.w / 2, 60)
    ctx.lineTo(size.w / 2, size.h - 60)
    ctx.stroke()

    ctx.lineCap = 'round'
    const isLinkVisibleByMode = (linkId: string) => linkMode === 'all' || mainlineLinkIds.has(linkId)
    renderLinks.forEach((l) => {
      if (!isLinkVisibleByMode(l.id) && !activeLinks.has(l.id)) return
      const isActive = activeId ? activeLinks.has(l.id) : false
      const dimmed = Boolean(activeId && !isActive)
      if (dimmed) {
        ctx.strokeStyle = 'rgba(61,51,41,0.035)'
        ctx.lineWidth = 0.8
      } else if (isActive) {
        ctx.strokeStyle = l.accent === 'writing' ? viz2 : l.accent === 'construction' ? viz1 : viz3
        ctx.lineWidth = 2.1
      } else {
        ctx.strokeStyle = l.accent === 'writing'
          ? 'rgba(183,131,45,0.22)'
          : l.accent === 'construction'
            ? 'rgba(143,33,28,0.2)'
            : 'rgba(46,82,102,0.18)'
        ctx.lineWidth = 1.05
      }
      ctx.beginPath()
      ctx.moveTo(l.sx, l.sy)
      ctx.quadraticCurveTo(l.cpX, l.cpY, l.tx, l.ty)
      ctx.stroke()
    })

    function drawNodeShape(context: CanvasRenderingContext2D, n: (typeof renderNodes)[number], fill: string) {
      context.fillStyle = fill
      context.strokeStyle = paper100
      context.lineWidth = 1.4
      context.beginPath()
      if (n.kind === 'person') {
        context.arc(n.cx, n.cy, n.r, 0, Math.PI * 2)
      } else if (n.kind === 'book') {
        context.rect(n.cx - n.r, n.cy - n.r, n.r * 2, n.r * 2)
      } else {
        context.moveTo(n.cx, n.cy - n.r * 1.15)
        context.lineTo(n.cx + n.r * 1.1, n.cy + n.r * 0.9)
        context.lineTo(n.cx - n.r * 1.1, n.cy + n.r * 0.9)
        context.closePath()
      }
      context.fill()
      context.stroke()
    }

    renderNodes.forEach((n) => {
      const isActive = activeId === n.id
      const isNeighbor = activeNeighbors.has(n.id) && !isActive
      const dimmed = Boolean(activeId && !activeNeighbors.has(n.id))
      ctx.save()
      if (dimmed) ctx.globalAlpha = 0.18
      if (isActive || isNeighbor) {
        ctx.fillStyle = isActive ? 'rgba(183,131,45,0.18)' : 'rgba(183,131,45,0.08)'
        ctx.strokeStyle = isActive ? viz2 : 'rgba(183,131,45,0.2)'
        ctx.lineWidth = isActive ? 1.4 : 0.8
        ctx.beginPath()
        ctx.arc(n.cx, n.cy, n.r + 14, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      const baseFill = isActive ? viz1 : n.kind === 'building' ? viz1 : n.kind === 'book' ? ink700 : ink900
      drawNodeShape(ctx, n, baseFill)
      ctx.restore()
    })

    const labelCandidates = renderNodes
      .map((n) => {
        const isActive = activeId === n.id
        const isNeighbor = activeNeighbors.has(n.id)
        const baseShow = activeId
          ? isNeighbor
          : (n.degree >= 3 || (n.media?.priority ?? 0) >= 5 || (mainlineNodeIds.has(n.id) && n.degree >= 2))
        if (!baseShow) return null
        const dimmed = Boolean(activeId && !isNeighbor)
        const anchorLeft = n.cx < size.w / 2
        const tx = anchorLeft ? n.cx - n.r - 7 : n.cx + n.r + 7
        const priority = (isActive ? 900 : 0) + (isNeighbor ? 360 : 0) + (n.media?.priority ?? 0) * 26 + n.degree * 6
        return {
          id: n.id,
          text: n.label,
          x: tx,
          y: n.cy + 4,
          anchorLeft,
          dimmed,
          force: isActive || (pinId != null && pinId === n.id),
          font: `${isActive ? '700 ' : ''}12px "Noto Serif SC", "Songti SC", serif`,
          color: isActive || isNeighbor ? ink900 : ink700,
          priority,
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((a, b) => b.priority - a.priority)

    const placed: Array<{ x: number; y: number; w: number; h: number }> = []
    labelCandidates.forEach((item) => {
      ctx.font = item.font
      const width = Math.max(12, ctx.measureText(item.text).width)
      const boxX = item.anchorLeft ? item.x - width : item.x
      const boxY = item.y - 11
      const boxW = width + 2
      const boxH = 16
      const overlap = placed.some((p) => (
        !(boxX + boxW + 7 < p.x || p.x + p.w + 7 < boxX || boxY + boxH + 4 < p.y || p.y + p.h + 4 < boxY)
      ))
      if (overlap && !item.force) return
      placed.push({ x: boxX, y: boxY, w: boxW, h: boxH })
      ctx.save()
      if (item.dimmed) ctx.globalAlpha = 0.16
      ctx.font = item.font
      ctx.textAlign = item.anchorLeft ? 'right' : 'left'
      ctx.fillStyle = item.color
      ctx.fillText(item.text, item.x, item.y)
      ctx.restore()
    })

    ctx.restore()
  }, [activeId, activeLinks, activeNeighbors, linkMode, mainlineLinkIds, mainlineNodeIds, pinId, renderLinks, renderNodes, size])

  const hitTestNode = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = (clientX - rect.left) * (size.w / Math.max(1, rect.width))
    const y = (clientY - rect.top) * (size.h / Math.max(1, rect.height))
    let winner: (typeof renderNodes)[number] | null = null
    let winnerDist = Infinity
    for (let i = renderNodes.length - 1; i >= 0; i -= 1) {
      const n = renderNodes[i]
      const dx = x - n.cx
      const dy = y - n.cy
      const hitR = Math.max(12, n.r + 8)
      const dist = dx * dx + dy * dy
      if (dist <= hitR * hitR && dist < winnerDist) {
        winner = n
        winnerDist = dist
      }
    }
    return winner
  }

  return (
    <section className="t-stellar">
      <header className="t-stellar__head">
        <div>
          <p className="t-stellar__kicker">Act II · Historical Stellar Map</p>
          <h2 className="t-stellar__title">历史星晷</h2>
          <p className="t-stellar__desc">
            悬停任意节点，其知识血脉骤亮，其余世界归寂。
          </p>
       
          <div className="t-stellar__controls" role="group" aria-label="关系显示模式">
            <button
              type="button"
              className={`t-stellar__mode ${linkMode === 'mainline' ? 'is-active' : ''}`}
              onClick={() => setLinkMode('mainline')}
            >
              主线
              <em>{mainlineLinkIds.size}</em>
            </button>
            <button
              type="button"
              className={`t-stellar__mode ${linkMode === 'all' ? 'is-active' : ''}`}
              onClick={() => setLinkMode('all')}
            >
              全部
              <em>{links.length}</em>
            </button>
            <span className="t-stellar__mode-note">当前显示 {visibleLinkCount} / {links.length} 条关系</span>
          </div>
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
          <canvas
            ref={canvasRef}
            className="t-stellar__canvas-el"
            role="img"
            aria-label="历史星晷"
            onPointerMove={(event) => {
              const hit = hitTestNode(event.clientX, event.clientY)
              setHoverId((prev) => (prev === hit?.id ? prev : hit?.id ?? null))
            }}
            onPointerLeave={() => setHoverId(null)}
            onClick={(event) => {
              const hit = hitTestNode(event.clientX, event.clientY)
              setPinId((prev) => (hit ? (prev === hit.id ? null : hit.id) : null))
            }}
          />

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
              {activeNode.media?.image ? (
                <figure className="t-stellar__card-media">
                  <img src={activeNode.media.image} alt={activeNode.media.caption ?? activeNode.label} loading="lazy" />
                  {activeNode.media.caption ? <figcaption>{activeNode.media.caption}</figcaption> : null}
                </figure>
              ) : activeNode.media?.imageKind ? (
                <figure className="t-stellar__card-media">
                  <div className="t-stellar__card-media-placeholder">
                    {activeNode.media.imageKind}
                  </div>
                  {activeNode.media.caption ? <figcaption>{activeNode.media.caption}</figcaption> : null}
                </figure>
              ) : null}
              <p className="t-stellar__card-meta">{activeNode.meta}</p>
              {activeNode.media?.imageKind ? (
                <p className="t-stellar__card-kind">素材类型 · {activeNode.media.imageKind}</p>
              ) : null}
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

              {activeNode.media?.relatedBooks?.length || activeNode.media?.relatedBuildings?.length ? (
                <div className="t-stellar__card-tags">
                  {activeNode.media.relatedBooks?.map((item) => (
                    <span key={`book-${item}`}>书 · {item}</span>
                  ))}
                  {activeNode.media.relatedBuildings?.map((item) => (
                    <span key={`building-${item}`}>筑 · {item}</span>
                  ))}
                </div>
              ) : null}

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
