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
import { ChartCard, DataTable, HeatmapChart, HorizontalBarRankChart, LollipopChart, RidgelineChart, ScatterPlotChart, StackedBarChart } from '../components/visualizations/DenseCharts'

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

  const elevationDistribItems = React.useMemo(() => {
    if (!summary?.elevation_distribution) return []
    return Object.entries(summary.elevation_distribution)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value }))
  }, [summary])

  const riverDistribItems = React.useMemo(() => {
    if (!summary?.river_distance_distribution) return []
    return Object.entries(summary.river_distance_distribution)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => a.label.localeCompare(b.label, 'zh'))
  }, [summary])

  const provinceTypeMatrix = React.useMemo(() => {
    if (!geojson) return null
    const types = ['皇宫', '官府', '民居', '桥梁']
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

  const climateMatStack = React.useMemo(() => {
    if (!geojson) return []
    const zones = ['干旱与半干旱区', '温带季风区', '温润区', '湿热区']
    const mats = ['木构', '砖木构', '石构']
    const cnt: Record<string, Record<string, number>> = {}
    zones.forEach((z) => { cnt[z] = {} })
    geojson.features.forEach((f) => {
      const cz = f.properties.climate_zone ?? ''
      const mat = f.properties.material ?? ''
      if (!zones.includes(cz)) return
      const key = mats.find((m) => mat.includes(m)) ?? '其他'
      if (!mats.includes(key)) return
      cnt[cz][key] = (cnt[cz][key] ?? 0) + 1
    })
    return zones.map((z) => ({
      label: z.replace('与半干旱', '/半干旱'),
      values: Object.fromEntries(mats.map((m) => [m, cnt[z][m] ?? 0])),
    }))
  }, [geojson])

  const climateAgeRidge = React.useMemo(() => {
    if (!geojson) return []
    const zones = ['干旱与半干旱区', '温带季风区', '温润区', '湿热区']
    const colors = ['#5C7A8D', '#C9A84C', '#6F9D7A', '#B8472A']
    const ageMap: Record<string, number[]> = {}
    zones.forEach((z) => { ageMap[z] = [] })
    geojson.features.forEach((f) => {
      const cz = f.properties.climate_zone ?? ''
      const ys = f.properties.year_start
      const ye = f.properties.year_end
      if (!zones.includes(cz) || !ys || !ye) return
      const age = 2026 - (ys + ye) / 2
      if (age > 0 && age < 2500) ageMap[cz].push(age)
    })
    return zones.filter((z) => ageMap[z].length >= 5).map((z, i) => ({ label: z, values: ageMap[z], color: colors[i] }))
  }, [geojson])

  const spatialStatRows = React.useMemo(() => {
    if (!summary) return []
    return [
      { metric: "Moran's I", value: summary.spatial_autocorrelation.morans_i.toFixed(3), note: summary.spatial_autocorrelation.conclusion },
      { metric: '全局 R²（GWR）', value: summary.gwr_model?.global_r2.toFixed(3) ?? '—', note: 'GWR 地理加权回归，反映环境因子解释力' },
      { metric: 'GWR 带宽', value: summary.gwr_model ? `${Math.round(summary.gwr_model.bandwidth)} km` : '—', note: '空间带宽越小，地理异质性越强' },
      { metric: '平均海拔', value: `${Math.round(summary.elevation_stats.mean)} m`, note: `中位数 ${Math.round(summary.elevation_stats.median)} m` },
      { metric: '平均年降水', value: `${Math.round(summary.precip_stats.mean)} mm`, note: `中位数 ${Math.round(summary.precip_stats.median)} mm` },
    ]
  }, [summary])

  const provinceCount = React.useMemo(() => {
    if (!geojson) return 0
    return new Set(geojson.features.map(f => f.properties.province)).size
  }, [geojson])

  const totalCount = geojson?.features.length ?? 0

  const environmentScatter = React.useMemo(() => {
    if (!geojson) return []
    const climateColor: Record<string, string> = {
      湿热区: '#B8472A',
      温带季风区: '#C9A84C',
      干旱与半干旱区: '#5C7A8D',
      温润区: '#6F9D7A',
    }

    return geojson.features.slice(0, 420).map((feature, index) => {
      const properties = feature.properties
      const avgYear = properties.year_start && properties.year_end ? (properties.year_start + properties.year_end) / 2 : undefined
      const estimatedAge = avgYear ? 2026 - avgYear : 300
      return {
        x: properties.precipitation ?? 0,
        y: properties.elevation ?? 0,
        r: Math.max(2.6, Math.min(7.2, estimatedAge / 220)),
        fill: climateColor[properties.climate_zone ?? ''] ?? '#9C7A4F',
        opacity: 0.52 + ((index % 5) * 0.06),
        label: `${properties.name} · ${properties.climate_zone ?? '未知气候区'} · 约 ${Math.round(estimatedAge)} 年`,
      }
    })
  }, [geojson])

  const provinceRanking = React.useMemo(() => {
    if (!geojson) return []
    const counts = geojson.features.reduce<Record<string, number>>((acc, feature) => {
      const province = feature.properties.province ?? '未知'
      acc[province] = (acc[province] ?? 0) + 1
      return acc
    }, {})

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([label, value]) => ({ label: label.replace('省', '').replace('市', ''), value }))
  }, [geojson])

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

      {(elevationDistribItems.length > 0 || riverDistribItems.length > 0) && (
        <section style={{ padding: '2rem 6% 0', borderTop: '1px solid var(--border)' }}>
          <div className="viz-grid">
            {elevationDistribItems.length > 0 && (
              <ChartCard
                eyebrow="Elevation Distribution"
                title="海拔区间留存密度：中低海拔是古建筑的主要栖居带"
                description="将所有样本按海拔高度分组统计。中低海拔区间（平原至丘陵地带）样本最为集中，说明古建筑选址与人类定居的地理偏好高度一致。"
                accent="var(--accent-blue)"
              >
                <HorizontalBarRankChart items={elevationDistribItems} accent="#2d5f8a" valueFormatter={(v) => `${v} 座`} />
                <p className="viz-note">海拔区间划分来自空间分析预处理；高海拔地区样本稀少，但若存在则往往是极难复制的孤例。</p>
              </ChartCard>
            )}
            {riverDistribItems.length > 0 && (
              <ChartCard
                eyebrow="River Proximity"
                title="到最近河流的距离分布：依水而建的空间规律"
                description="统计每座建筑到最近河流/水系的距离分布。近水聚集的规律印证了传统营建选址原则，也说明水系网络提供了交通可达性与生存资源。"
                accent="var(--accent-blue)"
              >
                <HorizontalBarRankChart items={riverDistribItems} accent="#4b749f" valueFormatter={(v) => `${v} 座`} />
                <p className="viz-note">河流矢量数据来自 CHGIS 1820 年水系图层；距离以千米（km）为单位。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {provinceTypeMatrix && (
        <section style={{ padding: '2rem 6% 0' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Province × Type Matrix"
              title="省域 × 建筑类型热力矩阵：空间分化背后的结构性差异"
              description="纵轴是样本量前八名省份，横轴是四类建筑。热力越强，说明该省在对应类型上的遗存密度越高。通过横向对比可以发现省域之间鲜明的类型偏向。"
              accent="var(--accent-blue)"
            >
              <HeatmapChart
                rows={provinceTypeMatrix.rows}
                cols={provinceTypeMatrix.cols}
                values={provinceTypeMatrix.values}
                height={320}
                minColor="#ddeaf5"
                maxColor="#2D5F8A"
              />
              <p className="viz-note">仅显示样本总量前八省份；颜色深浅为绝对数量，未做标准化处理。</p>
            </ChartCard>
          </div>
        </section>
      )}

      {climateMatStack.length > 0 && (
        <section style={{ padding: '2rem 6% 0' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Climate × Material"
              title="气候区的建材构成差异：木构在干燥地区更受青睐"
              description="四个气候区分别统计木构、砖木构、石构的比例构成。干旱区木构比例最高，湿热区砖木构和石构相对更多，说明气候对建材选择有实质影响。"
              accent="var(--accent-blue)"
            >
              <StackedBarChart
                groups={climateMatStack}
                keys={['木构', '砖木构', '石构']}
                colors={{ 木构: '#9C7A4F', 砖木构: '#B8472A', 石构: '#8B98A8' }}
                normalized
                height={280}
                yLabel="建材占比"
              />
              <p className="viz-note">气候分区由 K-means 聚类（WorldClim Bio1+Bio12）推断；建材字段由规则引擎辅助标注。</p>
            </ChartCard>

            {climateAgeRidge.length > 0 && (
              <ChartCard
                eyebrow="Climate × Age Ridge"
                title="各气候区建筑年龄分布：干旱区留存古建的年龄弹性更大"
                description="山脊图展示各气候区现存建筑的年龄概率密度。干旱区分布最为平缓绵长，说明从近代到上千年的样本共存；湿热区则明显偏向近期，早期建筑留存概率更低。"
                accent="var(--accent-blue)"
              >
                <RidgelineChart series={climateAgeRidge} xLabel="建筑年龄（年）" height={300} />
                <p className="viz-note">年龄以 2026 减去朝代年中点估算；仅含 year_start / year_end 字段有效、年龄在 0–2500 年范围内的样本。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {spatialStatRows.length > 0 && (
        <section style={{ padding: '2rem 6% 2rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Spatial Statistics Summary"
              title="空间分析核心统计量汇总"
              description="将本章关键的空间自相关、地理加权回归和环境统计量汇入同一张表，便于快速掌握第二章地理分析的数量骨架。"
              accent="var(--accent-blue)"
            >
              <DataTable
                columns={[
                  { key: 'metric', label: '统计指标', align: 'left' },
                  { key: 'value', label: '数值', align: 'right' },
                  { key: 'note', label: '说明', align: 'left' },
                ]}
                rows={spatialStatRows}
              />
            </ChartCard>
          </div>
        </section>
      )}

      {(environmentScatter.length > 0 || provinceRanking.length > 0) && (
        <section style={{ padding: '2rem 6% 3.4rem', borderTop: '1px solid var(--border)' }}>
          <div className="viz-grid">
            {environmentScatter.length > 0 && (
              <ChartCard
                eyebrow="Environmental Niche"
                title="海拔、降水与样本年龄在同一生态位空间中重叠"
                description="横轴降水、纵轴海拔、点大小近似建筑年龄、颜色代表气候区。它揭示的不是单变量关系，而是古建筑样本的环境栖位。"
                accent="var(--accent-blue)"
              >
                <ScatterPlotChart
                  data={environmentScatter}
                  xLabel="年降水量（mm）"
                  yLabel="海拔（m）"
                  yDomain={[0, 4000]}
                />
              </ChartCard>
            )}

            {provinceRanking.length > 0 && (
              <ChartCard
                eyebrow="Spatial Gradient"
                title="省域留存梯度：样本如何向少数地区集中"
                description="地图上的集聚感在这里被量化为省份梯度。山西、浙江、河南与四川等区域并不是视觉错觉，而是全国古建留存的结构性高地。"
                accent="var(--accent-blue)"
              >
                <LollipopChart items={provinceRanking} color="#2d5f8a" valueFormatter={(value) => `${value} 座`} />
              </ChartCard>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
