import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
  ScatterPlotChart,
  ViolinLiteChart,
} from '../components/visualizations/DenseCharts'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
} from '../types/data'
import { loadBuildingsGeoJson } from '../utils/dataLoader'

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B6914',
  砖木构: '#9C7A4F',
  石构: '#7A5C8A',
  土坯构: '#B8472A',
}

const CURRENT_YEAR = new Date().getFullYear()

interface StatItem {
  label: string
  value: string
  note?: string
}

interface NarrativeSection {
  id: string
  label: string
  sublabel: string
  kicker: string
  title: string
  summary?: string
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
        label: '概览',
        sublabel: '',
        icon: '00',
      },
      ...sections.map((section, index) => ({
        id: `${chapterId}-${section.id}`,
        label: section.label,
        sublabel: section.sublabel,
        icon: `0${index + 1}`.slice(-2),
      })),
    ],
    [chapterId, sections],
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

          <h2>{chapterMeta.title}</h2>
        </div>

        <div className="theme-story-stats">
          {stats.map((item) => (
            <article key={item.label} className="theme-story-stat">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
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
            {section.summary ? <p>{section.summary}</p> : null}
          </div>
          {section.content}
        </section>
      ))}
    </div>
  )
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
  return (
    <CategoryPage
      chapterId="chapter2"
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
      chapterId="chapter3"
      buildingType="官府"
      intro="官府建筑把治理秩序写进了空间。它们不仅是办公地点，更是政治等级、礼制边界和地方秩序的可见界面，因此特别适合从时间结构、地域节点和材料体系三个层面同时观看。"
      roleNote="官府是四类建筑中第二大的类型，体量仅次于民居。现有样本明显集中在明清，并在山西、河南、四川、河北等地形成重要治理节点带。"
      timeNote="官府样本的高峰并不平均分布于整个古代，而是强烈集中在制度更成熟、建造与维护更系统的时期。这种时间偏移，直接影响了今天观众看到的「官式建筑印象」。"
      environmentNote="官府虽然以制度逻辑为核心，但仍然要落在现实的地貌与气候条件中。它们往往出现在稳定聚居区与交通节点附近，因此环境分布相对更收束。"
      sampleNote="当抽象的治理结构回到具体样本，观众才能真正理解「秩序」不是抽象概念，而是被建筑一层层组织出来的空间现实。"
    />
  )
}

export function ThemePalacePage() {
  return (
    <CategoryPage
      chapterId="chapter4"
      buildingType="皇宫"
      intro="皇宫样本在数量上最少，却拥有最强的集中度与象征性。它们把国家礼制、权力中心和总体工程能力压缩在极少数空间中，因此不宜只做大图展示，更要让观众读出它的高度集中与高度制度化。"
      roleNote="皇宫在样本库中只占很小比例，但北京及少数国家级中心几乎构成了它的全部可见面。数量少，恰恰意味着每一个样本都承载着更高密度的历史信息。"
      timeNote="从时间上看，皇宫样本主要集中于明清，并向更早时期留下少量极具辨识度的节点。这种稀缺性决定了它更适合做精品案例型专题，而不是大样本平均叙事。"
      environmentNote="虽然皇宫深受礼制与总体布局制约，但它们同样落在具体地理环境里。北京高集中、西藏高海拔等特征，让这类建筑具有非常鲜明的地理象征性。"
      sampleNote="皇宫样本少而重，每一处都可以成为跨页面反复出现的核心案例，用来承接礼制、权力、景观与工程能力。"
    />
  )
}

export function ThemeBridgePage() {
  return (
    <CategoryPage
      chapterId="chapter5"
      buildingType="桥梁"
      intro="桥梁把古代建筑成就直接推进到工程与交通网络层面。相比民居、官府和皇宫，它更容易把结构、选材、跨越能力和地域交通条件压缩进同一张图里，因此特别适合做硬核可视化。"
      roleNote="桥梁样本数量不及民居和官府广大，却在四类建筑中最能直观呈现工程逻辑。浙江、福建、河北、江西等地构成当前样本的主要区域高地。"
      timeNote="桥梁的时间结构相对更长，除了明清高峰，也保留了宋代及更早时期的关键节点。这让它成为观察长期工程传统的极佳入口。"
      environmentNote="桥梁与水系、地形和交通联系最紧密，因此它在降水更高、河网更密的区域明显更活跃，同时石构材料也更容易在这些区域形成稳定留存。"
      sampleNote="桥梁专题最适合把具体样本重新放回河流、通道与区域联系中看，这样它就不只是单体建筑，而是整个交通文明的支点。"
    />
  )
}
