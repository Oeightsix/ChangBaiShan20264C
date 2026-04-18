import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import { sankey as d3Sankey, sankeyLinkHorizontal } from 'd3-sankey'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAP_SOURCE_NOTE, TYPE_COLORS } from '../config/map'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../types/data'
import { loadBuildingsGeoJson, loadSankeyPayload } from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'
import { ChartCard, HeatmapChart, HorizontalBarRankChart, LollipopChart, MultiLineChart, RidgelineChart, StackedBarChart, ViolinLiteChart } from '../components/visualizations/DenseCharts'

gsap.registerPlugin(ScrollTrigger)

type FocusType = 'imperial' | 'official' | 'residential' | 'bridge' | 'all'

interface SankeyNode {
  name: string
}

interface SankeyLink {
  source: number
  target: number
  value: number
}

interface StepNarrative {
  id: string
  label: string
  sublabel: string
  icon: string
  title: string
  text: string
  focusType: FocusType
}

const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter4')

const typeKeys = Object.keys(TYPE_COLORS)
const TYPE_VALUE = {
  imperial: typeKeys[0] ?? '皇宫',
  official: typeKeys[1] ?? '官府',
  residential: typeKeys[2] ?? '民居',
  bridge: typeKeys[3] ?? '桥梁',
}

const FOCUS_ZONES: Record<Exclude<FocusType, 'all'> | 'overview', { center: [number, number]; zoom: number }> = {
  imperial: { center: [116.4, 40.0], zoom: 5 },
  official: { center: [112.5, 34.0], zoom: 4.5 },
  residential: { center: [115.0, 28.0], zoom: 5 },
  bridge: { center: [119.0, 29.5], zoom: 5.5 },
  overview: { center: CHINA_CENTER, zoom: CHINA_ZOOM },
}

const STEP_NARRATIVE: StepNarrative[] = [
  {
    id: 'imperial-core',
    label: '权力核心',
    sublabel: '高规制营造',
    icon: 'I',
    title: '皇宫类为何最“难消失”',
    text: '皇宫类样本数量最少，却拥有最高等级的营造标准与维护投入。它们的存续并非自然选择，而是制度优先级的直接结果。',
    focusType: 'imperial',
  },
  {
    id: 'bureaucratic-network',
    label: '治理网络',
    sublabel: '行政维护链',
    icon: 'II',
    title: '官府建筑与行政节点共生',
    text: '官府、书院、衙署沿治理网络分布，决定了维护资源可以持续到达。治理密度越高，建筑越容易进入长期修缮循环。',
    focusType: 'official',
  },
  {
    id: 'folk-foundation',
    label: '社会底盘',
    sublabel: '地方自养能力',
    icon: 'III',
    title: '民居留存依赖地方维护能力',
    text: '民居占比最高，却缺乏统一制度兜底。它们能否延续，更依赖地方经济、社区组织和代际修缮意愿。',
    focusType: 'residential',
  },
  {
    id: 'bridge-corridor',
    label: '交通走廊',
    sublabel: '可达性优势',
    icon: 'IV',
    title: '桥梁以功能价值换取维护机会',
    text: '桥梁沿交通走廊串联，功能性越强，越可能持续获得修复。可达性把交通价值转换成了实际存续概率。',
    focusType: 'bridge',
  },
  {
    id: 'power-flows',
    label: '制度筛选',
    sublabel: '结构耦合',
    icon: 'V',
    title: '权力、类型、材料共同制造可存续性',
    text: '关系图揭示的是筛选机制：权力等级决定资源通道，类型决定维护难度，材料与环境决定损耗速度，三者共同决定谁更容易被留下。',
    focusType: 'all',
  },
]

