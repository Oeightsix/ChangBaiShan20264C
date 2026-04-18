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
    </div>
  )
}
