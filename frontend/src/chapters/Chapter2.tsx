import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN, CHINA_CENTER, CHINA_ZOOM, MAP_STYLE, TYPE_COLORS } from '../config/map'

gsap.registerPlugin(ScrollTrigger)
mapboxgl.accessToken = MAPBOX_TOKEN

interface SpatialSummary {
  spatial_autocorrelation: { morans_i: number; p_value: number; conclusion: string }
  river_distance_distribution: Record<string, number>
  elevation_distribution: Record<string, number>
  elevation_stats: { mean: number; median: number }
  precip_stats: { mean: number; median: number }
}

export default function Chapter2() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [summary, setSummary] = useState<SpatialSummary | null>(null)
  const [geojson, setGeojson] = useState<any>(null)
  const [heatOpacity, setHeatOpacity] = useState(0)
  const [pointOpacity, setPointOpacity] = useState(1)

  useEffect(() => {
    Promise.all([
      fetch('/data/chapter2/spatial_summary.json').then(r => r.json()),
      fetch('/data/buildings_points.geojson').then(r => r.json()),
    ]).then(([s, g]) => {
      setSummary(s)
      setGeojson(g)
    }).catch(console.error)
  }, [])

  // Mapbox 初始化 + 图层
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

      // 建筑点数据源
      map.addSource('buildings', { type: 'geojson', data: geojson })

      // 热力图层
      map.addLayer({
        id: 'buildings-heat',
        type: 'heatmap',
        source: 'buildings',
        paint: {
          'heatmap-weight': 1,
          'heatmap-intensity': 1.5,
          'heatmap-radius': 25,
          'heatmap-opacity': 0,
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(237,230,211,0)',
            0.2, 'rgba(201,168,76,0.3)',
            0.4, 'rgba(156,122,79,0.5)',
            0.6, 'rgba(184,71,42,0.6)',
            0.8, 'rgba(184,71,42,0.8)',
            1, 'rgba(184,71,42,1)',
          ],
        },
      })

      // 散点图层
      map.addLayer({
        id: 'buildings-points',
        type: 'circle',
        source: 'buildings',
        paint: {
          'circle-radius': 3.5,
          'circle-color': [
            'match', ['get', 'bld_type'],
            '皇宫', TYPE_COLORS['皇宫'],
            '官府', TYPE_COLORS['官府'],
            '民居', TYPE_COLORS['民居'],
            '桥梁', TYPE_COLORS['桥梁'],
            '#C9A84C',
          ],
          'circle-opacity': 0.85,
          'circle-stroke-width': 0.5,
          'circle-stroke-color': 'rgba(61,43,31,0.3)',
        },
      })
    })

    return () => { map.remove(); mapRef.current = null }
  }, [geojson])

  // 热力/散点透明度切换
  useEffect(() => {
    if (!mapRef.current) return
    const map = mapRef.current
    if (map.getLayer('buildings-heat')) {
      map.setPaintProperty('buildings-heat', 'heatmap-opacity', heatOpacity)
    }
    if (map.getLayer('buildings-points')) {
      map.setPaintProperty('buildings-points', 'circle-opacity', pointOpacity)
    }
  }, [heatOpacity, pointOpacity])

  // GSAP ScrollTrigger
  useEffect(() => {
    if (!containerRef.current || !summary) return
    const ctx = gsap.context(() => {
      gsap.from('.ch2-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch2-title', start: 'top 80%' },
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch2-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => {
            setActiveStep(i)
            // 步骤联动
            if (i === 0) { setPointOpacity(0.85); setHeatOpacity(0) }
            if (i === 1) { setPointOpacity(0.2); setHeatOpacity(0.8) } // 热力图
            if (i === 2) { setPointOpacity(0.85); setHeatOpacity(0) } // 回到散点
            if (i === 3) { setPointOpacity(0.85); setHeatOpacity(0) }
          },
          onEnterBack: () => {
            setActiveStep(i)
            if (i === 0) { setPointOpacity(0.85); setHeatOpacity(0) }
            if (i === 1) { setPointOpacity(0.2); setHeatOpacity(0.8) }
            if (i === 2) { setPointOpacity(0.85); setHeatOpacity(0) }
            if (i === 3) { setPointOpacity(0.85); setHeatOpacity(0) }
          },
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [summary])

  const moranI = summary?.spatial_autocorrelation?.morans_i ?? 0
  const moranConc = summary?.spatial_autocorrelation?.conclusion ?? ''

  const STEPS = [
    {
      title: '建筑的地理图谱',
      text: '861 座古建筑散落在中国大地上。它们并非均匀分布——东南沿海密集，西北内陆稀疏。地理，是建筑存亡的第一道筛选。',
    },
    {
      title: '聚集还是分散？',
      text: `空间自相关分析（Moran's I = ${moranI.toFixed(3)}）表明，建筑分布呈现「${moranConc}」模式。也就是说，留存至今的古建筑倾向于扎堆出现——这背后是文化圈、行政区划和河流水系的力量。`,
    },
    {
      title: '河流的选择',
      text: '古建筑更倾向于靠近河流。这不是巧合——河流提供交通、灌溉和防御之便，是文明的动脉，也是建筑的摇篮。',
    },
    {
      title: '海拔的印记',
      text: `现存古建筑的平均海拔约 ${Math.round(summary?.elevation_stats?.mean ?? 300)}m。绝大多数分布在平原和丘陵地带（海拔 500m 以下），高原地区的建筑极为稀少——恶劣的自然环境加速了它们的消亡。`,
    },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      {/* 章节标题 */}
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-blue)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-blue)', paddingLeft: '0.75rem',
          }}>第二章</span>
          <h2 className="ch2-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            山河的选择
          </h2>
        </div>
        <p style={{
          maxWidth: '520px', color: 'var(--text-secondary)', lineHeight: 1.9,
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
        }}>
          地理环境如何塑造建筑的生存？河流、山脉、气候<br/>
          ——山河不语，却为古建筑的命运写下了注脚。
        </p>
      </div>

      {/* 主体 */}
      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        {/* 左侧叙事 */}
        <div style={{ width: '35%', padding: '3rem 3% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch2-step" style={{
              minHeight: '75vh', display: 'flex', flexDirection: 'column',
              justifyContent: 'center', padding: '2rem 0',
              transition: 'opacity 0.4s ease',
              opacity: Math.abs(activeStep - i) <= 1 ? 1 : 0.2,
            }}>
              <h3 style={{
                fontFamily: 'var(--font-serif)', color: 'var(--title-gold)',
                marginBottom: '0.8rem', fontSize: '1.25rem',
              }}>{step.title}</h3>
              <p style={{
                color: 'var(--text-secondary)', lineHeight: 1.9,
                fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
              }}>{step.text}</p>
            </div>
          ))}
        </div>

        {/* 右侧固定地图 */}
        <div style={{
          width: '65%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
        }}>
          <div style={{
            width: '100%', height: '85vh', position: 'relative',
            borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
          }}>
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
            <canvas ref={canvasRef} style={{
              position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
              pointerEvents: 'none',
            }} />
            <div className="map-credit">底图审图号：GS(2024)0650 · 数据来源：自然资源部</div>
            {/* 图例 */}
            <div style={{
              position: 'absolute', bottom: '2rem', left: '0.8rem',
              background: 'rgba(245,239,224,0.92)', borderRadius: 'var(--radius-sm)',
              padding: '0.5rem 0.7rem', fontSize: '0.65rem', color: 'var(--text-secondary)',
            }}>
              <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.3rem' }}>
                {Object.entries(TYPE_COLORS).map(([t, c]) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: c }} /> {t}
                  </div>
                ))}
              </div>
              {heatOpacity > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.2rem' }}>
                  <div style={{
                    width: 60, height: 6, borderRadius: 3,
                    background: 'linear-gradient(90deg, rgba(201,168,76,0.3), rgba(184,71,42,1))',
                  }} />
                  <span>核密度</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
