import React, { CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import {
  forceCollide,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
} from 'd3-force'
import type { SimulationNodeDatum } from 'd3-force'
import type {
  ArchitectureTermItem,
  ChapterStructureLayersData,
} from '../../../types/data'

type PatternKind = 'foundation' | 'column' | 'bracket' | 'roof'

interface LayerVisualMeta {
  latin: string
  accentVar: string
  patternKind: PatternKind
  fallbackDescription: string
  categories: string[]
}

interface AtlasRuntimeTerm {
  key: string
  term: string
  pinyin?: string
  english?: string
  definition: string
  description?: string
  dynastyRange?: string
  sourceBook?: string
  category?: string
  layerId: string
  layerName: string
  importance?: string
  explain?: string
  detailImage?: string
  x: number
  y: number
}

interface AtlasRuntimeCallout {
  id: string
  label: string
  x: number
  y: number
  termKey?: string
}

interface AtlasRuntimeLayer {
  id: string
  label: string
  latin: string
  accentVar: string
  patternKind: PatternKind
  description: string
  order: number
  image?: string
  diagramImage?: string
  terms: AtlasRuntimeTerm[]
  callouts: AtlasRuntimeCallout[]
}

interface AtlasTagStyle extends CSSProperties {
  ['--tag-drift-x']?: string
  ['--tag-drift-y']?: string
  ['--tag-delay']?: string
  ['--tag-duration']?: string
  ['--tag-accent']?: string
  ['--tag-orbit']?: string
  ['--tag-depth-blur']?: string
  ['--tag-size']?: string
}

interface AtlasDataModel {
  layers: AtlasRuntimeLayer[]
  institutions: AtlasRuntimeTerm[]
}

interface AtlasResolvedTagLayout {
  left: number
  top: number
  depth: number
}

interface AtlasCollisionNode extends SimulationNodeDatum {
  key: string
  targetX: number
  targetY: number
  leftMin: number
  leftMax: number
  topMin: number
  topMax: number
  radius: number
  depth: number
}

interface AtlasTuning {
  separationMax: number
  verticalSpread: number
  leftStart: number
  leftSpan: number
  rightStart: number
  rightSpan: number
  leftMin: number
  leftMax: number
  rightMin: number
  rightMax: number
  tagTopMin: number
  tagTopMax: number
  maxTagWidth: number
  imageScaleBase: number
  imageTop: number
  imageWidth: number
  imageHeight: number
  collisionRadius: number
  collisionStrength: number
  repelStrength: number
  anchorStrength: number
  simulationTicks: number
  depthBlurMax: number
  depthOpacityDrop: number
  layerImageDepthBlur: number
  tagLiftLimit: number
  showLegacyScaffold: boolean
}

const DEFAULT_TUNING: AtlasTuning = {
  separationMax: 300,
  verticalSpread: 0.54,
  leftStart: 8,
  leftSpan: 36,
  rightStart: 69,
  rightSpan: 22,
  leftMin: 8,
  leftMax: 36,
  rightMin: 64,
  rightMax: 92,
  tagTopMin: 8,
  tagTopMax: 94,
  maxTagWidth: 112,
  imageScaleBase: 0.82,
  imageTop: 60,
  imageWidth: 73,
  imageHeight: 0,
  collisionRadius: 8.5,
  collisionStrength: 0.9,
  repelStrength: 20,
  anchorStrength: 0.45,
  simulationTicks: 110,
  depthBlurMax: 0,
  depthOpacityDrop: 0,
  layerImageDepthBlur: 0,
  tagLiftLimit: 40,
  showLegacyScaffold: false,
}

const LAYER_VISUAL_META: Record<string, LayerVisualMeta> = {
  roof: {
    latin: 'Roof',
    accentVar: '--viz-1',
    patternKind: 'roof',
    fallbackDescription: '屋面瓦陇、鸱吻、正脊 —— 建筑的冠冕，也是礼制等级最外显的一层。',
    categories: ['屋顶形式', '屋顶构件', '屋面材料'],
  },
  joint: {
    latin: 'Joinery',
    accentVar: '--viz-2',
    patternKind: 'bracket',
    fallbackDescription: '挑檐、过渡、传力 —— 介于柱与顶之间的机械系统，也是唐宋木构的精魂。',
    categories: ['斗栱构件'],
  },
  frame: {
    latin: 'Frame',
    accentVar: '--viz-4',
    patternKind: 'column',
    fallbackDescription: '梁、柱、榫卯 —— 空间的骨骼，以模数成网，决定间架与规模。',
    categories: ['大木作构件', '结构类型', '结构形式', '结构节点'],
  },
  foundation: {
    latin: 'Foundation',
    accentVar: '--viz-5',
    patternKind: 'foundation',
    fallbackDescription: '基石、须弥座、地坪 —— 建筑与大地的接榫，也是等级制度的起跑线。',
    categories: ['建筑基础'],
  },
  bracket: {
    latin: 'Bracket Set',
    accentVar: '--viz-2',
    patternKind: 'bracket',
    fallbackDescription: '斗栱群组系统与节点构件，负责转译与分配受力。',
    categories: ['斗栱构件'],
  },
  column: {
    latin: 'Column Frame',
    accentVar: '--viz-4',
    patternKind: 'column',
    fallbackDescription: '梁柱网格与梁架体系，决定木构建筑空间秩序。',
    categories: ['大木作构件', '结构类型', '结构形式', '结构节点'],
  },
}

const LEGACY_LAYER_ORDER = ['roof', 'bracket', 'column', 'foundation'] as const
const INSTITUTION_CATEGORIES = ['建筑制度', '建筑类型', '建筑空间', '室内装修']

interface Props {
  terms: ArchitectureTermItem[]
  structureLayers?: ChapterStructureLayersData | null
}

function clamp(num: number, min: number, max: number) {
  return Math.max(min, Math.min(max, num))
}

function normTerm(v: string) {
  return v
    .replace(/[《》「」『』()（）\[\]【】·・•,，、:：;；.。\-\s]/g, '')
    .toLowerCase()
}

function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 100000) / 100000
}

