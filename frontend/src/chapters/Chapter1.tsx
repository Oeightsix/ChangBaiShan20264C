import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, DYNASTY_CONFIG, MAP_SOURCE_NOTE } from '../config/map'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import type { BuildingPointProperties, GeoJsonFeatureCollection, TimelineData } from '../types/data'
import { loadBuildingsGeoJson, loadTimelineData } from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'

gsap.registerPlugin(ScrollTrigger)

const MING_QING = ['明', '清']
const SHANXI_CENTER: [number, number] = [112.0, 37.5]
const MINI_TIMELINE = ['先秦', '汉唐', '宋元', '明', '清', '保护']
const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter1')

const CH1_STEPS = [
  { id: 'time-baseline', label: '时间基线', sublabel: '幸存样本登场' },
  { id: 'dynasty-reveal', label: '朝代显影', sublabel: '18 朝依次点亮' },
  { id: 'ming-qing-dominance', label: '明清占比', sublabel: '留存集中于晚期' },
  { id: 'missing-history', label: '缺席历史', sublabel: '早期样本急剧稀缺' },
  { id: 'renamed-survivors', label: '现代命名', sublabel: '861 座进入保护语境' },
  { id: 'handoff-shanxi', label: '交棒山西', sublabel: '转入地理解释' },
] as const

const STEP_CONFIG = [
  {
    badge: '阶段 01',
    id: 'time-baseline',
    title: '我们先看到“被留下来的样本”',
    text: '这里展示的不是历史上曾经存在过的一切建筑，而是今天仍可被看见、被统计、被命名的幸存样本。',
    note: '历史并未完整保留，当前视野天然带有筛选偏差。',
  },
  {
    badge: '阶段 02',
    id: 'dynasty-reveal',
    title: '朝代顺序揭示留存断面',
    text: '从先秦到明清，样本并非均匀分布在各时代。朝代推进越往后，留存在视野中的样本越密集。',
    note: '时间轴不是陈列柜，而是筛选后的截面图。',
  },
  {
    badge: '阶段 03',
    id: 'ming-qing-dominance',
    title: '明清占比不是“繁荣证明”，而是“筛选结果”',
    text: '当前样本中，明清遗存占据绝对多数。这更像是时间淘汰后的留存结构，而非对历史建造规模的直接复写。',
    note: '高占比意味着晚期样本更易留在今天的统计口径里。',
  },
  {
    badge: '阶段 04',
    id: 'missing-history',
    title: '缺席的历史：早期样本为何稀缺',
    text: '战乱、灾害、材料老化与修缮中断长期叠加，使更早时代样本大量消失。我们今天能指认的早期建筑，本身就是少数。',
    note: '早期样本稀缺不是偶然噪声，而是长期筛选的结构性后果。',
  },
  {
    badge: '阶段 05',
    id: 'renamed-survivors',
    title: '861 座样本：现代保护语境中的“被命名幸存者”',
    text: '当样本进入国家重点保护名录，它们获得了新的身份：不仅是历史遗存，更是需要持续维护与决策分配的公共对象。',
    note: '“被命名”意味着进入制度化保护链条，也意味着可被比较与排序。',
  },
  {
    badge: '阶段 06',
    id: 'handoff-shanxi',
    title: '问题交给地理：为什么它们集中在这些地方',
    text: '镜头收束到山西后，时间筛选问题转化为地理分布问题。下一章将解释：为何某些区域更容易让样本留下。',
    note: '从“谁留下”进入“为什么在这里留下”。',
  },
] as const

function buildDynastyColorMatch(): mapboxgl.Expression {
  return ['match', ['get', 'dynasty'], ...DYNASTY_CONFIG.flatMap(({ dynasty, color }) => [dynasty, color]), '#C9A84C'] as unknown as mapboxgl.Expression
}

function buildMiniTimelineState(activeStep: number) {
  if (activeStep === 0) return [false, false, false, false, false, false]
  if (activeStep === 1) return [true, true, true, true, true, false]
  if (activeStep === 2) return [false, false, false, true, true, false]
  if (activeStep === 3) return [true, true, true, true, true, false]
  return [true, true, true, true, true, true]
}

