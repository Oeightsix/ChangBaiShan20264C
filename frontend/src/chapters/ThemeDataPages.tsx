import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  HeatmapChart,
  ScatterPlotChart,
} from '../components/visualizations/DenseCharts'
import BridgeEvolutionLinked from '../components/visualizations/BridgeEvolutionLinked'
import BridgeRelayMap from '../components/visualizations/BridgeRelayMap'
import PalaceGlobalScaleArena from '../components/visualizations/PalaceGlobalScaleArena'
import PalaceAxisScroll from '../components/visualizations/PalaceAxisScroll'
import ProvinceCartogramMap from '../components/visualizations/ProvinceCartogramMap'
import ResidenceClimateMatrix, { type ClimateKey } from '../components/visualizations/ResidenceClimateMatrix'
import ResidenceRibbonHero from '../components/visualizations/ResidenceRibbonHero'
import RoofRankGame from '../components/visualizations/RoofRankGame'
import TaiheHallLayerReveal from '../components/visualizations/TaiheHallLayerReveal'
import YamenHierarchyAxis from '../components/visualizations/YamenHierarchyAxis'
import type {
  BridgeDetailItem,
  BuildingPointProperties,
  ForbiddenCityEventItem,
  GlobalPalaceItem,
  GeoJsonFeatureCollection,
  PalaceAxisItem,
  RoofTypeItem,
  TaiheHallMetrics,
  YamenHierarchyItem,
} from '../types/data'
import {
  loadBridgeDetails,
  loadBuildingsGeoJson,
  loadForbiddenCityEvents,
  loadGlobalPalaces,
  loadRoofTypes,
  loadSpatialSummary,
  loadPalaceAxis,
  loadTaiheHall,
  loadYamenHierarchy,
} from '../utils/dataLoader'
import { formatProvinceLabel, normalizeProvinceName } from '../utils/provinceUtils'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B7355',
  砖木构: '#9C7A4F',
  石构: '#2D5F8A',
  土坯构: '#B8472A',
}

interface HierarchyLevel {
  key: 'county' | 'prefecture' | 'province' | 'governor'
  levelLabel: string
  halls: string[]
  sourceKind: 'measured' | 'proxy'
}

interface SpatialSummaryData {
  active_hubs_count?: number
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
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

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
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
      r: Math.max(3.5, Math.min(7.4, 3 + (Number(item.build_century) || 0) / 5.5)),
      fill: MATERIAL_COLORS[item.material ?? ''] ?? '#9C7A4F',
      opacity: 0.58,
      label: `${item.name} · ${item.province ?? '未标注'} · ${item.material ?? '材料未标注'}`,
    }))
}

function buildProvinceValues<T>(items: T[], getProvince: (item: T) => string | undefined) {
  const counts = new Map<string, number>()

  items.forEach((item) => {
    const province = normalizeProvinceName(getProvince(item))
    if (!province) return
    counts.set(province, (counts.get(province) ?? 0) + 1)
  })

  return Array.from(counts.entries())
    .map(([province, value]) => ({ province, value }))
    .sort((a, b) => b.value - a.value)
}

function buildYamenLevels(records: YamenHierarchyItem[]): HierarchyLevel[] {
  const countyRecords = records.filter((item) => item.level.includes('县'))
  const governorRecords = records.filter((item) => item.level.includes('督抚'))
  const countyReference = countyRecords[0]
  const governorReference = governorRecords[0]

  return [
    {
      key: 'county',
      levelLabel: '县级',
      halls: countyReference?.main_halls ?? ['大门', '仪门', '大堂', '二堂', '内宅'],
      sourceKind: 'measured',
    },
    {
      key: 'prefecture',
      levelLabel: '府级',
      halls: ['大门', '仪门', '大堂', '二堂', '后署'],
      sourceKind: 'proxy',
    },
    {
      key: 'province',
      levelLabel: '省级',
      halls: ['辕门', '仪门', '正堂', '签押房', '后署'],
      sourceKind: 'proxy',
    },
    {
      key: 'governor',
      levelLabel: '督抚级',
      halls: governorReference?.main_halls ?? ['大门', '仪门', '大堂', '二堂', '官邸'],
      sourceKind: 'measured',
    },
  ]
}