function visualMetaForLayerId(layerId: string): LayerVisualMeta {
  const lower = layerId.toLowerCase()
  if (LAYER_VISUAL_META[lower]) return LAYER_VISUAL_META[lower]
  if (/roof/.test(lower)) return LAYER_VISUAL_META.roof
  if (/joint|bracket|dougong/.test(lower)) return LAYER_VISUAL_META.joint
  if (/frame|column/.test(lower)) return LAYER_VISUAL_META.frame
  if (/foundation|base/.test(lower)) return LAYER_VISUAL_META.foundation
  return LAYER_VISUAL_META.frame
}

function fallbackPosition(term: string, layerIndex: number) {
  const s1 = hash01(`${term}-x`)
  const s2 = hash01(`${term}-y`)
  return {
    x: clamp(16 + s1 * 68, 8, 92),
    y: clamp(18 + s2 * 64 + layerIndex * 4, 8, 92),
  }
}

function layerDepthRatio(layerIndex: number, totalLayers: number) {
  if (totalLayers <= 1) return 0
  const visualRank = totalLayers - 1 - layerIndex
  return clamp(visualRank / (totalLayers - 1), 0, 1)
}

function baseTagPosition(
  item: AtlasRuntimeTerm,
  layerIndex: number,
  termIndex: number,
  tuning: AtlasTuning,
) {
  const columnSeed = hash01(`${item.key}-column`)
  const isLeftWing = item.x < 50
  const laneOffset = (termIndex % 3) * (isLeftWing ? 2.2 : 1.8)
  const leftBase = isLeftWing ? tuning.leftStart : tuning.rightStart
  const span = isLeftWing ? tuning.leftSpan : tuning.rightSpan
  const leftMin = isLeftWing ? tuning.leftMin : tuning.rightMin
  const leftMax = isLeftWing ? tuning.leftMax : tuning.rightMax
  const left = clamp(leftBase + columnSeed * span + laneOffset, leftMin, leftMax)
  
  // Right side spreads more vertically and can go higher
  const baseSpread = isLeftWing ? 3.5 : 12.0;
  const topMin = isLeftWing ? tuning.tagTopMin : 6;
  const top = clamp(
    item.y + ((termIndex % 5) - 2) * baseSpread + layerIndex * 1.5,
    topMin,
    tuning.tagTopMax,
  )
  return { left, top, isLeftWing }
}

function resolveTagLayouts(layers: AtlasRuntimeLayer[], tuning: AtlasTuning) {
  const nodes: AtlasCollisionNode[] = []
  const totalLayers = layers.length
  layers.forEach((layer, layerIndex) => {
    const depth = layerDepthRatio(layerIndex, totalLayers)
    layer.terms.forEach((item, termIndex) => {
      const base = baseTagPosition(item, layerIndex, termIndex, tuning)
      nodes.push({
        key: item.key,
        x: base.left,
        y: base.top,
        targetX: base.left,
        targetY: base.top,
        leftMin: base.isLeftWing ? tuning.leftMin : tuning.rightMin,
        leftMax: base.isLeftWing ? tuning.leftMax : tuning.rightMax,
        topMin: tuning.tagTopMin,
        topMax: tuning.tagTopMax,
        radius: tuning.collisionRadius + (item.importance === 'core' ? 0.7 : 0) + depth * 0.45,
        depth,
      })
    })
  })

  const mapped = new Map<string, AtlasResolvedTagLayout>()
  if (!nodes.length) return mapped

  const simulation = forceSimulation<AtlasCollisionNode>(nodes)
    .force('x', forceX<AtlasCollisionNode>((node) => node.targetX).strength(tuning.anchorStrength))
    .force('y', forceY<AtlasCollisionNode>((node) => node.targetY).strength(tuning.anchorStrength * 0.9))
    .force(
      'collide',
      forceCollide<AtlasCollisionNode>()
        .radius((node) => node.radius + 1.5) // Extra padding to strictly prevent overlap
        .strength(1.0) // Strict collision
        .iterations(4), // More iterations for accuracy
    )
    .force('charge', forceManyBody<AtlasCollisionNode>().strength(-tuning.repelStrength).distanceMax(24))
    .stop()

  for (let i = 0; i < tuning.simulationTicks; i += 1) {
    simulation.tick()
    for (const node of nodes) {
      node.x = clamp(node.x ?? node.targetX, node.leftMin, node.leftMax)
      const topMin = node.targetX >= 50 ? 6 : node.topMin
      node.y = clamp(node.y ?? node.targetY, topMin, node.topMax)
    }
  }
  simulation.stop()

  nodes.forEach((node) => {
    mapped.set(node.key, {
      left: clamp(node.x ?? node.targetX, node.leftMin, node.leftMax),
      top: clamp(node.y ?? node.targetY, node.topMin, node.topMax),
      depth: node.depth,
    })
  })
  return mapped
}