export default function Chapter1() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<SVGSVGElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const dynastyTweenRef = useRef<gsap.core.Tween | null>(null)

  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const [activeStep, setActiveStep] = useState(0)
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const prefersReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    registerSteps([...CH1_STEPS], (n) => {
      const els = document.querySelectorAll('.ch1-step')
      els[n]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let isMounted = true

    Promise.all([loadTimelineData(), loadBuildingsGeoJson()])
      .then(([timeline, buildings]) => {
        if (!isMounted) return
        setTimelineData(timeline)
        setGeojson(buildings)
      })
      .catch(console.error)

    return () => {
      isMounted = false
    }
  }, [])

  const totalCount = timelineData?.total ?? geojson?.features.length ?? 0
  const mingQingCount = useMemo(() => {
    if (!timelineData) return 0
    return timelineData.timeline.reduce((count, item) => {
      return item.dynasty === '明' || item.dynasty === '清' ? count + item.count : count
    }, 0)
  }, [timelineData])
  const earlyDynastyCount = Math.max(totalCount - mingQingCount, 0)

  const shanxiCount = useMemo(() => {
    return geojson?.features.filter((feature) => feature.properties.province === '山西省').length ?? 0
  }, [geojson])

  const survivingNames = useMemo(() => {
    return geojson?.features
      .filter((feature, index) => {
        const seed = feature.properties.num ?? index
        return (seed * 7) % 10 < 4
      })
      .map((feature) => feature.properties.name) ?? []
  }, [geojson])

  const hudStats = useMemo(() => {
    if (activeStep === 0) {
      return [
        { label: '视角', value: '全国全景', detail: '先建立空间舞台' },
        { label: '点位', value: '0 / 861', detail: '地图暂不显示样本' },
        { label: '目标', value: '时间先行', detail: '让滚动主导点亮顺序' },
      ]
    }

    if (activeStep === 1) {
      return [
        { label: '显影朝代', value: `${DYNASTY_CONFIG.length}`, detail: '18 个朝代依次点亮' },
        { label: '样本', value: `${totalCount}`, detail: '全部遗存进入时间轴' },
        { label: '主轴', value: '朝代顺序', detail: '颜色跟随王朝变化' },
      ]
    }

    if (activeStep === 2) {
      return [
        { label: '明清主体', value: `${mingQingCount}`, detail: '两朝占据现存主体' },
        { label: '占比', value: `${totalCount === 0 ? 0 : ((mingQingCount / totalCount) * 100).toFixed(1)}%`, detail: '时间筛选后的留存结构' },
        { label: '对比', value: `${earlyDynastyCount}`, detail: '更早样本被压缩到少数' },
      ]
    }

    if (activeStep === 3) {
      return [
        { label: '早期样本', value: `${earlyDynastyCount}`, detail: '早期时代在现存样本中占比偏低' },
        {
          label: '早期占比',
          value: `${totalCount === 0 ? 0 : ((earlyDynastyCount / totalCount) * 100).toFixed(1)}%`,
          detail: '缺席历史可被直接量化',
        },
        { label: '筛选演示', value: `${survivingNames.length}`, detail: '画面熄灭只用于强调长期淘汰过程' },
      ]
    }

    if (activeStep === 4) {
      return [
        { label: '重回前景', value: `${totalCount}`, detail: '全部样本回到当前画面' },
        { label: '数据基线', value: '861 座', detail: '后续章节共享同一数据底座' },
        { label: '视觉编码', value: '统一金色', detail: '从时间图层切回样本图层' },
      ]
    }

    return [
      { label: '收束省份', value: '山西省', detail: '从全国时间转向局部地理' },
      { label: '样本密度', value: `${shanxiCount}`, detail: '高密遗存区域进入近景' },
      { label: '下一步', value: '空间分析', detail: '把时间问题交给地理解释' },
    ]
  }, [activeStep, earlyDynastyCount, mingQingCount, shanxiCount, survivingNames.length, totalCount])

  const drawDonutChart = useCallback(() => {
    if (!chartRef.current) return

    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    if (!timelineData || activeStep !== 2) return

    const width = 240
    const height = 240
    const radius = Math.min(width, height) / 2
    const data = [
      { label: '明清', value: mingQingCount, color: '#C9A84C' },
      { label: '更早朝代', value: Math.max(totalCount - mingQingCount, 0), color: 'rgba(122, 92, 62, 0.28)' },
    ]

    svg.attr('viewBox', `0 0 ${width} ${height}`)

    const root = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`)
    const pie = d3.pie<(typeof data)[number]>().value((item) => item.value).sort(null)
    const arc = d3.arc<d3.PieArcDatum<(typeof data)[number]>>().innerRadius(radius * 0.62).outerRadius(radius * 0.9)

    root
      .selectAll('path')
      .data(pie(data))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (item) => item.data.color)
      .attr('stroke', 'rgba(245, 239, 224, 0.95)')
      .attr('stroke-width', 2)

    root
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.1em')
      .style('font-family', 'var(--font-serif)')
      .style('font-size', '1.9rem')
      .style('fill', 'var(--title-gold)')
      .text(`${((mingQingCount / totalCount) * 100).toFixed(1)}%`)

    root
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.55em')
      .style('font-family', 'var(--font-sans)')
      .style('font-size', '0.76rem')
      .style('fill', 'var(--text-secondary)')
      .text('现存遗存来自明清')
  }, [activeStep, mingQingCount, timelineData, totalCount])

  useEffect(() => {
    drawDonutChart()
  }, [drawDonutChart])

  useEffect(() => {
    if (!mapContainerRef.current || !geojson || mapRef.current) return

    const map = createStageMap({
      container: mapContainerRef.current,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: false,
    })

    map.on('load', () => {
      mapRef.current = map
      ensurePaperOverlay(map)

      map.addSource('buildings', { type: 'geojson', data: geojson })
      map.addLayer({
        id: 'buildings-points',
        type: 'circle',
        source: 'buildings',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 2.4, 8, 8.8],
          'circle-color': buildDynastyColorMatch(),
          'circle-opacity': 0,
          'circle-stroke-width': 0,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.9)',
          'circle-blur': 0.08,
        },
        filter: ['==', ['get', 'name'], '__none__'],
      })

      fetch('/data/shanxi.geojson')
        .then(r => r.json())
        .then(shanxiData => {
          if (map.getSource('shanxi')) return
          map.addSource('shanxi', { type: 'geojson', data: shanxiData })
          map.addLayer({
            id: 'shanxi-fill',
            type: 'fill',
            source: 'shanxi',
            paint: {
              'fill-color': '#C9A84C',
              'fill-opacity': 0,
              'fill-opacity-transition': { duration: 900, delay: 400 },
            },
          }, 'buildings-points')
          map.addLayer({
            id: 'shanxi-line',
            type: 'line',
            source: 'shanxi',
            paint: {
              'line-color': '#B8472A',
              'line-width': 2.2,
              'line-opacity': 0,
              'line-opacity-transition': { duration: 900, delay: 400 },
            },
          }, 'buildings-points')
        })
        .catch(console.error)
    })

    return () => {
      dynastyTweenRef.current?.kill()
      map.remove()
      mapRef.current = null
    }
  }, [geojson])

  // 山西轮廓显隐：仅在第6步（收束山西）亮起
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const show = activeStep === 5
    if (map.getLayer('shanxi-fill')) map.setPaintProperty('shanxi-fill', 'fill-opacity', show ? 0.10 : 0)
    if (map.getLayer('shanxi-line')) map.setPaintProperty('shanxi-line', 'line-opacity', show ? 0.88 : 0)
  }, [activeStep])

  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded() || !geojson) return

    const map = mapRef.current
    dynastyTweenRef.current?.kill()

    const allPointFilter: mapboxgl.Expression = ['!=', ['get', 'name'], '']
    const motionDuration = prefersReducedMotion ? 0 : 1200

    const resetToDynastyColor = () => {
      map.setPaintProperty('buildings-points', 'circle-color', buildDynastyColorMatch())
      map.setPaintProperty('buildings-points', 'circle-stroke-width', 0)
      map.setPaintProperty('buildings-points', 'circle-opacity', 0.78)
    }

    if (activeStep === 0) {
      map.setFilter('buildings-points', ['==', ['get', 'name'], '__none__'])
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: motionDuration })
      return
    }

    if (activeStep === 1) {
      map.setFilter('buildings-points', ['==', ['get', 'name'], '__none__'])
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: motionDuration })

      if (prefersReducedMotion) {
        map.setFilter('buildings-points', ['in', ['get', 'dynasty'], ['literal', DYNASTY_CONFIG.map(({ dynasty }) => dynasty)]])
        resetToDynastyColor()
        return
      }

      const proxy = { index: 0 }
      dynastyTweenRef.current = gsap.to(proxy, {
        index: DYNASTY_CONFIG.length - 1,
        duration: 2.2,
        ease: 'none',
        onUpdate: () => {
          const visibleDynasties = DYNASTY_CONFIG
            .slice(0, Math.floor(proxy.index) + 1)
            .map(({ dynasty }) => dynasty)

          if (!map.getLayer('buildings-points')) return
          map.setFilter('buildings-points', ['in', ['get', 'dynasty'], ['literal', visibleDynasties]])
          resetToDynastyColor()
        },
      })
      return
    }

    if (activeStep === 2) {
      map.setFilter('buildings-points', allPointFilter)
      map.setPaintProperty('buildings-points', 'circle-color', [
        'case',
        ['in', ['get', 'dynasty'], ['literal', MING_QING]],
        '#C9A84C',
        'rgba(122, 92, 62, 0.22)',
      ] as unknown as mapboxgl.Expression)
      map.setPaintProperty('buildings-points', 'circle-opacity', [
        'case',
        ['in', ['get', 'dynasty'], ['literal', MING_QING]],
        0.92,
        0.12,
      ] as unknown as mapboxgl.Expression)
      map.setPaintProperty('buildings-points', 'circle-stroke-width', [
        'case',
        ['in', ['get', 'dynasty'], ['literal', MING_QING]],
        0.45,
        0,
      ] as unknown as mapboxgl.Expression)
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: motionDuration })
      return
    }

    if (activeStep === 3) {
      map.setFilter('buildings-points', allPointFilter)
      map.setPaintProperty('buildings-points', 'circle-color', '#B8472A')
      map.setPaintProperty('buildings-points', 'circle-stroke-width', 0)
      map.setPaintProperty('buildings-points', 'circle-opacity', [
        'case',
        ['in', ['get', 'name'], ['literal', survivingNames]],
        ['interpolate', ['linear'], ['zoom'], 3, 0.34, 8, 0.82],
        0,
      ] as unknown as mapboxgl.Expression)
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: prefersReducedMotion ? 0 : 900 })
      return
    }

    if (activeStep === 4) {
      map.setFilter('buildings-points', allPointFilter)
      map.setPaintProperty('buildings-points', 'circle-color', '#C9A84C')
      map.setPaintProperty('buildings-points', 'circle-opacity', 0.88)
      map.setPaintProperty('buildings-points', 'circle-stroke-width', 0.45)
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: motionDuration })
      return
    }

    map.setFilter('buildings-points', allPointFilter)
    map.setPaintProperty('buildings-points', 'circle-color', '#C9A84C')
    map.setPaintProperty('buildings-points', 'circle-opacity', 0.88)
    map.setPaintProperty('buildings-points', 'circle-stroke-width', 0.45)
    map.flyTo({ center: SHANXI_CENTER, zoom: 6, duration: prefersReducedMotion ? 0 : 2200, essential: true })
  }, [activeStep, geojson, prefersReducedMotion, survivingNames])

  useEffect(() => {
    if (!containerRef.current) return

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion) {
        gsap.from('.chapter-stage-topbar', {
          opacity: 0,
          y: 24,
          duration: 1,
          ease: 'power3.out',
        })
      }

      const steps = gsap.utils.toArray<HTMLElement>('.ch1-step')
      steps.forEach((step, index) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => { setActiveStep(index); setCtxStep(index) },
          onEnterBack: () => { setActiveStep(index); setCtxStep(index) },
        })
      })
    }, containerRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const timelineStates = buildMiniTimelineState(activeStep)
  const currentStep = STEP_CONFIG[activeStep] ?? STEP_CONFIG[0]

  return (
    <section ref={containerRef} className="chapter-stage">
      <div className="chapter-stage-scrolly">
        <div className="chapter-stage-map-shell">
          <div ref={mapContainerRef} className="chapter-stage-map" />
          <div className="chapter-stage-scrim" />

          <div className="chapter-stage-topbar glass-card" style={{ '--eyebrow-accent': 'var(--accent-red)' } as React.CSSProperties}>
            <span className="chapter-stage-eyebrow">Chapter I · 时间筛选</span>
            <h2>时间筛选</h2>
            <p>这一章回答的不是“哪里有古建筑”，而是“为什么今天只看见这些古建筑”。</p>
          </div>

          <div className="chapter-stage-hud glass-card">
            <div className="chapter-stage-hud-grid">
              {hudStats.map((item) => (
                <div key={item.label} className="chapter-stage-hud-stat">
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>

            <div className="chapter-stage-mini-timeline">
              {MINI_TIMELINE.map((label, index) => (
                <div
                  key={label}
                  className={`chapter-stage-mini-tick ${timelineStates[index] ? 'is-active' : ''}`}
                  style={{
                    '--tick-accent':
                      activeStep === 3 ? 'var(--accent-red)' : label === '明' || label === '清' ? 'var(--accent-gold)' : 'var(--accent-blue)',
                  } as React.CSSProperties}
                >
                  <div className="chapter-stage-mini-tick-bar" />
                  <span className="chapter-stage-mini-tick-label">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="map-credit" style={{ left: 'auto', right: '1rem' }}>
            {MAP_SOURCE_NOTE}
          </div>
        </div>

        <div className="chapter-stage-track">
          {STEP_CONFIG.map((step, index) => (
            <article
              key={step.badge}
              data-step-id={step.id}
              className={`chapter-stage-step ch1-step ${index === activeStep ? 'is-active' : ''}`}
            >
              <div className="chapter-stage-step-card glass-card">
                <div className="chapter-stage-step-header">
                  <span className="chapter-stage-step-badge" style={{ '--badge-accent': 'var(--accent-red)' } as React.CSSProperties}>
                    {step.badge}
                  </span>
                  <span className="stamp-icon">{index + 1 < 10 ? `0${index + 1}` : index + 1}</span>
                </div>

                <h3 className="chapter-stage-step-title">{step.title}</h3>
                <p>{step.text}</p>
                <span className="chapter-stage-step-note">{step.note}</span>

                {index === 0 && chapterMeta && (
                  <ChapterGuidePanel
                    question={chapterMeta.question}
                    conclusion={chapterMeta.conclusion}
                    handoff={chapterMeta.handoff}
                    evidenceLines={chapterMeta.evidenceLines}
                    readMinutes={chapterMeta.readMinutes}
                    accent={chapterMeta.accent}
                  />
                )}

                {index === 2 && (
                  <div className="chapter-donut-shell">
                    <svg ref={chartRef} style={{ width: '100%', height: '240px' }} />
                  </div>
                )}
              </div>
            </article>
          ))}

          <div className="chapter-stage-step is-active" style={{ minHeight: '28vh' }}>
            <div className="chapter-stage-step-card glass-card">
              <div className="chapter-stage-step-header">
                <span className="chapter-stage-step-badge" style={{ '--badge-accent': 'var(--accent-gold)' } as React.CSSProperties}>
                  当前镜头
                </span>
                <span className="stamp-icon">章末</span>
              </div>
              <h3 className="chapter-stage-step-title">{currentStep.title}</h3>
              <p>{currentStep.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