function buildHallHeatmap(levels: HierarchyLevel[]) {
  const rows = levels.map((level) => level.levelLabel)
  const cols = Array.from(
    new Set(levels.flatMap((level) => level.halls)),
  )

  const values = rows.flatMap((row) =>
    cols.map((col) => ({
      row,
      col,
      value: levels.find((level) => level.levelLabel === row)?.halls.includes(col) ? 1 : 0,
    })),
  )

  return { rows, cols, values }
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

function useGlobalPalaces() {
  const [records, setRecords] = useState<GlobalPalaceItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadGlobalPalaces()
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

function useTaiheHall() {
  const [record, setRecord] = useState<TaiheHallMetrics | null>(null)

  useEffect(() => {
    let isMounted = true

    loadTaiheHall()
      .then((data) => {
        if (!isMounted) return
        setRecord(data)
      })
      .catch(() => {
        if (!isMounted) return
        setRecord(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return record
}

function useRoofTypes() {
  const [records, setRecords] = useState<RoofTypeItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadRoofTypes()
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

function useForbiddenCityEvents() {
  const [records, setRecords] = useState<ForbiddenCityEventItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadForbiddenCityEvents()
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

function LoadingState({ title, body }: { title: string; body: string }) {
  return (
    <div className="theme-story-loading">
      <span>{title}</span>
      <strong>{body}</strong>
    </div>
  )
}

function useSpatialSummary() {
  const [summary, setSummary] = useState<SpatialSummaryData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadSpatialSummary<SpatialSummaryData>()
      .then((data) => {
        if (!isMounted) return
        setSummary(data)
      })
      .catch(() => {
        if (!isMounted) return
        setSummary(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return summary
}

function ImmersivePhotoHero({
  title,
  subtitle,
  imageSrc,
  imageAlt,
  tone = 'palace',
}: {
  title: string
  subtitle: string
  imageSrc: string
  imageAlt: string
  tone?: 'palace' | 'bridge'
}) {
  return (
    <section className={`chapter-photo-hero chapter-photo-hero--${tone}`}>
      <img className="chapter-photo-hero__image" src={imageSrc} alt={imageAlt} loading="eager" decoding="async" />
      <div className="chapter-photo-hero__veil" />
      <div className="chapter-photo-hero__copy">
        <p className="chapter-photo-hero__kicker">Signature Visual</p>
        <h2 className="chapter-photo-hero__title">{title}</h2>
        {subtitle ? <p className="chapter-photo-hero__subtitle">{subtitle}</p> : null}
      </div>
    </section>
  )
}

export function ThemeResidencePage() {
  const buildings = useBuildings()
  const spatialSummary = useSpatialSummary()
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)
  const [heroClimateFocus, setHeroClimateFocus] = useState<ClimateKey | null>(null)

  const content = useMemo(() => {
    if (!buildings) return null

    const residenceItems = filterBuildingsByType(buildings, '民居')
    const provinceValues = buildProvinceValues(residenceItems, (item) => item.province)
    const filteredItems = selectedProvince
      ? residenceItems.filter((item) => normalizeProvinceName(item.province) === selectedProvince)
      : residenceItems
    const filteredProvinceLabel = selectedProvince ? formatProvinceLabel(selectedProvince) : '全国样本'
    const climateCount = new Set(residenceItems.map((item) => item.climate_zone ?? '未标注')).size
    const scatterPoints = buildScatterPoints(filteredItems)

    const stats: ChapterFrameStat[] = [
      {
        label: '民居样本',
        value: formatNumber(residenceItems.length),
        note: '保留 5×5 气候形制矩阵作为主视觉，其余信息收束为省域地图与环境散点。',
      },
      {
        label: '覆盖省份',
        value: formatNumber(provinceValues.length),
        note: '地图点击后，辅助散点会同步过滤到对应省域样本。',
      },
      {
        label: '环境带',
        value: formatNumber(climateCount),
        note: '按温度、降水、海拔与 climate_zone 共同切分为多个居住环境带。',
      },
      {
        label: '空间热点',
        value: formatNumber(spatialSummary?.active_hubs_count ?? 0),
        note: '来自空间摘要数据（active_hubs_count）。',
      },
      {
        label: '当前筛选',
        value: filteredProvinceLabel,
        note: selectedProvince
          ? `${filteredItems.length} 例民居样本正在参与辅助图计算。`
          : '未选省份时，辅助图展示全国民居总体分布。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'climate-matrix',
        label: '气候形制矩阵',
        sublabel: 'Climate × Form Matrix',
        kicker: 'Primary Visual',
        title: '5×5 气候形制矩阵',
        summary: '主视觉',
        content: <ResidenceClimateMatrix items={residenceItems} externalFocusRow={heroClimateFocus} />,
      },
      {
        id: 'spatial-support',
        label: '省域与环境',
        sublabel: 'Province Filter + Scatter',
        kicker: 'Supporting Charts',
        title: '省域地图 + 环境散点',
        summary: '辅助图',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Choropleth"
              title="民居省域分布"
              accent="var(--accent-blue)"
            >
              <ProvinceCartogramMap
                values={provinceValues}
                activeProvince={selectedProvince}
                onSelectProvince={setSelectedProvince}
                accent="#8B7355"
              />
            </ChartCard>

            <ChartCard
              eyebrow="Elevation × Precipitation"
              title={`${filteredProvinceLabel}的环境散点`}
              accent="var(--accent-gold)"
            >
              {scatterPoints.length > 0 ? (
                <ScatterPlotChart
                  data={scatterPoints}
                  xLabel="年降水量 (mm)"
                  yLabel="海拔 (m)"
                  height={360}
                />
              ) : (
                <div className="viz-empty-state">当前筛选范围内暂无可用环境点</div>
              )}
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, selectedProvince, spatialSummary?.active_hubs_count])

  if (!content) {
    return (
      <LoadingState
        title="Loading Residence"
        body="正在加载民居样本、气候矩阵与省域筛选图"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter2"
      intro="居·栖居之智"
      stats={content.stats}
      sections={content.sections}
      heroContent={<ResidenceRibbonHero onClimateHover={setHeroClimateFocus} />}
    />
  )
}

export function ThemeGovernmentPage() {
  const buildings = useBuildings()
  const yamenHierarchy = useYamenHierarchy()
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)

  const content = useMemo(() => {
    if (!buildings || !yamenHierarchy) return null

    const governmentItems = filterBuildingsByType(buildings, '官府')
    const provinceValues = buildProvinceValues(governmentItems, (item) => item.province)
    const filteredItems = selectedProvince
      ? governmentItems.filter((item) => normalizeProvinceName(item.province) === selectedProvince)
      : governmentItems
    const yamenLevels = buildYamenLevels(yamenHierarchy)
    const hallHeatmap = buildHallHeatmap(yamenLevels)
    const dominantDynasty = countBy(filteredItems, (item) => item.dynasty)[0]
    const countyRecords = yamenHierarchy.filter((item) => item.level.includes('县'))
    const governorRecords = yamenHierarchy.filter((item) => item.level.includes('督抚'))
    const countyLength = average(countyRecords.map((item) => item.footprint_length_m))
    const governorLength = average(governorRecords.map((item) => item.footprint_length_m))

    const stats: ChapterFrameStat[] = [
      {
        label: '官府样本',
        value: formatNumber(governmentItems.length),
        note: '主视觉保留衙署等级展开轴，辅助图只保留省域地图与功能分区矩阵。',
      },
      {
        label: '展开层级',
        value: '4 级',
        note: '县、府、省、督抚四层沿同一轴线展开，突出尺度与秩序差异。',
      },
      {
        label: '尺度跨度',
        value: `${Math.round(countyLength)}m → ${Math.round(governorLength)}m`,
        note: '由县级与督抚级实测尺度锚定，府级与省级仅作比例参照。',
      },
      {
        label: '当前筛选',
        value: selectedProvince ? formatProvinceLabel(selectedProvince) : '全国样本',
        note: dominantDynasty
          ? `${dominantDynasty.label}是当前筛选省域里最集中的官府朝代。`
          : '未选省份时，地图显示全国官府样本的省域热度。 ',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'yamen-axis',
        label: '衙署等级展开轴',
        sublabel: 'Hierarchy Footprint Axis',
        kicker: 'Primary Visual',
        title: '四级衙署等级轴',
        summary: '主视觉',
        content: <YamenHierarchyAxis records={yamenHierarchy} />,
      },
      {
        id: 'government-support',
        label: '省域与分区',
        sublabel: 'Province Filter + Hall Matrix',
        kicker: 'Supporting Charts',
        title: '省域地图 + 分区矩阵',
        summary: '辅助图',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Choropleth"
              title="官府省域分布"
              accent="var(--accent-green)"
            >
              <ProvinceCartogramMap
                values={provinceValues}
                activeProvince={selectedProvince}
                onSelectProvince={setSelectedProvince}
                accent="#6B8E6B"
              />
            </ChartCard>

            <ChartCard
              eyebrow="Hall Structure"
              title="衙署功能分区矩阵"
              accent="var(--accent-blue)"
            >
              <HeatmapChart
                rows={hallHeatmap.rows}
                cols={hallHeatmap.cols}
                values={hallHeatmap.values}
                height={380}
                minColor="rgba(255,255,255,0.18)"
                maxColor="#6B8E6B"
                valueFormatter={(value) => (value > 0 ? '●' : '')}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, selectedProvince, yamenHierarchy])

  if (!content) {
    return (
      <LoadingState
        title="Loading Government"
        body="正在加载官府样本、衙署等级轴与省域辅助图"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter3"
      intro="政·治理之序"
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemePalacePage() {
  const palaceAxis = usePalaceAxis()
  const globalPalaces = useGlobalPalaces()
  const taiheHall = useTaiheHall()
  const roofTypes = useRoofTypes()
  const forbiddenCityEvents = useForbiddenCityEvents()

  const content = useMemo(() => {
    if (
      !palaceAxis ||
      palaceAxis.length === 0 ||
      !globalPalaces ||
      globalPalaces.length === 0 ||
      !taiheHall ||
      !roofTypes ||
      roofTypes.length === 0 ||
      !forbiddenCityEvents
    ) {
      return null
    }

    const bayCounts = palaceAxis.map((item) => item.bay_count)
    const minBay = Math.min(...bayCounts)
    const maxBay = Math.max(...bayCounts)
    const rankedPalaces = globalPalaces.slice().sort((a, b) => b.area_m2 - a.area_m2)
    const largestPalace = rankedPalaces[0]
    const forbiddenCity = rankedPalaces.find((item) => item.name.includes('紫禁城')) ?? largestPalace
    const largestRatio =
      forbiddenCity && forbiddenCity.area_m2 > 0 ? largestPalace.area_m2 / forbiddenCity.area_m2 : 1

    const stats: ChapterFrameStat[] = [
      {
        label: '全球对照',
        value: `${globalPalaces.length} 组`,
        note: 'Day 1 先上线“世界宫殿同尺度擂台”，以同一比例对比皇宫体量。',
      },
      {
        label: '体量极差',
        value: `${largestRatio.toFixed(2)}x`,
        note: `相对${forbiddenCity.name}，当前数据里最大宫殿为${largestPalace.name}。`,
      },
      {
        label: '太和殿总高',
        value: `${taiheHall.total_height_with_platform_m.toFixed(2)} m`,
        note: `殿体高度 ${taiheHall.height_m.toFixed(2)} m，启动剥层演示时可直接引用。`,
      },
      {
        label: '中轴节点',
        value: `${palaceAxis.length} 座`,
        note: `中轴开间跨度 ${minBay}-${maxBay} 间，保留原长卷作为背景叙事。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'global-palace-scale',
        label: '世界宫殿同尺度擂台',
        sublabel: 'Installation 05 · Scale Arena',
        kicker: 'Day 1 / Primary',
        title: '同尺度体量对比',
        summary: '第一步主视觉',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Day 1 · Installation 05" title="世界宫殿同尺度擂台" accent="var(--accent-red)">
              <PalaceGlobalScaleArena items={globalPalaces} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'taihe-layer',
        label: '太和殿剥层启动版',
        sublabel: 'Installation 02 · Layer Reveal',
        kicker: 'Day 1 / Kickoff',
        title: '太和殿剥层（启动）',
        summary: '第一步启动版',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Day 1-2 · Installation 02" title="太和殿剥层（完整版）" accent="var(--accent-gold)">
              <TaiheHallLayerReveal hall={taiheHall} events={forbiddenCityEvents} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'roof-rank-game',
        label: '屋顶等级排序游戏',
        sublabel: 'Installation 12 · Gamified',
        kicker: 'Day 2 / Interaction',
        title: '你来排屋顶等级',
        summary: '装置 12',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Day 2 · Installation 12" title="你来排屋顶等级" accent="var(--accent-blue)">
              <RoofRankGame items={roofTypes} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'axis-scroll',
        label: '中轴长卷（保留）',
        sublabel: 'Forbidden City Axis Scroll',
        kicker: 'Primary Visual',
        title: '紫禁城中轴长卷（原有）',
        summary: '保留叙事层',
        content: <PalaceAxisScroll items={palaceAxis} />,
      },
    ]

    return { stats, sections }
  }, [forbiddenCityEvents, globalPalaces, palaceAxis, roofTypes, taiheHall])

  if (!content) {
    return (
      <LoadingState
        title="Loading Palace"
        body="正在加载 Day 1 数据（全球宫殿擂台 + 太和殿剥层）"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter4"
      intro="极·礼制之巅"
      stats={content.stats}
      sections={content.sections}
      heroContent={
        <ImmersivePhotoHero
          title="极·礼制之巅"
          subtitle="紫禁城太和殿俯瞰"
          imageSrc="/images/palace/紫禁城俯瞰.png"
          imageAlt="紫禁城太和殿俯瞰"
          tone="palace"
        />
      }
    />
  )
}

export function ThemeBridgePage() {
  const buildings = useBuildings()
  const bridgeDetails = useBridgeDetails()
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)

  const content = useMemo(() => {
    if (!bridgeDetails || !buildings || bridgeDetails.length === 0) return null

    const bridgeCatalog = filterBuildingsByType(buildings, '桥梁')
    const provinceValues = buildProvinceValues(bridgeCatalog, (item) => item.province)
    const filteredProvinceLabel = selectedProvince ? formatProvinceLabel(selectedProvince) : '全国样本'
    const maxSpan = Math.max(...bridgeDetails.map((item) => item.span_m))
    const minSpan = Math.min(...bridgeDetails.map((item) => item.span_m))
    const structureCounts = countBy(bridgeDetails, (item) => item.structure_type)
    const dominantStructure = structureCounts[0]

    const stats: ChapterFrameStat[] = [
      {
        label: '实测桥例',
        value: formatNumber(bridgeDetails.length),
        note: '双联动主图保留，辅助层压缩成省域地图与空间传播图。',
      },
      {
        label: '国保桥例',
        value: formatNumber(bridgeCatalog.length),
        note: '桥梁目录提供全国省域热度，用于支持地图筛选与空间对照。',
      },
      {
        label: '跨径范围',
        value: `${minSpan.toFixed(1)} - ${maxSpan.toFixed(1)}m`,
        note: '从小跨交通桥到超大跨索桥，构成桥梁工程的连续尺度。',
      },
      {
        label: '主导结构',
        value: dominantStructure?.label ?? '未标注',
        note: `${dominantStructure?.value ?? 0} 例，为当前实测桥例中最稳定的结构传统。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'bridge-linked',
        label: '结构演化联动图',
        sublabel: 'Evolution Tree + Span Scatter',
        kicker: 'Primary Visual',
        title: '结构演化树 + 跨径散点',
        summary: '主视觉',
        content: <BridgeEvolutionLinked items={bridgeDetails} catalog={bridgeCatalog} />,
      },
      {
        id: 'bridge-support',
        label: '省域与传播',
        sublabel: 'Province Filter + Relay Map',
        kicker: 'Supporting Charts',
        title: '省域地图 + 传播路径',
        summary: '辅助图',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Choropleth"
              title="桥梁省域分布"
              accent="var(--accent-blue)"
            >
              <ProvinceCartogramMap
                values={provinceValues}
                activeProvince={selectedProvince}
                onSelectProvince={setSelectedProvince}
                accent="#2D5F8A"
              />
            </ChartCard>

            <ChartCard
              eyebrow="Structure Relay"
              title={`${filteredProvinceLabel}在全国桥梁传播链中的位置`}
              accent="var(--accent-gold)"
            >
              <BridgeRelayMap
                items={bridgeDetails}
                catalog={bridgeCatalog}
                activeProvince={selectedProvince}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [bridgeDetails, buildings, selectedProvince])

  if (!content) {
    return (
      <LoadingState
        title="Loading Bridge"
        body="正在加载桥梁演化主图与省域传播辅助图"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter5"
      intro="跨·工程之巧"
      stats={content.stats}
      sections={content.sections}
      heroContent={
        <ImmersivePhotoHero
          title="跨·工程之巧"
          subtitle="卢沟桥远景"
          imageSrc="/images/bridge/卢沟桥远景.png"
          imageAlt="卢沟桥远景"
          tone="bridge"
        />
      }
    />
  )
}