function tagMotionStyle(
  item: AtlasRuntimeTerm,
  layerIndex: number,
  totalLayers: number,
  termIndex: number,
  tuning: AtlasTuning,
  activeKey: string | null,
  layout?: AtlasResolvedTagLayout,
): AtlasTagStyle {
  const driftX = (hash01(`${item.key}-dx`) - 0.5) * 8
  const driftY = (hash01(`${item.key}-dy`) - 0.5) * 6
  const orbit = 5 + hash01(`${item.key}-orbit`) * 5
  const duration = 7.2 + hash01(`${item.key}-duration`) * 2.2
  const delay = hash01(`${item.key}-delay`) * 1.5
  const base = baseTagPosition(item, layerIndex, termIndex, tuning)
  const left = layout?.left ?? base.left
  const top = layout?.top ?? base.top
  const depth = layout?.depth ?? layerDepthRatio(layerIndex, totalLayers)
  const glyphCount = Math.max(2, [...item.term].length)
  const bubbleSize = clamp(54 + glyphCount * 9, 64, Math.max(84, tuning.maxTagWidth))
  const isActive = activeKey === item.key
  const accent = isActive
    ? 'linear-gradient(145deg, rgba(149,17,53,0.98), rgba(208,32,84,0.97) 56%, rgba(117,13,43,0.98))'
    : 'linear-gradient(145deg, rgba(255,248,252,0.95), rgba(255,232,243,0.94) 56%, rgba(251,216,235,0.9))'
  const depthBlur = 0
  const depthOpacity = clamp(1 - depth * tuning.depthOpacityDrop, 0.34, 1)
  const focusOpacity = activeKey && activeKey !== item.key ? 0.44 : 1

  return {
    left: `${left}%`,
    top: `${top}%`,
    ['--tag-drift-x']: `${driftX.toFixed(1)}px`,
    ['--tag-drift-y']: `${driftY.toFixed(1)}px`,
    ['--tag-delay']: `${delay.toFixed(2)}s`,
    ['--tag-duration']: `${duration.toFixed(2)}s`,
    ['--tag-accent']: accent,
    ['--tag-orbit']: `${orbit.toFixed(1)}px`,
    ['--tag-depth-blur']: `${depthBlur.toFixed(2)}px`,
    ['--tag-size']: `${Math.round(bubbleSize)}px`,
    zIndex: isActive ? 26 : 8 + Math.round((1 - depth) * 8),
    transitionDelay: `${Math.min(420, termIndex * 24)}ms`,
    opacity: depthOpacity * focusOpacity,
  }
}

function layerVisualOffset(layerIndex: number, separation: number, totalLayers: number, tuning: AtlasTuning) {
  const visualRank = totalLayers - 1 - layerIndex
  return -visualRank * separation * tuning.verticalSpread
}

function layerSvgIndex(layerIndex: number, totalLayers: number) {
  return totalLayers - 1 - layerIndex
}

function calloutAnchor(layer: AtlasRuntimeLayer, tagLayout: Map<string, AtlasResolvedTagLayout>) {
  if (!layer.terms.length) return { x: 50, y: 50 }
  const sum = layer.terms.reduce(
    (acc, item) => {
      const resolved = tagLayout.get(item.key)
      return {
        x: acc.x + (resolved?.left ?? item.x),
        y: acc.y + (resolved?.top ?? item.y),
      }
    },
    { x: 0, y: 0 },
  )
  return { x: sum.x / layer.terms.length, y: sum.y / layer.terms.length }
}

function calloutVector(callout: AtlasRuntimeCallout, anchor: { x: number; y: number }) {
  const dx = anchor.x - callout.x
  const dy = anchor.y - callout.y
  const length = Math.max(24, Math.sqrt(dx * dx + dy * dy))
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  return { length, angle }
}

