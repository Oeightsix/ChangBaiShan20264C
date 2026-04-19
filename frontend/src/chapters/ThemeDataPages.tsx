import React, { useEffect, useMemo, useRef, useState } from 'react'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'
import {
  ChartCard,
  DataTable,
  HeatmapChart,
  HorizontalBarRankChart,
  LollipopChart,
  ScatterPlotChart,
  StackedBarChart,
  ViolinLiteChart,
} from '../components/visualizations/DenseCharts'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'
import {
  loadBuildingsGeoJson,
  loadSpatialSummary,
  loadTimelineData,
} from '../utils/dataLoader'

const TYPE_COLORS: Record<string, string> = {
  民居: '#6B8E6B',
  官府: '#2D5F8A',
  皇宫: '#B8472A',
  桥梁: '#9C7A4F',
}

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B6914',
  砖木构: '#9C7A4F',
  石构: '#7A5C8A',
  土砖构: '#B8472A',
}

const CLIMATE_COLORS: Record<string, string> = {
  温带季风区: '#2D5F8A',
  湿热区: '#B8472A',
  干旱与半干旱区: '#9C7A4F',
  温润区: '#6B8E6B',
}

const CURRENT_YEAR = new Date().getFullYear()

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

interface StatItem {
  label: string
  value: string
  note: string
}

interface NarrativeSection {
  id: string
  label: string
  sublabel: string
  kicker: string
  title: string
  summary: string
  content: React.ReactNode
}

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

function buildTimelineGroups(timeline: TimelineData, limit = 8) {
  return [...timeline.timeline]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .slice(0, limit)
    .map((item) => ({
      label: item.dynasty,
      values: item.type_breakdown ?? {},
    }))
}

