import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import { sankey as d3Sankey, sankeyLinkHorizontal, sankeyCenter } from 'd3-sankey'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAP_SOURCE_NOTE, TYPE_COLORS } from '../config/map'
import { loadBuildingsGeoJson, loadSankeyPayload } from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'
import { useChapterStepContext } from '../contexts/ChapterStepContext'

gsap.registerPlugin(ScrollTrigger)

// Mapbox flyTo configs for different clusters
const FOCUS_ZONES: Record<string, { center: [number, number], zoom: number }> = {
  '皇宫': { center: [116.4, 40.0], zoom: 5 }, // 北京及周边
  '官府': { center: [112.5, 34.0], zoom: 4.5 }, // 中原辐射
  '民居': { center: [115.0, 28.0], zoom: 5 }, // 东南及徽派
  '桥梁': { center: [119.0, 29.5], zoom: 5.5 }, // 江南水乡
  '全景': { center: CHINA_CENTER, zoom: CHINA_ZOOM }
}

const CH4_STEPS = [
  { label: '皇宫威严', sublabel: '北京及周边' },
  { label: '官府星网', sublabel: '中原辐射' },
  { label: '民居底色', sublabel: '东南丘陵' },
  { label: '桥梁纽带', sublabel: '江南石桥' },
  { label: '权力流向', sublabel: '桑基图耦合' },
]