function buildModelFromStructure(
  structureLayers: ChapterStructureLayersData | null | undefined,
  terms: ArchitectureTermItem[],
): AtlasDataModel | null {
  if (!structureLayers?.layers?.length) return null

  const glossaryMap = new Map<string, ArchitectureTermItem>()
  terms.forEach((item) => {
    glossaryMap.set(normTerm(item.term), item)
  })

  const mappedGlossaryTerms = new Set<string>()
  const layers: AtlasRuntimeLayer[] = [...structureLayers.layers]
    .sort((a, b) => b.order - a.order)
    .map((layer) => {
      const visual = visualMetaForLayerId(layer.layerId)
      const runtimeTerms: AtlasRuntimeTerm[] = layer.terms.map((entry, index) => {
        const key = `${layer.layerId}-${normTerm(entry.term)}-${index}`
        const glossary = glossaryMap.get(normTerm(entry.term))
        if (glossary) mappedGlossaryTerms.add(normTerm(glossary.term))
        const { x: fallbackX, y: fallbackY } = fallbackPosition(entry.term, layer.order)
        return {
          key,
          term: entry.term,
          pinyin: glossary?.pinyin,
          english: glossary?.english,
          definition: glossary?.definition ?? entry.explain ?? '',
          description: glossary?.description,
          dynastyRange: glossary?.dynastyRange,
          sourceBook: glossary?.sourceBook,
          category: glossary?.category,
          layerId: layer.layerId,
          layerName: layer.layerName,
          importance: entry.importance,
          explain: entry.explain,
          detailImage: entry.detailImage || glossary?.illustration,
          x: Number.isFinite(entry.x) ? clamp(entry.x, 4, 96) : fallbackX,
          y: Number.isFinite(entry.y) ? clamp(entry.y, 6, 94) : fallbackY,
        }
      })

      const keyByTerm = new Map<string, string>()
      runtimeTerms.forEach((item) => keyByTerm.set(normTerm(item.term), item.key))
      const callouts = (layer.callouts ?? []).map((callout) => ({
        id: callout.id,
        label: callout.label,
        x: clamp(callout.x, 4, 96),
        y: clamp(callout.y, 6, 94),
        termKey: keyByTerm.get(normTerm(callout.term)),
      }))

      return {
        id: layer.layerId,
        label: layer.layerName,
        latin: visual.latin,
        accentVar: visual.accentVar,
        patternKind: visual.patternKind,
        description: layer.plainText || visual.fallbackDescription,
        order: layer.order,
        image: layer.image,
        diagramImage: layer.diagramImage,
        terms: runtimeTerms,
        callouts,
      }
    })

  const institutions: AtlasRuntimeTerm[] = terms
    .filter((item) => !mappedGlossaryTerms.has(normTerm(item.term)))
    .map((item, index) => {
      const { x, y } = fallbackPosition(item.term, index)
      return {
        key: `institution-${normTerm(item.term)}-${index}`,
        term: item.term,
        pinyin: item.pinyin,
        english: item.english,
        definition: item.definition,
        description: item.description,
        dynastyRange: item.dynastyRange,
        sourceBook: item.sourceBook,
        category: item.category,
        layerId: 'institution',
        layerName: '制度层',
        x,
        y,
      }
    })

  return { layers, institutions }
}

function buildLegacyModel(terms: ArchitectureTermItem[]): AtlasDataModel {
  const layers: AtlasRuntimeLayer[] = LEGACY_LAYER_ORDER.map((layerId, layerIndex) => {
    const visual = visualMetaForLayerId(layerId)
    const layerTerms = terms
      .filter((item) => item.category && visual.categories.includes(item.category))
      .map((item, termIndex) => {
        const { x, y } = fallbackPosition(item.term, layerIndex + termIndex)
        return {
          key: `${layerId}-${normTerm(item.term)}-${termIndex}`,
          term: item.term,
          pinyin: item.pinyin,
          english: item.english,
          definition: item.definition,
          description: item.description,
          dynastyRange: item.dynastyRange,
          sourceBook: item.sourceBook,
          category: item.category,
          layerId,
          layerName: visual.latin,
          x,
          y,
        } as AtlasRuntimeTerm
      })

    return {
      id: layerId,
      label: layerId === 'roof' ? '屋顶' : layerId === 'bracket' ? '斗栱' : layerId === 'column' ? '柱网' : '台基',
      latin: visual.latin,
      accentVar: visual.accentVar,
      patternKind: visual.patternKind,
      description: visual.fallbackDescription,
      order: LEGACY_LAYER_ORDER.length - layerIndex,
      terms: layerTerms,
      callouts: [],
    }
  })

  const institutions: AtlasRuntimeTerm[] = terms
    .filter((item) => {
      if (!item.category) return true
      if (INSTITUTION_CATEGORIES.includes(item.category)) return true
      return !layers.some((layer) => visualMetaForLayerId(layer.id).categories.includes(item.category!))
    })
    .map((item, index) => {
      const { x, y } = fallbackPosition(item.term, index)
      return {
        key: `institution-${normTerm(item.term)}-${index}`,
        term: item.term,
        pinyin: item.pinyin,
        english: item.english,
        definition: item.definition,
        description: item.description,
        dynastyRange: item.dynastyRange,
        sourceBook: item.sourceBook,
        category: item.category,
        layerId: 'institution',
        layerName: '制度层',
        x,
        y,
      }
    })

  return { layers, institutions }
}