function buildProvinceTypeGroups(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
  maxGroups = 8,
) {
  const provinceMap = new Map<string, Record<string, number>>()

  collection.features.forEach((feature) => {
    const province = feature.properties.province || '未标注'
    const type = feature.properties.bld_type || '未标注'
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

function buildTypeMaterialGroups(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
) {
  const typeMap = new Map<string, Record<string, number>>()

  collection.features.forEach((feature) => {
    const type = feature.properties.bld_type || '未标注'
    const material = feature.properties.material || '未标注'
    const bucket = typeMap.get(type) ?? {}
    bucket[material] = (bucket[material] ?? 0) + 1
    typeMap.set(type, bucket)
  })

  return Array.from(typeMap.entries()).map(([label, values]) => ({ label, values }))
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
      label: `${item.name}｜${item.province ?? '未知地区'}｜${item.material ?? '材料未标注'}`,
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

function buildTypeProfileRows(collection: GeoJsonFeatureCollection<BuildingPointProperties>) {
  const all = collection.features.map((feature) => feature.properties)
  const total = all.length
  const types = ['民居', '官府', '皇宫', '桥梁']
  const roleCopy: Record<string, string> = {
    民居: '承接日常生活、聚落记忆与地方营造经验',
    官府: '承接治理秩序、行政等级与城市公共空间',
    皇宫: '承接国家礼制、权力中心与总体工程组织',
    桥梁: '承接水陆交通、跨越技术与区域连接能力',
  }

  return types.map((type) => {
    const items = all.filter((item) => item.bld_type === type)
    const provinces = countBy(items, (item) => item.province)
    const dynasties = countBy(items, (item) => item.dynasty)
    const materials = countBy(items, (item) => item.material)

    return {
      type,
      count: items.length,
      share: formatPercent(items.length, total),
      province: provinces[0]?.label ?? '—',
      dynasty: dynasties[0]?.label ?? '—',
      material: materials[0]?.label ?? '—',
      role: roleCopy[type],
    }
  })
}

function buildMethodRows() {
  return [
    {
      field: <strong>空间位置</strong>,
      meaning: '记录建筑所在省域与坐标，帮助观众从全国到地方逐层钻取。',
    },
    {
      field: <strong>朝代与年代</strong>,
      meaning: '说明样本出现于何时，哪些时期留存最集中，哪些时期几乎失语。',
    },
    {
      field: <strong>建筑类型</strong>,
      meaning: '把民居、官府、皇宫、桥梁区分为四条并行又可比较的文明线索。',
    },
    {
      field: <strong>材料与结构</strong>,
      meaning: '用来观察砖木构、木构、石构等营造逻辑如何随环境与功能变化。',
    },
    {
      field: <strong>气候与地形</strong>,
      meaning: '把降水、温度、海拔引入页面，解释地域分布背后的自然条件。',
    },
    {
      field: <strong>保护批次</strong>,
      meaning: '展示这些古建筑是在什么时间进入今天的公共保护与命名体系。',
    },
  ]
}

function buildScopeRows() {
  return [
    {
      range: <strong>纳入本届主题</strong>,
      content: '民居、官府、皇宫、桥梁',
      note: '它们共同构成“中华优秀传统文化系列之六”在建筑主题下的主体。',
    },
    {
      range: <strong>时间边界</strong>,
      content: '1911 年以前',
      note: '将研究对象稳定在古代建筑成就的历史范围内，避免现代建筑混入。',
    },
    {
      range: <strong>不纳入本页讨论</strong>,
      content: '庙宇、宝塔、祠堂、帝王陵寝等',
      note: '这些建筑重要，但不在本次比赛限定主题范围内，因此需要主动剔除。',
    },
  ]
}

function buildLoadingState() {
  return (
    <div className="theme-story-loading">
      <span>Loading Data</span>
      <strong>正在载入本页的图表与样本信息</strong>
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
  const chapterMeta = useMemo(
    () => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null,
    [chapterId],
  )
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const headerRef = useRef<HTMLElement | null>(null)
  const sectionRefs = useRef<(HTMLElement | null)[]>([])

  const steps = useMemo(
    () => [
      {
        id: `${chapterId}-intro`,
        label: '本页导览',
        sublabel: chapterMeta?.question ?? '',
        icon: '00',
      },
      ...sections.map((section, index) => ({
        id: `${chapterId}-${section.id}`,
        label: section.label,
        sublabel: section.sublabel,
        icon: `0${index + 1}`.slice(-2),
      })),
    ],
    [chapterId, chapterMeta?.question, sections],
  )

  useEffect(() => {
    registerSteps(steps, (index) => {
      if (index === 0) {
        headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }

      sectionRefs.current[index - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [registerSteps, steps])

  useEffect(() => {
    const nodes = [headerRef.current, ...sectionRefs.current].filter(
      (node): node is HTMLElement => Boolean(node),
    )
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const activeEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (!activeEntry) return

        const index = Number((activeEntry.target as HTMLElement).dataset.stepIndex ?? 0)
        setActiveStep(index)
      },
      {
        threshold: [0.2, 0.42, 0.66],
        rootMargin: '-22% 0px -32% 0px',
      },
    )

    nodes.forEach((node, index) => {
      node.dataset.stepIndex = String(index)
      observer.observe(node)
    })

    return () => {
      observer.disconnect()
    }
  }, [sections.length, setActiveStep])

  if (!chapterMeta) return null

  return (
    <div className="theme-story-page">
      <section ref={headerRef} className="theme-story-hero">
        <div className="theme-story-copy">
          <span className="theme-story-kicker">Current Topic</span>
          <h2>{chapterMeta.title}</h2>
          <p>{intro}</p>
        </div>

        <div className="theme-story-guide">
          <ChapterGuidePanel
            question={chapterMeta.question}
            conclusion={chapterMeta.conclusion}
            handoff={chapterMeta.handoff}
            evidenceLines={chapterMeta.evidenceLines}
            readMinutes={chapterMeta.readMinutes}
            accent={chapterMeta.accent}
          />
        </div>

        <div className="theme-story-stats">
          {stats.map((item) => (
            <article key={item.label} className="theme-story-stat">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <small>{item.note}</small>
            </article>
          ))}
        </div>
      </section>

      {sections.map((section, index) => (
        <section
          key={section.id}
          ref={(node) => {
            sectionRefs.current[index] = node
          }}
          className="theme-story-section"
        >
          <div className="theme-story-section__head">
            <span>{section.kicker}</span>
            <h3>{section.title}</h3>
            <p>{section.summary}</p>
          </div>
          {section.content}
        </section>
      ))}
    </div>
  )
}

function useBuildingsAndTimeline() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadTimelineData()])
      .then(([buildingsData, timelineData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setTimeline(timelineData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setTimeline(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return { buildings, timeline }
}

function ScopeMethodPage() {
  const { buildings, timeline } = useBuildingsAndTimeline()

  const content = useMemo(() => {
    if (!buildings || !timeline) return null

    const heatmap = buildTimelineHeatmapData(timeline)
    const typeTotals = Object.entries(timeline.type_total ?? {}).map(([label, value]) => ({ label, value }))
    const materialTotals = Object.entries(timeline.material_total ?? {}).map(([label, value]) => ({ label, value }))
    const provinceRank = Object.entries(timeline.province_top10 ?? {}).map(([label, value]) => ({ label, value }))
    const batchRank = Object.entries(timeline.batch_distribution ?? {}).map(([label, value]) => ({ label, value }))
    const total = buildings.features.length
    const dynastyCount = timeline.timeline.length
    const batchCount = Object.keys(timeline.batch_distribution ?? {}).length

    const stats: StatItem[] = [
      {
        label: '样本总量',
        value: formatNumber(total),
        note: '当前平台用于展示的古建筑样本数',
      },
      {
        label: '主题类型',
        value: '4 类',
        note: '民居、官府、皇宫、桥梁',
      },
      {
        label: '时间层级',
        value: `${dynastyCount} 段`,
        note: '从春秋到清代的历史序列',
      },
      {
        label: '保护批次',
        value: `${batchCount} 批`,
        note: '现存样本如何进入今天的公共视野',
      },
    ]

    const sections: NarrativeSection[] = [
      {
        id: 'scope',
        label: '题界边界',
        sublabel: '明确纳入与排除范围',
        kicker: 'Scope',
        title: '我们讲述的是哪一部分古代建筑成就',
        summary:
          '本页先把作品边界立稳：不是泛泛谈“中国古代建筑”，而是在比赛主题限定下，只讨论民居、官府、皇宫与桥梁，并把时间稳定在 1911 年以前。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Theme Boundary"
              title="主题范围与排除项"
              description="先交代清楚讨论对象，后续所有图表与案例才有明确的解释范围。"
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'range', label: '范围' },
                  { key: 'content', label: '内容' },
                  { key: 'note', label: '说明' },
                ]}
                rows={buildScopeRows()}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Core Composition"
              title="四类建筑与材料底座"
              description="在进入具体章节之前，先看到整个样本库最基础的构成比例。"
              accent="var(--accent-gold)"
            >
              <div className="viz-grid viz-grid--single">
                <HorizontalBarRankChart items={typeTotals} accent="#B8472A" />
                <HorizontalBarRankChart items={materialTotals} accent="#9C7A4F" />
              </div>
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'time',
        label: '时间边界',
        sublabel: '样本在哪些朝代最集中',
        kicker: 'Time',
        title: '今天被看见的样本，本身已经历过时间筛选',
        summary:
          '从时间矩阵看，现存样本显著向明清两代集中，而更早时期的样本稀少得多。这意味着观众今天看到的“古代建筑全貌”，其实已经被留存条件和现代保护制度筛选过一次。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty × Type"
              title="朝代与类型的时间矩阵"
              description="一眼看出哪些类型在哪些历史阶段最集中，哪些时期只剩极少数幸存样本。"
              accent="var(--accent-red)"
            >
              <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={430} />
            </ChartCard>

            <ChartCard
              eyebrow="Batch Timeline"
              title="进入公共保护体系的批次分布"
              description="这不是古建筑本身的年代，而是它们何时被今天重新命名、重新看见。"
              accent="var(--accent-blue)"
            >
              <HorizontalBarRankChart items={batchRank} accent="#2D5F8A" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'structure',
        label: '样本结构',
        sublabel: '省域分布与空间重心',
        kicker: 'Structure',
        title: '样本并不是平均铺开，而是明显集中在少数省域',
        summary:
          '山西、浙江、河南、四川、江苏等地构成了当前样本的主要空间重心。它们共同决定了平台首页地图和后续专题页最值得优先打开的区域。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Rank"
              title="样本最多的重点省份"
              description="这些省份构成了平台地图钻取与类型分析的核心落点。"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceRank} color="#2D5F8A" height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Interpretation"
              title="本页的基本结论"
              description="题界与方法不是形式步骤，而是整个平台可信度的基础。"
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'item', label: '结论' },
                  { key: 'detail', label: '说明' },
                ]}
                rows={[
                  {
                    item: <strong>主题必须先收紧</strong>,
                    detail: '只有先收紧到四类建筑与 1911 年以前，后续页面才不会偏离比赛主题。',
                  },
                  {
                    item: <strong>明清占据最大可见面</strong>,
                    detail: '今天最容易被观众看见的样本，主要来自明清，而更早时期留存明显稀少。',
                  },
                  {
                    item: <strong>少数省份构成重心</strong>,
                    detail: '山西、浙江、河南等地决定了全站地图、类型库与案例页的空间焦点。',
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'method',
        label: '方法说明',
        sublabel: '每条记录如何支持叙事',
        kicker: 'Method',
        title: '数据并不是背景，而是讲述建筑成就的观察坐标',
        summary:
          '这套平台不是单纯展示建筑图片，而是用位置、年代、类型、材料、环境与保护信息，把每一座建筑放回可比较、可解释的证据网络里。',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Data Fields"
              title="观众在平台中实际看到的六类信息"
              description="这些字段共同支撑地图页、类型页与专题页之间的联动。"
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'field', label: '信息层' },
                  { key: 'meaning', label: '它帮助解释什么' },
                ]}
                rows={buildMethodRows()}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return {
      intro:
        '这一页不是“开场白”，而是整个平台的边界说明书。它先告诉观众：我们究竟在看哪一批古建筑、为什么只看这四类、以及今天可见的样本其实已经被历史存续和现代命名共同筛选过。',
      stats,
      sections,
    }
  }, [buildings, timeline])

  if (!content) return buildLoadingState()

  return (
    <NarrativeChapterFrame
      chapterId="chapter1"
      intro={content.intro}
      stats={content.stats}
      sections={content.sections}
    />
  )
}

function FourTypeOverviewPage() {
  const { buildings, timeline } = useBuildingsAndTimeline()
  const [spatial, setSpatial] = useState<SpatialSummaryPayload | null>(null)

  useEffect(() => {
    let isMounted = true

    loadSpatialSummary<SpatialSummaryPayload>()
      .then((data) => {
        if (!isMounted) return
        setSpatial(data)
      })
      .catch(() => {
        if (!isMounted) return
        setSpatial(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!buildings || !timeline || !spatial) return null

    const profiles = buildTypeProfileRows(buildings)
    const timelineGroups = buildTimelineGroups(timeline)
    const provinceGroups = buildProvinceTypeGroups(buildings, 8)
    const typeMaterialGroups = buildTypeMaterialGroups(buildings)
    const materialKeys = Array.from(new Set(typeMaterialGroups.flatMap((group) => Object.keys(group.values))))
    const scatterPoints = buildings.features
      .map((feature) => feature.properties)
      .filter(
        (item) =>
          typeof item.precipitation === 'number' &&
          typeof item.elevation === 'number',
      )
      .map((item) => ({
        x: item.precipitation as number,
        y: item.elevation as number,
        r: 4,
        fill: TYPE_COLORS[item.bld_type] ?? '#9C7A4F',
        opacity: 0.34,
        label: `${item.name}｜${item.bld_type}｜${item.province ?? '未知地区'}`,
      }))

    const riverItems = Object.entries(spatial.river_distance_distribution ?? {}).map(([label, value]) => ({ label, value }))

    const stats: StatItem[] = [
      {
        label: '四类总样本',
        value: formatNumber(buildings.features.length),
        note: '民居、官府、皇宫、桥梁共同构成平台主体',
      },
      {
        label: '空间热点',
        value: formatNumber(spatial.active_hubs_count),
        note: '空间分析识别出的重点聚集单元',
      },
      {
        label: "Moran's I",
        value: spatial.spatial_autocorrelation?.morans_i?.toFixed(3) ?? '—',
        note: spatial.spatial_autocorrelation?.conclusion ?? '用于说明是否存在空间聚集',
      },
      {
        label: '全局 R²',
        value: spatial.gwr_model?.global_r2?.toFixed(3) ?? '—',
        note: '高程与降水对空间分布的解释力度',
      },
    ]

    const sections: NarrativeSection[] = [
      {
        id: 'roles',
        label: '四类角色',
        sublabel: '各自服务于怎样的社会空间',
        kicker: 'Roles',
        title: '四类建筑并不是并列目录，而是四种社会空间角色',
        summary:
          '民居对应日常生活，官府对应治理秩序，皇宫对应国家礼制，桥梁对应交通工程。只有把它们放在一起比较，后面的单类专题页才真正有参照系。',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Type Profiles"
              title="四类建筑的体量、重心与主导材料"
              description="这张表让观众先建立一个总体坐标，再进入单类页面阅读细节。"
              accent="var(--accent-blue)"
            >
              <DataTable
                columns={[
                  { key: 'type', label: '类型' },
                  { key: 'count', label: '样本数', align: 'right' },
                  { key: 'share', label: '占比', align: 'right' },
                  { key: 'province', label: '主导省份' },
                  { key: 'dynasty', label: '主导朝代' },
                  { key: 'material', label: '主导材料' },
                  { key: 'role', label: '角色' },
                ]}
                rows={profiles.map((item) => ({
                  type: <strong>{item.type}</strong>,
                  count: item.count,
                  share: item.share,
                  province: item.province,
                  dynasty: item.dynasty,
                  material: item.material,
                  role: item.role,
                }))}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'timeline',
        label: '时间结构',
        sublabel: '哪些朝代构成主体可见面',
        kicker: 'Timeline',
        title: '样本的可见面，主要由明清两代和少数核心省份共同塑造',
        summary:
          '时间结构告诉我们今天“最容易被看见”的建筑成就主要来自哪些朝代；地域结构则说明这种可见面并不是全国平均展开，而是由少数省域集中托起。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty Composition"
              title="高样本朝代的类型构成"
              description="把体量最大的朝代拿出来比较，四类建筑之间的重心差异会更直观。"
              accent="var(--accent-red)"
            >
              <StackedBarChart groups={timelineGroups} keys={Object.keys(TYPE_COLORS)} colors={TYPE_COLORS} yLabel="样本数量" />
            </ChartCard>

            <ChartCard
              eyebrow="Province Composition"
              title="重点省份的四类建筑结构"
              description="同样是样本高地，不同省份的四类构成差异很大，这决定了后续专题页的地域气质。"
              accent="var(--accent-blue)"
            >
              <StackedBarChart groups={provinceGroups} keys={Object.keys(TYPE_COLORS)} colors={TYPE_COLORS} yLabel="样本数量" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'space',
        label: '空间条件',
        sublabel: '类型如何落在不同自然环境中',
        kicker: 'Space',
        title: '四类建筑既有功能分工，也落在不同的自然条件里',
        summary:
          '从高程、降水、水系距离等维度看，古建筑分布并不是随机点状散落，而是和地形、气候、交通可达性共同作用的结果。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Environment Scatter"
              title="降水与海拔中的类型分布"
              description="不同类型建筑在环境坐标中的落点并不一致，桥梁更贴近湿润交通走廊，官府与民居更明显嵌入稳定聚居区。"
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
              eyebrow="River Distance"
              title="距主要河流水系的样本分布"
              description="空间分析说明，大量建筑样本并不远离水系与交通条件。"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={riverItems} color="#2D5F8A" height={360} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'evidence',
        label: '空间证据',
        sublabel: '统计模型给出的结论',
        kicker: 'Evidence',
        title: '从空间统计上看，分布并不是偶然，而是存在明确聚集',
        summary:
          'Moran’s I 指向显著聚集，高程与降水是当前数据里最能解释古建筑空间差异的两个环境因子。这为地图页和类型页提供了可靠的底层解释。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Type × Material"
              title="四类建筑与主要材料的对应关系"
              description="类型与材料并不是一一固定，但已经出现非常清晰的偏好。"
              accent="var(--accent-brown)"
            >
              <StackedBarChart groups={typeMaterialGroups} keys={materialKeys} colors={MATERIAL_COLORS} yLabel="样本数量" />
            </ChartCard>

            <ChartCard
              eyebrow="Spatial Summary"
              title="空间统计摘要"
              description="把模型结果集中在一张卡片上，便于观众把地图直觉和数据判断对上。"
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
                    metric: <strong>空间自相关</strong>,
                    value: spatial.spatial_autocorrelation?.morans_i?.toFixed(3) ?? '—',
                    note: spatial.spatial_autocorrelation?.conclusion ?? '—',
                  },
                  {
                    metric: <strong>显著性 p 值</strong>,
                    value: spatial.spatial_autocorrelation?.p_value?.toFixed(3) ?? '—',
                    note: '用于判断聚集是否显著',
                  },
                  {
                    metric: <strong>GWR 全局 R²</strong>,
                    value: spatial.gwr_model?.global_r2?.toFixed(3) ?? '—',
                    note: `主要解释因子：${(spatial.gwr_model?.feature_importances ?? []).join('、') || '—'}`,
                  },
                  {
                    metric: <strong>平均海拔</strong>,
                    value: spatial.elevation_stats?.mean?.toFixed(1) ?? '—',
                    note: `中位数 ${spatial.elevation_stats?.median?.toFixed(1) ?? '—'} 米`,
                  },
                  {
                    metric: <strong>平均降水</strong>,
                    value: spatial.precip_stats?.mean?.toFixed(1) ?? '—',
                    note: `中位数 ${spatial.precip_stats?.median?.toFixed(1) ?? '—'} 毫米`,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return {
      intro:
        '这一页不是简单地把四类建筑排成列表，而是要先建立一个总览坐标：它们分别服务于什么社会空间、最集中出现在哪些朝代和省份、以及自然环境如何影响它们的分布格局。',
      stats,
      sections,
    }
  }, [buildings, spatial, timeline])

  if (!content) return buildLoadingState()

  return (
    <NarrativeChapterFrame
      chapterId="chapter2"
      intro={content.intro}
      stats={content.stats}
      sections={content.sections}
    />
  )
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
  const { buildings } = useBuildingsAndTimeline()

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
        note: `${dominantDynasty?.value ?? 0} 处样本属于这一时段`,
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
              description="材料偏好能够帮助观众快速理解这一类建筑的营造逻辑。"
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
              description="每个点是一处样本，颜色对应材料体系，帮助观众把环境条件和营造选择联系起来。"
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
                    note: '用来判断它更常见于高地、山地还是平原',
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

  if (!content) return buildLoadingState()

  return (
    <NarrativeChapterFrame
      chapterId={chapterId}
      intro={intro}
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeScopeMethodPage() {
  return <ScopeMethodPage />
}

export function ThemeFourTypeOverviewPage() {
  return <FourTypeOverviewPage />
}

export function ThemeResidencePage() {
  return (
    <CategoryPage
      chapterId="chapter3"
      buildingType="民居"
      intro="民居不是古代建筑体系中的背景板，而是它最宽广的底座。它记录着普通人的居住秩序、地方社会的聚落结构，也最直接地把材料、气候和生活方式沉淀成可见空间。"
      roleNote="民居是四类建筑中体量最大的类型，构成当前样本库最宽广的日常生活层。它的高峰主要落在明清两代，同时在山西、江浙与西南地区形成若干具有鲜明地方性的密集样本带。"
      timeNote="从时间上看，民居样本的绝大多数集中于明清；从地域上看，它并不是在全国平均分布，而是明显受地方聚落传统和区域文化带牵引。"
      environmentNote="民居比其他类型更强烈地暴露出地方适应性：它既跟随气候与材料，也跟随宗族组织、生活方式和聚落尺度，因而会在不同环境区形成截然不同的样貌。"
      sampleNote="代表样本并不是为了罗列名单，而是为了让观众看到：宏观统计背后，每一处民居都是地方生活世界的具体沉淀。"
    />
  )
}

export function ThemeGovernmentPage() {
  return (
    <CategoryPage
      chapterId="chapter4"
      buildingType="官府"
      intro="官府建筑把治理秩序写进了空间。它们不仅是办公地点，更是行政等级、礼制边界和地方秩序的可见界面，因此特别适合从时间结构、地域节点和材料体系三个层面同时观看。"
      roleNote="官府是四类建筑中第二大的类型，体量仅次于民居。现有样本明显集中在明清，并在山西、河南、四川、河北等地形成重要治理节点带。"
      timeNote="官府样本的高峰并不平均分布于整个古代，而是强烈集中在制度更成熟、建造与维护更系统的时期。这种时间偏移，直接影响了今天观众看到的“官式建筑印象”。"
      environmentNote="官府虽然以制度逻辑为核心，但仍然要落在现实的地形与气候条件中。它们往往出现在稳定聚居区与交通节点附近，因此环境分布相对更收束。"
      sampleNote="当抽象的治理结构回到具体样本，观众才能真正理解“秩序”不是概念，而是被建筑一层层组织出来的空间现实。"
    />
  )
}

export function ThemePalacePage() {
  return (
    <CategoryPage
      chapterId="chapter5"
      buildingType="皇宫"
      intro="皇宫样本在数量上最少，却拥有最强的集中度与象征性。它们把国家礼制、权力中心和总体工程能力压缩在极少数空间中，因此不宜只做“大图好看”，更要让观众读出它的高度集中与高度制度化。"
      roleNote="皇宫在样本库中只占很小比例，但北京及少数国家级中心几乎垄断了它的可见面。数量少，恰恰意味着每一个样本都承载着更高密度的历史信息。"
      timeNote="从时间上看，皇宫样本主要集中于明清，并向更早时期留下少量极具辨识度的节点。这种稀缺性决定了它更适合做精品案例型专题，而不是大样本平均叙事。"
      environmentNote="虽然皇宫深受礼制与总体布局支配，但它们同样落在具体地理环境里。北京高集中、西藏高海拔等特征，让这类建筑具有非常鲜明的地理象征性。"
      sampleNote="皇宫样本少而重，每一处都可以成为跨页面反复出现的核心案例，用来承接礼制、权力、景观与工程能力。"
    />
  )
}

export function ThemeBridgePage() {
  return (
    <CategoryPage
      chapterId="chapter6"
      buildingType="桥梁"
      intro="桥梁把古代建筑成就直接推进到工程与交通网络层面。相比民居、官府和皇宫，它更容易把结构、选材、跨越能力和地域交通条件压缩进同一张图里，因此特别适合做“硬核”可视化。"
      roleNote="桥梁样本数量不如民居和官府庞大，却在四类建筑中最能直观呈现工程逻辑。浙江、福建、河北、江西等地构成当前样本的主要区域高地。"
      timeNote="桥梁的时间结构相对更长，除了明清高峰，也保留了宋代及更早时期的关键节点。这让它成为观察长期工程传统的极佳入口。"
      environmentNote="桥梁与水系、地形和交通联系最紧密，因此它在降水更高、河网更密的区域明显更活跃，同时石构材料也更容易在这些区域形成稳定留存。"
      sampleNote="桥梁专题最适合把具体样本重新放回河流、通道与区域联系中看，这样它就不只是单体建筑，而是整个交通文明的支点。"
    />
  )
}
