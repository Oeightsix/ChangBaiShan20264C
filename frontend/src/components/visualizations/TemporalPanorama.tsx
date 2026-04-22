import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../types/data'

interface TemporalPanoramaProps {
  data: GeoJsonFeatureCollection<BuildingPointProperties>
  width?: number
  height?: number
}

interface LaneMeta {
  key: '民居' | '官府' | '皇宫' | '桥梁'
  label: string
  color: string
  band: string
  cloud: string
}

interface DynastySegment {
  label: string
  startYear: number
  endYear: number
  count: number
  x: number
  width: number
}

interface PlotPoint {
  id: string
  name: string
  dynasty: string
  province: string
  lane: LaneMeta['key']
  year: number
  x: number
  y: number
  radius: number
  glowRadius: number
  opacity: number
  color: string
}

interface EchoPoint {
  id: string
  x: number
  y: number
  radius: number
  opacity: number
  color: string
}

interface TooltipState {
  visible: boolean
  x: number
  y: number
  point: PlotPoint | null
}

const LANES: LaneMeta[] = [
  { key: '民居', label: '民居', color: 'var(--viz-5)', band: 'rgba(139, 115, 85, 0.1)', cloud: 'rgba(139, 115, 85, 0.18)' },
  { key: '官府', label: '官府', color: 'var(--viz-4)', band: 'rgba(107, 142, 107, 0.1)', cloud: 'rgba(107, 142, 107, 0.16)' },
  { key: '皇宫', label: '皇宫', color: 'var(--viz-1)', band: 'rgba(193, 75, 58, 0.1)', cloud: 'rgba(193, 75, 58, 0.15)' },
  { key: '桥梁', label: '桥梁', color: 'var(--viz-3)', band: 'rgba(46, 82, 102, 0.11)', cloud: 'rgba(46, 82, 102, 0.18)' },
] as const

const DYNASTY_YEAR_HINTS: Record<string, number> = {
  春秋: -770,
  战国: -475,
  秦: -221,
  西汉: -202,
  东汉: 25,
  汉: -202,
  魏: 220,
  晋: 265,
  南朝: 420,
  北齐: 550,
  南北朝: 420,
  隋: 581,
  唐: 618,
  五代: 907,
  北宋: 960,
  辽: 916,
  宋: 960,
  南宋: 1127,
  金: 1115,
  元: 1271,
  明: 1368,
  清: 1644,
}

const SEGMENT_GAP = 18
const BAND_HEIGHT = 84
const PLOT_TOP = 116
const PLOT_BOTTOM = 36

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function normalizeYear(item: BuildingPointProperties) {
  if (typeof item.year_start === 'number' && Number.isFinite(item.year_start)) {
    return item.year_start
  }

  if (typeof item.year_end === 'number' && Number.isFinite(item.year_end)) {
    return item.year_end
  }

  for (const [dynasty, year] of Object.entries(DYNASTY_YEAR_HINTS)) {
    if ((item.dynasty ?? '').includes(dynasty)) {
      return year
    }
  }

  return 1911
}

function hashUnit(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 10000) / 10000
}

function formatYear(year: number) {
  if (year < 0) return `前${Math.abs(year)}`
  return `${year}`
}

function formatYearSpan(startYear: number, endYear: number) {
  if (startYear === endYear) return formatYear(startYear)
  return `${formatYear(startYear)} - ${formatYear(endYear)}`
}

function smoothValues(values: number[], radius = 3) {
  return values.map((_, index) => {
    let total = 0
    let weightTotal = 0

    for (let offset = -radius; offset <= radius; offset += 1) {
      const value = values[index + offset]
      if (typeof value !== 'number') continue
      const weight = radius + 1 - Math.abs(offset)
      total += value * weight
      weightTotal += weight
    }

    return weightTotal > 0 ? total / weightTotal : 0
  })
}

