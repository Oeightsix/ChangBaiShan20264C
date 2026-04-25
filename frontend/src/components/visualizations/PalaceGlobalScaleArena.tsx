import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { GlobalPalaceItem } from '../../types/data'

interface PalaceGlobalScaleArenaProps {
  items: GlobalPalaceItem[]
}

interface PreparedPalace extends GlobalPalaceItem {
  uid: string
  assetKey: string
  gallery: string[]
  color: string
  rank: number
  ratioToForbidden: number
}

const COLOR_POOL = ['#B03A2E', '#B08D4C', '#2E5266', '#6B8E6B', '#8B7355']

const ASSET_KEY_BY_AREA = new Map<number, string>([
  [720000, '紫禁城'],
  [1110000, '凡尔赛宫'],
  [275000, '克里姆林宫'],
  [180000, '白金汉宫'],
  [700000, '托普卡帕宫'],
])

function formatArea(value: number) {
  return `${new Intl.NumberFormat('zh-CN').format(Math.round(value))} m²`
}

function formatRatio(value: number) {
  return `${value.toFixed(2)}x`
}

function formatFootprint(item: GlobalPalaceItem) {
  if (!Number.isFinite(item.footprint_length_m) || !Number.isFinite(item.footprint_width_m)) {
    return '待补'
  }

  return `${Math.round(item.footprint_length_m as number)} × ${Math.round(item.footprint_width_m as number)} m`
}

function formatYearRange(item: GlobalPalaceItem) {
  if (Number.isFinite(item.built_year) && Number.isFinite(item.completed_year)) {
    return `${item.built_year}-${item.completed_year}`
  }

  if (Number.isFinite(item.built_year)) {
    return String(item.built_year)
  }

  if (Number.isFinite(item.completed_year)) {
    return String(item.completed_year)
  }

  return '待补'
}

function resolveAssetKey(item: GlobalPalaceItem) {
  const areaKey = ASSET_KEY_BY_AREA.get(Math.round(item.area_m2))
  if (areaKey) return areaKey

  const text = `${item.name} ${item.country} ${item.location_city ?? ''} ${item.id ?? ''}`

  if (text.includes('紫禁城') || text.includes('故宫') || text.includes('北京')) return '紫禁城'
  if (text.includes('凡尔赛') || text.includes('法国')) return '凡尔赛宫'
  if (text.includes('克里姆林')) return '克里姆林宫'
  if (text.includes('白金汉') || text.includes('伦敦')) return '白金汉宫'
  if (text.includes('托普卡帕') || text.includes('伊斯坦布尔')) return '托普卡帕宫'

  return '紫禁城'
}

function buildGallery(assetKey: string) {
  return [1, 2, 3].map((index) => encodeURI(`/images/palace_img/${assetKey}${index}.jpg`))
}

