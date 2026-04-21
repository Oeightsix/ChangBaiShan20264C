import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
  ScatterPlotChart,
  ViolinLiteChart,
} from '../components/visualizations/DenseCharts'
import type {
  BridgeDetailItem,
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  PalaceAxisItem,
  YamenHierarchyItem,
} from '../types/data'
import { loadBridgeDetails, loadBuildingsGeoJson, loadPalaceAxis, loadYamenHierarchy } from '../utils/dataLoader'
import BridgeEvolutionLinked from '../components/visualizations/BridgeEvolutionLinked'
import PalaceAxisAdvancedCharts from '../components/visualizations/PalaceAxisAdvancedCharts'
import PalaceAxisScroll from '../components/visualizations/PalaceAxisScroll'
import ResidenceAuxCharts from '../components/visualizations/ResidenceAuxCharts'
import ResidenceClimateMatrix from '../components/visualizations/ResidenceClimateMatrix'
import YamenHierarchyAxis from '../components/visualizations/YamenHierarchyAxis'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B6914',
  砖木构: '#9C7A4F',
  石构: '#7A5C8A',
  土坯构: '#B8472A',
}

interface ReferenceFigure {
  id: string
  src: string
  alt: string
  title: string
  caption: string
}

const GOVERNMENT_REFERENCE_FIGURES: ReferenceFigure[] = [
  {
    id: 'chgis-pref-1680',
    src: '/images/source-assets/chgis-pref-1680.png',
    alt: 'CHGIS V6 清初府级行政区划示意图',
    title: 'CHGIS V6 · 1680年府级区划',
    caption: '用于说明“政”章节里的行政等级背景，帮助观众理解官署层级和区域治理尺度。',
  },
  {
    id: 'chgis-county-points',
    src: '/images/source-assets/chgis-counties-v6.jpg',
    alt: 'CHGIS V6 县级点位分布示意图',
    title: 'CHGIS V6 · 县级点位分布',
    caption: '作为点位密度参考，辅助解释县级治理节点在东中部地区的高密度集聚。',
  },
  {
    id: 'dem-topo',
    src: '/images/source-assets/dem-topo-asia.jpg',
    alt: '东亚数字地形起伏底图',
    title: 'DEM 地形底图',
    caption: '用于交代地形背景，说明行政边界与聚落网络受山地-平原格局影响的空间前提。',
  },
]

const CURRENT_YEAR = new Date().getFullYear()

type StatItem = ChapterFrameStat
type NarrativeSection = ChapterFrameSection