/** Isometric paralellogram helper — a "slab" with top, left-face, right-face */
function IsoSlab({
  cx, cy, w, d, accent, patternKind, index, separation,
}: {
  cx: number; cy: number; w: number; d: number; accent: string
  patternKind: PatternKind; index: number; separation: number
}) {
  const yShift = -index * separation
  const ax = 0 - w / 2
  const ay = 0 - d / 2
  const bx = 0 + w / 2
  const by = 0 - d / 2
  const cx2 = 0 + w / 2
  const cy2 = 0 + d / 2
  const dx2 = 0 - w / 2
  const dy2 = 0 + d / 2
  const cos30 = Math.cos(Math.PI / 6)
  const sin30 = Math.sin(Math.PI / 6)
  const project = (x: number, y: number, z = 0) => ({
    x: (x - y) * cos30,
    y: -(x + y) * sin30 - z,
  })

  const pA = project(ax, ay)
  const pB = project(bx, by)
  const pC = project(cx2, cy2)
  const pD = project(dx2, dy2)
  const thickness = 8
  const pA2 = project(ax, ay, -thickness)
  const pB2 = project(bx, by, -thickness)
  const pC2 = project(cx2, cy2, -thickness)
  const pD2 = project(dx2, dy2, -thickness)

  const topPath = `M ${pA.x} ${pA.y} L ${pB.x} ${pB.y} L ${pC.x} ${pC.y} L ${pD.x} ${pD.y} Z`
  const leftFace = `M ${pD.x} ${pD.y} L ${pA.x} ${pA.y} L ${pA2.x} ${pA2.y} L ${pD2.x} ${pD2.y} Z`
  const rightFace = `M ${pC.x} ${pC.y} L ${pB.x} ${pB.y} L ${pB2.x} ${pB2.y} L ${pC2.x} ${pC2.y} Z`
  const clipId = `iso-clip-${patternKind}-${index}`

  return (
    <g
      className={`t-atlas__slab t-atlas__slab--${patternKind}`}
      transform={`translate(${cx}, ${cy + yShift})`}
      style={{ ['--layer-accent' as string]: `var(${accent})` }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={topPath} />
        </clipPath>
      </defs>
      <path d={leftFace} className="t-atlas__slab-face t-atlas__slab-face--left" />
      <path d={rightFace} className="t-atlas__slab-face t-atlas__slab-face--right" />
      <path d={topPath} className="t-atlas__slab-top" />
      <g clipPath={`url(#${clipId})`}>
        <PatternOverlay kind={patternKind} width={w} depth={d} />
      </g>
      <path d={topPath} className="t-atlas__slab-outline" />
    </g>
  )
}

function PatternOverlay({ kind, width, depth }: { kind: PatternKind; width: number; depth: number }) {
  const cos30 = Math.cos(Math.PI / 6)
  const sin30 = Math.sin(Math.PI / 6)
  const project = (x: number, y: number) => ({ x: (x - y) * cos30, y: -(x + y) * sin30 })

  if (kind === 'foundation') {
    const rows = 6
    const cols = 8
    const lines: JSX.Element[] = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = -width / 2 + (c + 0.5) * (width / cols) + (r % 2 === 0 ? 0 : width / cols / 2)
        const y = -depth / 2 + (r + 0.5) * (depth / rows)
        const corners = [
          project(x - width / cols / 2.4, y - depth / rows / 2.4),
          project(x + width / cols / 2.4, y - depth / rows / 2.4),
          project(x + width / cols / 2.4, y + depth / rows / 2.4),
          project(x - width / cols / 2.4, y + depth / rows / 2.4),
        ]
        lines.push(
          <path key={`${r}-${c}`} d={`M ${corners[0].x} ${corners[0].y} L ${corners[1].x} ${corners[1].y} L ${corners[2].x} ${corners[2].y} L ${corners[3].x} ${corners[3].y} Z`} />,
        )
      }
    }
    return <g className="t-atlas__pattern t-atlas__pattern--foundation">{lines}</g>
  }

  if (kind === 'column') {
    const cols = 7
    const rows = 5
    const dots: JSX.Element[] = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = -width / 2 + (c / (cols - 1)) * width
        const y = -depth / 2 + (r / (rows - 1)) * depth
        const p = project(x, y)
        dots.push(<circle key={`${r}-${c}`} cx={p.x} cy={p.y} r={4} />)
      }
    }
    const beams: JSX.Element[] = []
    for (let c = 0; c < cols; c += 1) {
      const x = -width / 2 + (c / (cols - 1)) * width
      const a = project(x, -depth / 2)
      const b = project(x, depth / 2)
      beams.push(<line key={`bx-${c}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)
    }
    for (let r = 0; r < rows; r += 1) {
      const y = -depth / 2 + (r / (rows - 1)) * depth
      const a = project(-width / 2, y)
      const b = project(width / 2, y)
      beams.push(<line key={`by-${r}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)
    }
    return (
      <g className="t-atlas__pattern t-atlas__pattern--column">
        <g className="beams">{beams}</g>
        <g className="dots">{dots}</g>
      </g>
    )
  }

  if (kind === 'bracket') {
    const cols = 5
    const rows = 3
    const marks: JSX.Element[] = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = -width / 2 + (c + 0.5) * (width / cols)
        const y = -depth / 2 + (r + 0.5) * (depth / rows)
        const p = project(x, y)
        const size = 12
        marks.push(
          <g key={`${r}-${c}`} transform={`translate(${p.x},${p.y})`}>
            <rect x={-size / 2} y={-size / 4} width={size} height={size / 2} />
            <rect x={-size / 4} y={-size / 2} width={size / 2} height={size} />
            <circle cx={0} cy={0} r={2.2} />
          </g>,
        )
      }
    }
    return <g className="t-atlas__pattern t-atlas__pattern--bracket">{marks}</g>
  }

  const tiles: JSX.Element[] = []
  const rows = 5
  const tilesPerRow = 16
  for (let r = 0; r < rows; r += 1) {
    for (let t = 0; t < tilesPerRow; t += 1) {
      const x = -width / 2 + (t + 0.5) * (width / tilesPerRow)
      const y = -depth / 2 + (r + 0.5) * (depth / rows)
      const p = project(x, y)
      tiles.push(<rect key={`${r}-${t}`} x={p.x - 8} y={p.y - 3} width={16} height={6} rx={2} />)
    }
  }
  return <g className="t-atlas__pattern t-atlas__pattern--roof">{tiles}</g>
}

