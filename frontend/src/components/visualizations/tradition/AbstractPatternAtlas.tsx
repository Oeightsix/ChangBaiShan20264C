import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { ArchitectureTermItem } from '../../../types/data'

interface LayerDef {
  id: string
  label: string
  latin: string
  categories: string[]
  accentVar: string
  // visual params per layer
  patternKind: 'foundation' | 'column' | 'bracket' | 'roof'
  description: string
}

const LAYERS: LayerDef[] = [
  {
    id: 'roof',
    label: '屋顶',
    latin: 'Roof',
    categories: ['屋顶形式', '屋顶构件', '屋面材料'],
    accentVar: '--viz-1',
    patternKind: 'roof',
    description: '屋面瓦陇、鸱吻、正脊 —— 建筑的冠冕，也是礼制等级最外显的一层。',
  },
  {
    id: 'bracket',
    label: '斗栱',
    latin: 'Bracket Set',
    categories: ['斗栱构件'],
    accentVar: '--viz-2',
    patternKind: 'bracket',
    description: '挑檐、过渡、传力 —— 介于柱与顶之间的机械系统，也是唐宋木构的精魂。',
  },
  {
    id: 'column',
    label: '柱网',
    latin: 'Column Frame',
    categories: ['大木作构件', '结构类型', '结构形式', '结构节点'],
    accentVar: '--viz-4',
    patternKind: 'column',
    description: '梁、柱、榫卯 —— 空间的骨骼，以模数成网，决定间架与规模。',
  },
  {
    id: 'foundation',
    label: '台基',
    latin: 'Platform',
    categories: ['建筑基础'],
    accentVar: '--viz-5',
    patternKind: 'foundation',
    description: '基石、须弥座、地坪 —— 建筑与大地的接榫，也是等级制度的起跑线。',
  },
]

// Institution cloud: terms that belong to abstract regulation rather than a layer
const INSTITUTION_CATEGORIES = ['建筑制度', '建筑类型', '建筑空间', '室内装修']

interface Props {
  terms: ArchitectureTermItem[]
}

function layerOf(cat: string | undefined): string | null {
  if (!cat) return null
  for (const L of LAYERS) if (L.categories.includes(cat)) return L.id
  return null
}

/** Isometric paralellogram helper — a "slab" with top, left-face, right-face */
function IsoSlab({
  cx, cy, w, d, accent, patternKind, index, separation,
}: {
  cx: number; cy: number; w: number; d: number; accent: string
  patternKind: LayerDef['patternKind']; index: number; separation: number
}) {
  // separation lifts this slab upward on screen (negative Y)
  const yShift = -index * separation

  // isometric: top parallelogram corners
  const ax = 0 - w / 2, ay = 0 - d / 2       // back-left
  const bx = 0 + w / 2, by = 0 - d / 2       // back-right
  const cx2 = 0 + w / 2, cy2 = 0 + d / 2     // front-right
  const dx2 = 0 - w / 2, dy2 = 0 + d / 2     // front-left

  // iso projection: X' = (x - y) * cos30, Y' = (x + y) * sin30 * -1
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

  // patterns drawn on top face (need clipPath)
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

      {/* outline on top */}
      <path d={topPath} className="t-atlas__slab-outline" />
    </g>
  )
}

