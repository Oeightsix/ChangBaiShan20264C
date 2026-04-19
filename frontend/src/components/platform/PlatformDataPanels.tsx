import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HeatmapChart,
  HorizontalBarRankChart,
  LollipopChart,
  MultiLineChart,
  RidgelineChart,
  StackedBarChart,
} from '../visualizations/DenseCharts'
import { CHAPTER_COLORS, TYPE_COLORS } from '../../config/map'
import type {
  BuildingPointProperties,
  EcdfGroup,
  GeoJsonFeatureCollection,
  MemoryLossData,
  RiskSummary,
  SankeyPayload,
  TimelineData,
} from '../../types/data'
import {
  loadBuildingsGeoJson,
  loadCaseStudies,
  loadEcdfData,
  loadMemoryLossSimulation,
  loadPriorityMatrix,
  loadRiskSummary,
  loadSankeyPayload,
  loadSpatialSummary,
  loadTimelineData,
} from '../../utils/dataLoader'

interface SpatialSummaryPayload {
  active_hubs_count: number
  spatial_autocorrelation?: {
    morans_i?: number
    p_value?: number
    conclusion?: string
  }
  gwr_model?: {
    global_r2?: number
    bandwidth?: number
    feature_importances?: string[]
  }
  river_distance_distribution?: Record<string, number>
  elevation_distribution?: Record<string, number>
  elevation_stats?: {
    mean?: number
    median?: number
    q25?: number
    q75?: number
  }
  precip_stats?: {
    mean?: number
    median?: number
  }
}

function countEntries(values: string[]) {
  return Array.from(
    values.reduce((map, value) => {
      const key = value || '待补充'
      map.set(key, (map.get(key) ?? 0) + 1)
      return map
    }, new Map<string, number>()),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value }))
}

function buildProvinceTypeGroups(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
  maxGroups = 6,
) {
  const provinceMap = new Map<string, Record<string, number>>()
  collection.features.forEach((feature) => {
    const province = feature.properties.province || '待补充'
    const type = feature.properties.bld_type || '待补充'
    const bucket = provinceMap.get(province) ?? {}
    bucket[type] = (bucket[type] ?? 0) + 1
    provinceMap.set(province, bucket)
  })

  return Array.from(provinceMap.entries())
    .map(([label, values]) => ({
      label,
      total: Object.values(values).reduce((sum, value) => sum + value, 0),
      values,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, maxGroups)
    .map(({ label, values }) => ({ label, values }))
}

function buildMaterialTypeGroups(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
) {
  const typeMap = new Map<string, Record<string, number>>()
  collection.features.forEach((feature) => {
    const type = feature.properties.bld_type || '待补充'
    const material = feature.properties.material || '待补充'
    const bucket = typeMap.get(type) ?? {}
    bucket[material] = (bucket[material] ?? 0) + 1
    typeMap.set(type, bucket)
  })

  return Array.from(typeMap.entries()).map(([label, values]) => ({ label, values }))
}

function buildTimelineHeatmapData(timeline: TimelineData) {
  const cols = Object.keys(timeline.type_total ?? {})
  const rows = timeline.timeline.map((item) => item.dynasty)
  const values = timeline.timeline.flatMap((item) =>
    cols.map((col) => ({
      row: item.dynasty,
      col,
      value: item.type_breakdown?.[col] ?? 0,
    })),
  )

  return { rows, cols, values }
}

function buildTimelineStackedGroups(timeline: TimelineData, limit = 8) {
  return [...timeline.timeline]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .slice(0, limit)
    .map((item) => ({
      label: item.dynasty,
      values: item.type_breakdown ?? {},
    }))
}

function buildEcdfSeries(ecdf: Record<string, EcdfGroup>, limit = 6) {
  return Object.entries(ecdf)
    .map(([key, value]) => {
      const material = typeof value.material === 'string' ? value.material : key.split('_')[0] ?? key
      const climate = typeof value.climate_zone === 'string' ? value.climate_zone : key.split('_')[1] ?? '待补充'
      const ages = Array.isArray(value.ages) ? (value.ages.filter((item): item is number => typeof item === 'number')) : []
      return {
        label: `${material} / ${climate}`,
        values: ages,
        count: value.count ?? ages.length,
        color: TYPE_COLORS['民居'],
        medianAge: value.median_age,
      }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

function buildSankeyStageGroups(payload: SankeyPayload) {
  const typeLabels = new Set(Object.keys(TYPE_COLORS))
  const dynastyStage = new Map<string, Record<string, number>>()
  const materialStage = new Map<string, Record<string, number>>()

  payload.links.forEach((link) => {
    if (typeLabels.has(link.target) && !typeLabels.has(link.source)) {
      const bucket = dynastyStage.get(link.source) ?? {}
      bucket[link.target] = (bucket[link.target] ?? 0) + link.value
      dynastyStage.set(link.source, bucket)
      return
    }

    if (typeLabels.has(link.source) && !typeLabels.has(link.target)) {
      const bucket = materialStage.get(link.source) ?? {}
      bucket[link.target] = (bucket[link.target] ?? 0) + link.value
      materialStage.set(link.source, bucket)
    }
  })

  return {
    dynastyGroups: Array.from(dynastyStage.entries()).map(([label, values]) => ({ label, values })),
    materialGroups: Array.from(materialStage.entries()).map(([label, values]) => ({ label, values })),
  }
}

function buildStressSeries(memoryLoss: MemoryLossData) {
  return [
    {
      label: '朝代层次',
      color: CHAPTER_COLORS.red,
      points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_dynasty_count })),
    },
    {
      label: '类型层次',
      color: CHAPTER_COLORS.blue,
      points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_type_count })),
    },
    {
      label: '材料层次',
      color: CHAPTER_COLORS.brown,
      points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_material_count })),
    },
    {
      label: '区域层次',
      color: CHAPTER_COLORS.green,
      points: memoryLoss.stress_curve.map((item) => ({ x: item.n_removed, y: item.active_province_count })),
    },
  ]
}