export default function AbstractPatternAtlas({ terms, structureLayers }: Props) {
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)
  const [activeTerm, setActiveTerm] = useState<AtlasRuntimeTerm | null>(null)
  const [focusLayer, setFocusLayer] = useState<string | null>(null)
  const [tuning, setTuning] = useState<AtlasTuning>(DEFAULT_TUNING)

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect()
        const vh = window.innerHeight || 1
        const total = rect.height - vh
        const scrolled = Math.min(total, Math.max(0, -rect.top))
        const p = total > 0 ? scrolled / total : 0
        setProgress(p)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const atlasModel = useMemo(
    () => buildModelFromStructure(structureLayers, terms) ?? buildLegacyModel(terms),
    [structureLayers, terms],
  )

  const atlasLayers = atlasModel.layers
  const institutionTerms = atlasModel.institutions
  const tagLayout = useMemo(() => resolveTagLayouts(atlasLayers, tuning), [atlasLayers, tuning])

  useEffect(() => {
    if (!activeTerm) return
    const exists = atlasLayers.some((layer) => layer.terms.some((item) => item.key === activeTerm.key))
      || institutionTerms.some((item) => item.key === activeTerm.key)
    if (!exists) setActiveTerm(null)
  }, [activeTerm, atlasLayers, institutionTerms])

  const totalTerms = useMemo(
    () => atlasLayers.reduce((acc, layer) => acc + layer.terms.length, 0),
    [atlasLayers],
  )

  const explodeT = Math.max(0, Math.min(1, (progress - 0.12) / 0.65))
  const tagT = Math.max(0, Math.min(1, (progress - 0.45) / 0.5))
  const separation = explodeT * tuning.separationMax
  const emphasisIdx = Math.min(atlasLayers.length - 1, Math.floor(progress * atlasLayers.length))
  const emphasisLayer = atlasLayers[emphasisIdx]
  const currentLayer = focusLayer
    ? atlasLayers.find((item) => item.id === focusLayer)
    : emphasisLayer
  const activeKey = activeTerm?.key ?? null

  const activeImportance = activeTerm?.importance === 'core'
    ? '核心'
    : activeTerm?.importance === 'support'
      ? '支撑'
      : undefined

  const stageVars = useMemo(
    () => ({
      ['--atlas-image-top' as string]: `${tuning.imageTop}%`,
      ['--atlas-image-width' as string]: `${tuning.imageWidth}%`,
      ['--atlas-image-height' as string]: `${tuning.imageHeight}vh`,
    }),
    [tuning.imageHeight, tuning.imageTop, tuning.imageWidth],
  )

  return (
    <section ref={sectionRef} className="t-atlas">
      <div className="t-atlas__sticky">
        <header className="t-atlas__head">
          <p className="t-atlas__kicker">Act III · Abstract Pattern Atlas</p>
          <h2 className="t-atlas__title">按图检义 · 抽象粉本</h2>
          <p className="t-atlas__desc">
            继续向下滚动 —— 中央墨线收拢，古代大木作在眼前分层剥离。
            四重结构在等轴视中彼此拉开距离，{totalTerms} 个术语按照你补录的坐标归位至对应层级。
          </p>
        </header>

        <div className="t-atlas__stage" style={stageVars}>
          <div className="t-atlas__layer-images" aria-hidden="true">
            {atlasLayers.map((layer, layerIndex) => {
              const src = layer.diagramImage || layer.image
              if (!src) return null
              const yOffset = layerVisualOffset(layerIndex, separation, atlasLayers.length, tuning)
              const depth = layerDepthRatio(layerIndex, atlasLayers.length)
              return (
                <figure
                  key={`${layer.id}-image`}
                  className="t-atlas__layer-image"
                  style={{
                    transform: `translate(-50%, -50%) translateY(${yOffset}px) scale(${tuning.imageScaleBase + (atlasLayers.length - 1 - layerIndex) * 0.028})`,
                    zIndex: atlasLayers.length - layerIndex,
                    opacity: Math.max(0.52, Math.min(0.94, 0.44 + explodeT * 0.42 - depth * 0.08)),
                    filter: tuning.layerImageDepthBlur > 0
                      ? `blur(${(depth * tuning.layerImageDepthBlur).toFixed(2)}px)`
                      : 'none',
                  }}
                >
                  <img src={src} alt="" loading="lazy" />
                </figure>
              )
            })}
          </div>

          {tuning.showLegacyScaffold ? (
            <svg viewBox="-600 -360 1200 720" className="t-atlas__svg" role="img" aria-label="建筑层叠爆炸视图">
              <defs>
                <linearGradient id="atlas-beam" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(26,22,18,0.12)" />
                  <stop offset="100%" stopColor="rgba(26,22,18,0.02)" />
                </linearGradient>
              </defs>

              <g className="t-atlas__guides" opacity={explodeT * 0.9}>
                {atlasLayers.map((_, index) => {
                  if (index === atlasLayers.length - 1) return null
                  const y1 = -(index * separation) - 30
                  const y2 = -((index + 1) * separation) + 30
                  return <line key={index} x1={0} y1={y1} x2={0} y2={y2} />
                })}
              </g>

              {atlasLayers.slice().reverse().map((layer, reverseIndex) => {
                const layerIndex = atlasLayers.length - 1 - reverseIndex
                const renderIdx = layerSvgIndex(layerIndex, atlasLayers.length)
                return (
                  <g
                    key={layer.id}
                    className={[
                      't-atlas__slab-wrap',
                      currentLayer?.id === layer.id ? 'is-current' : '',
                      currentLayer && currentLayer.id !== layer.id ? 'is-dim' : '',
                    ].join(' ')}
                    onClick={() => setFocusLayer((value) => (value === layer.id ? null : layer.id))}
                    style={{ cursor: 'pointer' }}
                  >
                    <IsoSlab
                      cx={0}
                      cy={110}
                      w={440}
                      d={260}
                      accent={layer.accentVar}
                      patternKind={layer.patternKind}
                      index={renderIdx}
                      separation={separation}
                    />
                    <g
                      className="t-atlas__slab-tag"
                      transform={`translate(280, ${110 - renderIdx * separation - 30})`}
                      opacity={Math.min(1, explodeT * 1.6)}
                    >
                      <line x1={-30} x2={120} y1={0} y2={0} />
                      <text x={0} y={-10} className="t-atlas__slab-label">{layer.label}</text>
                      <text x={0} y={12} className="t-atlas__slab-latin">{layer.latin}</text>
                    </g>
                  </g>
                )
              })}
            </svg>
          ) : null}

          <div className="t-atlas__tags t-atlas__tags--mapped" style={{ opacity: tagT }} aria-label="术语浮签">
            {atlasLayers.map((layer, layerIndex) => {
              const rawYOffset = layerVisualOffset(layerIndex, separation, atlasLayers.length, tuning)
              const yOffset = Math.max(rawYOffset, -Math.abs(tuning.tagLiftLimit))
              const depth = layerDepthRatio(layerIndex, atlasLayers.length)
              const anchor = calloutAnchor(layer, tagLayout)
              return (
                <React.Fragment key={`${layer.id}-terms`}>
                  {layer.terms.map((item, termIndex) => {
                    const motionStyle = tagMotionStyle(
                      item,
                      layerIndex,
                      atlasLayers.length,
                      termIndex,
                      tuning,
                      activeKey,
                      tagLayout.get(item.key),
                    )
                    const isActive = activeKey === item.key
                    const tagLeft = tagLayout.get(item.key)?.left ?? item.x
                    const sideClass = tagLeft < 50 ? 'is-left-wing' : 'is-right-wing'
                    return (
                      <button
                        key={item.key}
                        className={[
                          't-atlas__tag',
                          'is-mapped',
                          'is-orbital',
                          sideClass,
                          item.importance === 'core' ? 'is-core' : '',
                          isActive ? 'is-active' : '',
                        ].join(' ')}
                        onMouseEnter={() => setActiveTerm(item)}
                        onFocus={() => setActiveTerm(item)}
                        onClick={() => setActiveTerm(item)}
                        style={{
                          ...motionStyle,
                          transform: `translate(-50%, -50%) translateY(${yOffset}px)`,
                        }}
                      >
                        <span className="t-atlas__tag-tether" aria-hidden="true" />
                        <span className="t-atlas__tag-shell">
                          <span className="t-atlas__tag-term">{item.term}</span>
                        </span>
                      </button>
                    )
                  })}
                  {layer.callouts.map((callout) => {
                    const vector = calloutVector(callout, anchor)
                    const isActive = Boolean(callout.termKey && activeKey === callout.termKey)
                    return (
                      <div
                        key={callout.id}
                        className={[
                          't-atlas__callout',
                          isActive ? 'is-active' : '',
                        ].join(' ')}
                        aria-hidden="true"
                        style={{
                          left: `${callout.x}%`,
                          top: `${callout.y}%`,
                          transform: `translate(-50%, -50%) translateY(${yOffset}px)`,
                          opacity: activeKey
                            ? (isActive ? 1 : Math.max(0.12, 0.24 - depth * 0.08))
                            : Math.max(0.2, 0.56 - depth * 0.22),
                          filter: `blur(${(depth * 0.6).toFixed(2)}px)`,
                        }}
                      >
                        <i style={{ width: `${vector.length}px`, transform: `rotate(${vector.angle}deg)` }} />
                        <em />
                      </div>
                    )
                  })}
                </React.Fragment>
              )
            })}
          </div>

          {institutionTerms.length > 0 ? (
            <div className="t-atlas__ghost" style={{ opacity: Math.min(1, tagT * 0.85) }} aria-label="制度幽灵">
              <span className="t-atlas__ghost-label">制度 · 看不见但约束一切</span>
              <div className="t-atlas__ghost-items">
                {institutionTerms.slice(0, 6).map((item) => (
                  <button
                    key={item.key}
                    className={`t-atlas__ghost-item ${activeTerm?.key === item.key ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveTerm(item)}
                    onFocus={() => setActiveTerm(item)}
                    onClick={() => setActiveTerm(item)}
                  >
                    {item.term}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="t-atlas__panel">
          {activeTerm ? (
            <article className="t-atlas__def">
              <p className="t-atlas__def-cat">{activeTerm.layerName}</p>
              <h3>
                {activeTerm.term}
                <em>{activeTerm.pinyin ?? ''}</em>
              </h3>
              {activeTerm.detailImage ? (
                <figure className="t-atlas__def-media">
                  <img src={activeTerm.detailImage} alt={activeTerm.term} loading="lazy" />
                </figure>
              ) : null}
              {activeTerm.english ? <p className="t-atlas__def-en">{activeTerm.english}</p> : null}
              <p className="t-atlas__def-body">{activeTerm.explain ?? activeTerm.description ?? activeTerm.definition}</p>
              <dl>
                <div>
                  <dt>所属层</dt>
                  <dd>{activeTerm.layerName}</dd>
                </div>
                {activeImportance ? (
                  <div><dt>权重</dt><dd>{activeImportance}</dd></div>
                ) : null}
                {activeTerm.dynastyRange ? (
                  <div><dt>时代</dt><dd>{activeTerm.dynastyRange}</dd></div>
                ) : null}
                {activeTerm.sourceBook ? (
                  <div><dt>出处</dt><dd>{activeTerm.sourceBook}</dd></div>
                ) : null}
              </dl>
            </article>
          ) : (
            <article className="t-atlas__def is-empty">
              <p className="t-atlas__def-cat">{currentLayer?.latin ?? 'Layer'}</p>
              <h3>{currentLayer?.label ?? '—'}</h3>
              {(currentLayer?.diagramImage || currentLayer?.image) ? (
                <figure className="t-atlas__def-media">
                  <img
                    src={currentLayer?.diagramImage || currentLayer?.image || ''}
                    alt={currentLayer?.label ?? 'layer'}
                    loading="lazy"
                  />
                </figure>
              ) : null}
              <p className="t-atlas__def-body">{currentLayer?.description ?? ''}</p>
              <p className="t-atlas__def-hint">
                向下滚动 —— 四层徐徐分开；悬停任意术语浮签，定义即在此处展开。
              </p>
              <div className="t-atlas__def-progress" aria-hidden="true">
                <span style={{ width: `${Math.round(progress * 100)}%` }} />
                <em>{Math.round(progress * 100)} / 100</em>
              </div>
            </article>
          )}
        </aside>
      </div>

      <div className="t-atlas__scroll-hint" aria-hidden="true">
        <span>Scroll to separate layers</span>
      </div>
    </section>
  )
}