function PatternOverlay({ kind, width, depth }: { kind: LayerDef['patternKind']; width: number; depth: number }) {
  const cos30 = Math.cos(Math.PI / 6)
  const sin30 = Math.sin(Math.PI / 6)
  const project = (x: number, y: number) => ({ x: (x - y) * cos30, y: -(x + y) * sin30 })

  if (kind === 'foundation') {
    // stone masonry: rows of offset rectangles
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
    // column grid: dots at intersections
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
    // plus long grid lines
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
    // bracket-set clusters: small crosses at repeated positions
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

  // roof: diagonal rows of tiles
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

export default function AbstractPatternAtlas({ terms }: Props) {
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)
  const [activeTerm, setActiveTerm] = useState<ArchitectureTermItem | null>(null)
  const [focusLayer, setFocusLayer] = useState<string | null>(null)

  // scroll progress 0..1 based on sticky section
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

  // bucket terms per layer
  const layerTerms = useMemo(() => {
    const map = new Map<string, ArchitectureTermItem[]>()
    LAYERS.forEach((l) => map.set(l.id, []))
    const institutions: ArchitectureTermItem[] = []
    terms.forEach((t) => {
      const l = layerOf(t.category)
      if (l) {
        map.get(l)!.push(t)
      } else if (t.category && INSTITUTION_CATEGORIES.includes(t.category)) {
        institutions.push(t)
      } else {
        institutions.push(t)
      }
    })
    return { layers: map, institutions }
  }, [terms])

  // Mapping scroll phase → physical parameters
  // 0–0.25: stacked flat; 0.25–0.85: explode apart; 0.85–1: tag cloud fully surfaced
  const explodeT = Math.max(0, Math.min(1, (progress - 0.12) / 0.65))
  const tagT = Math.max(0, Math.min(1, (progress - 0.45) / 0.5))
  const separation = explodeT * 160 // pixels per layer

  // picking which layer is "front" — by progress phase, layer from top to bottom gets emphasis
  const emphasisIdx = Math.min(LAYERS.length - 1, Math.floor(progress * LAYERS.length))
  const emphasisLayer = LAYERS[emphasisIdx]

  const currentLayer = focusLayer
    ? LAYERS.find((l) => l.id === focusLayer)
    : emphasisLayer

  return (
    <section ref={sectionRef} className="t-atlas">
      <div className="t-atlas__sticky">
        <header className="t-atlas__head">
          <p className="t-atlas__kicker">Act III · Abstract Pattern Atlas</p>
          <h2 className="t-atlas__title">按图检义 · 抽象粉本</h2>
          <p className="t-atlas__desc">
            继续向下滚动 —— 中央墨线收拢，古代大木作在眼前分层剥离。
            台基、柱网、斗栱、屋顶 —— 四重结构在等轴视中彼此拉开距离，
            {terms.length} 个术语如浮签归位至其所属的构造层。
          </p>
        </header>

        <div className="t-atlas__stage">
          <svg viewBox="-600 -360 1200 720" className="t-atlas__svg" role="img" aria-label="建筑层叠爆炸视图">
            <defs>
              <linearGradient id="atlas-beam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(26,22,18,0.12)" />
                <stop offset="100%" stopColor="rgba(26,22,18,0.02)" />
              </linearGradient>
            </defs>

            {/* vertical guides between layers */}
            <g className="t-atlas__guides" opacity={explodeT * 0.9}>
              {LAYERS.map((_, i) => {
                if (i === LAYERS.length - 1) return null
                // guide from layer i to layer i+1
                const y1 = -(i * separation) - 30
                const y2 = -((i + 1) * separation) + 30
                return <line key={i} x1={0} y1={y1} x2={0} y2={y2} />
              })}
            </g>

            {/* slabs rendered bottom-up so lower is drawn first */}
            {LAYERS.slice().reverse().map((L, rIdx) => {
              const renderIdx = LAYERS.length - 1 - rIdx
              return (
                <g
                  key={L.id}
                  className={[
                    't-atlas__slab-wrap',
                    currentLayer?.id === L.id ? 'is-current' : '',
                    focusLayer && focusLayer !== L.id ? 'is-dim' : '',
                  ].join(' ')}
                  onClick={() => setFocusLayer((v) => (v === L.id ? null : L.id))}
                  style={{ cursor: 'pointer' }}
                >
                  <IsoSlab
                    cx={0}
                    cy={110}
                    w={440}
                    d={260}
                    accent={L.accentVar}
                    patternKind={L.patternKind}
                    index={renderIdx}
                    separation={separation}
                  />
                  {/* layer label attached to right side, visible once separation > threshold */}
                  <g
                    className="t-atlas__slab-tag"
                    transform={`translate(280, ${110 - renderIdx * separation - 30})`}
                    opacity={Math.min(1, explodeT * 1.6)}
                  >
                    <line x1={-30} x2={120} y1={0} y2={0} />
                    <text x={0} y={-10} className="t-atlas__slab-label">{L.label}</text>
                    <text x={0} y={12} className="t-atlas__slab-latin">{L.latin}</text>
                  </g>
                </g>
              )
            })}
          </svg>

          {/* term tags floating around, revealed by tagT, clicking opens definition */}
          <div
            className="t-atlas__tags"
            style={{ opacity: tagT }}
            aria-label="术语浮签"
          >
            {LAYERS.map((L, li) => {
              const termsInLayer = (layerTerms.layers.get(L.id) ?? []).slice(0, 5)
              const side = li % 2 === 0 ? 'left' : 'right'
              return (
                <div
                  key={L.id}
                  className={`t-atlas__tag-column t-atlas__tag-column--${side}`}
                  data-layer={L.id}
                  style={{
                    transform: `translateY(${-(LAYERS.length - 1 - li) * 60}px)`,
                  }}
                >
                  {termsInLayer.map((t, ti) => (
                    <button
                      key={t.id ?? `${L.id}-${ti}`}
                      className={`t-atlas__tag ${activeTerm?.id === t.id ? 'is-active' : ''}`}
                      onMouseEnter={() => setActiveTerm(t)}
                      onFocus={() => setActiveTerm(t)}
                      onClick={() => setActiveTerm(t)}
                      style={{
                        transform: `translateX(${(side === 'left' ? -1 : 1) * (80 + ti * 14)}px) translateY(${ti * 40}px)`,
                        transitionDelay: `${ti * 60}ms`,
                      }}
                    >
                      <span className="t-atlas__tag-term">{t.term}</span>
                      <span className="t-atlas__tag-pinyin">{t.pinyin ?? ''}</span>
                    </button>
                  ))}
                </div>
              )
            })}
          </div>

          {/* institution ghost — floats as dashed cloud on the right */}
          <div className="t-atlas__ghost" style={{ opacity: Math.min(1, tagT * 0.85) }} aria-label="制度幽灵">
            <span className="t-atlas__ghost-label">制度 · 看不见但约束一切</span>
            <div className="t-atlas__ghost-items">
              {layerTerms.institutions.slice(0, 6).map((t) => (
                <button
                  key={t.id ?? t.term}
                  className={`t-atlas__ghost-item ${activeTerm?.id === t.id ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveTerm(t)}
                  onFocus={() => setActiveTerm(t)}
                  onClick={() => setActiveTerm(t)}
                >
                  {t.term}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* side panel */}
        <aside className="t-atlas__panel">
          {activeTerm ? (
            <article className="t-atlas__def">
              <p className="t-atlas__def-cat">{activeTerm.category ?? '—'}</p>
              <h3>
                {activeTerm.term}
                <em>{activeTerm.pinyin ?? ''}</em>
              </h3>
              <p className="t-atlas__def-en">{activeTerm.english ?? ''}</p>
              <p className="t-atlas__def-body">{activeTerm.description ?? activeTerm.definition}</p>
              <dl>
                <div>
                  <dt>所属层</dt>
                  <dd>
                    {LAYERS.find((L) => L.categories.includes(activeTerm.category ?? ''))?.label ?? '制度 / 空间'}
                  </dd>
                </div>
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

      {/* visual scroll hint: show the viewer that scrolling drives this */}
      <div className="t-atlas__scroll-hint" aria-hidden="true">
        <span>Scroll to separate layers</span>
      </div>
    </section>
  )
}
