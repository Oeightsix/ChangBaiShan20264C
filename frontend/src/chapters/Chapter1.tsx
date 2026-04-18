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
import { ChartCard, HeatmapChart, HorizontalBarRankChart, LollipopChart, MultiLineChart, ScatterPlotChart, StackedBarChart } from '../components/visualizations/DenseCharts'

gsap.registerPlugin(ScrollTrigger)

const MING_QING = ['明', '清']
const SHANXI_CENTER: [number, number] = [112.0, 37.5]
const MINI_TIMELINE = ['先秦', '汉唐', '宋元', '明', '清', '保护']
const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter1')
const BATCH_YEAR_MAP: Record<string, number> = {
  第一批: 1961,
  第二批: 1982,
  第三批: 1988,
  第四批: 1996,
  第五批: 2001,
  第六批: 2006,
  第七批: 2013,
  第八批: 2019,
}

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

  const dynastyTypeHeatmap = useMemo(() => {
    if (!timelineData) return []
    const orderedTypes = ['皇宫', '官府', '民居', '桥梁']
    return timelineData.timeline.flatMap((item) =>
      orderedTypes.map((type) => ({
        row: item.dynasty,
        col: type,
        value: item.type_breakdown?.[type] ?? 0,
      })),
    )
  }, [timelineData])

  const batchTimelineItems = useMemo(() => {
    const batchDistribution = timelineData?.batch_distribution ?? {}
    return Object.entries(batchDistribution)
      .filter(([batch, value]) => BATCH_YEAR_MAP[batch] && value > 0)
      .sort((a, b) => BATCH_YEAR_MAP[a[0]] - BATCH_YEAR_MAP[b[0]])
      .map(([batch, value]) => ({
        label: batch.replace('第', '').replace('批', ''),
        value,
        sublabel: `${BATCH_YEAR_MAP[batch]} · ${batch}`,
      }))
  }, [timelineData])

  const provinceRanking = useMemo(() => {
    const raw = timelineData?.province_top10 ?? {}
    return Object.entries(raw)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, value]) => ({ label: label.replace('省', '').replace('市', '').replace('自治区', ''), value }))
  }, [timelineData])

  const dynastyMaterialStack = useMemo(() => {
    if (!timelineData) return []
    return timelineData.timeline.map((item) => ({
      label: item.dynasty,
      values: item.material_breakdown ?? {},
    }))
  }, [timelineData])

  const dynastyTrendSeries = useMemo(() => {
    if (!timelineData) return []
    const config = [
      { type: '民居', color: '#6B8E6B' },
      { type: '桥梁', color: '#B8472A' },
      { type: '官府', color: '#2D5F8A' },
      { type: '皇宫', color: '#C9A84C' },
    ]
    return config.map(({ type, color }) => ({
      label: type,
      color,
      points: timelineData.timeline.filter((d) => d.year != null).map((d) => ({ x: d.year as number, y: d.type_breakdown?.[type] ?? 0 })),
    }))
  }, [timelineData])

  const dynastySurvivalScatter = useMemo(() => {
    if (!timelineData) return []
    return timelineData.timeline.filter((d) => d.year != null).map((d, i) => ({
      x: d.year as number,
      y: d.count,
      r: Math.max(4, Math.min(14, Math.sqrt(d.count) * 1.5)),
      fill: i < 6 ? '#2D5F8A' : i < 12 ? '#9C7A4F' : '#C9A84C',
      opacity: 0.72,
      label: `${d.dynasty}（${d.year}）· ${d.count} 座`,
    }))
  }, [timelineData])

  const materialLollipop = useMemo(() => {
    const raw = (timelineData as Record<string, unknown> | null)?.material_total as Record<string, number> | undefined ?? {}
    return Object.entries(raw).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))
  }, [timelineData])

  const provinceTypeStack = useMemo(() => {
    if (!geojson || !timelineData) return []
    const top8 = Object.keys(timelineData.province_top10 ?? {}).slice(0, 8)
    const types = ['皇宫', '官府', '民居', '桥梁']
    const countsMap: Record<string, Record<string, number>> = {}
    top8.forEach((p) => { countsMap[p] = {} })
    geojson.features.forEach((f) => {
      const p = f.properties.province ?? ''
      const t = f.properties.bld_type ?? ''
      if (top8.includes(p) && types.includes(t)) {
        countsMap[p][t] = (countsMap[p][t] ?? 0) + 1
      }
    })
    return top8.map((prov) => ({
      label: prov.replace('省', '').replace('市', '').replace('自治区', ''),
      values: Object.fromEntries(types.map((t) => [t, countsMap[prov][t] ?? 0])),
    }))
  }, [geojson, timelineData])

  const batchProvinceData = useMemo(() => {
    if (!geojson || !timelineData) return null
    const top6 = Object.keys(timelineData.province_top10 ?? {}).slice(0, 6)
    const shortProvs = top6.map((p) => p.replace('省', '').replace('市', '').replace('自治区', ''))
    const batchKeys = ['第一批', '第二批', '第三批', '第四批', '第五批', '第六批', '第七批', '第八批']
    const shortBatches = ['一', '二', '三', '四', '五', '六', '七', '八']
    const cnt = new Map<string, number>()
    geojson.features.forEach((f) => {
      const pIdx = top6.indexOf(f.properties.province ?? '')
      const bIdx = batchKeys.indexOf(f.properties.batch ?? '')
      if (pIdx < 0 || bIdx < 0) return
      const key = `${bIdx}-${pIdx}`
      cnt.set(key, (cnt.get(key) ?? 0) + 1)
    })
    const values = shortBatches.flatMap((_, bi) =>
      shortProvs.map((_, pi) => ({ row: shortBatches[bi], col: shortProvs[pi], value: cnt.get(`${bi}-${pi}`) ?? 0 })),
    )
    return { values, rows: shortBatches, cols: shortProvs }
  }, [geojson, timelineData])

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

                {index === 3 && dynastyTypeHeatmap.length > 0 && timelineData && (
                  <div className="viz-grid viz-grid--single" style={{ marginTop: '1.1rem' }}>
                    <ChartCard
                      eyebrow="Missing History"
                      title="缺席并不均匀：早期朝代首先从不同建筑类型中退场"
                      description="把朝代与建筑类型压到同一矩阵后可以看到，越早时代越不是“整体消失”，而是先从民居与桥梁等类型中快速变薄。"
                      accent="var(--accent-red)"
                    >
                      <HeatmapChart
                        rows={timelineData.timeline.map((item) => item.dynasty)}
                        cols={['皇宫', '官府', '民居', '桥梁']}
                        values={dynastyTypeHeatmap}
                        height={430}
                      />
                    </ChartCard>
                  </div>
                )}

                {index === 4 && batchTimelineItems.length > 0 && (
                  <div className="viz-grid viz-grid--single" style={{ marginTop: '1.1rem' }}>
                    <ChartCard
                      eyebrow="Institutional Naming"
                      title="被看见，也意味着被制度命名"
                      description="进入全国重点文物保护单位名单的样本，并不是一次性完成命名，而是沿着 1961 至 2019 的八次制度发布逐步进入现代保护视野。"
                      accent="var(--accent-gold)"
                    >
                      <LollipopChart
                        items={batchTimelineItems}
                        color="#c9a84c"
                        height={330}
                        valueFormatter={(value) => `${value} 座`}
                      />
                      <p className="viz-note">批次年份依据全国重点文物保护单位历次公布时间整理，用来表达“现代命名”进入保护语境的节奏。</p>
                    </ChartCard>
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

      {dynastyTrendSeries.length > 0 && (
        <section style={{ padding: '0 6% 4rem' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Type Trend Over Time"
              title="四类建筑随朝代的留存曲线：越晚越密集，越早越稀薄"
              description="把四类建筑的留存样本量分别投影到时间轴上，可以看到民居和桥梁在早期时代已几乎清零，而皇宫类则呈现更集中的明清峰值。"
              accent="var(--accent-red)"
            >
              <MultiLineChart series={dynastyTrendSeries} xLabel="朝代年份" yLabel="留存数量（座）" height={280} />
              <p className="viz-note">x 轴以朝代纪年表示，负值为公元前；各线颜色与建筑类型对应，可直观对比不同类型的历史留存节奏。</p>
            </ChartCard>

            <ChartCard
              eyebrow="Survival Bubble"
              title="朝代时间 × 留存数量气泡图：时间筛选压力的视觉化"
              description="每个气泡代表一个朝代，x 轴为朝代年份，y 轴为该朝代当前留存样本数，气泡面积近似样本体量。靠左靠下的气泡是时间筛选压力最大的早期王朝。"
              accent="var(--accent-red)"
            >
              <ScatterPlotChart
                data={dynastySurvivalScatter}
                xLabel="朝代年份"
                yLabel="留存数量（座）"
                height={280}
              />
              <p className="viz-note">蓝色气泡代表早期王朝，棕色为中期，金色为明清。气泡越大、越靠右上，说明该朝代样本留存能力越强。</p>
            </ChartCard>
          </div>
        </section>
      )}

      {materialLollipop.length > 0 && (
        <section style={{ padding: '0 6% 4rem' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Material Breakdown"
              title="建材总量分布：砖木构主导明清，木构历朝皆有"
              description="将全部 861 座样本按建材类型分类统计。砖木构数量最多，反映明清大建制度下的广泛应用；木构分布最广，说明它贯穿了更长的历史跨度。"
              accent="var(--accent-brown)"
            >
              <LollipopChart items={materialLollipop} color="#9c7a4f" height={220} valueFormatter={(v) => `${v} 座`} />
              <p className="viz-note">建材字段由规则引擎推断，不含原始记录中的直接建材信息，仅供参考性统计对比。</p>
            </ChartCard>

            {provinceTypeStack.length > 0 && (
              <ChartCard
                eyebrow="Province × Type Composition"
                title="头部省份的四类建筑构成：不同省份有截然不同的类型偏好"
                description="将各省样本按四类建筑标准化为百分比，可以直观看到山西以官府/民居为主、浙江桥梁密集、而北京/天津则皇宫类占比显著偏高。"
                accent="var(--accent-brown)"
              >
                <StackedBarChart
                  groups={provinceTypeStack}
                  keys={['皇宫', '官府', '民居', '桥梁']}
                  colors={{ 皇宫: '#C9A84C', 官府: '#2D5F8A', 民居: '#6B8E6B', 桥梁: '#B8472A' }}
                  normalized
                  height={260}
                  yLabel="类型占比"
                />
                <p className="viz-note">纵轴为标准化比例，各省样本量参见省域排行榜；颜色与四类建筑一一对应。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {batchProvinceData && (
        <section style={{ padding: '0 6% 4rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Batch × Province Heatmap"
              title="哪些省份最早被制度看见：批次 × 省份热力矩阵"
              description="纵轴是国保单位公布批次（一至八批），横轴是留存样本最多的六个省份。颜色越深，说明该省在对应批次中被制度性命名的古建筑数量越多，也越早进入现代保护视野。"
              accent="var(--accent-gold)"
            >
              <HeatmapChart
                rows={batchProvinceData.rows}
                cols={batchProvinceData.cols}
                values={batchProvinceData.values}
                height={260}
                minColor="#f4ead6"
                maxColor="#8B6914"
              />
              <p className="viz-note">颜色深浅仅反映各省在该批次中被命名的绝对数量，未做省域面积或总量标准化。</p>
            </ChartCard>
          </div>
        </section>
      )}

      {provinceRanking.length > 0 && (
        <section style={{ padding: '4rem 6%' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Geographic Concentration"
              title="省域留存密度排行：哪些省份成了古建筑的集中避难所"
              description="以省为单位统计现存样本数量，排名越靠前意味着该省在历史演变、地理屏蔽与修缮传统方面综合形成了更高的留存密度。"
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart
                items={provinceRanking}
                accent="#b8472a"
                valueFormatter={(v) => `${v} 座`}
              />
              <p className="viz-note">数据来源：全国重点文物保护单位名录（八批，1961–2019），仅统计古建筑类中的四类建筑。</p>
            </ChartCard>

            {dynastyMaterialStack.length > 0 && (
              <ChartCard
                eyebrow="Material × Dynasty"
                title="朝代推进中的材料结构演变：砖木构如何逐步替代纯木构"
                description="将各朝代的建材构成叠加为堆积图，可以直观看到建筑材料技术的历史迭代节奏——木构占主导的时代，以及砖木混合结构逐渐崛起的转折点。"
                accent="var(--accent-brown)"
              >
                <StackedBarChart
                  groups={dynastyMaterialStack}
                  keys={['木构', '砖木构', '石构', '土砖构', '土构']}
                  colors={{
                    '木构': '#9C7A4F',
                    '砖木构': '#B8472A',
                    '石构': '#8B98A8',
                    '土砖构': '#D4A373',
                    '土构': '#c8a87e',
                  }}
                  height={300}
                  yLabel="样本数量"
                  valueFormatter={(v) => `${v}`}
                />
                <p className="viz-note">朝代顺序从先秦到清，每段颜色代表一种建材类型，高度为该朝代现存样本数量。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}
    </section>
  )
}
