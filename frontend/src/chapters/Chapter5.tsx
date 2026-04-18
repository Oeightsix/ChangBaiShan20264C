import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { ChartCard, DataTable, HorizontalBarRankChart, LollipopChart, MultiLineChart, ScatterPlotChart, StackedBarChart } from '../components/visualizations/DenseCharts'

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

const RISK_LANDSCAPE_STAGES = [
  { label: '全量样本', description: '保留完整风险底图，先理解全国样本的整体地理背景。' },
  { label: '中高风险浮现', description: '弱化背景样本，让中高风险点位成为主视觉层。' },
  { label: '极高风险聚焦', description: '进一步聚焦高风险核心区，观察最紧迫的集中区域。' },
  { label: '高风险 × 高不可替代', description: '锁定“既高风险又高不可替代”的第一优先保护对象。' },
] as const

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function segmentProgress(value: number, start: number, end: number) {
  if (end <= start) return value >= end ? 1 : 0
  return clamp01((value - start) / (end - start))
}

function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t
}

function mixHexColor(from: string, to: string, t: number) {
  const p = clamp01(t)
  const toRgb = (hex: string) => {
    const normalized = hex.replace('#', '')
    const safe = normalized.length === 3
      ? normalized.split('').map((ch) => `${ch}${ch}`).join('')
      : normalized
    return {
      r: parseInt(safe.slice(0, 2), 16),
      g: parseInt(safe.slice(2, 4), 16),
      b: parseInt(safe.slice(4, 6), 16),
    }
  }
  const a = toRgb(from)
  const b = toRgb(to)
  const r = Math.round(lerp(a.r, b.r, p))
  const g = Math.round(lerp(a.g, b.g, p))
  const bb = Math.round(lerp(a.b, b.b, p))
  return `rgb(${r}, ${g}, ${bb})`
}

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
  const [riskStageProgress, setRiskStageProgress] = useState(0)

  const riskLandscapeStage = useMemo(() => {
    if (riskStageProgress < 25) return 0
    if (riskStageProgress < 50) return 1
    if (riskStageProgress < 75) return 2
    return 3
  }, [riskStageProgress])

  const activeRiskStage = RISK_LANDSCAPE_STAGES[riskLandscapeStage]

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

  const applyRiskLandscapeProgress = useCallback((map: mapboxgl.Map, progress: number) => {
    const setLayerPaint = (layerId: string, prop: string, value: unknown) => {
      if (!map.getLayer(layerId)) return
      map.setPaintProperty(layerId, prop as never, value as never)
    }

    const t = clamp01(progress / 100)
    const revealRisk = segmentProgress(t, 0.08, 0.5)
    const focusBoost = segmentProgress(t, 0.28, 0.85)
    const irreplaceableFocus = segmentProgress(t, 0.72, 1)

    const clusterOpacity = lerp(0.88, 0.06, revealRisk)
    const clusterTextOpacity = lerp(1, 0.1, revealRisk)
    const contextOpacityBase = lerp(0.18, 0.02, focusBoost)
    const contextOpacityGuobao = lerp(0.28, 0.06, focusBoost)
    const mediumOpacity = clamp01(lerp(0.34, 0.56, revealRisk) - 0.4 * irreplaceableFocus)
    const mediumRadiusStart = lerp(4, 5.2, focusBoost)
    const mediumRadiusEnd = lerp(8, 10.2, focusBoost)
    const haloOpacity = lerp(0.1, 0.3, focusBoost)
    const haloRadiusStart = lerp(13, 18, focusBoost)
    const haloRadiusEnd = lerp(28, 38, focusBoost)
    const focusOpacityBase = lerp(0.68, 0.95, focusBoost)
    const focusRadiusStart = lerp(6.8, 10.4, focusBoost)
    const focusRadiusEnd = lerp(21, 30, focusBoost)
    const strokeWidth = lerp(1.2, 2, focusBoost)
    const irreplaceableDimFloor = lerp(1, 0.34, irreplaceableFocus)
    const focusColor = mixHexColor(COLOR_HIGH, COLOR_CRITICAL, segmentProgress(t, 0.58, 1))

    setLayerPaint('risk-clusters', 'circle-opacity', clusterOpacity)
    setLayerPaint('risk-cluster-count', 'text-opacity', clusterTextOpacity)
    setLayerPaint('risk-context', 'circle-opacity', ['case', ['==', ['get', 'is_guobao'], true], contextOpacityGuobao, contextOpacityBase] as unknown as mapboxgl.Expression)
    setLayerPaint('risk-medium', 'circle-opacity', mediumOpacity)
    setLayerPaint(
      'risk-medium',
      'circle-radius',
      ['interpolate', ['linear'], ['get', 'risk_score'], 50, mediumRadiusStart, 69.9, mediumRadiusEnd] as unknown as mapboxgl.Expression,
    )

    setLayerPaint('risk-focus-halo', 'circle-opacity', haloOpacity)
    setLayerPaint(
      'risk-focus-halo',
      'circle-radius',
      ['interpolate', ['linear'], ['get', 'risk_score'], 70, haloRadiusStart, 100, haloRadiusEnd] as unknown as mapboxgl.Expression,
    )
    setLayerPaint('risk-focus-halo', 'circle-color', focusColor)
    setLayerPaint('risk-focus-halo', 'circle-blur', lerp(0.68, 0.84, focusBoost))

    setLayerPaint(
      'risk-focus',
      'circle-opacity',
      [
        '*',
        focusOpacityBase,
        [
          'interpolate',
          ['linear'],
          ['coalesce', ['to-number', ['get', 'irreplaceability_score']], 0],
          0,
          irreplaceableDimFloor,
          70,
          1,
        ],
      ] as unknown as mapboxgl.Expression,
    )
    setLayerPaint(
      'risk-focus',
      'circle-radius',
      ['interpolate', ['linear'], ['get', 'risk_score'], 70, focusRadiusStart, 100, focusRadiusEnd] as unknown as mapboxgl.Expression,
    )
    setLayerPaint(
      'risk-focus',
      'circle-color',
      ['interpolate', ['linear'], ['get', 'risk_score'], 70, focusColor, 100, COLOR_CRITICAL] as unknown as mapboxgl.Expression,
    )
    setLayerPaint('risk-focus', 'circle-stroke-width', strokeWidth)
    setLayerPaint('risk-focus', 'circle-stroke-color', 'rgba(255, 248, 238, 0.95)')
  }, [])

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

      applyRiskLandscapeProgress(map, riskStageProgress)
    })

    return () => {
      popupRef.current?.remove()
      popupRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [applyRiskLandscapeProgress, geojson])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    applyRiskLandscapeProgress(map, riskStageProgress)
  }, [applyRiskLandscapeProgress, riskStageProgress])

  const highRiskCount = useMemo(() => {
    return (summary?.level_counts?.['高风险'] ?? 0) + (summary?.level_counts?.['极高风险'] ?? 0)
  }, [summary])

  const orderedLevels = useMemo(() => {
    if (!summary) return []
    return ['极高风险', '高风险', '中风险', '低风险']
      .map((level) => ({ level, count: summary.level_counts?.[level] ?? 0 }))
      .filter((item) => item.count > 0)
  }, [summary])

  const provinceHighRiskRank = useMemo(() => {
    if (!geojson) return []
    const cnt: Record<string, number> = {}
    geojson.features.forEach((f) => {
      if ((f.properties.risk_score ?? 0) >= 60) {
        const prov = (f.properties.province ?? '').replace('省', '').replace('市', '').replace('自治区', '')
        if (prov) cnt[prov] = (cnt[prov] ?? 0) + 1
      }
    })
    return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([label, value]) => ({ label, value }))
  }, [geojson])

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

  const riskIrrScatter = useMemo(() => {
    return matrixPoints.slice(0, 300).map((point) => ({
      x: point.risk_score,
      y: point.irreplaceability_score,
      r: 4.5,
      fill: getRiskTone(point.risk_level ?? ''),
      opacity: 0.55,
      label: `${point.name} · 风险${point.risk_score.toFixed(1)} · 不可替代${point.irreplaceability_score.toFixed(1)}`,
    }))
  }, [matrixPoints])

  const riskLevelLollipop = useMemo(() => {
    const cnt: Record<string, number> = {}
    matrixPoints.forEach((p) => { const l = p.risk_level ?? '未知'; cnt[l] = (cnt[l] ?? 0) + 1 })
    return Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))
  }, [matrixPoints])

  const typeRiskStack = useMemo(() => {
    const types = ['皇宫', '官府', '民居', '桥梁']
    const levels = ['极高风险', '高风险', '中风险', '低风险']
    const cnt: Record<string, Record<string, number>> = {}
    types.forEach((t) => { cnt[t] = {} })
    matrixPoints.forEach((p) => {
      const type = p.bld_type ?? ''
      const level = p.risk_level ?? ''
      if (!types.includes(type)) return
      cnt[type][level] = (cnt[type][level] ?? 0) + 1
    })
    return types.map((t) => ({ label: t, values: Object.fromEntries(levels.map((l) => [l, cnt[t][l] ?? 0])) }))
  }, [matrixPoints])

  const irreplaceabilityEcdf = useMemo(() => {
    const types = ['皇宫', '官府', '民居', '桥梁']
    const typeColors = ['#C9A84C', '#2D5F8A', '#6B8E6B', '#B8472A']
    return types
      .map((type, i) => {
        const scores = matrixPoints
          .filter((p) => p.bld_type === type)
          .map((p) => p.irreplaceability_score)
          .sort((a, b) => a - b)
        const n = scores.length
        if (n === 0) return null
        const step = Math.max(1, Math.floor(n / 20))
        const points = scores
          .filter((_, idx) => idx % step === 0 || idx === n - 1)
          .map((score, idx, arr) => ({ x: score, y: parseFloat(((idx + 1) / arr.length).toFixed(3)) }))
        return { label: type, color: typeColors[i], points }
      })
      .filter((s): s is NonNullable<typeof s> => s !== null && s.points.length > 0)
  }, [matrixPoints])

  const memoryScenarios = useMemo(() => memoryLoss?.scenarios ?? [], [memoryLoss])
  const memoryStressSeries = useMemo(() => {
    if (!memoryLoss?.stress_curve?.length) return []
    return [
      {
        label: '朝代维度',
        color: '#b8472a',
        points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_dynasty_count })),
      },
      {
        label: '类型维度',
        color: '#c9a84c',
        points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_type_count })),
      },
      {
        label: '材料维度',
        color: '#5c7a8d',
        points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_material_count })),
      },
      {
        label: '省域维度',
        color: '#6f9d7a',
        points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_province_count })),
      },
    ]
  }, [memoryLoss])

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

              <div
                className="ch5-evolution-control glass-card"
                style={{ '--progress': `${Math.round(riskStageProgress)}%` } as React.CSSProperties}
              >
                <div className="ch5-evolution-head">
                  <span>地图演变控制</span>
                  <strong>{activeRiskStage.label}</strong>
                </div>
                <input
                  className="ch5-evolution-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(riskStageProgress)}
                  aria-label="第五章风险地图演变进度"
                  onChange={(event) => setRiskStageProgress(Number(event.target.value))}
                />
                <div className="ch5-evolution-stages">
                  {RISK_LANDSCAPE_STAGES.map((stage, index) => (
                    <button
                      key={stage.label}
                      type="button"
                      className={`ch5-evolution-stage ${index === riskLandscapeStage ? 'is-active' : ''}`}
                      onClick={() => setRiskStageProgress(index * (100 / (RISK_LANDSCAPE_STAGES.length - 1)))}
                    >
                      {stage.label}
                    </button>
                  ))}
                </div>
                <p className="ch5-evolution-description">{activeRiskStage.description}</p>
                <div className="ch5-evolution-meta">
                  <span>拖动进度条可连续预览演变</span>
                  <strong>{Math.round(riskStageProgress)}%</strong>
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

        {memoryStressSeries.length > 0 && (
          <div className="viz-grid viz-grid--single" style={{ marginTop: '1rem' }}>
            <ChartCard
              eyebrow="Stress Curve"
              title="高风险样本被移除后，文化记忆不是等比例缩小，而是分层断裂"
              description="横轴是被移除的高风险样本数量，纵轴是仍然保持活跃的记忆维度数量。朝代维度先塌缩，说明早期历史会先从全国记忆中消失。"
              accent="var(--accent-gold)"
            >
              <MultiLineChart series={memoryStressSeries} xLabel="被移除的高风险样本数" yLabel="仍然活跃的记忆维度数量" />
            </ChartCard>
          </div>
        )}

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

            <div className="viz-grid viz-grid--single" style={{ marginTop: '1rem' }}>
              <ChartCard
                eyebrow="Priority Table"
                title="重点保护对象清单"
                description="把风险、不可替代性和最终优先级放进同一张表后，决策逻辑会比单纯的排行榜更清晰。"
                accent="var(--accent-gold)"
              >
                <DataTable
                  columns={[
                    { key: 'rank', label: 'Rank' },
                    { key: 'name', label: '建筑' },
                    { key: 'province', label: '省份' },
                    { key: 'dynasty', label: '朝代' },
                    { key: 'risk', label: '风险分', align: 'right' },
                    { key: 'irreplaceability', label: '不可替代', align: 'right' },
                    { key: 'priority', label: '优先级', align: 'right' },
                  ]}
                  rows={topPriority.map((item, index) => ({
                    rank: index + 1 < 10 ? `0${index + 1}` : `${index + 1}`,
                    name: <strong>{item.name}</strong>,
                    province: item.province,
                    dynasty: item.dynasty,
                    risk: item.risk_score.toFixed(1),
                    irreplaceability: item.irreplaceability_score.toFixed(1),
                    priority: <strong style={{ color: index < 3 ? COLOR_HIGH : 'var(--title-gold)' }}>{item.priority_score.toFixed(1)}</strong>,
                  }))}
                />
              </ChartCard>
            </div>
          </div>
        )}
      </section>

      {(riskIrrScatter.length > 0 || riskLevelLollipop.length > 0) && (
        <section className="ch5-content-section" style={{ padding: '3rem 6% 0' }}>
          <div className="ch5-content-header">
            <span>延伸分析 · 风险结构解剖</span>
            <h3>风险与不可替代性的分布形态</h3>
            <p>以下图表从多个维度拆解风险数据结构，帮助理解保护资源应如何分层投放。</p>
          </div>

          <div className="viz-grid">
            {riskIrrScatter.length > 0 && (
              <ChartCard
                eyebrow="Risk × Irreplaceability Scatter"
                title="风险 × 不可替代性散点图：四象限的现实分布"
                description="每个点代表一座建筑，x 轴是风险分（越右越危险），y 轴是不可替代性评分（越上越珍稀）。右上角是最紧迫的保护对象，左下角是相对安全的背景样本。颜色编码风险等级。"
                accent="var(--accent-gold)"
              >
                <ScatterPlotChart
                  data={riskIrrScatter}
                  xLabel="风险评分"
                  yLabel="不可替代性评分"
                  xDomain={[0, 100]}
                  yDomain={[0, 100]}
                  height={320}
                />
                <p className="viz-note">点位颜色：朱红 = 高/极高风险，金黄 = 中风险，苍绿 = 低风险；最多显示 300 个点，完整数据见优先级矩阵。</p>
              </ChartCard>
            )}

            {riskLevelLollipop.length > 0 && (
              <ChartCard
                eyebrow="Risk Tier Distribution"
                title="风险等级数量分布：大多数样本处于中低风险区"
                description="将全部样本按风险等级分类计数。高/极高风险样本虽然数量少，但它们的优先级在保护决策中最高；了解各等级的样本体量，有助于合理规划资源预算。"
                accent="var(--accent-gold)"
              >
                <LollipopChart items={riskLevelLollipop} color="#b8472a" height={220} valueFormatter={(v) => `${v} 座`} />
                <p className="viz-note">风险等级来自多因子综合风险模型输出；具体因子权重见第五章技术说明。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {(provinceHighRiskRank.length > 0 || typeRiskStack.length > 0) && (
        <section className="ch5-content-section" style={{ padding: '3rem 6% 0' }}>
          <div className="viz-grid">
            {provinceHighRiskRank.length > 0 && (
              <ChartCard
                eyebrow="High-Risk Province Ranking"
                title="高风险样本省域排行：哪些省份最需要集中关注"
                description="统计各省风险分不低于 60 分的建筑数量并排序。该排行不代表这些省份的古建筑整体质量差，而是说明这些地区同时存在较多的风险暴露点，需要优先分配巡查与干预资源。"
                accent="var(--accent-gold)"
              >
                <HorizontalBarRankChart items={provinceHighRiskRank} accent="#b8472a" valueFormatter={(v) => `${v} 座`} />
                <p className="viz-note">风险分阈值设为 60 分；样本未经省域面积标准化，绝对数量与省域规模相关。</p>
              </ChartCard>
            )}

            {typeRiskStack.length > 0 && (
              <ChartCard
                eyebrow="Type × Risk Distribution"
                title="各建筑类型的风险分布结构：民居极高风险占比最大"
                description="对四类建筑分别统计各风险等级的比例。民居因缺乏制度性维护兜底，极高/高风险比例往往最高；皇宫类受持续制度保护，风险等级整体偏低。"
                accent="var(--accent-gold)"
              >
                <StackedBarChart
                  groups={typeRiskStack}
                  keys={['极高风险', '高风险', '中风险', '低风险']}
                  colors={{ 极高风险: '#7A1A0A', 高风险: '#B8472A', 中风险: '#D4A373', 低风险: '#6B8E6B' }}
                  normalized
                  height={280}
                  yLabel="风险占比"
                />
                <p className="viz-note">纵轴标准化为 100%，便于横向对比四类建筑的风险结构差异，而非总量差异。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {irreplaceabilityEcdf.length > 0 && (
        <section className="ch5-content-section" style={{ padding: '3rem 6% 4rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Irreplaceability ECDF by Type"
              title="各类型建筑不可替代性评分的累积分布：皇宫类分布集中，民居分化最剧"
              description="ECDF 曲线展示每类建筑不可替代性评分从低到高的累积比例。曲线越陡说明评分越集中，曲线越平缓说明高不可替代性样本比例越高。这一分布与风险分布结合，才能确定真正的第一优先级。"
              accent="var(--accent-gold)"
            >
              <MultiLineChart series={irreplaceabilityEcdf} xLabel="不可替代性评分" yLabel="累积比例" height={300} />
              <p className="viz-note">横轴为不可替代性评分（0–100）；各类型颜色与全章保持一致；评分计算结合朝代稀缺性、类型独特性、省域孤例性等多个维度。</p>
            </ChartCard>
          </div>
        </section>
      )}
    </div>
  )
}
