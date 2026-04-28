import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ArchiveItem, PalaceAxisItem } from '../../types/data'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

interface PalaceAxisScrollProps {
  items: PalaceAxisItem[]
  archives?: ArchiveItem[]
}

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'] as const
const MOBILE_MEDIA_QUERY = '(max-width: 1024px)'

const NODE_IMAGE_ALIASES: Record<string, string[]> = {
  daqingmen: ['大清门', '天安门'],
  tiananmen: ['天安门'],
  wumen: ['午门', '午门门楼'],
  taihemen: ['太和门', '太和门侧向'],
  taihedian: ['太和殿', '太和殿匾额'],
  zhonghedian: ['中和殿'],
  baohedian: ['保和殿'],
  qianqinggong: ['乾清宫'],
}

function formatYear(item: PalaceAxisItem) {
  if (item.rebuilt_year) return `${item.rebuilt_year}（重建）`
  if (item.built_year) return `${item.built_year}`
  return '未知'
}

function buildPhotoCandidates(item: PalaceAxisItem, archive?: ArchiveItem) {
  const candidates = new Set<string>()
  const aliases = [item.id, item.name_zh, ...(NODE_IMAGE_ALIASES[item.id] ?? [])]

  archive?.images?.forEach((image) => {
    if (image.src) candidates.add(image.src)
  })

  aliases.forEach((alias) => {
    IMAGE_EXTENSIONS.forEach((ext) => {
      candidates.add(`/images/palace/${alias}.${ext}`)
    })
  })

  candidates.add('/images/palace/紫禁城俯瞰.jpg')
  candidates.add('/images/palace/太和殿匾额.jpg')
  return Array.from(candidates)
}

function normalizeArchiveKey(value: string) {
  return value
    .replace(/^palace-/, '')
    .replace(/殿|宫|门/g, '')
    .trim()
    .toLowerCase()
}

function findArchiveForItem(item: PalaceAxisItem, archives: ArchiveItem[]) {
  const itemId = normalizeArchiveKey(item.id)
  const itemName = normalizeArchiveKey(item.name_zh)

  return archives.find((archive) => {
    const archiveId = normalizeArchiveKey(archive.id)
    const archiveName = normalizeArchiveKey(archive.name)

    return (
      archive.name === item.name_zh ||
      item.name_zh.includes(archive.name) ||
      archive.name.includes(item.name_zh) ||
      item.id.includes(archiveId) ||
      archiveId.includes(itemId) ||
      itemId.includes(archiveId) ||
      itemName.includes(archiveName) ||
      archiveName.includes(itemName)
    )
  })
}

function PalacePhotoAsset({
  item,
  className,
  alt,
  archive,
  loading = 'lazy',
  fetchPriority = 'auto',
}: {
  item: PalaceAxisItem
  className: string
  alt: string
  archive?: ArchiveItem
  loading?: 'lazy' | 'eager'
  fetchPriority?: 'high' | 'low' | 'auto'
}) {
  const sources = useMemo(() => buildPhotoCandidates(item, archive), [archive, item])
  const [sourceIndex, setSourceIndex] = useState(0)

  useEffect(() => {
    setSourceIndex(0)
  }, [item.id, sources])

  const safeIndex = Math.min(sourceIndex, sources.length - 1)
  const source = sources[safeIndex]

  return (
    <img
      src={source}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onError={() => {
        setSourceIndex((current) => (current < sources.length - 1 ? current + 1 : current))
      }}
    />
  )
}

function useIsMobileViewport() {
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_MEDIA_QUERY).matches : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined') return

    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY)
    const legacyMediaQuery = mediaQuery as MediaQueryList & {
      addListener?: (listener: (event: MediaQueryListEvent) => void) => void
      removeListener?: (listener: (event: MediaQueryListEvent) => void) => void
    }
    const updateViewport = () => setIsMobileViewport(mediaQuery.matches)

    updateViewport()

    if ('addEventListener' in mediaQuery) {
      mediaQuery.addEventListener('change', updateViewport)
      return () => mediaQuery.removeEventListener('change', updateViewport)
    }

    legacyMediaQuery.addListener?.(updateViewport)
    return () => legacyMediaQuery.removeListener?.(updateViewport)
  }, [])

  return isMobileViewport
}

