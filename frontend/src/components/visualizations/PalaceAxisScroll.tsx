import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceAxisScrollProps {
  items: PalaceAxisItem[]
}

const CANVAS_WIDTH = 4400
const CANVAS_HEIGHT = 720
const LEFT_PADDING = 320
const RIGHT_PADDING = 320

const ROOF_HIERARCHY = ['庑殿顶', '歇山顶', '悬山顶', '硬山顶'] as const

function roofCategory(roofForm: string) {
  if (roofForm.includes('庑殿')) return '庑殿顶'
  if (roofForm.includes('歇山')) return '歇山顶'
  if (roofForm.includes('悬山')) return '悬山顶'
  if (roofForm.includes('硬山')) return '硬山顶'
  return '其他'
}

function roofTier(roofForm: string) {
  const category = roofCategory(roofForm)
  if (category === '庑殿顶') return 4
  if (category === '歇山顶') return 3
  if (category === '悬山顶') return 2
  if (category === '硬山顶') return 1
  return 2
}

function renderRoofPath(x: number, y: number, width: number, height: number, roofForm: string) {
  if (roofForm.includes('庑殿')) {
    return `M ${x - width / 2} ${y}
      L ${x - width * 0.34} ${y - height}
      L ${x + width * 0.34} ${y - height}
      L ${x + width / 2} ${y} Z`
  }

  if (roofForm.includes('歇山')) {
    return `M ${x - width / 2} ${y}
      L ${x - width * 0.2} ${y - height}
      L ${x + width * 0.2} ${y - height}
      L ${x + width / 2} ${y}
      L ${x + width * 0.28} ${y}
      L ${x} ${y - height * 0.44}
      L ${x - width * 0.28} ${y} Z`
  }

  if (roofForm.includes('攒尖')) {
    return `M ${x - width / 2} ${y}
      L ${x} ${y - height * 1.28}
      L ${x + width / 2} ${y} Z`
  }

  return `M ${x - width / 2} ${y}
    L ${x} ${y - height}
    L ${x + width / 2} ${y} Z`
}

function formatYear(item: PalaceAxisItem) {
  if (item.rebuilt_year) return `${item.rebuilt_year}（重建）`
  if (item.built_year) return `${item.built_year}`
  return '未知'
}

function Footprint({
  item,
  centerX,
  active,
  dimmed,
  onActivate,
}: {
  item: PalaceAxisItem
  centerX: number
  active: boolean
  dimmed: boolean
  onActivate: () => void
}) {
  const tier = roofTier(item.roof_form)
  const bodyWidth = Math.max(112, item.bay_count * 20 + 34)
  const roofWidth = bodyWidth + 62
  const roofHeight = 32 + tier * 10
  const plinthBaseY = 560
  const plinthHeight = 12
  const plinthTopY = plinthBaseY - plinthHeight * item.terrace_tiers
  const bodyTopY = plinthTopY - 72
  const bodyBottomY = plinthTopY
  const labelY = plinthBaseY + 28
  const labelEnY = plinthBaseY + 48
  const frameTopY = bodyTopY - roofHeight - 26
  const frameHeight = plinthBaseY - frameTopY + 22

  const columns = Array.from({ length: Math.max(3, item.bay_count) }, (_, index) => {
    const ratio = (index + 1) / (Math.max(3, item.bay_count) + 1)
    return centerX - bodyWidth / 2 + ratio * bodyWidth
  })

  const strokeColor = active ? 'var(--ch-3)' : 'var(--ink-900)'

  return (
    <g
      className={`palace-axis-footprint ${active ? 'is-active' : ''} ${dimmed ? 'is-dimmed' : ''}`}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      tabIndex={0}
      role="button"
      aria-label={`${item.name_zh}：${item.function}`}
    >
      {active ? (
        <rect
          x={centerX - roofWidth / 2 - 20}
          y={frameTopY}
          width={roofWidth + 40}
          height={frameHeight}
          fill="rgba(176, 141, 76, 0.04)"
          stroke="var(--ch-3)"
          strokeWidth="2"
        />
      ) : null}

      {Array.from({ length: item.terrace_tiers }, (_, index) => {
        const tierWidth = bodyWidth + 42 + (item.terrace_tiers - index - 1) * 26
        const tierY = plinthBaseY - plinthHeight * (index + 1)
        return (
          <rect
            key={`${item.id}-tier-${index}`}
            x={centerX - tierWidth / 2}
            y={tierY}
            width={tierWidth}
            height={plinthHeight}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.3"
          />
        )
      })}

      <rect
        x={centerX - bodyWidth / 2}
        y={bodyTopY}
        width={bodyWidth}
        height={bodyBottomY - bodyTopY}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
      />

      {columns.map((columnX, index) => (
        <line
          key={`${item.id}-column-${index}`}
          x1={columnX}
          y1={bodyTopY + 6}
          x2={columnX}
          y2={bodyBottomY}
          stroke={strokeColor}
          strokeWidth="1.2"
        />
      ))}

      <path
        d={renderRoofPath(centerX, bodyTopY, roofWidth, roofHeight, item.roof_form)}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
      />

      <line
        x1={centerX - roofWidth * 0.22}
        y1={bodyTopY - roofHeight}
        x2={centerX + roofWidth * 0.22}
        y2={bodyTopY - roofHeight}
        stroke={strokeColor}
        strokeWidth="1.2"
      />

      <line
        x1={centerX}
        y1={bodyTopY - roofHeight}
        x2={centerX}
        y2={plinthBaseY + 8}
        stroke={active ? 'var(--ch-3)' : 'var(--ink-300)'}
        strokeWidth={active ? 1.4 : 1}
        strokeDasharray="3 8"
      />

      <text x={centerX} y={labelY} textAnchor="middle" className="palace-axis-name">
        {item.name_zh}
      </text>
      <text x={centerX} y={labelEnY} textAnchor="middle" className="palace-axis-name-en">
        {item.name_en}
      </text>
    </g>
  )
}