export default function Chapter4() {
  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const sankeyContainerRef = useRef<SVGSVGElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)

  const [activeStep, setActiveStep] = useState(0)
  const [geojson, setGeojson] = useState<any>(null)
  const [sankeyData, setSankeyData] = useState<{ nodes: any[], links: any[] } | null>(null)

  const [mapOpacity, setMapOpacity] = useState(1)
  const [sankeyOpacity, setSankeyOpacity] = useState(0)

  const typeCounts = React.useMemo(() => {
    if (!geojson) return {} as Record<string, number>
    const counts: Record<string, number> = {}
    geojson.features.forEach((f: any) => {
      const t: string = f.properties?.bld_type || '未知'
      counts[t] = (counts[t] || 0) + 1
    })
    return counts
  }, [geojson])

  useEffect(() => {
    registerSteps(CH4_STEPS, (n) => {
      const els = document.querySelectorAll('.ch4-step')
      els[n]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    Promise.all([
      loadBuildingsGeoJson(),
      loadSankeyPayload(),
    ]).then(([g, s]) => {
      setGeojson(g)

      // format sankey data from flat links
      const nodesMap = new Map()
      const linksArray = s.links || s
      linksArray.forEach((link: any) => {
        nodesMap.set(link.source, { name: link.source })
        nodesMap.set(link.target, { name: link.target })
      })
      const nodes = Array.from(nodesMap.values())
      const links = linksArray.map((link: any) => ({
        source: nodes.findIndex(n => n.name === link.source),
        target: nodes.findIndex(n => n.name === link.target),
        value: link.value
      }))
      setSankeyData({ nodes, links })
    }).catch(console.error)
  }, [])

  // 初始化 Mapbox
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
            'match', ['get', 'bld_type'],
            '皇宫', TYPE_COLORS['皇宫'],
            '官府', TYPE_COLORS['官府'],
            '民居', TYPE_COLORS['民居'],
            '桥梁', TYPE_COLORS['桥梁'],
            '#9C7A4F'
          ],
          'circle-opacity': 0.92,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': 'rgba(255,248,238,0.72)',
        },
      })
    })

    // Cleanup
    return () => { map.remove(); mapRef.current = null }
  }, [geojson])

  // Map Filter and FlyTo updates
  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded()) return
    const map = mapRef.current
    let filterType = 'all'
    let flyZone = '全景'

    if (activeStep === 0) { filterType = '皇宫'; flyZone = '皇宫' }
    if (activeStep === 1) { filterType = '官府'; flyZone = '官府' }
    if (activeStep === 2) { filterType = '民居'; flyZone = '民居' }
    if (activeStep === 3) { filterType = '桥梁'; flyZone = '桥梁' }

    if (activeStep <= 3) {
      map.setFilter('buildings-points', ['==', 'bld_type', filterType])
      const zone = FOCUS_ZONES[flyZone] || FOCUS_ZONES['全景']
      map.flyTo({ center: zone.center, zoom: zone.zoom, duration: 1500, essential: true })
    }

  }, [activeStep])

  // 绘制桑基图
  const drawSankey = useCallback(() => {
    if (!sankeyData || !sankeyContainerRef.current) return
    const svg = d3.select(sankeyContainerRef.current)
    svg.selectAll('*').remove()

    const W = 700, H = 550
    svg.attr('viewBox', `0 0 ${W} ${H}`)

    const sankeyGenerator = d3Sankey()
      .nodeWidth(15)
      .nodePadding(20)
      .extent([[20, 20], [W - 20, H - 20]])
    // .nodeAlign(sankeyCenter) // Adjust alignment if needed for visual balance

    // Clone data conceptually since d3-sankey mutates
    const data = {
      nodes: sankeyData.nodes.map(d => Object.assign({}, d)),
      links: sankeyData.links.map(d => Object.assign({}, d))
    }

    const { nodes, links } = sankeyGenerator(data as any) as any

    const getColor = (name: string) => {
      if (['皇宫', '官府', '民居', '桥梁'].includes(name)) return TYPE_COLORS[name]
      return '#A8896A'
    }

    // Links (流动连线)
    svg.append('g')
      .selectAll('path')
      .data(links)
      .enter()
      .append('path')
      .attr('d', sankeyLinkHorizontal() as any)
      .attr('fill', 'none')
      .attr('stroke', (d: any) => getColor(d.source.name))
      .attr('stroke-width', (d: any) => Math.max(1, d.width))
      .attr('stroke-opacity', 0.4)
      .attr('class', 'sankey-link')
      .style('transition', 'stroke-opacity 0.3s')
      .on('mouseenter', function () { d3.select(this).attr('stroke-opacity', 0.8) })
      .on('mouseleave', function () { d3.select(this).attr('stroke-opacity', 0.4) })

    // Nodes (节点)
    const nodeG = svg.append('g')
      .selectAll('.node')
      .data(nodes)
      .enter()
      .append('g')

    nodeG.append('rect')
      .attr('x', (d: any) => d.x0)
      .attr('y', (d: any) => d.y0)
      .attr('height', (d: any) => d.y1 - d.y0)
      .attr('width', (d: any) => d.x1 - d.x0)
      .attr('fill', (d: any) => getColor(d.name))
      .attr('rx', 2)

    // Text Labels
    nodeG.append('text')
      .attr('x', (d: any) => d.x0 < W / 2 ? d.x1 + 8 : d.x0 - 8)
      .attr('y', (d: any) => (d.y1 + d.y0) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', (d: any) => d.x0 < W / 2 ? 'start' : 'end')
      .attr('fill', '#7A5C3E')
      .attr('font-size', '12px')
      .text((d: any) => d.name)

  }, [sankeyData])

  useEffect(() => { drawSankey() }, [drawSankey])

  // GSAP 绑定
  useEffect(() => {
    if (!containerRef.current || !sankeyData) return
    const ctx = gsap.context(() => {
      gsap.from('.ch4-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch4-title', start: 'top 80%' },
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch4-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 50%',
          end: 'bottom 50%',
          onEnter: () => {
            setActiveStep(i)
            setCtxStep(i)
            if (i === 4) { setMapOpacity(0); setSankeyOpacity(1) }
            else { setMapOpacity(1); setSankeyOpacity(0) }
          },
          onEnterBack: () => {
            setActiveStep(i)
            setCtxStep(i)
            if (i === 4) { setMapOpacity(0); setSankeyOpacity(1) }
            else { setMapOpacity(1); setSankeyOpacity(0) }
          },
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [sankeyData])

  const STEPS = [
    {
      title: '皇宫的威严',
      text: '留存至今的皇宫建筑宛如历史的孤岛——它们大都集中于明清时期的北京。这些集成了帝国最高营造技艺的瑰宝，因权力的集中而极致辉煌，也常常随权力的更迭而灰飞烟灭。',
    },
    {
      title: '官府的星网',
      text: '官府、书院、寺庙等官方建置，在地图上织成了一张与中原权力辐射方向一致的星网。它们深入州府县邑，构成了稳固的国家管理象征网络。',
    },
    {
      title: '民居的底色',
      text: '占比最大的民居，如满天繁星落入江南与东南的丘陵腹地。徽派、客家等民居不仅反映了宗族聚居的特点，更是在历史动荡中借由地理屏障得以幸存的典范。',
    },
    {
      title: '桥梁的纽带',
      text: '古老的桥梁，尤以江南水乡的石桥为多。它们作为商贸与宗族交往的交通纽带，多用耐久石材构建，历经千年水流冲刷依然挺立。',
    },
    {
      title: '权力的隐秘流向',
      text: '一棵树，在成为殿宇的横梁，或是民居的梁架之前，早被时代、阶级、气候决定了命运。右侧的流向图清晰揭示了朝代、建筑功能、及其营造材质与气候区在漫长时光中的隐秘耦合网络。',
    },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      {/* 챕터 타이틀 */}
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-green)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-green)', paddingLeft: '0.75rem',
          }}>第四章</span>
          <h2 className="ch4-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            权力的印记
          </h2>
        </div>
        <p style={{
          maxWidth: '560px', color: 'var(--text-secondary)', lineHeight: 1.95,
          fontFamily: 'var(--font-serif)', fontSize: '0.98rem',
        }}>
          除了自然演化，封建礼制更是古建筑等级森严的规尺。<br />
          皇权的集中与民间宗族的繁衍，深刻在地表留下了独特的空间印记。
        </p>
      </div>

      {/* 四类建筑总览网格 */}
      {geojson && (
        <div className="ch4-type-intro">
          <p className="ch4-type-intro-heading">四类建筑 · 空间格局总览</p>
          <div className="ch4-type-grid">
            {([
              { type: '皇宫', desc: '帝国权力的空间结晶，营造规制登峰造极，随王朝更替而聚散', region: '集中于北京及华北' },
              { type: '官府', desc: '国家行政的网络枢纽，书院与府衙织成覆盖全国的治理星网', region: '辐射中原各州府' },
              { type: '民居', desc: '宗族记忆的聚落遗迹，借地理屏障躲过历史动荡而幸存', region: '密集于江南东南' },
              { type: '桥梁', desc: '商贸往来的石构纽带，耐久材质使其跨越千年水流冲刷', region: '分布于江南水乡' },
            ] as const).map(({ type, desc, region }) => (
              <div
                key={type}
                className="ch4-type-card"
                style={{ '--type-accent': TYPE_COLORS[type] } as React.CSSProperties}
              >
                <span className="ch4-type-name">{type}</span>
                <span className="ch4-type-count">
                  {typeCounts[type] ? `${typeCounts[type]} 座` : '—'}
                </span>
                <p className="ch4-type-desc">{desc}</p>
                <span className="ch4-type-region">{region}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        {/* 左侧固定可视化区域 */}
        <div style={{
          width: '60%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem',
        }}>
          <div style={{
            width: '100%', height: '85vh', position: 'relative',
            borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
            background: 'var(--bg-card)', border: '1px solid rgba(201,168,76,0.16)'
          }}>

            <div className="glass-card" style={{
              position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 4,
              maxWidth: '300px', padding: '1rem 1.1rem'
            }}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.68rem', letterSpacing: '0.16em',
                color: 'var(--accent-green)', marginBottom: '0.35rem', textTransform: 'uppercase'
              }}>
                {activeStep < 4 ? '空间视角' : '流向视角'}
              </div>
              <h4 style={{ marginBottom: '0.45rem', color: 'var(--text-primary)' }}>
                {STEPS[Math.min(activeStep, STEPS.length - 1)]?.title}
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.7 }}>
                {activeStep < 4
                  ? '当前地图仅保留单一建筑类型，强调空间聚集与权力结构的关系。'
                  : '地图视角切换为桑基图，用流向解释类型、材料与气候之间的耦合。'}
              </p>
            </div>

            {/* 地图图层 */}
            <div ref={mapContainerRef} style={{
              width: '100%', height: '100%', position: 'absolute', top: 0, left: 0,
              opacity: mapOpacity, transition: 'opacity 0.8s ease', pointerEvents: mapOpacity > 0 ? 'auto' : 'none'
            }} />

            {/* 桑基图图层 */}
            <div style={{
              width: '100%', height: '100%', position: 'absolute', top: 0, left: 0,
              opacity: sankeyOpacity, transition: 'opacity 0.8s ease', pointerEvents: sankeyOpacity > 0 ? 'auto' : 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem'
            }}>
              <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', marginBottom: '1rem' }}>建筑营造流向网络</h4>
              <svg ref={sankeyContainerRef} style={{ width: '90%', height: '90%', maxWidth: '700px' }} />
            </div>

            <div className="map-credit" style={{ left: 'auto', right: '0.9rem' }}>{MAP_SOURCE_NOTE}</div>

          </div>
        </div>

        {/* 右侧叙事 */}
        <div style={{ width: '40%', padding: '3rem 6% 3rem 4%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch4-step" style={{
              minHeight: '75vh', display: 'flex', flexDirection: 'column',
              justifyContent: 'center', padding: '2rem 0',
              transition: 'opacity 0.4s ease',
              opacity: Math.abs(activeStep - i) <= 1 ? 1 : 0.2,
            }}>
              <h3 style={{
                fontFamily: 'var(--font-serif)', color: 'var(--title-gold)',
                marginBottom: '0.8rem', fontSize: '1.45rem',
              }}>{step.title}</h3>
              <p style={{
                color: 'var(--text-secondary)', lineHeight: 1.9,
                fontFamily: 'var(--font-serif)', fontSize: '0.98rem',
              }}>{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