function buildDensityPath(points: PlotPoint[], centerY: number, chartWidth: number, amplitude: number) {
  const step = 24
  const bucketCount = Math.ceil(chartWidth / step) + 1
  const buckets = new Array<number>(bucketCount).fill(0)

  points.forEach((point) => {
    const index = clamp(Math.round(point.x / step), 0, bucketCount - 1)
    buckets[index] += 1
    if (index > 0) buckets[index - 1] += 0.42
    if (index < bucketCount - 1) buckets[index + 1] += 0.42
  })

  const smoothed = smoothValues(buckets, 4)
  const maxValue = Math.max(...smoothed, 0)
  if (maxValue <= 0) return ''

  const upper: Array<[number, number]> = []
  const lower: Array<[number, number]> = []

  smoothed.forEach((value, index) => {
    const x = Math.min(chartWidth, index * step)
    const height = value <= 0 ? 0 : amplitude * Math.sqrt(value / maxValue)
    upper.push([x, centerY - height])
    lower.push([x, centerY + height])
  })

  const top = upper.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const bottom = lower.reverse().map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')

  return `M 0 ${centerY.toFixed(1)} ${top} L ${chartWidth.toFixed(1)} ${centerY.toFixed(1)} ${bottom} Z`
}

function findNearestSegmentIndex(segments: DynastySegment[], viewportCenter: number) {
  let nearestIndex = 0
  let nearestDistance = Number.POSITIVE_INFINITY

  segments.forEach((segment, index) => {
    const center = segment.x + segment.width / 2
    const distance = Math.abs(center - viewportCenter)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
  })

  return nearestIndex
}

