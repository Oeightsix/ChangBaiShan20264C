import React, { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAP_SOURCE_NOTE } from '../config/map'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import type {
  BuildingPointProperties,
  CaseStudyData,
  GeoJsonFeatureCollection,
  IrreplaceabilityData,
  MemoryLossData,
  PriorityMatrixData,
  RiskMapProperties,
  RiskSummary,
} from '../types/data'
import {
  loadBuildingsGeoJson,
  loadCaseStudies,
  loadIrreplaceabilityIndex,
  loadMemoryLossSimulation,
  loadPriorityMatrix,
  loadRiskMapGeoJson,
  loadRiskSummary,
} from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'

gsap.registerPlugin(ScrollTrigger)

const COLOR_GUOBAO = '#C9A84C'
const COLOR_CONTEXT = '#B8AA8E'
const COLOR_MEDIUM = '#D4A373'
const COLOR_HIGH = '#B8472A'
const COLOR_CRITICAL = '#7A1A0A'

const CH5_STEPS = [
  { id: 'risk-landscape', label: '风险前景', sublabel: '谁最可能先消失' },
  { id: 'priority-matrix', label: '优先级矩阵', sublabel: '风险 × 不可替代性' },
  { id: 'memory-collapse', label: '记忆收缩', sublabel: '前 N 样本失去后的缺口' },
  { id: 'fate-cases', label: '命运样本', sublabel: '跨章节情感锚点' },
  { id: 'decision-framework', label: '决策框架', sublabel: '先保护谁的可执行规则' },
]

const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter5')

interface EnrichedRiskProperties extends RiskMapProperties {
  batch?: string
  is_guobao?: boolean
  province?: string
  irreplaceability_score?: number
  priority_score?: number
  priority_level?: string
}

interface PriorityLookup {
  irreplaceability_score: number
  priority_score: number
  priority_level: string
}

function getRiskTone(level: string) {
  if (level.includes('极高')) return COLOR_CRITICAL
  if (level.includes('高')) return COLOR_HIGH
  if (level.includes('中')) return COLOR_MEDIUM
  return '#6B8E6B'
}

function buildPriorityLookup(priorityMatrix: PriorityMatrixData | null, irreplaceability: IrreplaceabilityData | null) {
  const lookup = new Map<string, PriorityLookup>()

  priorityMatrix?.points.forEach((item) => {
    lookup.set(item.name, {
      irreplaceability_score: item.irreplaceability_score,
      priority_score: item.priority_score,
      priority_level: item.priority_level,
    })
  })

  irreplaceability?.items.forEach((item) => {
    if (lookup.has(item.name)) return
    lookup.set(item.name, {
      irreplaceability_score: item.irreplaceability_score,
      priority_score: item.priority_score,
      priority_level: item.priority_level,
    })
  })

  return lookup
}

function quadrantLabel(risk: number, irreplaceability: number) {
  if (risk >= 70 && irreplaceability >= 70) return '高风险 × 高不可替代'
  if (risk >= 70) return '高风险 × 中低不可替代'
  if (irreplaceability >= 70) return '中低风险 × 高不可替代'
  return '中低风险 × 中低不可替代'
}

