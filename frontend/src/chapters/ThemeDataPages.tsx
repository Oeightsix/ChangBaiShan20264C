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
              eyebrow="Reading Notes"
              title="这一页最值得带走的四个数字"
              description="把复杂页面压缩成四条最重要的观察结论，方便观众记住。"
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
    const climateBands = new Set(
      residenceItems.map((item) => {
        if (typeof item.elevation === 'number' && item.elevation >= 2400) return '高原寒冷区'
        if ((item.climate_zone ?? '').includes('湿热')) return '湿热区'
        if ((item.climate_zone ?? '').includes('温润')) return '温润区'
        if ((item.climate_zone ?? '').includes('温带')) return '温带季风区'
        if ((item.climate_zone ?? '').includes('干旱')) return '干旱半干旱区'
        return '温润区'
      }),
    ).size

    const stats: ChapterFrameStat[] = [
      {
        label: '民居样本',
        value: formatNumber(residenceItems.length),
        note: '以民居类型样本构建气候与形制关系矩阵。',
      },
      {
        label: '覆盖省份',
        value: formatNumber(provinceCount),
        note: '用于识别地方样式与聚落体系的地域分布。',
      },
      {
        label: '气候带',
        value: formatNumber(Math.max(climateBands, 5)),
        note: '湿热、温润、温带季风、干旱半干旱、高原寒冷五带并置。',
      },
      {
        label: '矩阵单元',
        value: '25',
        note: '5×5 形制单元支持按格检索与细节展开。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'climate-matrix',
        label: '气候形制矩阵',
        sublabel: 'Climate × Form Matrix',
        kicker: 'Primary Visual',
        title: '5×5 气候形制矩阵：把民居策略压缩进同一张结构长表',
        summary:
          '每一格都对应一种气候带与形制组合。悬停时整行整列联动高亮，点击后在下方展开样本细节，作为“居”章节的主视觉与交互入口。',
        content: <ResidenceClimateMatrix items={residenceItems} />,
      },
      {
        id: 'supporting-charts',
        label: '环境与地域',
        sublabel: 'Supporting Views',
        kicker: 'Supporting Charts',
        title: '降水 × 海拔散点 + 省份分布迷你地图',
        summary:
          '辅助图表只承担证据补充：一张看环境散点，一张看省份重心，不替代主视觉矩阵。',
        content: <ResidenceAuxCharts items={residenceItems} />,
      },
    ]

    return { stats, sections }
  }, [buildings])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter2"
      intro="民居章节不再以通用图表堆叠开场，而以气候与形制的 5×5 结构矩阵作为主视觉入口。矩阵中的每个单元对应一类地方营造策略，辅助散点与迷你地图仅作为证据补充。"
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
        note: '县、府、省、督抚四级由下至上展开对照。',
      },
      {
        label: '分区标注',
        value: formatNumber(zoneCount),
        note: '每级 footprint 均附功能分区标注并支持交互高亮。',
      },
      {
        label: '尺度跨度',
        value: `${Math.round(countyScale)}m → ${Math.round(governorScale)}m`,
        note: '按 chapter2_yamen_hierarchy 的真实尺度做比例缩放。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'yamen-axis',
        label: '衙署等级展开轴',
        sublabel: 'Hierarchy Footprint Axis',
        kicker: 'Primary Visual',
        title: '四级行政建筑 footprint 纵向比例对照',
        summary:
          '从下到上依次展开县、府、省、督抚。每个 footprint 按实尺缩放，并在右侧提供功能分区可交互标注，强调考古学文献式比例阅读。',
        content: <YamenHierarchyAxis records={yamenHierarchy} />,
      },
      {
        id: 'method-note',
        label: '尺度说明',
        sublabel: 'Method Notes',
        kicker: 'Research Notes',
        title: '数据来源与尺度推导说明',
        summary:
          '县级与督抚级尺寸来自 chapter2_yamen_hierarchy 真实条目，府级与省级以两端实尺做线性插值，保证纵向轴内的比例连续性。',
        content: (
          <div className="yamen-method-notes">
            <p className="t-body">
              1. 县级与督抚级 footprint 直接读取
              <code>data/chapter2_yamen_hierarchy.json</code>。
            </p>
            <p className="t-body">
              2. 府级与省级以两端实尺插值补齐四级展开轴，仅用于比例对照，不替代独立文献考证。
            </p>
            <p className="t-body">
              3. 功能分区标注采用各级主轴院落序列（门、堂、后署）组织，hover 可定位到对应 footprint 区段。
            </p>
            <p className="t-body">
              4. 下列三张底图来自 <code>data/source_assets</code>，用于补充行政区划和地形背景，不参与主视觉比例计算。
            </p>
            <div className="research-figure-grid">
              {GOVERNMENT_REFERENCE_FIGURES.map((figure) => (
                <figure key={figure.id} className="research-figure">
                  <img src={figure.src} alt={figure.alt} loading="lazy" decoding="async" />
                  <figcaption>
                    <strong>{figure.title}</strong>
                    <span>{figure.caption}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, yamenHierarchy])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter3"
      intro="“政”章节改为衙署等级展开轴作为主视觉。我们把四级行政建筑放到同一纵向尺度上，让读者像读考古比例图一样比较 footprint 与功能分区，而不是阅读常规信息图。"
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
        title: '紫禁城中轴横向剖面长卷（Scrollama）',
        summary:
          '长卷宽度超过 4000px。滚动触发八节点依次高亮，右侧 museum label 信息卡同步切换，形成“镜头平移”式阅读节奏。',
        content: <PalaceAxisScroll items={palaceAxis} />,
      },
      {
        id: 'axis-reading',
        label: '读图说明',
        sublabel: 'Reading Notes',
        kicker: 'Method Notes',
        title: '如何阅读这张封面级主视觉',
        summary:
          '每个节点均由屋顶轮廓、柱列与台基层数构成。高亮顺序遵循礼制中轴，辅助色谱与对照表用于支持答辩中的定量解释。',
        content: (
          <div className="yamen-method-notes">
            <p className="t-body">
              1. 横向主轴按 <code>data/chapter3_palace_axis.json</code> 的顺序和字段渲染，不使用通用图表组件。
            </p>
            <p className="t-body">
              2. 建筑轮廓为 SVG 线描剖面，重点表达屋顶形制、开间宽度和台基层数，风格控制在黑白墨线 + 一抹章色金。
            </p>
            <p className="t-body">
              3. 移动端自动降级为纵向分步卡片，保留同一批字段，确保低分辨率设备可读。
            </p>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [palaceAxis])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter4"
      intro="“极”章节采用紫禁城中轴横向长卷作为主视觉。读者进入页面先看到远景剖面，随后在滚动中沿中轴推进：节点依次点亮，信息卡逐条揭示礼制等级、形制尺度与功能语义。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeBridgePage() {
  const bridgeDetails = useBridgeDetails()

  const content = useMemo(() => {
    if (!bridgeDetails) return null
    if (bridgeDetails.length === 0) return null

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
        label: '桥例样本',
        value: formatNumber(bridgeDetails.length),
        note: '覆盖梁、拱、浮、索四类结构样本，用于追踪跨径突破路径。',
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
      {
        label: '时间跨度',
        value: `${earliestDynasty} → ${latestDynasty}`,
        note: '通过跨径与年代并读，观察中国桥梁技术突破史。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'bridge-linked',
        label: '结构演化联动图',
        sublabel: 'Evolution Tree + Span Scatter',
        kicker: 'Primary Visual',
        title: '主视觉：结构演化树 + 跨径年代散点（双联动）',
        summary:
          '上半以 D3 tree 展开四支结构主干及技术突破；下半以跨径-年代散点显示每座桥的工程尺度。两图联动使“结构分化”与“跨径跃迁”在同一屏内可同时阅读。',
        content: <BridgeEvolutionLinked items={bridgeDetails} />,
      },
      {
        id: 'bridge-method',
        label: '方法说明',
        sublabel: 'Method Notes',
        kicker: 'Research Notes',
        title: '如何用这张图讲清“跨径突破史”',
        summary:
          '先从树上看结构分叉，再到散点看跨径跃迁；最后反向点击极值点，定位其所属技术路径，形成完整叙事闭环。',
        content: (
          <div className="yamen-method-notes">
            <p className="t-body">
              1. 演化树按照结构类型（梁/拱/浮/索）先分主干，再按突破语义分叉，叶节点对应具体桥例。
            </p>
            <p className="t-body">
              2. 散点图以跨径和建成年代（朝代中位年估计）构造时间-尺度坐标，点色仅区分结构类型。
            </p>
            <p className="t-body">
              3. 交互策略：散点可反查树路径，树节点可过滤散点，便于答辩时快速讲清“哪类结构在何时完成跨径突破”。
            </p>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [bridgeDetails])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId="chapter5"
      intro="“跨”章节聚焦中国桥梁的跨径突破史。主视觉把结构演化树与年代-跨径散点叠成一屏，观众可在同一视野里同时读取技术分叉与工程尺度跃迁。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