function formatPercent(value: number, total: number) {
  if (!total) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function formatAverage(value: number) {
  return Number.isFinite(value) ? value.toFixed(1) : '—'
}

function averageBy<T>(items: T[], getter: (item: T) => number | undefined) {
  const values = items
    .map(getter)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))

  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function countBy<T>(items: T[], getKey: (item: T) => string | undefined) {
  const counts = new Map<string, number>()
  items.forEach((item) => {
    const key = (getKey(item) ?? '未标注').trim() || '未标注'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function filterBuildingsByType(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
  buildingType: string,
) {
  return collection.features
    .map((feature) => feature.properties)
    .filter((item) => item.bld_type === buildingType)
}

function buildScatterPoints(items: BuildingPointProperties[]) {
  const step = items.length > 220 ? Math.ceil(items.length / 220) : 1

  return items
    .filter(
      (item, index) =>
        index % step === 0 &&
        typeof item.precipitation === 'number' &&
        typeof item.elevation === 'number',
    )
    .map((item) => ({
      x: item.precipitation as number,
      y: item.elevation as number,
      r: Math.max(3.5, Math.min(7, 3 + (Number(item.build_century) || 0) / 6)),
      fill: MATERIAL_COLORS[item.material ?? ''] ?? '#9C7A4F',
      opacity: 0.58,
      label: `${item.name} · ${item.province ?? '未知地区'} · ${item.material ?? '材料未标注'}`,
    }))
}

function approximateAge(item: BuildingPointProperties) {
  const year = typeof item.year_start === 'number' ? item.year_start : item.year_end
  if (typeof year !== 'number' || !Number.isFinite(year)) return null
  return CURRENT_YEAR - year
}

function buildAgeSeriesByMaterial(items: BuildingPointProperties[], limit = 4) {
  return countBy(items, (item) => item.material)
    .slice(0, limit)
    .map((entry) => ({
      label: entry.label,
      values: items
        .filter((item) => (item.material || '未标注') === entry.label)
        .map(approximateAge)
        .filter((value): value is number => typeof value === 'number' && value > 0),
      color: MATERIAL_COLORS[entry.label] ?? '#9C7A4F',
    }))
    .filter((entry) => entry.values.length > 0)
}

function buildRepresentativeRows(items: BuildingPointProperties[], limit = 8) {
  return [...items]
    .sort((a, b) => (a.year_start ?? Number.POSITIVE_INFINITY) - (b.year_start ?? Number.POSITIVE_INFINITY))
    .slice(0, limit)
}

function LoadingState() {
  return (
    <div className="theme-story-loading">
      <span>Loading Data</span>
      <strong>正在加载本页的图表与样本信息</strong>
    </div>
  )
}

function NarrativeChapterFrame({
  chapterId,
  intro,
  stats,
  sections,
}: {
  chapterId: string
  intro: string
  stats: StatItem[]
  sections: NarrativeSection[]
}) {
  return <ThemeChapterFrame chapterId={chapterId} intro={intro} stats={stats} sections={sections} />
}

function useBuildings() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBuildingsGeoJson()
      .then((data) => {
        if (!isMounted) return
        setBuildings(data)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return buildings
}

function useYamenHierarchy() {
  const [records, setRecords] = useState<YamenHierarchyItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadYamenHierarchy()
      .then((data) => {
        if (!isMounted) return
        setRecords(data)
      })
      .catch(() => {
        if (!isMounted) return
        setRecords(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return records
}

function usePalaceAxis() {
  const [records, setRecords] = useState<PalaceAxisItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadPalaceAxis()
      .then((data) => {
        if (!isMounted) return
        setRecords(data)
      })
      .catch(() => {
        if (!isMounted) return
        setRecords(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return records
}

function useBridgeDetails() {
  const [records, setRecords] = useState<BridgeDetailItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBridgeDetails()
      .then((data) => {
        if (!isMounted) return
        setRecords(data)
      })
      .catch(() => {
        if (!isMounted) return
        setRecords(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return records
}

interface CategoryPageConfig {
  chapterId: string
  buildingType: '民居' | '官府' | '皇宫' | '桥梁'
  intro: string
  roleNote: string
  timeNote: string
  environmentNote: string
  sampleNote: string
}

function CategoryPage({
  chapterId,
  buildingType,
  intro,
  roleNote,
  timeNote,
  environmentNote,
  sampleNote,
}: CategoryPageConfig) {
  const buildings = useBuildings()

  const content = useMemo(() => {
    if (!buildings) return null

    const allItems = buildings.features.map((feature) => feature.properties)
    const items = filterBuildingsByType(buildings, buildingType)
    const total = allItems.length
    const provinceCounts = countBy(items, (item) => item.province)
    const dynastyCounts = countBy(items, (item) => item.dynasty)
    const materialCounts = countBy(items, (item) => item.material)
    const climateCounts = countBy(items, (item) => item.climate_zone)
    const scatterPoints = buildScatterPoints(items)
    const ageSeries = buildAgeSeriesByMaterial(items)
    const representativeRows = buildRepresentativeRows(items)

    const dominantProvince = provinceCounts[0]
    const dominantDynasty = dynastyCounts[0]
    const dominantMaterial = materialCounts[0]
    const avgElevation = averageBy(items, (item) => item.elevation)
    const avgPrecipitation = averageBy(items, (item) => item.precipitation)

    const stats: StatItem[] = [
      {
        label: '样本数',
        value: formatNumber(items.length),
        note: `占全部样本的 ${formatPercent(items.length, total)}`,
      },
      {
        label: '主导省份',
        value: dominantProvince?.label ?? '—',
        note: `${dominantProvince?.value ?? 0} 处样本集中于此`,
      },
      {
        label: '主导朝代',
        value: dominantDynasty?.label ?? '—',
        note: `${dominantDynasty?.value ?? 0} 处样本属于这一时期`,
      },
      {
        label: '主导材料',
        value: dominantMaterial?.label ?? '—',
        note: `${dominantMaterial?.value ?? 0} 处样本采用这一材料体系`,
      },
    ]

    const sections: NarrativeSection[] = [
      {
        id: 'role',
        label: '角色与规模',
        sublabel: '它在四类建筑中的位置',
        kicker: 'Position',
        title: `${buildingType}在四类建筑中处于怎样的位置`,
        summary: roleNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Temporal Rank"
              title="朝代分布"
              description="先看这一类建筑在哪些历史阶段最集中，便于判断它的主要可见面来自何时。"
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={dynastyCounts.slice(0, 8)} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Province Rank"
              title="重点省份"
              description="省域高地决定了这一类建筑在地图页与案例页中的主场景。"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceCounts.slice(0, 8)} color="#2D5F8A" height={360} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'time-space',
        label: '时间与地域',
        sublabel: '高峰朝代与空间重心',
        kicker: 'Pattern',
        title: `${buildingType}的历史高峰与地域重心如何形成`,
        summary: timeNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Material Composition"
              title="主要材料构成"
              description="材料偏好能帮助观众快速理解这一类建筑的营造逻辑。"
              accent="var(--accent-brown)"
            >
              <HorizontalBarRankChart items={materialCounts.slice(0, 6)} accent="#9C7A4F" />
            </ChartCard>

            <ChartCard
              eyebrow="Climate Spread"
              title="主要气候带分布"
              description="不同类型的建筑会落在不同的气候背景里，这是理解地域差异的重要线索。"
              accent="var(--accent-green)"
            >
              <HorizontalBarRankChart items={climateCounts.slice(0, 6)} accent="#6B8E6B" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'environment',
        label: '环境与材料',
        sublabel: '自然条件如何塑造分布',
        kicker: 'Environment',
        title: `${buildingType}如何落在不同海拔与降水条件之中`,
        summary: environmentNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Elevation × Precipitation"
              title="海拔与降水中的样本散点"
              description="每个点是一处样本，颜色对应材料体系，帮助把环境条件和营造选择联系起来。"
              accent="var(--accent-gold)"
            >
              <ScatterPlotChart
                data={scatterPoints}
                xLabel="年降水量 (mm)"
                yLabel="海拔 (m)"
                height={360}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Age Distribution"
              title="按材料观察样本年代分布"
              description="用不同材料的年代分布，观察哪种体系支撑了这一类建筑的长期留存。"
              accent="var(--accent-blue)"
            >
              <ViolinLiteChart series={ageSeries} xLabel="距今约多少年" height={360} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'samples',
        label: '代表样本',
        sublabel: '从抽象统计回到具体建筑',
        kicker: 'Samples',
        title: `${buildingType}的代表样本与观察线索`,
        summary: sampleNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Sample Table"
              title="较早且具有辨识度的样本"
              description="这些样本可以继续被调用到地图页、案例页与答辩说明中。"
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'name', label: '建筑' },
                  { key: 'province', label: '省份' },
                  { key: 'dynasty', label: '朝代' },
                  { key: 'material', label: '材料' },
                  { key: 'year', label: '起始年代', align: 'right' },
                ]}
                rows={representativeRows.map((item) => ({
                  name: <strong>{item.name}</strong>,
                  province: item.province ?? '—',
                  dynasty: item.dynasty,
                  material: item.material ?? '—',
                  year: typeof item.year_start === 'number' ? Math.round(item.year_start) : '—',
                }))}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Key Metrics"
              title="这一页最值得带走的四个数字"
              description="四项关键指标。"
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'item', label: '指标' },
                  { key: 'value', label: '结果', align: 'right' },
                  { key: 'note', label: '含义' },
                ]}
                rows={[
                  {
                    item: <strong>样本规模</strong>,
                    value: items.length,
                    note: `占全部样本的 ${formatPercent(items.length, total)}`,
                  },
                  {
                    item: <strong>主导省份</strong>,
                    value: dominantProvince?.value ?? '—',
                    note: dominantProvince?.label ?? '—',
                  },
                  {
                    item: <strong>平均海拔</strong>,
                    value: formatAverage(avgElevation),
                    note: '用来判断它更常见于高地、山地还是平川',
                  },
                  {
                    item: <strong>平均降水</strong>,
                    value: formatAverage(avgPrecipitation),
                    note: '用来观察它与湿润区、干旱区的关系',
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildingType, buildings, environmentNote, roleNote, sampleNote, timeNote])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId={chapterId}
      intro={intro}
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeResidencePage() {
  const buildings = useBuildings()

  const content = useMemo(() => {
    if (!buildings) return null

    const residenceItems = filterBuildingsByType(buildings, '民居')
    const provinceCount = new Set(residenceItems.map((item) => item.province ?? '未知地区')).size

    const stats: ChapterFrameStat[] = [
      {
        label: '民居样本',
        value: formatNumber(residenceItems.length),
        note: '以民居类型样本构建气候环境与形制倾向矩阵。',
      },
      {
        label: '覆盖省份',
        value: formatNumber(provinceCount),
        note: '用于识别地方样式与聚落体系的地域分布。',
      },
      {
        label: '环境带',
        value: '5',
        note: '按温度、降水、海拔与现有 climate_zone 共同切分为五类环境带。',
      },
      {
        label: '矩阵单元',
        value: '25',
        note: '5×5 单元全部由现有样本字段计算得到，不做空格占位。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'climate-matrix',
        label: '气候形制矩阵',
        sublabel: 'Climate × Form Matrix',
        kicker: 'Primary Visual',
        title: '5×5 气候形制矩阵：五类环境带与五组形制变量的对照',
        summary: '每格显示基于现有环境与材料字段推导出的形制倾向指数，以及该单元触发样本数。',
        content: <ResidenceClimateMatrix items={residenceItems} />,
      },
      {
        id: 'supporting-charts',
        label: '环境与地域',
        sublabel: 'Supporting Views',
        kicker: 'Supporting Charts',
        title: '降水 × 海拔散点 + 省域重心分布图',
        summary: '辅助图补充环境梯度与省域聚集关系，并明确地图层为省级重心聚合而非省界热力。',
        content: <ResidenceAuxCharts items={residenceItems} />,
      },
    ]

    return { stats, sections }
  }, [buildings])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter2"
      intro="“居”章节以 5×5 环境-形制矩阵为主视觉，利用现有降水、气温、海拔与材料字段推导民居形制倾向，散点与省域重心图作为辅助证据。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeGovernmentPage() {
  const buildings = useBuildings()
  const yamenHierarchy = useYamenHierarchy()

  const content = useMemo(() => {
    if (!buildings || !yamenHierarchy) return null

    const governmentItems = filterBuildingsByType(buildings, '官府')
    const countyRecords = yamenHierarchy.filter((item) => item.level.includes('县'))
    const governorRecords = yamenHierarchy.filter((item) => item.level.includes('督抚'))
    const countyScale = averageBy(countyRecords, (item) => item.footprint_length_m)
    const governorScale = averageBy(governorRecords, (item) => item.footprint_length_m)
    const measuredLevels = countyRecords.length > 0 && governorRecords.length > 0 ? 2 : 0
    const zoneCount =
      (countyRecords[0]?.main_halls.length ?? 5) +
      5 +
      5 +
      (governorRecords[0]?.main_halls.length ?? 5)

    const stats: ChapterFrameStat[] = [
      {
        label: '官府样本',
        value: formatNumber(governmentItems.length),
        note: '官府类样本用于支撑衙署尺度与等级讨论。',
      },
      {
        label: '展开层级',
        value: '4 级',
        note: '县、府、省、督抚四级由下至上展开，其中两端为实测层，中间两层为比例参照。',
      },
      {
        label: '实测层级',
        value: `${measuredLevels} / 4`,
        note: '当前仅县级与督抚级具备独立案例数据，府级与省级仍用于比例参照。',
      },
      {
        label: '尺度跨度',
        value: `${Math.round(countyScale)}m → ${Math.round(governorScale)}m`,
        note: '以 chapter2_yamen_hierarchy 的两端实测尺度做比例缩放。',
      },
      {
        label: '分区标注',
        value: formatNumber(zoneCount),
        note: '各层 footprint 均附功能分区标注，并区分实测层与参照层。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'yamen-axis',
        label: '衙署等级展开轴',
        sublabel: 'Hierarchy Footprint Axis',
        kicker: 'Primary Visual',
        title: '四级行政建筑 footprint 纵向比例对照',
        summary: '县级与督抚级使用现有实测案例尺度，府级与省级作为中间比例参照层，重点展示体量梯度与分区秩序。',
        content: <YamenHierarchyAxis records={yamenHierarchy} />,
      },
    ]

    return { stats, sections }
  }, [buildings, yamenHierarchy])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter3"
      intro="“政”章节以衙署等级展开轴为主视觉：县级与督抚级来自现有案例，府级与省级作为比例参照层，用来呈现治理等级的体量差异与分区秩序。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemePalacePage() {
  const palaceAxis = usePalaceAxis()

  const content = useMemo(() => {
    if (!palaceAxis) return null
    if (palaceAxis.length === 0) return null

    const rankValues = palaceAxis
      .map((item) => item.ritual_rank)
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    const bayCounts = palaceAxis.map((item) => item.bay_count)

    const maxRank = rankValues.length ? Math.max(...rankValues) : 0
    const minRank = rankValues.length ? Math.min(...rankValues) : 0
    const dominantRoof =
      countBy(palaceAxis, (item) => {
        if (item.roof_form.includes('庑殿')) return '庑殿'
        if (item.roof_form.includes('歇山')) return '歇山'
        if (item.roof_form.includes('攒尖')) return '攒尖'
        return '其他'
      })[0]?.label ?? '未标注'

    const stats: ChapterFrameStat[] = [
      {
        label: '中轴节点',
        value: String(palaceAxis.length),
        note: '大清门至乾清宫，按礼制序列串联为 8 个核心节点。',
      },
      {
        label: '开间跨度',
        value: `${Math.min(...bayCounts)} - ${Math.max(...bayCounts)}`,
        note: '由中轴节点真实开间数推导剖面宽度比例。',
      },
      {
        label: '礼制区间',
        value: `${minRank} - ${maxRank}`,
        note: '礼制等级随中轴推进逐步抬升，并在外朝达到峰值。',
      },
      {
        label: '主导屋顶',
        value: dominantRoof,
        note: '庑殿与歇山共同构成中轴礼制表达的核心屋顶语言。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'axis-scroll',
        label: '中轴长卷',
        sublabel: 'Forbidden City Axis Scroll',
        kicker: 'Primary Visual',
        title: '紫禁城中轴实景长卷（8 节点 Scrollama）',
        summary: '8 个中轴节点依次切换，对应同一组礼制字段。',
        content: <PalaceAxisScroll items={palaceAxis} />,
      },
      {
        id: 'ritual-charts',
        label: '礼制图表组',
        sublabel: 'Supporting Charts',
        kicker: 'Supporting Charts',
        title: '从礼序、形制、功能到修缮的多维图谱',
        summary: '用 4 张高阶辅助图交叉阅读开间、台基、屋顶、礼制等级、空间阶段与重建年代。',
        content: <PalaceAxisAdvancedCharts items={palaceAxis} />,
      },
    ]

    return { stats, sections }
  }, [palaceAxis])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter4"
      intro="“极”章节以前置中轴长卷建立礼序叙事，再以后置图表组继续拆解开间、台基、屋顶、等级与重修脉络。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeBridgePage() {
  const buildings = useBuildings()
  const bridgeDetails = useBridgeDetails()

  const content = useMemo(() => {
    if (!bridgeDetails || !buildings) return null
    if (bridgeDetails.length === 0) return null

    const bridgeCatalog = filterBuildingsByType(buildings, '桥梁')

    const dynastyYear = (dynasty: string) => {
      if (dynasty.includes('隋')) return 605
      if (dynasty.includes('唐')) return 760
      if (dynasty.includes('北宋')) return 1050
      if (dynasty.includes('南宋')) return 1180
      if (dynasty.includes('宋')) return 1100
      if (dynasty.includes('金')) return 1200
      if (dynasty.includes('元')) return 1320
      if (dynasty.includes('明')) return 1560
      if (dynasty.includes('清')) return 1770
      return 1500
    }

    const maxSpan = Math.max(...bridgeDetails.map((item) => item.span_m))
    const minSpan = Math.min(...bridgeDetails.map((item) => item.span_m))
    const structureCounts = countBy(bridgeDetails, (item) => item.structure_type)
    const dominantStructure = structureCounts[0]
    const sortedByTime = [...bridgeDetails].sort((a, b) => dynastyYear(a.dynasty) - dynastyYear(b.dynasty))
    const earliestDynasty = sortedByTime[0]?.dynasty ?? '隋'
    const latestDynasty = sortedByTime[sortedByTime.length - 1]?.dynasty ?? '清'

    const stats: ChapterFrameStat[] = [
      {
        label: '实测锚点',
        value: formatNumber(bridgeDetails.length),
        note: '20 座桥具备明确跨径字段，作为演化树与散点锚点。',
      },
      {
        label: '国保桥例',
        value: formatNumber(bridgeCatalog.length),
        note: '从 buildings_points 过滤桥梁条目，作为可切换的补点层，不与实测锚点等权。',
      },
      {
        label: '跨径范围',
        value: `${minSpan.toFixed(1)} - ${maxSpan.toFixed(1)}m`,
        note: '从小跨交通桥到超大跨浮桥/索桥，构成连续演化梯度。',
      },
      {
        label: '主导结构',
        value: dominantStructure?.label ?? '—',
        note: `${dominantStructure?.value ?? 0} 例，反映现存样本中最稳定的结构传统。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'bridge-linked',
        label: '结构演化联动图',
        sublabel: 'Evolution Tree + Span Scatter',
        kicker: 'Primary Visual',
        title: '主视觉：结构演化树 + 跨径年代散点（双联动）',
        summary: `${earliestDynasty} 至 ${latestDynasty} 的桥梁样本在同一屏联动，默认先读实测锚点，再按需切换补点层做密度比较。`,
        content: <BridgeEvolutionLinked items={bridgeDetails} catalog={bridgeCatalog} />,
      },
    ]

    return { stats, sections }
  }, [bridgeDetails, buildings])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter5"
      intro="“跨”章节以结构演化树与跨径年代散点构成双联动主视觉，优先展示实测桥例，并保留补点层用于时间密度比较。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