export default function TemporalPanorama({
  data,
  width = 5400,
  height = 612,
}: TemporalPanoramaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const snapTimerRef = useRef<number | null>(null)
  const dragStateRef = useRef({
    active: false,
    moved: false,
    mode: 'none' as 'none' | 'mouse' | 'touch',
    touchId: -1,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
  })
  const [isDragging, setIsDragging] = useState(false)
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0)
  const [canScroll, setCanScroll] = useState({ left: false, right: true })
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    point: null,
  })

  const plotHeight = height - PLOT_TOP - PLOT_BOTTOM
  const laneHeight = plotHeight / LANES.length

  const panorama = useMemo(() => {
    const items = data.features
      .map((feature, index) => {
        const item = feature.properties
        const lane = LANES.find((entry) => entry.key === item.bld_type)?.key
        if (!lane) return null

        return {
          id: `${item.name}-${index}`,
          name: item.name,
          province: item.province || '未知地区',
          dynasty: item.dynasty?.trim() || '未标注',
          year: normalizeYear(item),
          lane,
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))

    const laneCounts = LANES.reduce<Record<LaneMeta['key'], number>>((acc, lane) => {
      acc[lane.key] = 0
      return acc
    }, {} as Record<LaneMeta['key'], number>)

    const grouped = new Map<string, typeof items>()
    items.forEach((item) => {
      laneCounts[item.lane] += 1
      const group = grouped.get(item.dynasty) ?? []
      group.push(item)
      grouped.set(item.dynasty, group)
    })

    const provisional = Array.from(grouped.entries())
      .map(([label, group]) => {
        const years = group.map((item) => item.year)
        const startYear = Math.min(...years)
        const endYear = Math.max(...years)
        const span = Math.max(18, endYear - startYear)
        const widthBase = 208 + Math.sqrt(group.length) * 24 + Math.min(128, span * 0.16)
        return {
          label,
          startYear,
          endYear,
          count: group.length,
          width: clamp(widthBase, 236, 520),
        }
      })
      .sort((a, b) => a.startYear - b.startYear)

    const provisionalWidth =
      provisional.reduce((total, segment) => total + segment.width, 0) + Math.max(0, provisional.length - 1) * SEGMENT_GAP
    const scale = provisionalWidth > 0 ? Math.max(1, width / provisionalWidth) : 1

    let cursor = 0
    const segments: DynastySegment[] = provisional.map((segment) => {
      const scaledWidth = segment.width * scale
      const current = {
        ...segment,
        x: cursor,
        width: scaledWidth,
      }
      cursor += scaledWidth + SEGMENT_GAP * scale
      return current
    })

    const chartWidth = Math.max(width, cursor - SEGMENT_GAP * scale)
    const segmentMap = new Map(segments.map((segment) => [segment.label, segment]))

    const points: PlotPoint[] = items.map((item) => {
      const segment = segmentMap.get(item.dynasty)
      const laneIndex = LANES.findIndex((lane) => lane.key === item.lane)
      const laneTop = laneIndex * laneHeight
      const laneCenter = laneTop + laneHeight / 2
      const yearRange = Math.max(1, (segment?.endYear ?? item.year) - (segment?.startYear ?? item.year))
      const yearRatio = segment ? clamp((item.year - segment.startYear) / yearRange, 0.04, 0.96) : 0.5
      const xJitter = (hashUnit(`x-${item.id}`) - 0.5) * (segment ? segment.width * 0.08 : 16)
      const yJitter = (hashUnit(`y-${item.id}`) - 0.5) * laneHeight * 0.58
      const radius = 1.65 + hashUnit(`r-${item.id}`) * 0.42
      const x =
        (segment?.x ?? 0) +
        (segment ? segment.width * 0.12 : 40) +
        yearRatio * (segment ? segment.width * 0.76 : 120) +
        xJitter

      return {
        id: item.id,
        name: item.name,
        dynasty: item.dynasty,
        province: item.province,
        lane: item.lane,
        year: item.year,
        x: clamp(x, 8, chartWidth - 8),
        y: laneCenter + yJitter,
        radius,
        glowRadius: radius + 2.8,
        opacity: 0.76 + hashUnit(`o-${item.id}`) * 0.2,
        color: LANES.find((lane) => lane.key === item.lane)?.color ?? 'var(--viz-6)',
      }
    })

    const densityPaths = LANES.map((lane, laneIndex) => {
      const lanePoints = points.filter((point) => point.lane === lane.key)
      const laneCenter = laneIndex * laneHeight + laneHeight / 2
      return {
        lane: lane.key,
        path: buildDensityPath(lanePoints, laneCenter, chartWidth, laneHeight * 0.34),
      }
    })

    const echoes: EchoPoint[] = points.flatMap((point) => {
      const offsets = [
        {
          x: (hashUnit(`echo-a-${point.id}`) - 0.5) * 16,
          y: (hashUnit(`echo-ay-${point.id}`) - 0.5) * 14,
          scale: 1.8,
          opacity: 0.12,
        },
        {
          x: (hashUnit(`echo-b-${point.id}`) - 0.5) * 26,
          y: (hashUnit(`echo-by-${point.id}`) - 0.5) * 18,
          scale: 1.35,
          opacity: 0.09,
        },
        {
          x: (hashUnit(`echo-c-${point.id}`) - 0.5) * 34,
          y: (hashUnit(`echo-cy-${point.id}`) - 0.5) * 24,
          scale: 0.9,
          opacity: 0.07,
        },
      ]

      return offsets.map((offset, index) => ({
        id: `${point.id}-echo-${index}`,
        x: clamp(point.x + offset.x, 6, chartWidth - 6),
        y: clamp(point.y + offset.y, 8, plotHeight - 8),
        radius: point.radius * offset.scale,
        opacity: offset.opacity,
        color: point.color,
      }))
    })

    return {
      chartWidth,
      items,
      segments,
      points,
      echoes,
      laneCounts,
      densityPaths,
    }
  }, [data.features, laneHeight, plotHeight, width])

  const clearSnapTimer = () => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current)
      snapTimerRef.current = null
    }
  }

  const scrollToSegment = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const node = scrollRef.current
    const segment = panorama.segments[index]
    if (!node || !segment) return

    const target = clamp(
      segment.x + segment.width / 2 - node.clientWidth / 2,
      0,
      Math.max(0, panorama.chartWidth - node.clientWidth),
    )

    node.scrollTo({
      left: target,
      behavior,
    })
    setActiveSegmentIndex(index)
  }

  const scheduleSnap = (delay = 140) => {
    clearSnapTimer()
    snapTimerRef.current = window.setTimeout(() => {
      const node = scrollRef.current
      if (!node || panorama.segments.length === 0) return
      const viewportCenter = node.scrollLeft + node.clientWidth / 2
      const nextIndex = findNearestSegmentIndex(panorama.segments, viewportCenter)
      scrollToSegment(nextIndex, 'smooth')
    }, delay)
  }

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return

    const syncScrollState = () => {
      const viewportCenter = node.scrollLeft + node.clientWidth / 2
      const nextIndex = findNearestSegmentIndex(panorama.segments, viewportCenter)
      setActiveSegmentIndex(nextIndex)
      setCanScroll({
        left: node.scrollLeft > 12,
        right: node.scrollLeft < node.scrollWidth - node.clientWidth - 12,
      })
    }

    const handleWheel = (event: WheelEvent) => {
      const dominantDelta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX

      if (Math.abs(dominantDelta) < 1) return
      event.preventDefault()
      clearSnapTimer()
      node.scrollLeft += dominantDelta * 1.12
      syncScrollState()
      scheduleSnap()
    }

    syncScrollState()
    node.addEventListener('scroll', syncScrollState, { passive: true })
    node.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      clearSnapTimer()
      node.removeEventListener('scroll', syncScrollState)
      node.removeEventListener('wheel', handleWheel)
    }
  }, [panorama.chartWidth, panorama.segments])

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return

    const stopDrag = (shouldSnap = true) => {
      dragStateRef.current = {
        active: false,
        moved: false,
        mode: 'none',
        touchId: -1,
        startX: 0,
        startY: 0,
        startScrollLeft: scrollRef.current?.scrollLeft ?? 0,
      }
      setIsDragging(false)
      if (shouldSnap) {
        scheduleSnap(120)
      }
    }

    const beginDrag = (clientX: number, clientY: number, mode: 'mouse' | 'touch', touchId = -1) => {
      clearSnapTimer()
      dragStateRef.current = {
        active: true,
        moved: false,
        mode,
        touchId,
        startX: clientX,
        startY: clientY,
        startScrollLeft: node.scrollLeft,
      }
      setTooltip((current) => ({ ...current, visible: false }))
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return
      beginDrag(event.clientX, event.clientY, 'mouse')
      event.preventDefault()
    }

    const handleMouseMove = (event: MouseEvent) => {
      const dragState = dragStateRef.current
      if (!dragState.active || dragState.mode !== 'mouse') return

      const deltaX = event.clientX - dragState.startX
      const deltaY = event.clientY - dragState.startY

      if (!dragState.moved) {
        if (Math.abs(deltaX) < 5) return
        if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
          stopDrag(false)
          return
        }
        dragState.moved = true
        setIsDragging(true)
      }

      event.preventDefault()
      node.scrollLeft = dragState.startScrollLeft - deltaX
    }

    const handleMouseUp = () => {
      if (dragStateRef.current.mode !== 'mouse') return
      stopDrag()
    }

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0]
      if (!touch) return
      beginDrag(touch.clientX, touch.clientY, 'touch', touch.identifier)
    }

    const handleTouchMove = (event: TouchEvent) => {
      const dragState = dragStateRef.current
      if (!dragState.active || dragState.mode !== 'touch') return

      const touch = Array.from(event.touches).find((item) => item.identifier === dragState.touchId)
      if (!touch) return

      const deltaX = touch.clientX - dragState.startX
      const deltaY = touch.clientY - dragState.startY

      if (!dragState.moved) {
        if (Math.abs(deltaX) < 5) return
        if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
          stopDrag(false)
          return
        }
        dragState.moved = true
        setIsDragging(true)
      }

      event.preventDefault()
      node.scrollLeft = dragState.startScrollLeft - deltaX
    }

    const handleTouchEnd = (event: TouchEvent) => {
      const dragState = dragStateRef.current
      if (dragState.mode !== 'touch') return

      const matched = Array.from(event.changedTouches).some((item) => item.identifier === dragState.touchId)
      if (!matched) return
      stopDrag()
    }

    node.addEventListener('mousedown', handleMouseDown)
    node.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('mousemove', handleMouseMove, { passive: false })
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleTouchEnd)
    window.addEventListener('touchcancel', handleTouchEnd)

    return () => {
      clearSnapTimer()
      node.removeEventListener('mousedown', handleMouseDown)
      node.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [panorama.chartWidth, panorama.segments])

  const activeSegment = panorama.segments[activeSegmentIndex]

  const updateTooltip = (clientX: number, clientY: number, point: PlotPoint) => {
    const node = scrollRef.current
    if (!node) return

    const rect = node.getBoundingClientRect()
    setTooltip({
      visible: true,
      x: clientX - rect.left + node.scrollLeft + 18,
      y: clientY - rect.top - 12,
      point,
    })
  }

  return (
    <div className="temporal-panorama">
      <div className="temporal-panorama-shell">
        <div className="temporal-panorama-meta">
          <div className="temporal-panorama-meta__copy">
            <span className="temporal-panorama-meta__kicker">
              Chronicle Panorama · {panorama.items.length} Samples
            </span>
            <strong className="temporal-panorama-meta__title">
              {activeSegment ? `${activeSegment.label} · ${activeSegment.count} 例` : '时空总览长卷'}
            </strong>
          </div>

          <div className="temporal-panorama-meta__tools" aria-label="交互方式">
            <span>拖拽</span>
            <span>滚轮横移</span>
            <span>朝代吸附</span>
          </div>
        </div>

        <div className="temporal-panorama-stage">
          <aside
            className="temporal-panorama-legend"
            style={
              {
                '--legend-pad-top': `${PLOT_TOP}px`,
                '--legend-lane-height': `${laneHeight}px`,
              } as React.CSSProperties
            }
          >
            {LANES.map((lane) => (
              <div key={lane.key} className="temporal-panorama-legend__row">
                <strong style={{ color: lane.color }}>{lane.label}</strong>
                <span>{panorama.laneCounts[lane.key]} 例</span>
              </div>
            ))}
          </aside>

          <div className="temporal-panorama-viewport">
            <div
              ref={scrollRef}
              className={`temporal-panorama-scroll${isDragging ? ' is-dragging' : ''}`}
              tabIndex={0}
              role="region"
              aria-label="四类古建筑时空总览长卷，可横向滚动"
              onKeyDown={(event) => {
                const node = scrollRef.current
                if (!node) return

                if (event.key === 'ArrowRight') {
                  event.preventDefault()
                  node.scrollLeft += 220
                  scheduleSnap(100)
                }

                if (event.key === 'ArrowLeft') {
                  event.preventDefault()
                  node.scrollLeft -= 220
                  scheduleSnap(100)
                }

                if (event.key === 'Home') {
                  event.preventDefault()
                  scrollToSegment(0, 'smooth')
                }

                if (event.key === 'End') {
                  event.preventDefault()
                  scrollToSegment(panorama.segments.length - 1, 'smooth')
                }
              }}
            >
              <svg
                width={panorama.chartWidth}
                height={height}
                className="temporal-panorama-svg"
                role="img"
                aria-label="四类古建筑在朝代分段长卷中的全量样本点云"
              >
                <defs>
                  <filter id="temporal-cloud-blur" x="-12%" y="-28%" width="124%" height="156%">
                    <feGaussianBlur stdDeviation="16" />
                  </filter>
                </defs>

                <rect x={0} y={0} width={panorama.chartWidth} height={height} fill="rgba(255,255,255,0.72)" />

                {activeSegment ? (
                  <rect
                    x={activeSegment.x - 10}
                    y={0}
                    width={activeSegment.width + 20}
                    height={height}
                    fill="rgba(255,255,255,0.54)"
                  />
                ) : null}

                {panorama.segments.map((segment, index) => (
                  <g key={`${segment.label}-${segment.startYear}`} onClick={() => scrollToSegment(index, 'smooth')}>
                    <rect
                      x={segment.x}
                      y={0}
                      width={segment.width}
                      height={BAND_HEIGHT}
                      className={`temporal-panorama-segment ${activeSegmentIndex === index ? 'is-active' : ''}`}
                    />
                    <text
                      x={segment.x + 18}
                      y={28}
                      className="temporal-panorama-segment__label"
                    >
                      {segment.label}
                    </text>
                    <text
                      x={segment.x + 18}
                      y={48}
                      className="temporal-panorama-segment__meta"
                    >
                      {formatYearSpan(segment.startYear, segment.endYear)}
                    </text>
                    <text
                      x={segment.x + segment.width - 18}
                      y={48}
                      textAnchor="end"
                      className="temporal-panorama-segment__meta"
                    >
                      {segment.count} 例
                    </text>
                    <line
                      x1={segment.x}
                      x2={segment.x}
                      y1={PLOT_TOP - 14}
                      y2={height - PLOT_BOTTOM + 8}
                      className="temporal-panorama-segment__rule"
                    />
                  </g>
                ))}

                {panorama.segments.length > 0 ? (
                  <line
                    x1={panorama.segments[panorama.segments.length - 1].x + panorama.segments[panorama.segments.length - 1].width}
                    x2={panorama.segments[panorama.segments.length - 1].x + panorama.segments[panorama.segments.length - 1].width}
                    y1={PLOT_TOP - 14}
                    y2={height - PLOT_BOTTOM + 8}
                    className="temporal-panorama-segment__rule"
                  />
                ) : null}

                <g transform={`translate(0, ${PLOT_TOP})`}>
                  {LANES.map((lane, laneIndex) => {
                    const y = laneIndex * laneHeight
                    return (
                      <g key={lane.key}>
                        <rect
                          x={0}
                          y={y + 6}
                          width={panorama.chartWidth}
                          height={laneHeight - 12}
                          fill={lane.band}
                        />
                        <line
                          x1={0}
                          x2={panorama.chartWidth}
                          y1={y + laneHeight}
                          y2={y + laneHeight}
                          stroke="rgba(26, 22, 18, 0.06)"
                        />
                      </g>
                    )
                  })}

                  {panorama.densityPaths.map((item) => {
                    const lane = LANES.find((entry) => entry.key === item.lane)
                    if (!lane || !item.path) return null

                    return (
                      <g key={`${item.lane}-density`}>
                        <path d={item.path} fill={lane.cloud} filter="url(#temporal-cloud-blur)" opacity="0.64" />
                        <path d={item.path} fill={lane.cloud} opacity="0.46" />
                      </g>
                    )
                  })}

                  {panorama.echoes.map((point) => (
                    <circle
                      key={point.id}
                      cx={point.x}
                      cy={point.y}
                      r={point.radius}
                      fill={point.color}
                      opacity={point.opacity}
                    />
                  ))}

                  {panorama.points.map((point) => (
                    <g key={point.id}>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={point.glowRadius}
                        fill={point.color}
                        opacity="0.08"
                      />
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={point.radius}
                        fill={point.color}
                        opacity={point.opacity}
                        stroke="rgba(247, 241, 225, 0.64)"
                        strokeWidth="0.4"
                        onMouseEnter={(event) => {
                          if (dragStateRef.current.active) return
                          updateTooltip(event.clientX, event.clientY, point)
                        }}
                        onMouseMove={(event) => {
                          if (dragStateRef.current.active) return
                          updateTooltip(event.clientX, event.clientY, point)
                        }}
                        onMouseLeave={() => {
                          setTooltip((current) => ({ ...current, visible: false }))
                        }}
                      />
                    </g>
                  ))}
                </g>
              </svg>

              {tooltip.visible && tooltip.point ? (
                <div
                  className="temporal-panorama-tooltip"
                  style={{
                    left: tooltip.x,
                    top: tooltip.y,
                    borderTopColor: tooltip.point.color,
                  }}
                >
                  <p className="temporal-panorama-tooltip__overline">
                    Museum Label · {tooltip.point.lane}
                  </p>
                  <h4 className="temporal-panorama-tooltip__title">{tooltip.point.name}</h4>
                  <p className="temporal-panorama-tooltip__meta">
                    {tooltip.point.dynasty} · {formatYear(tooltip.point.year)}
                  </p>
                  <p className="temporal-panorama-tooltip__meta">{tooltip.point.province}</p>
                </div>
              ) : null}
            </div>

            <div className={`temporal-panorama-edge temporal-panorama-edge--left${canScroll.left ? ' is-visible' : ''}`} />
            <div className={`temporal-panorama-edge temporal-panorama-edge--right${canScroll.right ? ' is-visible' : ''}`} />
          </div>
        </div>

        <div className="temporal-panorama-ruler" aria-label="朝代目录">
          {panorama.segments.map((segment, index) => (
            <button
              key={`${segment.label}-ruler`}
              type="button"
              className={`temporal-panorama-ruler__item${activeSegmentIndex === index ? ' is-active' : ''}`}
              style={{ flex: `${segment.width} 0 0` }}
              onClick={() => scrollToSegment(index, 'smooth')}
            >
              <span>{segment.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