export default function Chapter4() {
  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const sankeyContainerRef = useRef<SVGSVGElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)

  const [activeStep, setActiveStep] = useState(0)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [sankeyData, setSankeyData] = useState<{ nodes: SankeyNode[]; links: SankeyLink[] } | null>(null)
  const [mapOpacity, setMapOpacity] = useState(1)
  const [sankeyOpacity, setSankeyOpacity] = useState(0)

  const typeCounts = useMemo(() => {
    if (!geojson) return {} as Record<string, number>
    const counts: Record<string, number> = {}
    geojson.features.forEach((feature) => {
      const type = feature.properties.bld_type || '未知'
      counts[type] = (counts[type] || 0) + 1
    })
    return counts
  }, [geojson])

  const batchTypeHeatmap = useMemo(() => {
    if (!geojson) return []
    const orderedBatches = ['第一批', '第二批', '第三批', '第四批', '第五批', '第六批', '第七批', '第八批']
    const orderedTypes = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const counts = new Map<string, number>()

    geojson.features.forEach((feature) => {
      const batch = feature.properties.batch
      const type = feature.properties.bld_type
      if (!batch || !orderedBatches.includes(batch) || !orderedTypes.includes(type)) return
      const key = `${batch}-${type}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })

    return orderedBatches.flatMap((batch) =>
      orderedTypes.map((type) => ({
        row: batch.replace('第', '').replace('批', ''),
        col: type,
        value: counts.get(`${batch}-${type}`) ?? 0,
      })),
    )
  }, [geojson])

  const BATCH_YEAR_MAP4: Record<string, number> = {
    第一批: 1961, 第二批: 1982, 第三批: 1988, 第四批: 1996,
    第五批: 2001, 第六批: 2006, 第七批: 2013, 第八批: 2019,
  }

  const TYPE_ACCENT_MAP: Record<string, string> = {
    [TYPE_VALUE.imperial]: '#C9A84C',
    [TYPE_VALUE.official]: '#2D5F8A',
    [TYPE_VALUE.residential]: '#6B8E6B',
    [TYPE_VALUE.bridge]: '#B8472A',
  }

  const typeAgeViolin = useMemo(() => {
    if (!geojson) return []
    const typeMap: Record<string, number[]> = {}
    geojson.features.forEach((f) => {
      const type = f.properties.bld_type
      const ys = f.properties.year_start
      const ye = f.properties.year_end
      if (!type || !ys || !ye) return
      const age = 2026 - (ys + ye) / 2
      if (age <= 0 || age > 2500) return
      if (!typeMap[type]) typeMap[type] = []
      typeMap[type].push(age)
    })
    return [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
      .filter((t) => typeMap[t] && typeMap[t].length > 2)
      .map((t) => ({ label: t, values: typeMap[t], color: TYPE_ACCENT_MAP[t] ?? '#9C7A4F' }))
  }, [geojson])

  const provinceTypeRanking = useMemo(() => {
    if (!geojson) return []
    const counts: Record<string, number> = {}
    geojson.features.forEach((f) => {
      const prov = f.properties.province?.replace('省', '').replace('市', '').replace('自治区', '') ?? '未知'
      counts[prov] = (counts[prov] ?? 0) + 1
    })
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value }))
  }, [geojson])

  const typeBatchTrend = useMemo(() => {
    if (!geojson) return []
    const allTypes = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const cnt = new Map<string, number>()
    geojson.features.forEach((f) => {
      const b = f.properties.batch
      const t = f.properties.bld_type
      if (!b || !t || !BATCH_YEAR_MAP4[b]) return
      cnt.set(`${b}|${t}`, (cnt.get(`${b}|${t}`) ?? 0) + 1)
    })
    return allTypes.map((type) => ({
      label: type,
      color: TYPE_ACCENT_MAP[type] ?? '#9C7A4F',
      points: Object.entries(BATCH_YEAR_MAP4)
        .map(([batch, year]) => ({ x: year, y: cnt.get(`${batch}|${type}`) ?? 0 }))
        .sort((a, b) => a.x - b.x),
    }))
  }, [geojson])

  const provinceTypeHeatmap4 = useMemo(() => {
    if (!geojson) return null
    const types = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const provCounts: Record<string, number> = {}
    geojson.features.forEach((f) => { const p = f.properties.province ?? ''; provCounts[p] = (provCounts[p] ?? 0) + 1 })
    const top8 = Object.entries(provCounts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p]) => p)
    const short8 = top8.map((p) => p.replace('省', '').replace('市', '').replace('自治区', ''))
    const cnt = new Map<string, number>()
    geojson.features.forEach((f) => {
      const pi = top8.indexOf(f.properties.province ?? '')
      const ti = types.indexOf(f.properties.bld_type ?? '')
      if (pi < 0 || ti < 0) return
      cnt.set(`${pi}-${ti}`, (cnt.get(`${pi}-${ti}`) ?? 0) + 1)
    })
    const values = short8.flatMap((_, pi) => types.map((_, ti) => ({ row: short8[pi], col: types[ti], value: cnt.get(`${pi}-${ti}`) ?? 0 })))
    return { values, rows: short8, cols: types }
  }, [geojson])

  const typeMeanAgeItems = useMemo(() => {
    if (!geojson) return []
    const types = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const ageMap: Record<string, number[]> = {}
    types.forEach((t) => { ageMap[t] = [] })
    geojson.features.forEach((f) => {
      const type = f.properties.bld_type
      const ys = f.properties.year_start
      const ye = f.properties.year_end
      if (!type || !ys || !ye || !ageMap[type]) return
      const age = 2026 - (ys + ye) / 2
      if (age > 0 && age < 2500) ageMap[type].push(age)
    })
    return types
      .filter((t) => ageMap[t].length > 0)
      .map((t) => {
        const ages = ageMap[t]
        const mean = Math.round(ages.reduce((s, v) => s + v, 0) / ages.length)
        return { label: t, value: mean, sublabel: `样本 ${ages.length} 座` }
      })
      .sort((a, b) => b.value - a.value)
  }, [geojson])

  const typeMatStack = useMemo(() => {
    if (!geojson) return []
    const types = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const mats = ['木构', '砖木构', '石构', '其他']
    const cnt: Record<string, Record<string, number>> = {}
    types.forEach((t) => { cnt[t] = {} })
    geojson.features.forEach((f) => {
      const type = f.properties.bld_type ?? ''
      const mat = f.properties.material ?? ''
      if (!types.includes(type)) return
      const key = ['木构', '砖木构', '石构'].find((m) => mat.includes(m)) ?? '其他'
      cnt[type][key] = (cnt[type][key] ?? 0) + 1
    })
    return types.map((t) => ({ label: t, values: Object.fromEntries(mats.map((m) => [m, cnt[t][m] ?? 0])) }))
  }, [geojson])

  const typeAgeRidge = useMemo(() => {
    if (!geojson) return []
    const types = [TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]
    const ageMap: Record<string, number[]> = {}
    types.forEach((t) => { ageMap[t] = [] })
    geojson.features.forEach((f) => {
      const type = f.properties.bld_type ?? ''
      const ys = f.properties.year_start
      const ye = f.properties.year_end
      if (!types.includes(type) || !ys || !ye) return
      const age = 2026 - (ys + ye) / 2
      if (age > 0 && age < 2500) ageMap[type].push(age)
    })
    return types
      .filter((t) => ageMap[t].length > 0)
      .map((t) => ({ label: t, values: ageMap[t], color: TYPE_ACCENT_MAP[t] ?? '#9C7A4F' }))
  }, [geojson])

  useEffect(() => {
    registerSteps(
      STEP_NARRATIVE.map((item) => ({
        id: item.id,
        label: item.label,
        sublabel: item.sublabel,
        icon: item.icon,
      })),
      (n) => {
        const target = STEP_NARRATIVE[n]
        if (!target) return
        document.querySelector(`[data-step-id="${target.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      },
    )
  }, [registerSteps])

  useEffect(() => {
    Promise.all([loadBuildingsGeoJson(), loadSankeyPayload()])
      .then(([buildings, payload]) => {
        setGeojson(buildings)
        const linksRaw = payload.links || []
        const nodesMap = new Map<string, SankeyNode>()
        linksRaw.forEach((link) => {
          nodesMap.set(link.source, { name: link.source })
          nodesMap.set(link.target, { name: link.target })
        })

        const nodes = Array.from(nodesMap.values())
        const links = linksRaw.map((link) => ({
          source: nodes.findIndex((node) => node.name === link.source),
          target: nodes.findIndex((node) => node.name === link.target),
          value: link.value,
        }))

        setSankeyData({ nodes, links })
      })
      .catch(console.error)
  }, [])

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
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4.2, 8, 8],
          'circle-color': [
            'match',
            ['get', 'bld_type'],
            TYPE_VALUE.imperial,
            TYPE_COLORS[TYPE_VALUE.imperial],
            TYPE_VALUE.official,
            TYPE_COLORS[TYPE_VALUE.official],
            TYPE_VALUE.residential,
            TYPE_COLORS[TYPE_VALUE.residential],
            TYPE_VALUE.bridge,
            TYPE_COLORS[TYPE_VALUE.bridge],
            '#9C7A4F',
          ],
          'circle-opacity': 0.92,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': 'rgba(255,248,238,0.72)',
        },
      })
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [geojson])

  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded()) return
    const map = mapRef.current
    const step = STEP_NARRATIVE[activeStep]
    if (!step) return

    if (step.focusType === 'all') {
      map.setFilter('buildings-points', ['!=', ['get', 'name'], ''])
      map.flyTo({ center: FOCUS_ZONES.overview.center, zoom: FOCUS_ZONES.overview.zoom, duration: 1200, essential: true })
      return
    }

    const focusValue = TYPE_VALUE[step.focusType]
    map.setFilter('buildings-points', ['==', ['get', 'bld_type'], focusValue])
    map.flyTo({
      center: FOCUS_ZONES[step.focusType].center,
      zoom: FOCUS_ZONES[step.focusType].zoom,
      duration: 1400,
      essential: true,
    })
  }, [activeStep])

  const drawSankey = useCallback(() => {
    if (!sankeyData || !sankeyContainerRef.current) return

    const svg = d3.select(sankeyContainerRef.current)
    svg.selectAll('*').remove()

    const W = 720
    const H = 560
    svg.attr('viewBox', `0 0 ${W} ${H}`)

    const sankeyLayout = d3Sankey()
      .nodeWidth(15)
      .nodePadding(20)
      .extent([
        [20, 20],
        [W - 20, H - 20],
      ])

    const graph = sankeyLayout({
      nodes: sankeyData.nodes.map((node) => ({ ...node })),
      links: sankeyData.links.map((link) => ({ ...link })),
    } as any) as any

    const getColor = (name: string) => {
      if (Object.prototype.hasOwnProperty.call(TYPE_COLORS, name)) return TYPE_COLORS[name]
      return '#A8896A'
    }

    svg
      .append('g')
      .selectAll('path')
      .data(graph.links)
      .enter()
      .append('path')
      .attr('d', sankeyLinkHorizontal() as any)
      .attr('fill', 'none')
      .attr('stroke', (link: any) => getColor(link.source.name))
      .attr('stroke-width', (link: any) => Math.max(1, link.width))
      .attr('stroke-opacity', 0.4)
      .on('mouseenter', function () {
        d3.select(this).attr('stroke-opacity', 0.82)
      })
      .on('mouseleave', function () {
        d3.select(this).attr('stroke-opacity', 0.4)
      })

    const nodeGroup = svg.append('g').selectAll('.node').data(graph.nodes).enter().append('g')
    nodeGroup
      .append('rect')
      .attr('x', (node: any) => node.x0)
      .attr('y', (node: any) => node.y0)
      .attr('height', (node: any) => node.y1 - node.y0)
      .attr('width', (node: any) => node.x1 - node.x0)
      .attr('fill', (node: any) => getColor(node.name))
      .attr('rx', 2)

    nodeGroup
      .append('text')
      .attr('x', (node: any) => (node.x0 < W / 2 ? node.x1 + 8 : node.x0 - 8))
      .attr('y', (node: any) => (node.y0 + node.y1) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', (node: any) => (node.x0 < W / 2 ? 'start' : 'end'))
      .attr('fill', '#7A5C3E')
      .attr('font-size', '12px')
      .text((node: any) => node.name)
  }, [sankeyData])

  useEffect(() => {
    drawSankey()
  }, [drawSankey])

  useEffect(() => {
    if (!containerRef.current || !sankeyData) return

    const ctx = gsap.context(() => {
      gsap.from('.ch4-title', {
        opacity: 0,
        x: -30,
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.ch4-title', start: 'top 80%' },
      })

      const blocks = gsap.utils.toArray<HTMLElement>('.ch4-step')
      blocks.forEach((block, index) => {
        ScrollTrigger.create({
          trigger: block,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => {
            setActiveStep(index)
            setCtxStep(index)
            const isFlowStep = index === STEP_NARRATIVE.length - 1
            setMapOpacity(isFlowStep ? 0 : 1)
            setSankeyOpacity(isFlowStep ? 1 : 0)
          },
          onEnterBack: () => {
            setActiveStep(index)
            setCtxStep(index)
            const isFlowStep = index === STEP_NARRATIVE.length - 1
            setMapOpacity(isFlowStep ? 0 : 1)
            setSankeyOpacity(isFlowStep ? 1 : 0)
          },
        })
      })
    }, containerRef)

    return () => ctx.revert()
  }, [sankeyData, setCtxStep])

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              color: 'var(--accent-green)',
              letterSpacing: '0.2em',
              borderLeft: '3px solid var(--accent-green)',
              paddingLeft: '0.75rem',
            }}
          >
            第四章
          </span>
          <h2 className="ch4-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            权力制造留存
          </h2>
        </div>
        <p
          style={{
            maxWidth: '620px',
            color: 'var(--text-secondary)',
            lineHeight: 1.95,
            fontFamily: 'var(--font-serif)',
            fontSize: '0.98rem',
          }}
        >
          古建筑留存并不是“时间自然淘洗”后的中性结果。营造规格、制度维护和资源分配，持续塑造着谁能被修、被保、被传承。
        </p>
      </div>

      {geojson && (
        <div className="ch4-type-intro">
          <p className="ch4-type-intro-heading">四类建筑 · 空间结构总览</p>
          <div className="ch4-type-grid">
            {([
              {
                type: '皇宫',
                sourceType: TYPE_VALUE.imperial,
                desc: '权力中心与高等级营造体系的空间结晶。',
                region: '高集中于核心政治区域',
              },
              {
                type: '官府',
                sourceType: TYPE_VALUE.official,
                desc: '行政网络的空间投影，连接地方治理结构。',
                region: '沿治理节点形成星网',
              },
              {
                type: '民居',
                sourceType: TYPE_VALUE.residential,
                desc: '地方社会的日常记忆底盘与文化连续性载体。',
                region: '在区域文化带上持续分布',
              },
              {
                type: '桥梁',
                sourceType: TYPE_VALUE.bridge,
                desc: '交通与贸易线路的物质节点，体现可达性优势。',
                region: '沿传统交通廊道串联',
              },
            ] as const).map(({ type, sourceType, desc, region }) => (
              <div
                key={type}
                className="ch4-type-card"
                style={{ '--type-accent': TYPE_COLORS[sourceType] ?? 'var(--accent-green)' } as React.CSSProperties}
              >
                <span className="ch4-type-name">{type}</span>
                <span className="ch4-type-count">{typeCounts[sourceType] ? `${typeCounts[sourceType]} 座` : '—'}</span>
                <p className="ch4-type-desc">{desc}</p>
                <span className="ch4-type-region">{region}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {batchTypeHeatmap.length > 0 && (
        <section style={{ padding: '0 6% 2.6rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Institutional Bias"
              title="保护批次并不均匀：哪些类型更早被制度优先看见"
              description="纵轴是全国重点文物保护单位的公布批次，横轴是建筑类型。热力越高，说明该类型在对应批次中进入制度保护视野的数量越多。"
              accent="var(--accent-green)"
            >
              <HeatmapChart
                rows={['一', '二', '三', '四', '五', '六', '七', '八']}
                cols={[TYPE_VALUE.imperial, TYPE_VALUE.official, TYPE_VALUE.residential, TYPE_VALUE.bridge]}
                values={batchTypeHeatmap}
                height={340}
                minColor="#efe4d2"
                maxColor="#52734d"
              />
              <p className="viz-note">如果某一类型持续在早期批次中占优，通常意味着它更早进入国家制度性维护资源网络。</p>
            </ChartCard>
          </div>
        </section>
      )}

      <div style={{ display: 'flex', minHeight: `${STEP_NARRATIVE.length * 80}vh`, position: 'relative' }}>
        <div
          style={{
            width: '60%',
            position: 'sticky',
            top: 0,
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '85vh',
              position: 'relative',
              borderRadius: 'var(--radius)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
              background: 'var(--bg-card)',
              border: '1px solid rgba(201,168,76,0.16)',
            }}
          >
            <div
              className="glass-card"
              style={{
                position: 'absolute',
                top: '1.4rem',
                left: '1.4rem',
                zIndex: 4,
                maxWidth: '320px',
                padding: '1rem 1.1rem',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.16em',
                  color: 'var(--accent-green)',
                  marginBottom: '0.35rem',
                  textTransform: 'uppercase',
                }}
              >
                {activeStep < STEP_NARRATIVE.length - 1 ? '空间视角' : '关系视角'}
              </div>
              <h4 style={{ marginBottom: '0.45rem', color: 'var(--text-primary)' }}>
                {STEP_NARRATIVE[Math.min(activeStep, STEP_NARRATIVE.length - 1)]?.title}
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.7 }}>
                {activeStep < STEP_NARRATIVE.length - 1
                  ? '当前画面聚焦单一建筑类型，用空间集聚表达权力结构。'
                  : '当前画面切换为关系流向，用网络结构解释类型、材料和资源的耦合。'}
              </p>
            </div>

            <div
              ref={mapContainerRef}
              style={{
                width: '100%',
                height: '100%',
                position: 'absolute',
                top: 0,
                left: 0,
                opacity: mapOpacity,
                transition: 'opacity 0.8s ease',
                pointerEvents: mapOpacity > 0 ? 'auto' : 'none',
              }}
            />

            <div
              style={{
                width: '100%',
                height: '100%',
                position: 'absolute',
                top: 0,
                left: 0,
                opacity: sankeyOpacity,
                transition: 'opacity 0.8s ease',
                pointerEvents: sankeyOpacity > 0 ? 'auto' : 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
              }}
            >
              <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', marginBottom: '1rem' }}>
                建筑留存关系流向图
              </h4>
              <svg ref={sankeyContainerRef} style={{ width: '90%', height: '90%', maxWidth: '700px' }} />
            </div>

            <div className="map-credit" style={{ left: 'auto', right: '0.9rem' }}>
              {MAP_SOURCE_NOTE}
            </div>
          </div>
        </div>

        <div style={{ width: '40%', padding: '3rem 6% 3rem 4%', display: 'flex', flexDirection: 'column' }}>
          {STEP_NARRATIVE.map((step, index) => (
            <article
              key={step.id}
              data-step-id={step.id}
              className="ch4-step"
              style={{
                minHeight: '75vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '2rem 0',
                transition: 'opacity 0.4s ease',
                opacity: Math.abs(activeStep - index) <= 1 ? 1 : 0.2,
              }}
            >
              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--title-gold)',
                  marginBottom: '0.8rem',
                  fontSize: '1.45rem',
                }}
              >
                {step.title}
              </h3>

              <p
                style={{
                  color: 'var(--text-secondary)',
                  lineHeight: 1.9,
                  fontFamily: 'var(--font-serif)',
                  fontSize: '0.98rem',
                }}
              >
                {step.text}
              </p>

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
            </article>
          ))}
        </div>
      </div>

      {typeBatchTrend.length > 0 && (
        <section style={{ padding: '3rem 6% 0' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Type × Batch Timeline"
              title="四类建筑进入制度保护的节奏各不相同"
              description="以每一批次的命名年份为 x 轴，四类建筑的入选数量为 y 轴，折线的走势揭示了制度目光何时开始关注不同类型。民居在近期批次中持续增加，而皇宫类早期就已趋于饱和。"
              accent="var(--accent-green)"
            >
              <MultiLineChart series={typeBatchTrend} xLabel="批次年份" yLabel="入选数量（座）" height={280} />
              <p className="viz-note">x 轴使用实际公布年份（1961–2019）；各类型颜色与空间地图保持一致。</p>
            </ChartCard>

            {typeMeanAgeItems.length > 0 && (
              <ChartCard
                eyebrow="Type Average Age"
                title="四类建筑的平均估算年龄：皇宫类高龄集中，民居跨度最大"
                description="将各类型建筑的估算年龄求均值后排序比较。皇宫类平均年龄通常最高，但这是制度优先保护的结果而非自然选择，理解这一区别是解读功率权力结构的关键。"
                accent="var(--accent-green)"
              >
                <LollipopChart items={typeMeanAgeItems} color="#6B8E6B" height={220} valueFormatter={(v) => `${v} 年`} />
                <p className="viz-note">子标签显示各类型样本数量；年龄以 2026 减去朝代年中点估算。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {(provinceTypeHeatmap4 || typeMatStack.length > 0) && (
        <section style={{ padding: '3rem 6% 0' }}>
          <div className="viz-grid">
            {provinceTypeHeatmap4 && (
              <ChartCard
                eyebrow="Province × Type Heatmap"
                title="省域 × 类型热力矩阵：权力结构在地理上的投影"
                description="纵轴是样本量前八名省份，横轴是四类建筑。北京/天津的皇宫热力最高，山西的官府与民居均衡偏高，浙江桥梁密集——这些差异不是随机的，而是历史政治与经济中心地位的空间印记。"
                accent="var(--accent-green)"
              >
                <HeatmapChart
                  rows={provinceTypeHeatmap4.rows}
                  cols={provinceTypeHeatmap4.cols}
                  values={provinceTypeHeatmap4.values}
                  height={320}
                  minColor="#e8f0e8"
                  maxColor="#3d6b3d"
                />
                <p className="viz-note">颜色为绝对数量；各省总量差异较大，如需相对比较请参考标准化版本。</p>
              </ChartCard>
            )}

            {typeMatStack.length > 0 && (
              <ChartCard
                eyebrow="Type × Material Composition"
                title="四类建筑的建材构成：皇宫砖石化，民居木构为主"
                description="对四类建筑分别统计建材比例。皇宫类砖木构比例明显更高，这与其高等级营造规范相符；民居类木构最多，体现传统建造的经济性选择。"
                accent="var(--accent-green)"
              >
                <StackedBarChart
                  groups={typeMatStack}
                  keys={['木构', '砖木构', '石构', '其他']}
                  colors={{ 木构: '#9C7A4F', 砖木构: '#B8472A', 石构: '#8B98A8', 其他: '#D4A373' }}
                  normalized
                  height={280}
                  yLabel="建材占比"
                />
                <p className="viz-note">建材字段由规则引擎辅助推断；"其他"包含土构、土砖构等无法归入三大类的样本。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {typeAgeRidge.length > 0 && (
        <section style={{ padding: '3rem 6% 0' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Type × Age Ridgeline"
              title="四类建筑的年龄分布山脊图：制度保护如何改变年龄地形"
              description="山脊图把四类建筑的年龄概率密度叠加呈现。峰值靠右（高龄区）的类型，在历史上具有更强的留存韧性；峰值集中在近代的类型，则说明早期样本已被大量淘汰。"
              accent="var(--accent-green)"
            >
              <RidgelineChart series={typeAgeRidge} xLabel="建筑年龄（年）" height={320} />
              <p className="viz-note">年龄来自建筑 year_start/year_end 字段的朝代中点估算；山脊图使用 KDE 平滑处理，样本量少于 10 的类型不显示。</p>
            </ChartCard>
          </div>
        </section>
      )}

      {(typeAgeViolin.length > 0 || provinceTypeRanking.length > 0) && (
        <section style={{ padding: '4rem 6%' }}>
          <div className="viz-grid">
            {typeAgeViolin.length > 0 && (
              <ChartCard
                eyebrow="Type × Age Distribution"
                title="四类建筑的年龄分布形态：皇宫集中高龄，民居跨度最大"
                description="小提琴图呈现各建筑类型的估算年龄分布。皇宫类高度集中于高龄区间，印证制度维护的持久效力；民居的分布最为分散，反映地方自养能力的高度差异性。"
                accent="var(--accent-green)"
              >
                <ViolinLiteChart
                  series={typeAgeViolin}
                  height={320}
                  xLabel="建筑年龄（年）"
                />
                <p className="viz-note">年龄以 2026 减去朝代年中点估算；仅含 year_start / year_end 字段有效、年龄在 1–2500 年范围内的样本。</p>
              </ChartCard>
            )}

            {provinceTypeRanking.length > 0 && (
              <ChartCard
                eyebrow="Provincial Density"
                title="省域建筑留存密度：区域聚集效应的实证截面"
                description="以省为单位统计四类建筑的现存数量，揭示哪些区域在历史与地理双重作用下形成了高密度的古建筑聚集。"
                accent="var(--accent-green)"
              >
                <HorizontalBarRankChart
                  items={provinceTypeRanking}
                  accent="#6B8E6B"
                  valueFormatter={(v) => `${v} 座`}
                />
                <p className="viz-note">仅统计国保单位中古建筑类四类建筑，按省级行政区归并后排序。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