export default function Chapter5() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const popupRef = useRef<mapboxgl.Popup | null>(null)

  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()

  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<EnrichedRiskProperties> | null>(null)
  const [priorityMatrix, setPriorityMatrix] = useState<PriorityMatrixData | null>(null)
  const [irreplaceability, setIrreplaceability] = useState<IrreplaceabilityData | null>(null)
  const [memoryLoss, setMemoryLoss] = useState<MemoryLossData | null>(null)
  const [caseStudies, setCaseStudies] = useState<CaseStudyData | null>(null)

  useEffect(() => {
    registerSteps(CH5_STEPS, (n) => {
      const target = CH5_STEPS[n]
      if (!target) return
      document.querySelector(`[data-step-id="${target.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [registerSteps])

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadRiskSummary(),
      loadRiskMapGeoJson(),
      loadBuildingsGeoJson(),
      loadIrreplaceabilityIndex().catch(() => null),
      loadPriorityMatrix().catch(() => null),
      loadMemoryLossSimulation().catch(() => null),
      loadCaseStudies().catch(() => null),
    ])
      .then(([summaryData, riskGeojson, buildings, irData, matrixData, memoryData, casesData]) => {
        if (!isMounted) return

        const buildingLookup = new Map<string, BuildingPointProperties>()
        buildings.features.forEach((feature) => {
          buildingLookup.set(feature.properties.name, feature.properties)
        })

        const priorityLookup = buildPriorityLookup(matrixData, irData)

        const enriched: GeoJsonFeatureCollection<EnrichedRiskProperties> = {
          type: 'FeatureCollection',
          features: riskGeojson.features.map((feature) => {
            const matched = buildingLookup.get(feature.properties.name)
            const scored = priorityLookup.get(feature.properties.name)
            return {
              ...feature,
              properties: {
                ...feature.properties,
                batch: matched?.batch ?? '未定级',
                province: matched?.province ?? '',
                is_guobao: Boolean(matched?.batch && matched.batch.includes('批')),
                irreplaceability_score: scored?.irreplaceability_score,
                priority_score: scored?.priority_score,
                priority_level: scored?.priority_level,
              },
            }
          }),
        }

        setSummary(summaryData)
        setGeojson(enriched)
        setIrreplaceability(irData)
        setPriorityMatrix(matrixData)
        setMemoryLoss(memoryData)
        setCaseStudies(casesData)
      })
      .catch(console.error)

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!containerRef.current) return

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.ch5-step-section')
      sections.forEach((section, index) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setCtxStep(index),
          onEnterBack: () => setCtxStep(index),
        })
      })
    }, containerRef)

    return () => ctx.revert()
  }, [setCtxStep])

  useEffect(() => {
    if (!mapContainerRef.current || !geojson || mapRef.current) return

    const map = createStageMap({
      container: mapContainerRef.current,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: true,
    })

    map.on('load', () => {
      mapRef.current = map
      ensurePaperOverlay(map)

      map.addSource('risk-points', {
        type: 'geojson',
        data: geojson,
        cluster: true,
        clusterMaxZoom: 6,
        clusterRadius: 42,
      })

      map.addLayer({
        id: 'risk-clusters',
        type: 'circle',
        source: 'risk-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            'rgba(201, 168, 76, 0.72)',
            20,
            'rgba(212, 163, 115, 0.84)',
            60,
            'rgba(184, 71, 42, 0.88)',
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            18,
            20,
            28,
            60,
            38,
          ],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.92)',
        },
      })

      map.addLayer({
        id: 'risk-cluster-count',
        type: 'symbol',
        source: 'risk-points',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12,
        },
        paint: {
          'text-color': '#fff9ef',
        },
      })

      map.addLayer({
        id: 'risk-context',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['<', ['get', 'risk_score'], 50]],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'is_guobao'], true], 2.1, 1.6],
          'circle-color': ['case', ['==', ['get', 'is_guobao'], true], COLOR_GUOBAO, COLOR_CONTEXT],
          'circle-opacity': ['case', ['==', ['get', 'is_guobao'], true], 0.28, 0.18],
        },
      })

      map.addLayer({
        id: 'risk-medium',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 50], ['<', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 50, 4, 69.9, 8],
          'circle-color': COLOR_MEDIUM,
          'circle-opacity': 0.42,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.76)',
        },
      })

      map.addLayer({
        id: 'risk-focus-halo',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 70, 14, 100, 30],
          'circle-color': COLOR_HIGH,
          'circle-opacity': 0.16,
          'circle-blur': 0.7,
        },
      })

      map.addLayer({
        id: 'risk-focus',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 70, 7, 100, 22],
          'circle-color': ['interpolate', ['linear'], ['get', 'risk_score'], 70, COLOR_HIGH, 100, COLOR_CRITICAL],
          'circle-opacity': 0.88,
          'circle-stroke-width': 1.4,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.95)',
        },
      })

      const setPointer = (cursor: string) => {
        map.getCanvas().style.cursor = cursor
      }

      ;['risk-clusters', 'risk-medium', 'risk-focus'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => setPointer('pointer'))
        map.on('mouseleave', layerId, () => setPointer(''))
      })

      popupRef.current = new mapboxgl.Popup({
        closeButton: true,
        closeOnClick: true,
        className: 'custom-popup',
        maxWidth: '360px',
      })

      const openPopup = (event: mapboxgl.MapLayerMouseEvent) => {
        if (!event.features || event.features.length === 0) return

        const feature = event.features[0]
        if (feature.geometry.type !== 'Point') return
        const props = feature.properties as EnrichedRiskProperties
        const coordinates = [...feature.geometry.coordinates] as [number, number]

        while (Math.abs(event.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += event.lngLat.lng > coordinates[0] ? 360 : -360
        }

        const riskColor = props.risk_score >= 85 ? COLOR_CRITICAL : props.risk_score >= 70 ? COLOR_HIGH : COLOR_MEDIUM
        const html = `
          <div style="font-family: var(--font-sans); color: var(--text-primary); line-height: 1.6;">
            <div style="font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: ${riskColor}; margin-bottom: 0.35rem;">
              ${props.risk_level || '风险样本'}
            </div>
            <h3 style="margin: 0 0 0.45rem 0; font-size: 1.02rem; color: var(--title-gold); font-family: var(--font-serif);">
              ${props.name || ''}
            </h3>
            <div style="font-size: 0.84rem; color: var(--text-secondary);">
              <div>${props.province || '未知'} · ${props.dynasty || '未知'} · ${props.bld_type || '类型未知'}</div>
              <div>${props.material || '未知'} · ${props.climate_zone || '未知气候区'}</div>
              <div>定级：${props.batch || '未定级'}</div>
            </div>
            <div style="margin-top: 0.6rem; padding-top: 0.5rem; border-top: 1px solid rgba(61, 43, 31, 0.08); font-size: 0.84rem;">
              <div>风险分：<strong style="color: ${riskColor};">${props.risk_score.toFixed(1)}</strong></div>
              <div>不可替代性：<strong>${props.irreplaceability_score?.toFixed(1) ?? '—'}</strong></div>
              <div>优先级：<strong>${props.priority_score?.toFixed(1) ?? '—'}</strong> ${props.priority_level ? `(${props.priority_level})` : ''}</div>
            </div>
          </div>
        `

        popupRef.current?.setLngLat(coordinates).setHTML(html).addTo(map)
      }

      map.on('click', 'risk-medium', openPopup)
      map.on('click', 'risk-focus', openPopup)

      map.on('click', 'risk-clusters', (event) => {
        const clusterFeature = event.features?.[0]
        const clusterId = clusterFeature?.properties?.cluster_id
        if (!clusterFeature || (typeof clusterId !== 'number' && typeof clusterId !== 'string')) return

        const source = map.getSource('risk-points') as mapboxgl.GeoJSONSource & {
          getClusterExpansionZoom?: (clusterId: number | string, callback: (error: Error | null, zoom: number) => void) => void
        }

        source.getClusterExpansionZoom?.(clusterId, (error, zoom) => {
          if (error || !clusterFeature.geometry || clusterFeature.geometry.type !== 'Point') return
          const [lng, lat] = clusterFeature.geometry.coordinates as [number, number]
          map.easeTo({
            center: [lng, lat] as [number, number],
            zoom,
            duration: 600,
          })
        })
      })
    })

    return () => {
      popupRef.current?.remove()
      popupRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [geojson])

  const highRiskCount = useMemo(() => {
    return (summary?.level_counts?.['高风险'] ?? 0) + (summary?.level_counts?.['极高风险'] ?? 0)
  }, [summary])

  const orderedLevels = useMemo(() => {
    if (!summary) return []
    return ['极高风险', '高风险', '中风险', '低风险']
      .map((level) => ({ level, count: summary.level_counts?.[level] ?? 0 }))
      .filter((item) => item.count > 0)
  }, [summary])

  const matrixPoints = useMemo(() => {
    if (priorityMatrix?.points?.length) return priorityMatrix.points
    if (!irreplaceability?.items?.length) return []
    return irreplaceability.items.map((item) => ({
      name: item.name,
      province: item.province,
      dynasty: item.dynasty,
      bld_type: item.bld_type,
      material: item.material,
      risk_score: item.risk_score,
      risk_level: item.risk_level,
      irreplaceability_score: item.irreplaceability_score,
      priority_score: item.priority_score,
      priority_level: item.priority_level,
    }))
  }, [irreplaceability, priorityMatrix])

  const matrixQuadrants = useMemo(() => {
    if (priorityMatrix?.quadrants) return priorityMatrix.quadrants
    return matrixPoints.reduce<Record<string, number>>((acc, point) => {
      const label = quadrantLabel(point.risk_score, point.irreplaceability_score)
      acc[label] = (acc[label] ?? 0) + 1
      return acc
    }, {})
  }, [matrixPoints, priorityMatrix])

  const topPriority = useMemo(() => {
    if (priorityMatrix?.top_priority?.length) return priorityMatrix.top_priority.slice(0, 8)
    return [...matrixPoints]
      .sort((a, b) => b.priority_score - a.priority_score)
      .slice(0, 8)
  }, [matrixPoints, priorityMatrix])

  const memoryScenarios = useMemo(() => memoryLoss?.scenarios ?? [], [memoryLoss])

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <section className="ch5-step-section" data-step-id="risk-landscape">
        <div className="chapter-split">
          <div className="chapter-split__map">
            <div className="chapter-split__canvas">
              <div ref={mapContainerRef} className="chapter-stage-map" />
              <div className="chapter-stage-scrim chapter-stage-scrim--light" />

              <div className="chapter-floating-card chapter-floating-card--top glass-card" style={{ '--eyebrow-accent': 'var(--accent-gold)' } as React.CSSProperties}>
                <span className="chapter-panel-eyebrow">Chapter V · 先保护谁</span>
                <h2>从风险地图走向保护决策</h2>
                <p>这一章不再只给出“高风险榜单”，而是回答资源有限时如何做优先次序。</p>
              </div>

              <div className="chapter-floating-card chapter-floating-card--bottom glass-card map-legend-panel">
                <h4>地图编码说明</h4>
                <div className="map-legend-items">
                  <div className="map-legend-item">
                    <span className="map-legend-swatch" style={{ background: COLOR_CONTEXT }} />
                    <span>低风险与背景样本退到弱视觉层</span>
                  </div>
                  <div className="map-legend-item">
                    <span className="map-legend-swatch" style={{ background: COLOR_MEDIUM }} />
                    <span>中风险样本保持可读</span>
                  </div>
                  <div className="map-legend-item">
                    <span className="map-legend-swatch" style={{ background: COLOR_HIGH }} />
                    <span>高 / 极高风险样本放大强调</span>
                  </div>
                </div>
              </div>

              <div className="map-credit" style={{ left: 'auto', right: '1rem' }}>
                {MAP_SOURCE_NOTE}
              </div>
            </div>
          </div>

          <aside className="chapter-split__sidebar">
            {summary ? (
              <>
                {chapterMeta && (
                  <ChapterGuidePanel
                    question={chapterMeta.question}
                    conclusion={chapterMeta.conclusion}
                    handoff={chapterMeta.handoff}
                    evidenceLines={chapterMeta.evidenceLines}
                    readMinutes={chapterMeta.readMinutes}
                    accent={chapterMeta.accent}
                  />
                )}

                <div className="chapter-sidebar-title" style={{ marginTop: '1.3rem' }}>
                  <span className="chapter-panel-eyebrow" style={{ '--eyebrow-accent': 'var(--accent-gold)' } as React.CSSProperties}>
                    风险监测面板
                  </span>
                  <h3>即时风险总览</h3>
                  <p>点击地图点位可查看风险、不可替代性与建议优先级。</p>
                </div>

                <div className="chapter-stat-grid">
                  <div className="chapter-stat-card">
                    <strong className="data-red-gradient">{highRiskCount}</strong>
                    <span>高 / 极高风险样本</span>
                  </div>
                  <div className="chapter-stat-card">
                    <strong className="data-gold-gradient">{summary.avg_risk.toFixed(1)}</strong>
                    <span>全国平均风险分</span>
                  </div>
                </div>

                <div className="chapter-sidebar-section">
                  <h4>风险分级结构</h4>
                  <div className="chapter-bar-list">
                    {orderedLevels.map(({ level, count }) => (
                      <div key={level} className="chapter-bar-row">
                        <span>{level}</span>
                        <div className="chapter-bar-track">
                          <div
                            className="chapter-bar-fill"
                            style={{
                              width: `${(count / (geojson?.features.length ?? 861)) * 100}%`,
                              background: getRiskTone(level),
                            }}
                          />
                        </div>
                        <strong style={{ color: getRiskTone(level) }}>{count}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="chapter-sidebar-section">
                  <h4>高风险样本提示</h4>
                  <p style={{ marginBottom: '0.9rem' }}>
                    {summary.max_risk_building
                      ? `当前风险最高样本为 ${summary.max_risk_building}。`
                      : '下列样本属于当前模型中的重点关注对象。'}
                  </p>
                  <div className="chapter-ranking-list">
                    {summary.top_10_risk.slice(0, 8).map((item, index) => (
                      <div
                        key={item.name}
                        className={`chapter-ranking-item ${index < 3 ? 'is-emphasis' : ''}`}
                      >
                        <div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{index + 1 < 10 ? `0${index + 1}` : index + 1}</div>
                          <strong>{item.name}</strong>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.province}</div>
                          <strong style={{ color: index < 3 ? COLOR_HIGH : 'var(--title-gold)' }}>{item.risk_score.toFixed(1)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ color: 'var(--text-muted)' }}>加载风险数据中...</div>
            )}
          </aside>
        </div>
      </section>

      <section className="ch5-step-section ch5-content-section" data-step-id="priority-matrix">
        <div className="ch5-content-header">
          <span>Step 2 · 保护优先级矩阵</span>
          <h3>风险 × 不可替代性，才是“先保护谁”的依据</h3>
          <p>横轴是风险，纵轴是不可替代性。右上象限样本同时“最可能消失”且“最不可替代”，应进入第一优先级。</p>
        </div>

        {matrixPoints.length > 0 ? (
          <div className="ch5-matrix-layout">
            <div className="ch5-matrix-card">
              <div className="ch5-matrix-plot">
                <div className="ch5-matrix-axis ch5-matrix-axis-x">风险分 ↑</div>
                <div className="ch5-matrix-axis ch5-matrix-axis-y">不可替代性 ↑</div>
                <div className="ch5-matrix-midline-x" />
                <div className="ch5-matrix-midline-y" />
                {matrixPoints.slice(0, 320).map((point) => (
                  <span
                    key={point.name}
                    className="ch5-matrix-dot"
                    title={`${point.name}｜风险 ${point.risk_score.toFixed(1)}｜不可替代 ${point.irreplaceability_score.toFixed(1)}｜优先级 ${point.priority_score.toFixed(1)}`}
                    style={{
                      left: `${Math.max(2, Math.min(98, point.risk_score))}%`,
                      bottom: `${Math.max(2, Math.min(98, point.irreplaceability_score))}%`,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="ch5-matrix-panel">
              <h4>象限数量</h4>
              <div className="ch5-quadrant-list">
                {Object.entries(matrixQuadrants).map(([label, count]) => (
                  <div key={label} className="ch5-quadrant-item">
                    <span>{label}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="ch5-empty-text">优先级矩阵数据加载中…</p>
        )}
      </section>

      <section className="ch5-step-section ch5-content-section" data-step-id="memory-collapse">
        <div className="ch5-content-header">
          <span>Step 3 · 记忆收缩</span>
          <h3>如果前 N 个高风险样本消失，记忆结构会怎样塌缩？</h3>
          <p>我们不做复杂动态模拟，只做可解释的静态场景：按风险排序移除样本，观察朝代、类型、材料与省域记忆缺口。</p>
        </div>

        {memoryLoss ? (
          <div className="ch5-memory-grid">
            <div className="ch5-memory-baseline">
              <h4>基线记忆维度</h4>
              <p>样本总数：{memoryLoss.baseline.total_samples}</p>
              <p>朝代维度：{memoryLoss.baseline.dynasty_count}</p>
              <p>类型维度：{memoryLoss.baseline.type_count}</p>
              <p>材料维度：{memoryLoss.baseline.material_count}</p>
              <p>省域维度：{memoryLoss.baseline.province_count}</p>
            </div>

            <div className="ch5-memory-scenarios">
              {memoryScenarios.map((scenario) => (
                <article key={scenario.n_removed} className="ch5-memory-card">
                  <h5>移除前 {scenario.n_removed} 个高风险样本</h5>
                  <p>剩余样本：{scenario.surviving_samples}</p>
                  <p>归零朝代：{scenario.extinct_dynasties.length}</p>
                  <p>归零类型：{scenario.extinct_types.length}</p>
                  <p>归零材料：{scenario.extinct_materials.length}</p>
                  <p>记忆空白省份：{scenario.extinct_provinces.length}</p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <p className="ch5-empty-text">记忆收缩数据加载中…</p>
        )}
      </section>

      <section className="ch5-step-section ch5-content-section" data-step-id="fate-cases">
        <div className="ch5-content-header">
          <span>Step 4 · 命运样本库</span>
          <h3>让同一批建筑在不同章节反复出现</h3>
          <p>这些样本既是统计点，也是故事锚点，帮助观众把“时间筛选、材候耦合、权力分配、保护决策”连成一条线。</p>
        </div>

        {caseStudies && caseStudies.items.length > 0 ? (
          <div className="ch5-cases-grid">
            {caseStudies.items.map((item) => (
              <article key={item.name} className="ch5-case-card">
                <h4>{item.name}</h4>
                <p>{item.province} · {item.dynasty} · {item.bld_type}</p>
                <p>风险 {item.risk_score.toFixed(1)} / 不可替代 {item.irreplaceability_score.toFixed(1)} / 优先级 {item.priority_score.toFixed(1)}</p>
                <p>{item.storyline.chapter5}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="ch5-empty-text">命运样本库加载中…</p>
        )}
      </section>

      <section className="ch5-step-section ch5-content-section" data-step-id="decision-framework">
        <div className="ch5-content-header">
          <span>Step 5 · 决策框架</span>
          <h3>从“风险排行”到“资源投放规则”</h3>
          <p>执行层面建议按四象限分配策略：先救急，再保稀，最后做常态维护，保证有限资源产生最大记忆保全收益。</p>
        </div>

        <div className="ch5-framework-grid">
          <article className="ch5-framework-card">
            <h4>A 象限：高风险 × 高不可替代</h4>
            <p>立即投入：结构加固、抢险修复、数字化留档同步推进。</p>
          </article>
          <article className="ch5-framework-card">
            <h4>B 象限：高风险 × 中低不可替代</h4>
            <p>快速止损：以工程性措施降风险，避免进入不可逆损毁。</p>
          </article>
          <article className="ch5-framework-card">
            <h4>C 象限：中低风险 × 高不可替代</h4>
            <p>预防维护：建立高频巡检和环境监测，防止风险突升。</p>
          </article>
          <article className="ch5-framework-card">
            <h4>D 象限：中低风险 × 中低不可替代</h4>
            <p>常态保养：纳入区域长期维护计划，避免资源过度集中。</p>
          </article>
        </div>

        {topPriority.length > 0 && (
          <div className="ch5-top-priority">
            <h4>优先保护建议（Top 8）</h4>
            <div className="chapter-ranking-list">
              {topPriority.map((item, index) => (
                <div key={item.name} className={`chapter-ranking-item ${index < 3 ? 'is-emphasis' : ''}`}>
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{index + 1 < 10 ? `0${index + 1}` : index + 1}</div>
                    <strong>{item.name}</strong>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.province}</div>
                    <strong style={{ color: index < 3 ? COLOR_HIGH : 'var(--title-gold)' }}>{item.priority_score.toFixed(1)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