export function PlatformHomeEvidence() {
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [riskSummary, setRiskSummary] = useState<RiskSummary | null>(null)

  useEffect(() => {
    let isMounted = true
    Promise.all([loadTimelineData(), loadRiskSummary()])
      .then(([timelineData, riskData]) => {
        if (!isMounted) return
        setTimeline(timelineData)
        setRiskSummary(riskData)
      })
      .catch(() => {
        if (!isMounted) return
        setTimeline(null)
        setRiskSummary(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const homeHeatmap = useMemo(
    () => (timeline ? buildTimelineHeatmapData(timeline) : null),
    [timeline],
  )

  const provinceRank = useMemo(() => {
    if (!timeline?.province_top10) return []
    return Object.entries(timeline.province_top10)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
  }, [timeline])

  const riskLevels = useMemo(() => {
    if (!riskSummary) return []
    return Object.entries(riskSummary.level_counts)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }, [riskSummary])

  if (!timeline || !riskSummary || !homeHeatmap) return null

  return (
    <section className="platform-evidence-grid">
      <ChartCard
        eyebrow="Timeline Matrix"
        title="朝代 × 类型总览"
        description="先用一张热力矩阵概括整个样本库的时间结构和类型结构。"
        accent="var(--accent-red)"
      >
        <HeatmapChart rows={homeHeatmap.rows} cols={homeHeatmap.cols} values={homeHeatmap.values} height={420} />
      </ChartCard>

      <ChartCard
        eyebrow="Province Rank"
        title="样本最多的省份"
        description="省域分布决定了后续地图页最值得优先打开的地区。"
        accent="var(--accent-blue)"
      >
        <LollipopChart items={provinceRank} color="#2D5F8A" height={420} />
      </ChartCard>

      <ChartCard
        eyebrow="Risk Summary"
        title="风险层级分布"
        description="当前样本中，不同风险层级的数量分布已经可以支撑守护决策页的核心表达。"
        accent="var(--accent-gold)"
      >
        <HorizontalBarRankChart items={riskLevels} accent="#C9A84C" />
      </ChartCard>
    </section>
  )
}

export function PlatformSectionAnalytics({ groupSlug }: { groupSlug: string }) {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [spatial, setSpatial] = useState<SpatialSummaryPayload | null>(null)
  const [ecdf, setEcdf] = useState<Record<string, EcdfGroup> | null>(null)
  const [sankey, setSankey] = useState<SankeyPayload | null>(null)
  const [riskSummary, setRiskSummary] = useState<RiskSummary | null>(null)
  const [memoryLoss, setMemoryLoss] = useState<MemoryLossData | null>(null)
  const [caseStudies, setCaseStudies] = useState<Awaited<ReturnType<typeof loadCaseStudies>> | null>(null)
  const [priorityMatrix, setPriorityMatrix] = useState<Awaited<ReturnType<typeof loadPriorityMatrix>> | null>(null)

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      try {
        if (groupSlug === 'overview') {
          const [timelineData, spatialData] = await Promise.all([
            loadTimelineData(),
            loadSpatialSummary<SpatialSummaryPayload>(),
          ])
          if (!isMounted) return
          setTimeline(timelineData)
          setSpatial(spatialData)
          return
        }

        if (groupSlug === 'typologies') {
          const [buildingsData, timelineData] = await Promise.all([loadBuildingsGeoJson(), loadTimelineData()])
          if (!isMounted) return
          setBuildings(buildingsData)
          setTimeline(timelineData)
          return
        }

        if (groupSlug === 'knowledge') {
          const [ecdfData, sankeyData] = await Promise.all([loadEcdfData(), loadSankeyPayload()])
          if (!isMounted) return
          setEcdf(ecdfData)
          setSankey(sankeyData)
          return
        }

        if (groupSlug === 'conservation') {
          const [riskData, memoryData, caseData, priorityData] = await Promise.all([
            loadRiskSummary(),
            loadMemoryLossSimulation(),
            loadCaseStudies(),
            loadPriorityMatrix(),
          ])
          if (!isMounted) return
          setRiskSummary(riskData)
          setMemoryLoss(memoryData)
          setCaseStudies(caseData)
          setPriorityMatrix(priorityData)
        }
      } catch {
        if (!isMounted) return
      }
    }

    void load()

    return () => {
      isMounted = false
    }
  }, [groupSlug])

  if (groupSlug === 'overview' && timeline && spatial) {
    const stackedGroups = buildTimelineStackedGroups(timeline)
    const typeKeys = Object.keys(timeline.type_total ?? {})
    const riverItems = Object.entries(spatial.river_distance_distribution ?? {}).map(([label, value]) => ({ label, value }))

    return (
      <section className="platform-evidence-grid">
        <ChartCard
          eyebrow="Dynasty Spread"
          title="高密度朝代构成"
          description="选取样本最集中的朝代，比较四类建筑在不同时段中的结构差异。"
          accent="var(--accent-red)"
        >
          <StackedBarChart groups={stackedGroups} keys={typeKeys} colors={TYPE_COLORS} yLabel="样本数量" />
        </ChartCard>

        <ChartCard
          eyebrow="River Distance"
          title="距离河流水系的分布"
          description="空间分析结果说明，大量建筑样本与水系、交通和可达性条件密切相关。"
          accent="var(--accent-blue)"
        >
          <LollipopChart items={riverItems} color="#2D5F8A" />
        </ChartCard>

        <ChartCard
          eyebrow="Spatial Evidence"
          title="空间统计摘要"
          description="把 Moran's I、GWR 和地形气候摘要集中展示，作为地图总览页的硬核证据。"
          accent="var(--accent-gold)"
        >
          <DataTable
            columns={[
              { key: 'metric', label: '指标' },
              { key: 'value', label: '数值', align: 'right' },
              { key: 'note', label: '解释' },
            ]}
            rows={[
              {
                metric: '活动聚集核心',
                value: spatial.active_hubs_count ?? '—',
                note: '当前空间分析识别出的核心聚集单元数',
              },
              {
                metric: "Moran's I",
                value: spatial.spatial_autocorrelation?.morans_i?.toFixed(3) ?? '—',
                note: spatial.spatial_autocorrelation?.conclusion ?? '空间自相关结论待补充',
              },
              {
                metric: 'GWR 全局 R²',
                value: spatial.gwr_model?.global_r2?.toFixed(3) ?? '—',
                note: `主要影响因子：${(spatial.gwr_model?.feature_importances ?? []).join(' / ') || '待补充'}`,
              },
              {
                metric: '平均海拔',
                value: spatial.elevation_stats?.mean?.toFixed(1) ?? '—',
                note: `中位数 ${spatial.elevation_stats?.median?.toFixed(1) ?? '—'}`,
              },
              {
                metric: '平均降水',
                value: spatial.precip_stats?.mean?.toFixed(1) ?? '—',
                note: `中位数 ${spatial.precip_stats?.median?.toFixed(1) ?? '—'}`,
              },
            ]}
          />
        </ChartCard>
      </section>
    )
  }

  if (groupSlug === 'typologies' && buildings && timeline) {
    const typeItems = countEntries(buildings.features.map((feature) => feature.properties.bld_type))
    const provinceGroups = buildProvinceTypeGroups(buildings)
    const materialGroups = buildMaterialTypeGroups(buildings)
    const materialKeys = Array.from(
      new Set(materialGroups.flatMap((group) => Object.keys(group.values))),
    )
    const heatmap = buildTimelineHeatmapData(timeline)

    return (
      <section className="platform-evidence-grid">
        <ChartCard
          eyebrow="Type Weight"
          title="四类建筑体量比较"
          description="民居和官府构成主体样本，桥梁和皇宫适合做更集中、更有辨识度的专题。"
          accent="var(--accent-blue)"
        >
          <HorizontalBarRankChart items={typeItems} accent="#2D5F8A" />
        </ChartCard>

        <ChartCard
          eyebrow="Province Mix"
          title="重点省份的类型结构"
          description="选择样本最多的省份，直接比较各省的四类建筑构成。"
          accent="var(--accent-red)"
        >
          <StackedBarChart groups={provinceGroups} keys={Object.keys(TYPE_COLORS)} colors={TYPE_COLORS} yLabel="样本数量" />
        </ChartCard>

        <ChartCard
          eyebrow="Material Mix"
          title="类型 × 材料构成"
          description="不同类型背后对应不同的材料逻辑，是后续营造科学分析的入口。"
          accent="var(--accent-brown)"
        >
          <StackedBarChart groups={materialGroups} keys={materialKeys} colors={{}} yLabel="样本数量" />
        </ChartCard>

        <ChartCard
          eyebrow="Time Matrix"
          title="朝代 × 类型矩阵"
          description="这张图适合放在类型库首页，用来告诉用户每一类建筑在哪些历史时段最集中。"
          accent="var(--accent-gold)"
        >
          <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={420} />
        </ChartCard>
      </section>
    )
  }

  if (groupSlug === 'knowledge' && ecdf && sankey) {
    const ridgelineSeries = buildEcdfSeries(ecdf).map((item, index) => ({
      label: item.label,
      values: item.values,
      color: [CHAPTER_COLORS.brown, CHAPTER_COLORS.blue, CHAPTER_COLORS.red, CHAPTER_COLORS.green, CHAPTER_COLORS.gold, '#8F5E3C'][index % 6],
    }))
    const { dynastyGroups, materialGroups } = buildSankeyStageGroups(sankey)
    const materialKeys = Array.from(
      new Set(materialGroups.flatMap((group) => Object.keys(group.values))),
    )

    return (
      <section className="platform-evidence-grid">
        <ChartCard
          eyebrow="Material Climate"
          title="材候寿命岭线图"
          description="用更新后的 ECDF 数据展示不同材料在不同气候带中的寿命分布。"
          accent="var(--accent-brown)"
        >
          <RidgelineChart series={ridgelineSeries} xLabel="样本存续年限" height={360} />
        </ChartCard>

        <ChartCard
          eyebrow="Dynasty to Type"
          title="朝代到类型的结构流向"
          description="由 Sankey 数据转译成堆叠柱图，更适合放进门户页做结构比较。"
          accent="var(--accent-red)"
        >
          <StackedBarChart groups={dynastyGroups} keys={Object.keys(TYPE_COLORS)} colors={TYPE_COLORS} yLabel="样本数量" />
        </ChartCard>

        <ChartCard
          eyebrow="Type to Material"
          title="类型到材料的技术指向"
          description="不同类型对应不同材料使用重心，这一层适合承接营造技术与结构讨论。"
          accent="var(--accent-blue)"
        >
          <StackedBarChart groups={materialGroups} keys={materialKeys} colors={{}} yLabel="样本数量" />
        </ChartCard>

        <ChartCard
          eyebrow="Knowledge Summary"
          title="高价值材候组合"
          description="筛出样本数较多的组合，为后面继续做知识图谱和案例卡片提供入口。"
          accent="var(--accent-gold)"
        >
          <DataTable
            columns={[
              { key: 'label', label: '组合' },
              { key: 'count', label: '样本数', align: 'right' },
              { key: 'median', label: '中位年限', align: 'right' },
            ]}
            rows={buildEcdfSeries(ecdf)
              .slice(0, 8)
              .map((item) => ({
                label: <strong>{item.label}</strong>,
                count: item.count,
                median: typeof item.medianAge === 'number' ? item.medianAge.toFixed(0) : '—',
              }))}
          />
        </ChartCard>
      </section>
    )
  }

  if (groupSlug === 'conservation' && riskSummary && memoryLoss && caseStudies && priorityMatrix) {
    const topRisk = riskSummary.top_10_risk.map((item) => ({
      label: item.name,
      value: item.risk_score,
      sub: item.province,
    }))

    return (
      <section className="platform-evidence-grid">
        <ChartCard
          eyebrow="Risk Rank"
          title="高风险样本排行"
          description="当前数据已经足够支撑一个高质量的风险榜单页。"
          accent="var(--accent-red)"
        >
          <HorizontalBarRankChart items={topRisk} accent="#B8472A" valueFormatter={(value) => value.toFixed(1)} />
        </ChartCard>

        <ChartCard
          eyebrow="Memory Stress"
          title="记忆收缩压力曲线"
          description="高风险样本逐步流失后，朝代、类型、材料和区域层次如何同步收缩。"
          accent="var(--accent-blue)"
        >
          <MultiLineChart series={buildStressSeries(memoryLoss)} xLabel="移除的高风险样本数量" yLabel="剩余层次数" height={360} />
        </ChartCard>

        <ChartCard
          eyebrow="Priority Matrix"
          title="优先保护对象"
          description="把优先级最高的对象做成专业决策表，比单纯排行榜更适合比赛答辩。"
          accent="var(--accent-gold)"
        >
          <DataTable
            columns={[
              { key: 'name', label: '对象' },
              { key: 'type', label: '类型' },
              { key: 'score', label: '优先级', align: 'right' },
              { key: 'level', label: '等级' },
            ]}
            rows={priorityMatrix.top_priority.slice(0, 8).map((item) => ({
              name: <strong>{item.name}</strong>,
              type: item.bld_type,
              score: item.priority_score.toFixed(1),
              level: item.priority_level,
            }))}
          />
        </ChartCard>

        <ChartCard
          eyebrow="Case Studies"
          title="跨章节命运样本"
          description="这批案例可以在平台里被反复调用，形成贯穿多个页面的叙事锚点。"
          accent="var(--accent-brown)"
        >
          <DataTable
            columns={[
              { key: 'name', label: '建筑' },
              { key: 'province', label: '省份' },
              { key: 'type', label: '类型' },
              { key: 'priority', label: '优先级' },
            ]}
            rows={caseStudies.items.map((item) => ({
              name: <strong>{item.name}</strong>,
              province: item.province,
              type: item.bld_type,
              priority: item.priority_level,
            }))}
          />
        </ChartCard>
      </section>
    )
  }

  return null
}