export default function PalaceGlobalScaleArena({ items }: PalaceGlobalScaleArenaProps) {
  const prepared = useMemo<PreparedPalace[]>(() => {
    const sorted = items
      .filter((item) => Number.isFinite(item.area_m2) && item.area_m2 > 0)
      .slice()
      .sort((a, b) => b.area_m2 - a.area_m2)

    const forbiddenReference =
      sorted.find((item) => resolveAssetKey(item) === '紫禁城')?.area_m2 ?? sorted[0]?.area_m2 ?? 1

    return sorted.map((item, index) => {
      const assetKey = resolveAssetKey(item)
      return {
        ...item,
        uid: item.id ?? `${item.name}-${index}`,
        assetKey,
        gallery: buildGallery(assetKey),
        color: COLOR_POOL[index % COLOR_POOL.length],
        rank: index + 1,
        ratioToForbidden: item.area_m2 / forbiddenReference,
      }
    })
  }, [items])

  const defaultActiveId =
    prepared.find((item) => item.assetKey === '紫禁城')?.uid ?? prepared[0]?.uid ?? ''
  const [activeId, setActiveId] = useState(defaultActiveId)
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const preloadRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!prepared.some((item) => item.uid === activeId)) {
      setActiveId(defaultActiveId)
    }
  }, [activeId, defaultActiveId, prepared])

  const activeItem = prepared.find((item) => item.uid === activeId) ?? prepared[0]

  useEffect(() => {
    setActivePhotoIndex(0)
  }, [activeId])

  const requestedImage = activeItem?.gallery[activePhotoIndex] ?? activeItem?.gallery[0] ?? ''
  const [displayedImage, setDisplayedImage] = useState(requestedImage)

  useEffect(() => {
    const urls = prepared.flatMap((item) => item.gallery)

    urls.forEach((url) => {
      if (!url || preloadRef.current.has(url) || typeof Image === 'undefined') return

      const img = new Image()
      img.onload = () => {
        preloadRef.current.add(url)
      }
      img.src = url
    })
  }, [prepared])

  useEffect(() => {
    if (!requestedImage) return

    if (preloadRef.current.has(requestedImage) || typeof Image === 'undefined') {
      setDisplayedImage(requestedImage)
      return
    }

    const img = new Image()
    img.onload = () => {
      preloadRef.current.add(requestedImage)
      setDisplayedImage(requestedImage)
    }
    img.src = requestedImage
  }, [requestedImage])

  if (prepared.length === 0 || !activeItem) {
    return <div className="viz-empty-state">全球宫殿对比数据为空，暂时无法生成尺度场。</div>
  }

  const maxArea = Math.max(...prepared.map((item) => item.area_m2), 1)
  const maxLength = Math.max(...prepared.map((item) => item.footprint_length_m ?? 0), 1)
  const maxWidth = Math.max(...prepared.map((item) => item.footprint_width_m ?? 0), 1)
  const minYear = Math.min(...prepared.map((item) => item.built_year ?? item.completed_year ?? 0))
  const maxYear = Math.max(...prepared.map((item) => item.completed_year ?? item.built_year ?? 0), 1)
  const yearSpan = Math.max(maxYear - minYear, 1)

  const bubbleWidth = 960
  const bubbleHeight = 320
  const bubbleMargin = { left: 44, right: 44, top: 44, bottom: 74 }
  const bubbleInnerW = bubbleWidth - bubbleMargin.left - bubbleMargin.right
  const bubbleInnerH = bubbleHeight - bubbleMargin.top - bubbleMargin.bottom
  const bubbleBaseY = bubbleInnerH - 10

  const footprintWidth = 960
  const footprintHeight = 360
  const footprintCols = 3
  const footprintCellW = 268
  const footprintCellH = 128
  const footprintGapX = 24
  const footprintGapY = 22

  const timelineWidth = 960
  const timelineHeight = 260
  const timelineMargin = { left: 160, right: 32, top: 34, bottom: 36 }
  const timelineInnerW = timelineWidth - timelineMargin.left - timelineMargin.right
  const timelineRowH = 34

  return (
    <div className="palace-global-scale">
      <div className="palace-global-scale__selector" role="tablist" aria-label="选择全球宫殿样本">
        {prepared.map((item) => (
          <button
            key={`${item.uid}-selector`}
            type="button"
            className={item.uid === activeItem.uid ? 'is-active' : ''}
            onClick={() => setActiveId(item.uid)}
          >
            <strong>{item.name}</strong>
            <span>{formatArea(item.area_m2)}</span>
          </button>
        ))}
      </div>

      <div className="palace-global-scale__hero">
        <section className="palace-global-scale__gallery">
          <div className="palace-global-scale__media">
            <img
              src={displayedImage}
              alt={`${activeItem.name}实景图`}
              loading="eager"
              decoding="async"
            />
            <div className="palace-global-scale__media-overlay">
              <span>{`${activeItem.country} · ${activeItem.location_city ?? '城市待补'}`}</span>
              <strong>{activeItem.name}</strong>
              <p>{activeItem.description || '暂无描述。'}</p>
            </div>
          </div>

          <div className="palace-global-scale__thumbs">
            {activeItem.gallery.map((url, index) => (
              <button
                key={`${activeItem.uid}-thumb-${index}`}
                type="button"
                className={index === activePhotoIndex ? 'is-active' : ''}
                onClick={() => setActivePhotoIndex(index)}
                aria-label={`查看${activeItem.name}图片 ${index + 1}`}
              >
                <img src={url} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </section>

        <aside className="palace-global-scale__focus">
          <span>Global Scale</span>
          <h4>{activeItem.name}</h4>
          <p>{activeItem.description || `${activeItem.country}宫殿样本。`}</p>

          <dl>
            <div><dt>国家 / 城市</dt><dd>{`${activeItem.country} / ${activeItem.location_city ?? '待补'}`}</dd></div>
            <div><dt>风格</dt><dd>{activeItem.style || '待补'}</dd></div>
            <div><dt>建造区间</dt><dd>{formatYearRange(activeItem)}</dd></div>
            <div><dt>占地面积</dt><dd>{formatArea(activeItem.area_m2)}</dd></div>
            <div><dt>长 × 宽</dt><dd>{formatFootprint(activeItem)}</dd></div>
            <div><dt>相对紫禁城</dt><dd>{formatRatio(activeItem.ratioToForbidden)}</dd></div>
            <div><dt>当前状态</dt><dd>{activeItem.current_status || '待补'}</dd></div>
          </dl>

          <div className="palace-global-scale__meta-grid">
            <article>
              <span>Area Rank</span>
              <strong>{String(activeItem.rank).padStart(2, '0')}</strong>
              <p>按现有样本占地面积排序</p>
            </article>
            <article>
              <span>Scope Note</span>
              <strong>{activeItem.area_scope_note || '待补'}</strong>
            </article>
          </div>
        </aside>
      </div>

      <div className="palace-global-scale__board">
        <article className="palace-global-scale__panel">
          <div className="palace-global-scale__panel-head">
            <span>Area Field</span>
            <h5>占地面积尺度场</h5>
          </div>
          <svg className="viz-svg" viewBox={`0 0 ${bubbleWidth} ${bubbleHeight}`} role="img" aria-label="全球宫殿占地面积气泡对比图">
            <rect width={bubbleWidth} height={bubbleHeight} fill="rgba(255,255,255,0.62)" />
            <g transform={`translate(${bubbleMargin.left},${bubbleMargin.top})`}>
              <line x1={0} y1={bubbleBaseY} x2={bubbleInnerW} y2={bubbleBaseY} stroke="rgba(61,51,41,0.22)" />
              <text x={0} y={bubbleInnerH + 38} className="viz-axis-label">面积按平方根缩放</text>
              {prepared.map((item, index) => {
                const active = item.uid === activeItem.uid
                const x = ((index + 0.5) / prepared.length) * bubbleInnerW
                const radius = Math.sqrt(item.area_m2 / maxArea) * 70 + 16
                const y = bubbleBaseY - radius

                return (
                  <g
                    key={`${item.uid}-bubble`}
                    transform={`translate(${x},${y})`}
                    className="palace-global-scale__bubble"
                    onMouseEnter={() => setActiveId(item.uid)}
                    onFocus={() => setActiveId(item.uid)}
                    onClick={() => setActiveId(item.uid)}
                    role="button"
                    tabIndex={0}
                  >
                    <circle
                      r={radius}
                      fill={item.color}
                      fillOpacity={active ? 0.34 : 0.18}
                      stroke={item.color}
                      strokeWidth={active ? 3.2 : 1.4}
                    />
                    <text y={-6} textAnchor="middle" className="palace-global-scale__bubble-name">
                      {item.name}
                    </text>
                    <text y={14} textAnchor="middle" className="palace-global-scale__bubble-value">
                      {formatRatio(item.ratioToForbidden)}
                    </text>
                    <text y={radius + 18} textAnchor="middle" className="viz-meta-text">
                      {formatArea(item.area_m2)}
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        </article>

        <article className="palace-global-scale__panel">
          <div className="palace-global-scale__panel-head">
            <span>Footprint Matrix</span>
            <h5>平面长宽对照</h5>
          </div>
          <svg className="viz-svg" viewBox={`0 0 ${footprintWidth} ${footprintHeight}`} role="img" aria-label="全球宫殿长宽占地矩阵">
            <rect width={footprintWidth} height={footprintHeight} fill="rgba(255,255,255,0.62)" />
            {prepared.map((item, index) => {
              const row = Math.floor(index / footprintCols)
              const col = index % footprintCols
              const x = 36 + col * (footprintCellW + footprintGapX)
              const y = 30 + row * (footprintCellH + footprintGapY)
              const rectScale = Math.min(
                (footprintCellW - 86) / maxLength,
                (footprintCellH - 64) / maxWidth,
              )
              const rectW = Math.max(18, (item.footprint_length_m ?? 0) * rectScale)
              const rectH = Math.max(14, (item.footprint_width_m ?? 0) * rectScale)
              const active = item.uid === activeItem.uid

              return (
                <g
                  key={`${item.uid}-footprint`}
                  transform={`translate(${x},${y})`}
                  className="palace-global-scale__footprint"
                  onMouseEnter={() => setActiveId(item.uid)}
                  onFocus={() => setActiveId(item.uid)}
                  onClick={() => setActiveId(item.uid)}
                  role="button"
                  tabIndex={0}
                >
                  <rect
                    width={footprintCellW}
                    height={footprintCellH}
                    rx={14}
                    fill={active ? 'rgba(176,58,46,0.08)' : 'rgba(247,241,225,0.62)'}
                    stroke={active ? item.color : 'rgba(61,51,41,0.12)'}
                  />
                  <text x={18} y={24} className="viz-value-text">{item.name}</text>
                  <text x={18} y={42} className="viz-meta-text">{`${item.country} · ${item.location_city ?? '城市待补'}`}</text>
                  <rect
                    x={(footprintCellW - rectW) / 2}
                    y={56 + (footprintCellH - 64 - rectH) / 2}
                    width={rectW}
                    height={rectH}
                    rx={4}
                    fill={item.color}
                    fillOpacity={active ? 0.3 : 0.18}
                    stroke={item.color}
                    strokeWidth={active ? 2.2 : 1.2}
                  />
                  <text x={18} y={footprintCellH - 14} className="viz-axis-text">
                    {formatFootprint(item)}
                  </text>
                </g>
              )
            })}
          </svg>
        </article>

        <article className="palace-global-scale__panel palace-global-scale__panel--timeline">
          <div className="palace-global-scale__panel-head">
            <span>Build Span</span>
            <h5>建造与定型时间带</h5>
          </div>
          <svg className="viz-svg" viewBox={`0 0 ${timelineWidth} ${timelineHeight}`} role="img" aria-label="全球宫殿建造区间时间带">
            <rect width={timelineWidth} height={timelineHeight} fill="rgba(255,255,255,0.62)" />
            <g transform={`translate(${timelineMargin.left},${timelineMargin.top})`}>
              <line x1={0} y1={0} x2={timelineInnerW} y2={0} stroke="rgba(61,51,41,0.16)" />
              <text x={0} y={-10} className="viz-axis-label">{minYear}</text>
              <text x={timelineInnerW} y={-10} textAnchor="end" className="viz-axis-label">{maxYear}</text>

              {prepared.map((item, index) => {
                const start = item.built_year ?? item.completed_year ?? minYear
                const end = item.completed_year ?? item.built_year ?? start
                const x1 = ((start - minYear) / yearSpan) * timelineInnerW
                const x2 = ((end - minYear) / yearSpan) * timelineInnerW
                const y = 24 + index * timelineRowH
                const active = item.uid === activeItem.uid

                return (
                  <g
                    key={`${item.uid}-timeline`}
                    className="palace-global-scale__timeline-row"
                    onMouseEnter={() => setActiveId(item.uid)}
                    onFocus={() => setActiveId(item.uid)}
                    onClick={() => setActiveId(item.uid)}
                    role="button"
                    tabIndex={0}
                  >
                    <text x={-18} y={y + 4} textAnchor="end" className="viz-axis-text">
                      {item.name}
                    </text>
                    <line
                      x1={x1}
                      y1={y}
                      x2={x2}
                      y2={y}
                      stroke={item.color}
                      strokeWidth={active ? 5 : 3}
                      strokeOpacity={active ? 0.92 : 0.68}
                    />
                    <circle cx={x1} cy={y} r={active ? 5 : 4} fill={item.color} />
                    <circle cx={x2} cy={y} r={active ? 5 : 4} fill="#fff" stroke={item.color} strokeWidth={2} />
                    <text x={x2 + 10} y={y + 4} className="viz-meta-text">
                      {formatYearRange(item)}
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        </article>
      </div>
    </div>
  )
}
