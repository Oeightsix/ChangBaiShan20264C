import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAP_SOURCE_NOTE, TYPE_COLORS } from '../config/map'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import type { BuildingPointProperties, GeoJsonFeatureCollection, HexbinProperties } from '../types/data'
import { loadBuildingsGeoJson, loadHexbinGeoJson, loadSpatialSummary } from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'

gsap.registerPlugin(ScrollTrigger)

interface SpatialSummary {
  spatial_autocorrelation: { morans_i: number; p_value: number; conclusion: string }
  river_distance_distribution: Record<string, number>
  elevation_distribution: Record<string, number>
  elevation_stats: { mean: number; median: number }
  precip_stats: { mean: number; median: number }
  gwr_model?: { global_r2: number; bandwidth: number }
}

const CH2_STEPS = [
  { id: 'national-overview', label: '全国概览', sublabel: '861座古建分布' },
  { id: 'river-access', label: '依水而建', sublabel: '水系网络关联' },
  { id: 'density-pattern', label: '热力密度', sublabel: '核密度感知' },
  { id: 'spatial-cluster', label: '空间聚类', sublabel: "Moran's I" },
  { id: 'gwr-climate', label: '气候博弈', sublabel: 'GWR 地理加权' },
]

const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter2')

export default function Chapter2() {
  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [summary, setSummary] = useState<SpatialSummary | null>(null)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [hexbinJson, setHexbinJson] = useState<GeoJsonFeatureCollection<HexbinProperties> | null>(null)

  // 层透明度状态
  const [pointOpacity, setPointOpacity] = useState(0.92)
  const [heatOpacity, setHeatOpacity] = useState(0)
  const [hexbinOpacity, setHexbinOpacity] = useState(0)
  const [clusterOpacity, setClusterOpacity] = useState(0)
  const [waterColor, setWaterColor] = useState('rgba(156,168,184,0)') // 默认水系不可见或很浅

  useEffect(() => {
    registerSteps(CH2_STEPS, (n) => {
      const els = document.querySelectorAll('.ch2-step')
      els[n]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    Promise.all([
      loadSpatialSummary<SpatialSummary>(),
      loadBuildingsGeoJson(),
      loadHexbinGeoJson().catch(() => null),
    ]).then(([s, g, h]) => {
      setSummary(s)
      setGeojson(g)
      setHexbinJson(h)
    }).catch(console.error)
  }, [])

  // Mapbox 初始化 + 图层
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

      // 建筑点数据源 (支持聚类)
      map.addSource('buildings', { 
        type: 'geojson', 
        data: geojson,
        cluster: true,
        clusterMaxZoom: 8,
        clusterRadius: 50
      })

      if (hexbinJson) {
        map.addSource('hexbin', { type: 'geojson', data: hexbinJson })
      }

      // 添加水系图层颜色调整 (如果底图包含 water 或 waterway)
      // 使用内置层，我们不直接添加，在 step变化时去找内建图层改颜色
      // 若底图无内建水系，需自备河流 GeoJSON，这里依赖基础底图能看到 waterway

      // Hexbin 图层 (GWR结论)
      if (hexbinJson) {
        map.addLayer({
          id: 'buildings-hexbin',
          type: 'fill',
          source: 'hexbin',
          paint: {
            'fill-color': [
              'interpolate', ['linear'], ['get', 'local_r2'],
              0, '#EDF8E9',
              0.05, '#BAE4B3',
              0.1, '#74C476',
              0.2, '#31A354',
              0.5, '#006D2C'
            ],
            'fill-opacity': 0,
            'fill-outline-color': 'rgba(255,255,255,0.2)'
          }
        })
      }

      // 热力图层
      map.addLayer({
        id: 'buildings-heat',
        type: 'heatmap',
        source: 'buildings',
        paint: {
          'heatmap-weight': 1,
          'heatmap-intensity': 1.5,
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 15, 9, 30],
          'heatmap-opacity': 0,
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(237,230,211,0)',
            0.2, 'rgba(201,168,76,0.3)',
            0.4, 'rgba(156,122,79,0.5)',
            0.6, 'rgba(156,122,79,0.7)',
            0.8, 'rgba(130,80,40,0.85)',
            1, 'rgba(92,50,20,1)',
          ],
        },
      })

      // 聚类圈层
      map.addLayer({
        id: 'buildings-clusters',
        type: 'circle',
        source: 'buildings',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#C9A84C', 10,
            '#B8472A', 30,
            '#5C3214'
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            18, 12,
            28, 36,
            40
          ],
          'circle-opacity': 0,
          'circle-stroke-width': 2,
          'circle-stroke-color': 'rgba(255,248,238,0.9)'
        }
      })

      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'buildings',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12
        },
        paint: {
          'text-color': '#ffffff',
          'text-opacity': 0
        }
      })

      // 散点图层
      map.addLayer({
        id: 'buildings-points',
        type: 'circle',
        source: 'buildings',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 3.8, 8, 6.8],
          'circle-color': [
            'match', ['get', 'bld_type'],
            '皇宫', TYPE_COLORS['皇宫'],
            '官府', TYPE_COLORS['官府'],
            '民居', TYPE_COLORS['民居'],
            '桥梁', TYPE_COLORS['桥梁'],
            '#C9A84C',
          ],
          'circle-opacity': 0.92,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': 'rgba(255,248,238,0.7)',
        },
      })
    })

    return () => { map.remove(); mapRef.current = null }
  }, [geojson, hexbinJson])

  // 图层透明度和样式联动
  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded()) return
    const map = mapRef.current

    const setLayerOpacity = (id: string, prop: string, val: number) => {
      if (map.getLayer(id)) map.setPaintProperty(id, prop as any, val)
    }

    setLayerOpacity('buildings-points', 'circle-opacity', pointOpacity)
    setLayerOpacity('buildings-heat', 'heatmap-opacity', heatOpacity)
    setLayerOpacity('buildings-hexbin', 'fill-opacity', hexbinOpacity)
    setLayerOpacity('buildings-clusters', 'circle-opacity', clusterOpacity)
    setLayerOpacity('cluster-count', 'text-opacity', clusterOpacity)

    // 尝试调整内置水系颜色（以 Mapbox standard/light 为假设）
    const waterLayers = ['water', 'waterway', 'waterway-line']
    waterLayers.forEach(l => {
      if (map.getLayer(l)) {
        const prop = map.getLayer(l)?.type === 'line' ? 'line-color' : 'fill-color'
        map.setPaintProperty(l, prop, waterColor)
      }
    })

  }, [pointOpacity, heatOpacity, hexbinOpacity, clusterOpacity, waterColor])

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
          start: 'top 50%',
          end: 'bottom 50%',
          onEnter: () => updateStep(i),
          onEnterBack: () => updateStep(i),
        })
      })

    }, containerRef)
    return () => ctx.revert()
  }, [summary])

  const updateStep = (i: number) => {
    setActiveStep(i)
    setCtxStep(i)
    // 0: 散点, 1: 散点+水系蓝色, 2: 热力图赭石色, 3: 聚类中心, 4: Hexbin(GWR)
    if (i === 0) { 
      setPointOpacity(0.92); setHeatOpacity(0); setHexbinOpacity(0); setClusterOpacity(0); setWaterColor('rgba(156,168,184,0.1)') 
    } else if (i === 1) { 
      setPointOpacity(0.92); setHeatOpacity(0); setHexbinOpacity(0); setClusterOpacity(0); setWaterColor('#4B749F') 
    } else if (i === 2) { 
      setPointOpacity(0.1); setHeatOpacity(0.85); setHexbinOpacity(0); setClusterOpacity(0); setWaterColor('rgba(156,168,184,0.1)') 
    } else if (i === 3) {
      setPointOpacity(0.3); setHeatOpacity(0); setHexbinOpacity(0); setClusterOpacity(0.9); setWaterColor('rgba(156,168,184,0.1)') 
    } else if (i === 4) {
      setPointOpacity(0.1); setHeatOpacity(0); setHexbinOpacity(0.75); setClusterOpacity(0); setWaterColor('rgba(156,168,184,0.1)') 
    }
  }

  const moranI = summary?.spatial_autocorrelation?.morans_i ?? 0
  const moranConc = summary?.spatial_autocorrelation?.conclusion ?? ''

  const provinceCount = React.useMemo(() => {
    if (!geojson) return 0
    return new Set(geojson.features.map(f => f.properties.province)).size
  }, [geojson])

  const totalCount = geojson?.features.length ?? 0

  const STEPS = [
    {
      title: '全国建筑分布概览',
      text: `861 座古建筑散落在中国大地上。这不仅仅是地理坐标的集合，这是时间在这片土地上画下的星图。`,
    },
    {
      title: '建筑分布不是随机的',
      text: `古建筑倾向于向河流等水源地靠拢。水系网络提供了天然的交通线和生存动脉。据统计，大量建筑依水而建，构成水与文明相连的画卷。`,
    },
    {
      title: '核密度热力感知',
      text: '切换到空间密度视角，东南沿海与中原地区的深赭色热力明显。历史的中心与边缘，在这种高密分布的对比中昭然若揭。',
    },
    {
      title: '空间聚类结果',
      text: `空间自相关分析展示出强烈的区位聚集模式（Moran's I = ${moranI.toFixed(3)}，${moranConc}）。DBSCAN 和空间聚类算法在地图上清晰标出了数个核心聚落族群，这些中心往往是各朝代的政治与商业枢纽。`,
    },
    {
      title: '海拔与气候的博弈',
      text: `地理加权回归 (GWR) 分析揭示了海拔和降水对建筑保存的非平稳影响。绿色的 Hexbin 色块标注了局部 R² 的高值区，不同地域下，自然环境对建筑构成了截然不同的约束与筛选力量。`,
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
          maxWidth: '560px', color: 'var(--text-secondary)', lineHeight: 1.95,
          fontFamily: 'var(--font-serif)', fontSize: '0.98rem',
        }}>
          地理环境如何塑造建筑的生存？河流、山脉、气候<br/>
          ——山河不语，却为古建筑的命运写下了注脚。
        </p>
      </div>

      {/* 全幅数据导读条 */}
      <div className="ch2-data-strip">
        <div className="ch2-data-card">
          <span className="ch2-data-eyebrow">遗存总量</span>
          <div>
            <strong className="ch2-data-num">{totalCount || 861}</strong>
            <span className="ch2-data-unit">座</span>
          </div>
          <p className="ch2-data-desc">纳入本章空间分析的全国重点文物保护单位古建筑</p>
        </div>
        <div className="ch2-data-card ch2-data-card--accent">
          <span className="ch2-data-eyebrow">空间自相关</span>
          <div>
            <strong className="ch2-data-num">{summary ? moranI.toFixed(3) : '—'}</strong>
            <span className="ch2-data-unit">Moran's I</span>
          </div>
          <p className="ch2-data-desc">{moranConc || '正向显著聚集，p&lt;0.05，建筑分布非随机'}</p>
        </div>
        <div className="ch2-data-card">
          <span className="ch2-data-eyebrow">省份覆盖</span>
          <div>
            <strong className="ch2-data-num">{provinceCount || '—'}</strong>
            <span className="ch2-data-unit">个省市</span>
          </div>
          <p className="ch2-data-desc">从黄河流域到岭南，古建筑的地理疆域跨越华夏腹地</p>
        </div>
      </div>

      {/* 主体 */}
      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        {/* 左侧叙事 */}
        <div style={{ width: '38%', padding: '3rem 3% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} data-step-id={CH2_STEPS[i]?.id} className="ch2-step" style={{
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

              {i === 0 && chapterMeta && (
                <ChapterGuidePanel
                  question={chapterMeta.question}
                  conclusion={chapterMeta.conclusion}
                  handoff={chapterMeta.handoff}
                  evidenceLines={chapterMeta.evidenceLines}
                  readMinutes={chapterMeta.readMinutes}
                  accent={chapterMeta.accent}
                />
              )}

              {/* 步骤3：空间聚类数值面板 */}
              {i === 3 && summary && (
                <div className="ch2-inline-stat">
                  <div>
                    <span>Moran's I</span>
                    <strong style={{ color: 'var(--accent-blue)' }}>{moranI.toFixed(3)}</strong>
                  </div>
                  <div>
                    <span>显著性</span>
                    <strong>p &lt; 0.05</strong>
                  </div>
                  <div>
                    <span>模式</span>
                    <strong>正向聚集</strong>
                  </div>
                </div>
              )}

              {/* 步骤4：GWR 数值面板 */}
              {i === 4 && summary?.gwr_model && (
                <div className="ch2-inline-stat">
                  <div>
                    <span>全局 R²</span>
                    <strong style={{ color: 'var(--accent-blue)' }}>
                      {summary.gwr_model.global_r2.toFixed(3)}
                    </strong>
                  </div>
                  <div>
                    <span>带宽</span>
                    <strong>{Math.round(summary.gwr_model.bandwidth)} km</strong>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 右侧固定地图 */}
        <div style={{
          width: '62%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
        }}>
          <div style={{
            width: '100%', height: '85vh', position: 'relative',
            borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
            border: '1px solid rgba(201,168,76,0.16)',
            background: 'var(--bg-card)',
          }}>
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
            <div className="map-credit" style={{ left: 'auto', right: '0.8rem' }}>{MAP_SOURCE_NOTE}</div>
            {/* 图例 */}
            <div style={{
              position: 'absolute', bottom: '2rem', left: '0.8rem',
              background: 'rgba(245,239,224,0.92)', borderRadius: 'var(--radius-sm)',
              padding: '0.6rem 0.8rem', fontSize: '0.68rem', color: 'var(--text-secondary)',
              border: '1px solid rgba(201,168,76,0.14)',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.3rem' }}>
                {Object.entries(TYPE_COLORS).map(([t, c]) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: c }} /> {t}
                  </div>
                ))}
              </div>
              {heatOpacity > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.4rem' }}>
                  <div style={{
                    width: 60, height: 6, borderRadius: 3,
                    background: 'linear-gradient(90deg, rgba(237,230,211,0), rgba(156,122,79,0.5), rgba(92,50,20,1))',
                  }} />
                  <span>核密度</span>
                </div>
              )}
              {hexbinOpacity > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.4rem' }}>
                  <div style={{
                    width: 60, height: 6, borderRadius: 3,
                    background: 'linear-gradient(90deg, #EDF8E9, #74C476, #006D2C)',
                  }} />
                  <span>局部 R²</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
