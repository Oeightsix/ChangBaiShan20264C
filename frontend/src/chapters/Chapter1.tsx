import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN, CHINA_CENTER, CHINA_ZOOM, MAP_STYLE, DYNASTY_CONFIG } from '../config/map'
import type { BuildingPointProperties, GeoJsonFeatureCollection, TimelineData } from '../types/data'

gsap.registerPlugin(ScrollTrigger)
mapboxgl.accessToken = MAPBOX_TOKEN

// Config
const MING_QING = new Set(['明', '清'])
const SHANXI_CENTER: [number, number] = [112.0, 37.5]

const STEPS = [
  { text: '公元前 206 年，西汉建立。此后两千年，这片土地上建起了无数建筑。' },
  { text: '从秦汉到隋唐，从宋元到明清——每个朝代都留下了建筑遗产。' },
  { text: '但明清两朝的建筑占据了绝对多数。' },
  { text: '时间并不仁慈。战火、洪水、地震……' },
  { text: '今天，仅有 861 座古建筑被列为国家重点保护。' },
  { text: '是什么决定了它们能穿越千年？' },
]

export default function Chapter1() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<SVGSVGElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)

  const [activeStep, setActiveStep] = useState(0)
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/data/chapter1/timeline.json').then(r => r.json()),
      fetch('/data/buildings_points.geojson').then(r => r.json()),
    ]).then(([tl, geo]) => {
      setTimelineData(tl)
      setGeojson(geo)
    }).catch(console.error)
  }, [])

  // Mapbox init
  useEffect(() => {
    if (!mapContainerRef.current || !geojson || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLE as mapboxgl.StyleSpecification,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: false,
      attributionControl: false,
    })

    map.on('load', () => {
      mapRef.current = map

      // Create color match array
      const colorMatch: unknown[] = ['match', ['get', 'dynasty']]
      DYNASTY_CONFIG.forEach(d => {
        colorMatch.push(d.dynasty, d.color)
      })
      colorMatch.push('#C9A84C') // fallback

      map.addSource('buildings', { type: 'geojson', data: geojson })

      map.addLayer({
        id: 'buildings-points',
        type: 'circle',
        source: 'buildings',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 2, 8, 8],
          'circle-color': colorMatch,
          'circle-opacity': 0, // initially hidden
          'circle-stroke-width': 0,
          'circle-stroke-color': '#fff'
        },
        filter: ['==', 'id', -1] // show none initially
      })
    })

    return () => { map.remove(); mapRef.current = null }
  }, [geojson])

  // Map interactions based on step
  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded() || !geojson) return
    const map = mapRef.current

    // Restore default paint props before step specific changes
    if (activeStep !== 3 && activeStep !== 4 && activeStep !== 5) {
      map.setPaintProperty('buildings-points', 'circle-opacity', 0.8)
      map.setPaintProperty('buildings-points', 'circle-stroke-width', 0)
    }

    if (activeStep === 0) {
      // Step 1: Blank map
      map.setFilter('buildings-points', ['==', 'name', 'none'])
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: 1500 })
    }
    else if (activeStep === 1) {
      // Step 2: Progressively show by dynasty timeline using GSAP fake proxy
      const proxy = { idx: 0 }
      const orderedDynasties = DYNASTY_CONFIG.map(d => d.dynasty)

      gsap.to(proxy, {
        idx: orderedDynasties.length - 1,
        duration: 2,
        ease: 'none',
        onUpdate: () => {
          const currentIdx = Math.floor(proxy.idx)
          const visibleDynasties = orderedDynasties.slice(0, currentIdx + 1)
          if (mapRef.current?.getLayer('buildings-points')) {
            mapRef.current.setFilter('buildings-points', ['in', ['get', 'dynasty'], ['literal', visibleDynasties]])
            mapRef.current.setPaintProperty('buildings-points', 'circle-color', [
              'match', ['get', 'dynasty'],
              ...DYNASTY_CONFIG.flatMap(d => [d.dynasty, d.color]),
              '#C9A84C'
            ])
            mapRef.current.setPaintProperty('buildings-points', 'circle-opacity', 0.8)
          }
        }
      })
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: 1000 })
    }
    else if (activeStep === 2) {
      // Step 3: Highlight Ming/Qing
      map.setFilter('buildings-points', ['!=', 'name', '']) // all points
      map.setPaintProperty('buildings-points', 'circle-opacity', [
        'match', ['get', 'dynasty'],
        ['明', '清'], 0.9,
        0.15
      ])
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: 1000 })
      drawDonutChart()
    }
    else if (activeStep === 3) {
      // Step 4: Extinguish random points
      map.setFilter('buildings-points', ['!=', 'name', ''])

      // Simulate random survival
      const surviveIds = geojson.features
        .filter(() => Math.random() > 0.6)
        .map((f) => f.properties.name)

      map.setPaintProperty('buildings-points', 'circle-opacity', [
        'match', ['get', 'name'],
        surviveIds, [
          'interpolate', ['linear'], ['zoom'],
          3, 0.4,
          8, 0.8
        ],
        0 // extinguish the rest
      ])
      map.setPaintProperty('buildings-points', 'circle-color', '#B8472A') // Destruction red
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: 800 })
    }
    else if (activeStep === 4) {
      // Step 5: All 861 gold
      map.setFilter('buildings-points', ['!=', 'name', ''])
      map.setPaintProperty('buildings-points', 'circle-opacity', 0.85)
      map.setPaintProperty('buildings-points', 'circle-color', '#C9A84C')
      map.setPaintProperty('buildings-points', 'circle-stroke-width', 0.5)
      map.easeTo({ center: CHINA_CENTER, zoom: CHINA_ZOOM, duration: 1500 })
    }
    else if (activeStep === 5) {
      // Step 6: Shanxi zoom
      map.setFilter('buildings-points', ['!=', 'name', ''])
      map.setPaintProperty('buildings-points', 'circle-opacity', 0.85)
      map.setPaintProperty('buildings-points', 'circle-color', '#C9A84C')
      map.flyTo({ center: SHANXI_CENTER, zoom: 6, duration: 2500, essential: true })
    }

  }, [activeStep, geojson])

  // Donut Chart logic for Step 3
  const drawDonutChart = useCallback(() => {
    if (!timelineData || !chartRef.current || activeStep !== 2) return
    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    const width = 240, height = 240, radius = Math.min(width, height) / 2
    svg.attr('viewBox', `0 0 ${width} ${height}`)

    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`)

    let mqCount = 0
    let otherCount = 0
    timelineData.timeline.forEach((t) => {
      if (MING_QING.has(t.dynasty)) mqCount += t.count
      else otherCount += t.count
    })

    const data = [
      { label: '明清', count: mqCount, color: '#C9A84C' },
      { label: '其他', count: otherCount, color: '#9C7A4F' }
    ]

    const pie = d3.pie<{ label: string; count: number; color: string }>().value(d => d.count).sort(null)
    const arc = d3.arc<d3.PieArcDatum<{ label: string; count: number; color: string }>>()
      .innerRadius(radius * 0.65)
      .outerRadius(radius * 0.9)

    const arcs = g.selectAll('path')
      .data(pie(data))
      .enter().append('path')
      .attr('fill', d => d.data.color)
      .attr('d', arc)
      .attr('stroke', 'var(--bg-card)')
      .attr('stroke-width', '2px')
      .style('opacity', 0)

    arcs.transition().duration(800).style('opacity', 0.9).attrTween('d', function (d) {
      const i = d3.interpolate(d.startAngle + 0.1, d.endAngle)
      return function (t) {
        d.endAngle = i(t)
        return arc(d)!
      }
    })

    // Center text
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.2em')
      .style('font-family', 'var(--font-mono)')
      .style('font-size', '1.8rem')
      .style('fill', 'var(--accent-gold)')
      .style('font-weight', 'bold')
      .text('83%')

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.5em')
      .style('font-family', 'var(--font-sans)')
      .style('font-size', '0.75rem')
      .style('fill', 'var(--text-secondary)')
      .text('明清遗存比例')

  }, [timelineData, activeStep])

  // Setup GSAP Triggers
  useEffect(() => {
    if (!containerRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('.ch1-title-main', {
        opacity: 0, y: 20, duration: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch1-title-main', start: 'top 85%' }
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch1-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 60%',
          end: 'bottom 40%',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })

        // Fade in/out for narrative text
        gsap.to(step, {
          opacity: 1,
          duration: 0.5,
          scrollTrigger: {
            trigger: step,
            start: 'top 70%',
            end: 'bottom 30%',
            toggleActions: 'play reverse play reverse'
          }
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', borderTop: '1px solid var(--border)' }}>
      {/* HEADER */}
      <div className="ch1-title-main" style={{ padding: '6rem 6% 3rem' }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', fontSize: '2rem' }}>
          第一章：时间的沉淀
        </h2>
      </div>

      {/* BODY */}
      <div style={{ display: 'flex', minHeight: `${STEPS.length * 90}vh`, position: 'relative' }}>

        {/* LEFT: Mapbox (55%) */}
        <div style={{
          width: '55%', position: 'sticky', top: 0, height: '100vh',
          padding: '2rem 1rem 2rem 3rem'
        }}>
          <div style={{
            width: '100%', height: '100%', borderRadius: 'var(--radius)',
            overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--border)', background: 'var(--bg-map)'
          }}>
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
            <div className="map-credit" style={{ position: 'absolute', bottom: 10, right: 10 }}>底图审图号：GS(2024)0650</div>
          </div>
        </div>

        {/* RIGHT: Narrative Panel (45%) */}
        <div style={{ width: '45%', padding: '0 5% 0 3%' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch1-step" style={{
              minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center',
              opacity: 0.15 // Handled by gsap toggle
            }}>
              <div className="glass-card" style={{
                position: 'relative',
                padding: '2.5rem'
              }}>
                <div style={{
                  marginBottom: '1rem'
                }}>
                  <span className="stamp-icon">阶段 0{i + 1}</span>
                </div>
                <p style={{
                  fontFamily: 'var(--font-serif)', fontSize: '1.25rem', color: 'var(--text-primary)',
                  lineHeight: 1.8, margin: 0
                }}>
                  {step.text}
                </p>

                {/* Donut Chart Mount Point for Step 3 */}
                {i === 2 && (
                  <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
                    <svg ref={chartRef} style={{ width: '240px', height: '240px' }} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