// ---------- SVG silhouette ----------
const SILHOUETTE_NODES = [
  { cx: 72,   bw: 82,  bh: 10, wh: 38, rw: 96,  rh: 32, de: false }, // 大清门
  { cx: 218,  bw: 162, bh: 17, wh: 62, rw: 190, rh: 58, de: true  }, // 天安门
  { cx: 415,  bw: 182, bh: 21, wh: 74, rw: 216, rh: 64, de: true  }, // 午门
  { cx: 622,  bw: 132, bh: 14, wh: 53, rw: 154, rh: 51, de: false }, // 太和门
  { cx: 812,  bw: 214, bh: 33, wh: 90, rw: 254, rh: 92, de: true  }, // 太和殿
  { cx: 1028, bw: 90,  bh: 17, wh: 45, rw: 106, rh: 46, de: false }, // 中和殿
  { cx: 1150, bw: 150, bh: 21, wh: 66, rw: 176, rh: 63, de: true  }, // 保和殿
  { cx: 1322, bw: 150, bh: 21, wh: 69, rw: 176, rh: 67, de: true  }, // 乾清宫
] as const

function PalaceAxisSilhouette({ activeIndex }: { activeIndex: number }) {
  const W = 1440
  const H = 420
  const GROUND = 372

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="palace-axis-silhouette"
      aria-hidden="true"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <linearGradient id="sil-ground" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="rgba(176,141,76,0)" />
          <stop offset="6%"   stopColor="rgba(176,141,76,0.52)" />
          <stop offset="94%"  stopColor="rgba(176,141,76,0.52)" />
          <stop offset="100%" stopColor="rgba(176,141,76,0)" />
        </linearGradient>
      </defs>

      {/* Ground line */}
      <line x1={0} y1={GROUND} x2={W} y2={GROUND} stroke="url(#sil-ground)" strokeWidth="1.4" />

      {SILHOUETTE_NODES.map((n, i) => {
        const active = i === activeIndex
        const gold   = active ? 'rgba(210,168,88,0.94)' : 'rgba(176,141,76,0.26)'
        const fill   = 'rgba(8,6,4,0.55)'
        const sw     = active ? 1.3 : 0.65

        const platY   = GROUND - n.bh
        const wallY   = platY  - n.wh
        const halfRw  = n.rw / 2
        const ridgeHW = n.bw * 0.075
        const ridgeY  = wallY - n.rh

        const roofPts = [
          `${n.cx - halfRw},${wallY}`,
          `${n.cx - ridgeHW},${ridgeY}`,
          `${n.cx + ridgeHW},${ridgeY}`,
          `${n.cx + halfRw},${wallY}`,
        ].join(' ')

        const leY   = wallY - n.rh * 0.41
        const leHRw = halfRw * 0.72
        const leRHW = ridgeHW * 0.6
        const lePts = [
          `${n.cx - leHRw},${leY + n.rh * 0.28}`,
          `${n.cx - leRHW},${leY}`,
          `${n.cx + leRHW},${leY}`,
          `${n.cx + leHRw},${leY + n.rh * 0.28}`,
        ].join(' ')

        return (
          <g
            key={i}
            style={{
              filter: active
                ? 'drop-shadow(0 0 3px rgba(210,168,88,0.38))'
                : 'none',
            }}
          >
            <rect
              x={n.cx - n.bw / 2 - 5} y={platY}
              width={n.bw + 10} height={n.bh}
              fill={fill} stroke={gold} strokeWidth={sw * 0.8}
            />
            <rect
              x={n.cx - n.bw / 2} y={wallY}
              width={n.bw} height={n.wh}
              fill={fill} stroke={gold} strokeWidth={sw}
            />
            <polygon
              points={roofPts}
              fill={fill} stroke={gold} strokeWidth={sw * 1.1}
              strokeLinejoin="round"
            />
            {n.de && (
              <polyline
                points={lePts}
                fill="none" stroke={gold} strokeWidth={sw * 0.7}
              />
            )}
            <line
              x1={n.cx - ridgeHW} y1={ridgeY}
              x2={n.cx + ridgeHW} y2={ridgeY}
              stroke={gold} strokeWidth={active ? 2 : 0.9}
            />
            {active && (
              <circle
                cx={n.cx} cy={ridgeY - 5} r={3}
                fill="none" stroke="rgba(210,168,88,0.8)" strokeWidth="1.2"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function PalaceAxisScroll({ items, archives = [] }: PalaceAxisScrollProps) {
  const safeItems = items.slice(0, 8)
  const prefersReducedMotion = usePrefersReducedMotion()
  const isMobileViewport = useIsMobileViewport()
  const desktopRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const stepRefs = useRef<Array<HTMLDivElement | null>>([])
  const activeIndexRef = useRef(0)
  const wheelLockRef = useRef(false)
  const pointerStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
  })
  const [activeIndex, setActiveIndex] = useState(0)
  const scrollBehavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth'

  const scrollToStep = useCallback(
    (nextIndex: number, behavior: ScrollBehavior = scrollBehavior) => {
      const bounded = Math.max(0, Math.min(nextIndex, safeItems.length - 1))
      setActiveIndex((current) => (current === bounded ? current : bounded))
      stepRefs.current[bounded]?.scrollIntoView({
        behavior,
        block: 'start',
      })
    },
    [safeItems.length, scrollBehavior],
  )

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, safeItems.length - 1)))
  }, [safeItems.length])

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
        if (Number.isFinite(next)) {
          setActiveIndex((current) => (current === next ? current : next))
        }
      },
      {
        threshold: [0.18, 0.32, 0.5],
        rootMargin: '-30% 0px -30% 0px',
      },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [safeItems.length])

  const boundedIndex = Math.max(0, Math.min(activeIndex, safeItems.length - 1))
  const activeItem = safeItems[boundedIndex]
  const activeArchive = activeItem ? findArchiveForItem(activeItem, archives) : undefined

  useEffect(() => {
    activeIndexRef.current = boundedIndex
  }, [boundedIndex])

  useEffect(() => {
    const root = desktopRef.current
    if (!root || safeItems.length <= 1 || isMobileViewport) return

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey || wheelLockRef.current) return

      const rect = root.getBoundingClientRect()
      const inView = rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.18
      if (!inView) return

      const currentIndex = activeIndexRef.current
      const direction = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      if (Math.abs(direction) < 18) return

      if (direction > 0 && currentIndex < safeItems.length - 1) {
        event.preventDefault()
        wheelLockRef.current = true
        scrollToStep(currentIndex + 1)
        window.setTimeout(() => {
          wheelLockRef.current = false
        }, prefersReducedMotion ? 120 : 420)
        return
      }

      if (direction < 0 && currentIndex > 0) {
        event.preventDefault()
        wheelLockRef.current = true
        scrollToStep(currentIndex - 1)
        window.setTimeout(() => {
          wheelLockRef.current = false
        }, prefersReducedMotion ? 120 : 420)
      }
    }

    root.addEventListener('wheel', handleWheel, { passive: false })
    return () => root.removeEventListener('wheel', handleWheel)
  }, [isMobileViewport, prefersReducedMotion, safeItems.length, scrollToStep])

  const timelineProgress = safeItems.length > 1 ? (boundedIndex / (safeItems.length - 1)) * 100 : 0

  if (!activeItem) return null

  return (
    <div className="palace-axis-wrap">
      <div className="palace-axis-scrollama">
        {!isMobileViewport ? (
          <div ref={desktopRef} className="palace-axis-desktop">
          <div
            ref={stageRef}
            className="palace-axis-stage"
            tabIndex={0}
            role="region"
            aria-label="紫禁城中轴实景长卷，可滚轮切换节点"
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown') {
                event.preventDefault()
                scrollToStep(boundedIndex + 1)
              }

              if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
                event.preventDefault()
                scrollToStep(boundedIndex - 1)
              }

              if (event.key === 'Home') {
                event.preventDefault()
                scrollToStep(0)
              }

              if (event.key === 'End') {
                event.preventDefault()
                scrollToStep(safeItems.length - 1)
              }
            }}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse' && event.button !== 0) return
              pointerStateRef.current = {
                active: true,
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
              }
              event.currentTarget.setPointerCapture(event.pointerId)
              stageRef.current?.focus({ preventScroll: true })
            }}
            onPointerUp={(event) => {
              const pointerState = pointerStateRef.current
              if (!pointerState.active || pointerState.pointerId !== event.pointerId) return

              const deltaX = event.clientX - pointerState.startX
              const deltaY = event.clientY - pointerState.startY
              pointerStateRef.current = {
                active: false,
                pointerId: -1,
                startX: 0,
                startY: 0,
              }

              const dominantDelta = Math.abs(deltaX) >= Math.abs(deltaY) ? deltaX : deltaY
              if (Math.abs(dominantDelta) < 42) return

              if (dominantDelta < 0) {
                scrollToStep(boundedIndex + 1)
              } else {
                scrollToStep(boundedIndex - 1)
              }
            }}
            onPointerCancel={() => {
              pointerStateRef.current = {
                active: false,
                pointerId: -1,
                startX: 0,
                startY: 0,
              }
            }}
          >
            <PalaceAxisSilhouette activeIndex={boundedIndex} />

            <div className="palace-axis-photo-stack" aria-label="紫禁城中轴实景照片叙事">
              {safeItems.map((item, index) => {
                const isActive = index === boundedIndex
                const archive = findArchiveForItem(item, archives)

                return (
                  <div
                    key={`${item.id}-photo`}
                    className={`palace-axis-photo ${isActive ? 'is-active' : ''}`}
                    aria-hidden={!isActive}
                  >
                    <PalacePhotoAsset
                      item={item}
                      className="palace-axis-photo__img"
                      alt={`${item.name_zh}实景照片`}
                      archive={archive}
                      loading={isActive || index < 2 ? 'eager' : 'lazy'}
                      fetchPriority={isActive ? 'high' : 'low'}
                    />
                  </div>
                )
              })}
            </div>

            <div className="palace-axis-stage-wash" />

            <div className="palace-axis-stage-meta">
              <p className="palace-axis-stage-kicker">Forbidden City Axis · Scrollytelling</p>
              <h4 className="palace-axis-stage-title">{activeItem.name_zh}</h4>
              <p className="palace-axis-stage-sub">{activeItem.name_en}</p>
            </div>

            <div className="palace-axis-timeline">
              <div className="palace-axis-timeline__track">
                <span style={{ width: `${timelineProgress}%` }} />
              </div>

              <div className="palace-axis-timeline__nodes">
                {safeItems.map((item, index) => (
                  <button
                    key={`${item.id}-node`}
                    type="button"
                    className={`palace-axis-node ${boundedIndex === index ? 'is-active' : ''}`}
                    onClick={() => scrollToStep(index)}
                  >
                    <span className="palace-axis-node-dot" />
                    <span className="palace-axis-node-name">{item.name_zh}</span>
                  </button>
                ))}
              </div>
            </div>

            <aside className="palace-axis-card">
              <p className="palace-axis-card__overline">
                Museum Label · Cat. III-{String(boundedIndex + 1).padStart(2, '0')}
              </p>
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
              {activeArchive ? (
                <div className="palace-axis-card__archive">
                  <p className="palace-axis-card__archive-title">典藏摘要</p>
                  <p>{activeArchive.intro_short}</p>
                  <p>{activeArchive.story}</p>
                  {activeArchive.refs.length > 0 ? (
                    <p className="palace-axis-card__refs">
                      来源：{activeArchive.refs.map((ref) => ref.title).join('；')}
                    </p>
                  ) : null}
                </div>
              ) : null}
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
                <p className="palace-axis-step__kicker">
                  Step {String(index + 1).padStart(2, '0')} · {formatYear(item)}
                </p>
                <h5>{item.name_zh}</h5>
                <p>{item.function}</p>
                <p className="palace-axis-step__note">{item.note}</p>
                {findArchiveForItem(item, archives) ? (
                  <p className="palace-axis-step__archive">
                    {findArchiveForItem(item, archives)?.intro_long}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          </div>
        ) : (
        <div className="palace-axis-mobile">
          {safeItems.map((item, index) => (
            <article key={`${item.id}-mobile`} className="palace-axis-mobile-card">
              <div className="palace-axis-mobile-card__image">
                <PalacePhotoAsset
                  item={item}
                  className="palace-axis-mobile-photo"
                  alt={`${item.name_zh}实景照片`}
                  archive={findArchiveForItem(item, archives)}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'low'}
                />
              </div>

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
              {findArchiveForItem(item, archives) ? (
                <p className="palace-axis-mobile-card__archive">
                  {findArchiveForItem(item, archives)?.intro_short}
                </p>
              ) : null}
            </article>
          ))}
        </div>
        )}
      </div>

    </div>
  )
}