export default function PalaceAxisScroll({ items }: PalaceAxisScrollProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const stepRefs = useRef<Array<HTMLDivElement | null>>([])
  const [stageWidth, setStageWidth] = useState(1200)
  const [activeIndex, setActiveIndex] = useState(0)
  const safeItems = items.slice(0, 8)

  const axisPositions = useMemo(() => {
    if (safeItems.length <= 1) return [CANVAS_WIDTH / 2]
    const width = CANVAS_WIDTH - LEFT_PADDING - RIGHT_PADDING
    return safeItems.map((_, index) => LEFT_PADDING + (width * index) / (safeItems.length - 1))
  }, [safeItems])

  useEffect(() => {
    const node = stageRef.current
    if (!node) return

    const resizeObserver = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width ?? 0
      if (nextWidth > 0) setStageWidth(nextWidth)
    })

    resizeObserver.observe(node)
    return () => resizeObserver.disconnect()
  }, [])

  useEffect(() => {
    const nodes = stepRefs.current.filter((node): node is HTMLDivElement => Boolean(node))
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!visible) return

        const next = Number((visible.target as HTMLElement).dataset.index ?? 0)
        if (Number.isFinite(next)) setActiveIndex(next)
      },
      {
        threshold: [0.25, 0.55, 0.85],
        rootMargin: '-42% 0px -42% 0px',
      },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [safeItems.length])

  const boundedIndex = Math.max(0, Math.min(activeIndex, safeItems.length - 1))
  const activeItem = safeItems[boundedIndex]
  const scrollProgress = safeItems.length > 1 ? boundedIndex / (safeItems.length - 1) : 0
  const maxTranslate = Math.max(0, CANVAS_WIDTH - stageWidth)
  const translateX = -maxTranslate * scrollProgress

  const rankColumns = useMemo(() => {
    return Array.from(
      new Set(
        safeItems
          .map((item) => item.ritual_rank)
          .filter((rank): rank is number => typeof rank === 'number' && Number.isFinite(rank)),
      ),
    ).sort((a, b) => a - b)
  }, [safeItems])

  const bayRows = useMemo(() => {
    return Array.from(new Set(safeItems.map((item) => item.bay_count))).sort((a, b) => b - a)
  }, [safeItems])

  const roofCounts = useMemo(() => {
    return ROOF_HIERARCHY.map((roof) => ({
      roof,
      count: safeItems.filter((item) => roofCategory(item.roof_form) === roof).length,
    }))
  }, [safeItems])

  const activeRoof = roofCategory(activeItem?.roof_form ?? '')

  if (!activeItem) return null

  return (
    <div className="palace-axis-wrap">
      <div className="palace-axis-scrollama">
        <div className="palace-axis-desktop">
          <div className="palace-axis-stage" ref={stageRef}>
            <div className="palace-axis-vignette palace-axis-vignette--left" />
            <div className="palace-axis-vignette palace-axis-vignette--right" />

            <div
              className="palace-axis-track"
              style={{ transform: `translate3d(${translateX}px, 0, 0)` }}
            >
              <svg
                className="palace-axis-svg"
                viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
                role="img"
                aria-label="紫禁城中轴八节点剖面长卷"
              >
                <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="transparent" />
                <line
                  x1={LEFT_PADDING - 120}
                  y1="578"
                  x2={CANVAS_WIDTH - RIGHT_PADDING + 120}
                  y2="578"
                  stroke="var(--ink-300)"
                  strokeWidth="1"
                />
                <text x={LEFT_PADDING - 160} y="92" className="palace-axis-caption">
                  紫禁城中轴剖面（明清）
                </text>
                <text x={LEFT_PADDING - 160} y="116" className="palace-axis-caption palace-axis-caption--sub">
                  Scroll to Pan · 礼制等级逐段点亮
                </text>

                {safeItems.map((item, index) => {
                  const isActive = boundedIndex === index
                  const isDimmed = boundedIndex !== index

                  return (
                    <Footprint
                      key={item.id}
                      item={item}
                      centerX={axisPositions[index]}
                      active={isActive}
                      dimmed={isDimmed}
                      onActivate={() => setActiveIndex(index)}
                    />
                  )
                })}
              </svg>
            </div>

            <aside className="palace-axis-card" key={activeItem.id}>
              <p className="palace-axis-card__overline">Museum Label · Cat. III-{String(boundedIndex + 1).padStart(2, '0')}</p>
              <h4 className="palace-axis-card__title">{activeItem.name_zh}</h4>
              <p className="palace-axis-card__en">{activeItem.name_en}</p>
              <dl className="palace-axis-card__list">
                <div>
                  <dt>屋顶形制</dt>
                  <dd>{activeItem.roof_form}</dd>
                </div>
                <div>
                  <dt>开间数</dt>
                  <dd>{activeItem.bay_count} 间</dd>
                </div>
                <div>
                  <dt>台基层数</dt>
                  <dd>{activeItem.terrace_tiers} 层</dd>
                </div>
                <div>
                  <dt>礼制等级</dt>
                  <dd>{activeItem.ritual_rank ? `${activeItem.ritual_rank} 级` : '未定级'}</dd>
                </div>
                <div>
                  <dt>主要功能</dt>
                  <dd>{activeItem.function}</dd>
                </div>
                <div>
                  <dt>年代</dt>
                  <dd>{formatYear(activeItem)}</dd>
                </div>
              </dl>
            </aside>
          </div>

          <div className="palace-axis-step-list" aria-label="scrollama steps">
            {safeItems.map((item, index) => (
              <div
                key={`${item.id}-step`}
                className={`palace-axis-step ${boundedIndex === index ? 'is-active' : ''}`}
                ref={(node) => {
                  stepRefs.current[index] = node
                }}
                data-index={index}
              >
                <p className="palace-axis-step__kicker">Step {String(index + 1).padStart(2, '0')}</p>
                <h5>{item.name_zh}</h5>
                <p>{item.function}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="palace-axis-mobile">
          {safeItems.map((item, index) => (
            <article key={`${item.id}-mobile`} className="palace-axis-mobile-card">
              <p className="palace-axis-mobile-card__kicker">节点 {String(index + 1).padStart(2, '0')}</p>
              <h5>{item.name_zh}</h5>
              <p className="palace-axis-mobile-card__en">{item.name_en}</p>
              <dl>
                <div>
                  <dt>屋顶</dt>
                  <dd>{item.roof_form}</dd>
                </div>
                <div>
                  <dt>开间</dt>
                  <dd>{item.bay_count}</dd>
                </div>
                <div>
                  <dt>台基</dt>
                  <dd>{item.terrace_tiers}</dd>
                </div>
                <div>
                  <dt>等级</dt>
                  <dd>{item.ritual_rank ?? '未定'}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>

      <div className="palace-axis-support">
        <section className="palace-axis-spectrum">
          <div className="palace-axis-support__head">
            <p className="t-over">Roof Hierarchy</p>
            <h4>屋顶等级色谱条</h4>
          </div>
          <div className="palace-axis-spectrum__bar">
            {roofCounts.map((item, index) => (
              <div
                key={item.roof}
                className={`palace-axis-spectrum__item ${activeRoof === item.roof ? 'is-current' : ''}`}
                style={{ '--roof-alpha': `${0.24 + index * 0.18}` } as React.CSSProperties}
              >
                <strong>{item.roof}</strong>
                <span>{item.count} 例</span>
              </div>
            ))}
          </div>
        </section>

        <section className="palace-axis-contrast">
          <div className="palace-axis-support__head">
            <p className="t-over">Bay Count × Ritual Rank</p>
            <h4>开间数 × 礼制等级对照表</h4>
          </div>
          <div className="palace-axis-table-wrap">
            <table className="palace-axis-table">
              <thead>
                <tr>
                  <th>开间数</th>
                  {rankColumns.map((rank) => (
                    <th key={`rank-${rank}`}>等级 {rank}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bayRows.map((bay) => (
                  <tr key={`bay-${bay}`}>
                    <th>{bay} 间</th>
                    {rankColumns.map((rank) => {
                      const names = safeItems
                        .filter((item) => item.bay_count === bay && item.ritual_rank === rank)
                        .map((item) => item.name_zh)
                      return <td key={`bay-${bay}-rank-${rank}`}>{names.length ? names.join(' / ') : '—'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
