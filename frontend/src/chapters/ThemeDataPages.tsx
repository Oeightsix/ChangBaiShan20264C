import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  ScatterPlotChart,
} from '../components/visualizations/DenseCharts'
import BridgeArchiveAtlas from '../components/platform/BridgeArchiveAtlas'
import BridgeConstructionAnimator from '../components/visualizations/BridgeConstructionAnimator'
import BridgeDataInsightCharts from '../components/visualizations/BridgeDataInsightCharts'
import BridgeProvincePoster from '../components/visualizations/BridgeProvincePoster'
import BridgeSpatialPoster from '../components/visualizations/BridgeSpatialPoster'
import BridgeSpanProfileAxis from '../components/visualizations/BridgeSpanProfileAxis'
import BridgeStructureAtlas from '../components/visualizations/BridgeStructureAtlas'
import DougongAnatomyExplorer from '../components/visualizations/DougongAnatomyExplorer'
import EnvLayerCompositeMap from '../components/visualizations/EnvLayerCompositeMap'
import ForbiddenCityEventTimeline from '../components/visualizations/ForbiddenCityEventTimeline'
import ForbiddenCityTimeSandbox from '../components/visualizations/ForbiddenCityTimeSandbox'
import PalaceAxisAdvancedCharts from '../components/visualizations/PalaceAxisAdvancedCharts'
import PalaceAxisDataAtlas from '../components/visualizations/PalaceAxisDataAtlas'
import PalaceGlobalScaleArena from '../components/visualizations/PalaceGlobalScaleArena'
import PalaceHierarchyBubbleMatrix from '../components/visualizations/PalaceHierarchyBubbleMatrix'
import PalaceSectionProfile from '../components/visualizations/PalaceSectionProfile'
import PalaceAxisScroll from '../components/visualizations/PalaceAxisScroll'
import ProvinceCartogramMap from '../components/visualizations/ProvinceCartogramMap'
import ResidenceClimateMatrix, { type ClimateKey } from '../components/visualizations/ResidenceClimateMatrix'
import ResidenceRibbonHero from '../components/visualizations/ResidenceRibbonHero'
import TaiheHallLayerReveal from '../components/visualizations/TaiheHallLayerReveal'
import GovernanceEventStrip from '../components/visualizations/GovernanceEventStrip'
import GovernanceStructureCharts from '../components/visualizations/GovernanceStructureCharts'
import GovernorOfficeModelViewer from '../components/visualizations/GovernorOfficeModelViewer'
import YamenAxisSandTable3D from '../components/visualizations/YamenAxisSandTable3D'
import YamenHierarchyAxis from '../components/visualizations/YamenHierarchyAxis'
import YamenTimeMachine from '../components/visualizations/YamenTimeMachine'
import ImperialPalaceCompass from '../components/visualizations/ImperialPalaceCompass'
import type {
  ArchitectureTermItem,
  ChapterArchiveData,
  BridgeConstructionStepItem,
  BridgeDetailItem,
  BridgeTypeItem,
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  DougongComponentItem,
  ForbiddenCityEventItem,
  GlobalPalaceItem,
  GeoJsonFeatureCollection,
  PalaceAxisItem,
  TaiheHallMetrics,
  YamenHierarchyItem,
  YamenLayoutData,
  YamenTimeMachineData,
  YamenTourData,
  ImperialPalaceItem,
} from '../types/data'
import {
  loadArchitectureTerms,
  loadBridgeContextRivers,
  loadBridgeConstructionSteps,
  loadBridgeDetails,
  loadBridgeTypes,
  loadBuildingsGeoJson,
  loadChinaProvinceGeoJson,
  loadDougongComponents,
  loadForbiddenCityEvents,
  loadGlobalPalaces,
  loadSpatialSummary,
  loadPalaceAxis,
  loadTaiheHall,
  loadChapterArchive,
  loadYamenHierarchy,
  loadYamenLayoutData,
  loadYamenTimeMachineData,
  loadYamenTourData,
  loadImperialPalacesData,
} from '../utils/dataLoader'
import {
  BRIDGE_STRUCTURE_COLORS,
  formatBridgeFamilyLabel,
  normalizeBridgeName,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
} from '../utils/bridgeUtils'
import { formatProvinceLabel, normalizeProvinceName } from '../utils/provinceUtils'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B7355',
  砖木构: '#9C7A4F',
  石构: '#2D5F8A',
  土坯构: '#B8472A',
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

function buildBridgeEnvironmentPoints(
  items: BridgeDetailItem[],
  catalog: BuildingPointProperties[],
) {
  const catalogByName = new Map<string, BuildingPointProperties>()

  catalog.forEach((item) => {
    const key = normalizeBridgeName(item.name)
    if (!catalogByName.has(key)) {
      catalogByName.set(key, item)
    }
  })

  const points = items
    .map((item) => {
      const namedMatch = catalogByName.get(normalizeBridgeName(item.name))
      const detailLongitude = typeof item.longitude === 'number' ? item.longitude : null
      const detailLatitude = typeof item.latitude === 'number' ? item.latitude : null
      const coordinateMatch =
        !namedMatch && detailLongitude !== null && detailLatitude !== null
          ? catalog
              .filter(
                (candidate) =>
                  typeof candidate.longitude === 'number' &&
                  typeof candidate.latitude === 'number' &&
                  normalizeProvinceName(candidate.province) === normalizeProvinceName(item.province),
              )
              .map((candidate) => ({
                candidate,
                distance:
                  (candidate.longitude - detailLongitude) ** 2 +
                  (candidate.latitude - detailLatitude) ** 2,
              }))
              .sort((a, b) => a.distance - b.distance)[0]?.candidate
          : null

      const matched = namedMatch ?? coordinateMatch
      if (
        !matched ||
        typeof matched.precipitation !== 'number' ||
        typeof matched.elevation !== 'number'
      ) {
        return null
      }

      const structure = normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)
      const scaleBase = item.span_m ?? item.total_length_m ?? 12

      return {
        x: matched.precipitation,
        y: matched.elevation,
        r: Math.max(4.2, Math.min(9.6, 3.8 + scaleBase / 20)),
        fill: BRIDGE_STRUCTURE_COLORS[structure],
        opacity: 0.72,
        label: `${item.name} · ${formatBridgeFamilyLabel(structure)} · 降水 ${matched.precipitation}mm · 海拔 ${matched.elevation}m`,
      }
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const highestPoint = points.reduce<typeof points[number] | null>(
    (highest, point) => (!highest || point.y > highest.y ? point : highest),
    null,
  )

  if (!highestPoint || highestPoint.y < 2000) {
    return points
  }

  return points.filter((point) => point !== highestPoint)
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

function useProvinces() {
  const [provinces, setProvinces] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)

  useEffect(() => {
    let isMounted = true

    loadChinaProvinceGeoJson()
      .then((data) => {
        if (!isMounted) return
        setProvinces(data)
      })
      .catch(() => {
        if (!isMounted) return
        setProvinces(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return provinces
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

function useYamenTimeMachine() {
  const [data, setData] = useState<YamenTimeMachineData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadYamenTimeMachineData()
      .then((payload) => {
        if (!isMounted) return
        setData(payload)
      })
      .catch(() => {
        if (!isMounted) return
        setData(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return data
}

function useGovernanceArchive() {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadChapterArchive('chapter3')
      .then((data) => {
        if (!isMounted) return
        setArchive(data)
      })
      .catch(() => {
        if (!isMounted) return
        setArchive(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return archive
}

function usePalaceArchive() {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadChapterArchive('chapter4')
      .then((data) => {
        if (!isMounted) return
        setArchive(data)
      })
      .catch(() => {
        if (!isMounted) return
        setArchive(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return archive
}

function useImperialPalaces() {
  const [records, setRecords] = useState<ImperialPalaceItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadImperialPalacesData()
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

function useYamenTour() {
  const [data, setData] = useState<YamenTourData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadYamenTourData()
      .then((payload) => {
        if (!isMounted) return
        setData(payload)
      })
      .catch(() => {
        if (!isMounted) return
        setData(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return data
}

function useYamenLayout() {
  const [data, setData] = useState<YamenLayoutData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadYamenLayoutData()
      .then((payload) => {
        if (!isMounted) return
        setData(payload)
      })
      .catch(() => {
        if (!isMounted) return
        setData(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return data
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

function useDougongComponents() {
  const [records, setRecords] = useState<DougongComponentItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadDougongComponents()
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

function useArchitectureTerms() {
  const [records, setRecords] = useState<ArchitectureTermItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadArchitectureTerms()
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

function useBridgeConstructionSteps() {
  const [records, setRecords] = useState<BridgeConstructionStepItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBridgeConstructionSteps()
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

function useBridgeTypeMeta() {
  const [records, setRecords] = useState<BridgeTypeItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBridgeTypes()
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

function useBridgeContextRivers() {
  const [records, setRecords] = useState<GeoJsonFeatureCollection | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBridgeContextRivers()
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
  tone?: 'palace' | 'bridge' | 'government'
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
  const provinces = useProvinces()
  const spatialSummary = useSpatialSummary()
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)
  const [heroClimateFocus, setHeroClimateFocus] = useState<ClimateKey | null>(null)

  const content = useMemo(() => {
    if (!buildings || !provinces) return null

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
        label: '环境叠层',
        value: '5 层',
        note: '新增装置 08：地形、河流、降水、驿道与建筑点可自由叠加。 ',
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
        kicker: '主视觉',
        title: '5×5 气候形制矩阵',
        summary: '主视觉',
        content: <ResidenceClimateMatrix items={residenceItems} externalFocusRow={heroClimateFocus} />,
      },
      {
        id: 'env-layer-map',
        label: '环境因子叠加地图',
        sublabel: 'Env Layer Composite Map',
        kicker: '空间叠加',
        title: '环境因子叠加地图',
        summary: '装置 08',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-green)">
              <EnvLayerCompositeMap buildings={buildings} provinces={provinces} initialType="民居" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'spatial-support',
        label: '省域与环境',
        sublabel: 'Province Distribution',
        kicker: '辅助图表',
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
  }, [buildings, heroClimateFocus, provinces, selectedProvince, spatialSummary?.active_hubs_count])

  if (!content) {
    return (
      <LoadingState
        title="Loading Residence"
        body="正在加载民居样本、气候矩阵与环境叠层地图"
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
  const provinces = useProvinces()
  const yamenHierarchy = useYamenHierarchy()
  const yamenTimeMachine = useYamenTimeMachine()
  const governanceArchive = useGovernanceArchive()
  const yamenTour = useYamenTour()
  const yamenLayout = useYamenLayout()
  const [activeGovernanceSiteId, setActiveGovernanceSiteId] = useState<string>('')

  const countyArchives = useMemo(
    () => governanceArchive?.items.filter((item) => item.name.includes('县衙')) ?? [],
    [governanceArchive],
  )

  const defaultGovernanceSiteId = useMemo(() => {
    if (!yamenTimeMachine) return ''

    const preferredRecord =
      yamenTimeMachine.records
        .filter((record) => record.featured_site_ids?.includes('gov-neixiang-yamen'))
        .sort((left, right) => {
          const endDiff = (right.end_year ?? -9999) - (left.end_year ?? -9999)
          if (endDiff !== 0) return endDiff
          return (right.start_year ?? -9999) - (left.start_year ?? -9999)
        })[0] ?? null

    return preferredRecord?.site_id ?? yamenTimeMachine.records[0]?.site_id ?? ''
  }, [yamenTimeMachine])

  useEffect(() => {
    if (!yamenTimeMachine) return
    const ids = new Set(yamenTimeMachine.records.map((item) => item.site_id))
    if (!ids.has(activeGovernanceSiteId) && defaultGovernanceSiteId) {
      setActiveGovernanceSiteId(defaultGovernanceSiteId)
    }
  }, [activeGovernanceSiteId, defaultGovernanceSiteId, yamenTimeMachine])

  const content = useMemo(() => {
    if (
      !buildings ||
      !provinces ||
      !yamenHierarchy ||
      !yamenTimeMachine ||
      !governanceArchive ||
      !yamenTour ||
      !yamenLayout
    ) {
      return null
    }

    const governmentItems = filterBuildingsByType(buildings, '官府')
    const countyRecords = yamenHierarchy.filter((item) => item.level.includes('县'))
    const governorRecords = yamenHierarchy.filter((item) => item.level.includes('督抚'))
    const countyLength = average(countyRecords.map((item) => item.footprint_length_m))
    const governorLength = average(governorRecords.map((item) => item.footprint_length_m))
    const archiveItemCount = governanceArchive.items.length

    const stats: ChapterFrameStat[] = [
      {
        label: '官府样本',
        value: formatNumber(governmentItems.length),
        note: '核心装置为衙署等级展开轴，展示县、府、省、督抚四层尺度与秩序差异。',
      },
      {
        label: '展开层级',
        value: '4 级',
        note: '县、府、省、督抚四层沿同一轴线展开，突出尺度与秩序差异。',
      },
      {
        label: '时光机节点',
        value: formatNumber(yamenTimeMachine.total_records),
        note: `时间范围 ${yamenTimeMachine.year_range.min ?? '-'}-${yamenTimeMachine.year_range.max ?? '-'}，当前共 ${formatNumber(yamenTimeMachine.total_events)} 条事件，已接入 dataverse 县治网络。`,
      },
      {
        label: '尺度跨度',
        value: `${Math.round(countyLength)}m → ${Math.round(governorLength)}m`,
        note: `按现有 2 例县衙与 2 例督抚衙署的实测长度均值计算，府级与省级仅作比例参照。`,
      },
      {
        label: '建档官署',
        value: formatNumber(archiveItemCount),
        note: `当前共 7 例典藏档案，其中县衙 ${formatNumber(countyArchives.length)} 例、总督署 1 例；已建档对象都可参与页面联动。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'yamen-3d-sand-table',
        label: '3D 衙署中轴沙盘',
        sublabel: 'Installation 01 · 3D Axis Sand Table',
        kicker: 'Signature 3D View',
        title: '把官府空间立起来观看',
        summary: '三维沙盘',
        content: <YamenAxisSandTable3D layout={yamenLayout} tourData={yamenTour} archives={countyArchives} />,
      },
      {
        id: 'hierarchy-axis',
        label: '衙署等级展开轴',
        sublabel: 'Installation 02 · Hierarchy Footprints',
        kicker: 'Core Installation',
        title: '四级衙署 footprint 比例对照',
        summary: '装置 02',
        content: <YamenHierarchyAxis records={yamenHierarchy} />,
      },
      {
        id: 'yamen-time-machine',
        label: '县治网络时光机',
        sublabel: 'Installation 03 · County Network Time Machine',
        kicker: 'Spatial Chronology',
        title: '把所有县治点位放回全国网络中观看',
        summary: '全国网络',
        content: (
          <YamenTimeMachine
            data={yamenTimeMachine}
            provinces={provinces}
            activeSiteId={activeGovernanceSiteId}
            onSelectSite={setActiveGovernanceSiteId}
          />
        ),
      },
      {
        id: 'governance-event-strip',
        label: '单县迁治事件带',
        sublabel: 'Installation 04 · County Event Strip',
        kicker: 'Linked Timeline',
        title: '一条时间带看治所延续、迁移与终止',
        summary: '时序细读',
        content: (
          <GovernanceEventStrip
            data={yamenTimeMachine}
            activeSiteId={activeGovernanceSiteId}
          />
        ),
      },
      {
        id: 'governor-office-model',
        label: '直隶总督署三维模型',
        sublabel: 'Installation 05 · Governor Office GLB',
        kicker: '3D Case Model',
        title: '把直隶总督署放到可旋转的模型检视器里',
        summary: '三维案例',
        content: <GovernorOfficeModelViewer />,
      },
      {
        id: 'governance-structure-charts',
        label: '朝代区域热力与层级河流',
        sublabel: 'Installation 06 · Heatmap + Rank Stream',
        kicker: 'Structural Reading',
        title: '把县治网络折叠成朝代密度与层级涨落',
        summary: '结构图谱',
        content: <GovernanceStructureCharts data={yamenTimeMachine} />,
      },
    ]

    return { stats, sections }
  }, [
    activeGovernanceSiteId,
    buildings,
    countyArchives,
    governanceArchive,
    provinces,
    yamenHierarchy,
    yamenLayout,
    yamenTimeMachine,
    yamenTour,
  ])

  if (!content) {
    return (
      <LoadingState
        title="Loading Government"
        body="正在加载衙署等级轴与县治网络时光机数据"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter3"
      intro="政·治理之序"
      stats={content.stats}
      sections={content.sections}
      showArtifacts={false}
      heroContent={
        <ImmersivePhotoHero
          title="政·治理之序"
          subtitle="直隶总督署航拍"
          imageSrc="/images/government/直隶总督署-航拍.jpg"
          imageAlt="直隶总督署航拍全景"
          tone="government"
        />
      }
    />
  )
}

export function ThemePalacePage() {
  const palaceAxis = usePalaceAxis()
  const globalPalaces = useGlobalPalaces()
  const taiheHall = useTaiheHall()
  const forbiddenCityEvents = useForbiddenCityEvents()
  const dougongComponents = useDougongComponents()
  const architectureTerms = useArchitectureTerms()
  const palaceArchive = usePalaceArchive()
  const imperialPalaces = useImperialPalaces()

  const content = useMemo(() => {
    if (
      !palaceAxis ||
      palaceAxis.length === 0 ||
      !globalPalaces ||
      globalPalaces.length === 0 ||
      !taiheHall ||
      !forbiddenCityEvents ||
      !dougongComponents ||
      dougongComponents.length === 0 ||
      !architectureTerms ||
      !imperialPalaces ||
      imperialPalaces.length === 0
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
    const eventYears = forbiddenCityEvents
      .map((event) => event.year)
      .filter((year): year is number => Number.isFinite(year))
    const eventRange = eventYears.length > 0
      ? `${Math.min(...eventYears)}-${Math.max(...eventYears)}`
      : '1406-2002'

    const hierarchyItems = palaceAxis.filter((item) => Number.isFinite(item.building_area_sqm) && Number.isFinite(item.height_m))
    const taihe = hierarchyItems.find((item) => item.id === 'taihedian') ?? hierarchyItems[0]
    const referencePalace = rankedPalaces.find((item) => item.name.includes('紫禁城')) ?? forbiddenCity
    const referenceRatio =
      referencePalace && referencePalace.area_m2 > 0 ? largestPalace.area_m2 / referencePalace.area_m2 : largestRatio
    const redesignedStats: ChapterFrameStat[] = [
      {
        label: '中轴节点',
        value: `${palaceAxis.length} 座`,
        note: '第一部分以紫禁城中轴叙事长卷建立空间序列，从大清门一路推进到乾清宫。',
      },
      {
        label: '礼制顶点',
        value: taihe?.name_zh ?? '太和殿',
        note: taihe ? `体量 ${taihe.building_area_sqm ?? '-'} m²，高度 ${taihe.height_m ?? '-'} m，作为建筑等级与体量关系的视觉锚点。` : '体量数据待补。',
      },
      {
        label: '岁月跨度',
        value: eventRange,
        note: '第四部分聚焦建造、重建、灾害三类事件，用时间轴把静态建筑放回历史变迁。',
      },
      {
        label: '全球尺度',
        value: `${referenceRatio.toFixed(2)}x`,
        note: `以${referencePalace.name}为参照，当前数据中最大样本为${largestPalace.name}。`,
      },
    ]

    const redesignedSections: ChapterFrameSection[] = [
      {
        id: 'imperial-palace-compass',
        label: '六朝皇宫格局对照',
        sublabel: 'Prelude · Imperial Palace Compass',
        kicker: 'Comparative Atlas',
        title: '从未央宫到圆明园：六座皇宫的格局演变',
        summary: '格局对照',
        content: <ImperialPalaceCompass palaces={imperialPalaces} />,
      },
      {
        id: 'axis-scroll',
        label: '中轴叙事长卷',
        sublabel: 'The Central Axis Scroll',
        kicker: 'Part I',
        title: '中轴叙事长卷',
        summary: '空间序列',
        content: <PalaceAxisScroll items={palaceAxis} archives={palaceArchive?.items ?? []} />,
      },
      {
        id: 'architectural-hierarchy',
        label: '禁城规制',
        sublabel: 'Architectural Hierarchy',
        kicker: 'Part II',
        title: '禁城规制：建筑等级与体量',
        summary: '玫瑰图 × 平行坐标 × 气泡散点',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-gold)">
              <PalaceHierarchyBubbleMatrix items={palaceAxis} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'palace-section-profile',
        label: '层台殿影',
        sublabel: '3D Linked Profile',
        kicker: 'Part III',
        title: '层台殿影：三维宫殿与礼制图谱联动',
        summary: '3D模型 × 当前画像 × 高度序列',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-gold)">
              <PalaceSectionProfile items={palaceAxis} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'echoes-of-time',
        label: '岁月回响',
        sublabel: 'Echoes of Time',
        kicker: 'Part IV',
        title: '岁月回响：历史变迁的时间轴',
        summary: '营建与灾毁',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-red)">
              <ForbiddenCityEventTimeline events={forbiddenCityEvents} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'global-scale',
        label: '寰宇宏图',
        sublabel: 'Global Scale',
        kicker: 'Part V',
        title: '寰宇宏图：全球视野下的宫殿对比',
        summary: '全球体量',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-red)">
              <PalaceGlobalScaleArena items={globalPalaces} />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats: redesignedStats, sections: redesignedSections }

    /*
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
      {
        label: '时间沙盘',
        value: eventRange,
        note: '新增装置 03：拖动时间轴查看紫禁城建筑的渐显/渐暗与事件节点。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'axis-scroll',
        label: '中轴长卷',
        sublabel: 'Forbidden City Axis Scroll',
        kicker: 'Primary Visual',
        title: '紫禁城中轴叙事长卷',
        summary: '主视觉',
        content: <PalaceAxisScroll items={palaceAxis} />,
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
            <ChartCard accent="var(--accent-gold)">
              <TaiheHallLayerReveal hall={taiheHall} events={forbiddenCityEvents} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'axis-data-atlas',
        label: '中轴数据图谱',
        sublabel: 'Axis Metrics Atlas',
        kicker: 'New Data Visual',
        title: '把补充的面积、高度、柱数和事件密度放回中轴',
        summary: '指标图谱',
        content: <PalaceAxisDataAtlas items={palaceAxis} events={forbiddenCityEvents} />,
      },
      {
        id: 'palace-time-sandbox',
        label: '紫禁城营建时间沙盘',
        sublabel: 'Installation 03 · Time Sandbox',
        kicker: 'Chronology Visual',
        title: '紫禁城营建时间沙盘',
        summary: '装置 03',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-red)">
              <ForbiddenCityTimeSandbox items={palaceAxis} events={forbiddenCityEvents} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'palace-axis-analytics',
        label: '中轴多维分析',
        sublabel: 'Bay · Rank · Terrace · Roof',
        kicker: 'Analytical Charts',
        title: '开间、礼制、台基与重建年代的组合关系',
        summary: '多维图表',
        content: <PalaceAxisAdvancedCharts items={palaceAxis} />,
      },
      {
        id: 'dougong-anatomy',
        label: '斗拱解剖仪',
        sublabel: 'Installation 01 · Anatomy Viz',
        kicker: 'Day 6 / Signature',
        title: '斗拱构件解剖',
        summary: '装置 01',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-green)">
              <DougongAnatomyExplorer components={dougongComponents} terms={architectureTerms} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'global-palace-scale',
        label: '世界宫殿同尺度擂台',
        sublabel: 'Installation 05 · Scale Arena',
        kicker: 'Comparison Visual',
        title: '同尺度体量对比',
        summary: '装置 05',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-red)">
              <PalaceGlobalScaleArena items={globalPalaces} />
            </ChartCard>
          </div>
        ),
      },
    ]

    */
  }, [
    architectureTerms,
    dougongComponents,
    forbiddenCityEvents,
    globalPalaces,
    imperialPalaces,
    palaceArchive,
    palaceAxis,
    taiheHall,
  ])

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
      showArtifacts={false}
      showArchive={false}
      heroContent={
        <ImmersivePhotoHero
          title="极·礼制之巅"
          subtitle="紫禁城俯瞰"
          imageSrc="/images/palace/紫禁城俯瞰.jpg"
          imageAlt="紫禁城俯瞰全景"
          tone="palace"
        />
      }
    />
  )
}

export function ThemeBridgePage() {
  const buildings = useBuildings()
  const provinces = useProvinces()
  const bridgeDetails = useBridgeDetails()
  const bridgeConstructionSteps = useBridgeConstructionSteps()
  const bridgeTypeMeta = useBridgeTypeMeta()
  const [activeProvince, setActiveProvince] = useState<string | null>(null)
  const [activeStructure, setActiveStructure] = useState<BridgeStructureFamily | null>(null)

  const content = useMemo(() => {
    if (
      !bridgeDetails ||
      !buildings ||
      bridgeDetails.length === 0 ||
      !bridgeConstructionSteps ||
      bridgeConstructionSteps.length === 0 ||
      !bridgeTypeMeta ||
      bridgeTypeMeta.length === 0
    ) {
      return null
    }

    const bridgeCatalog = filterBuildingsByType(buildings, '桥梁')
    const spanItems = bridgeDetails.filter((item) => (item.span_m ?? 0) > 0)
    const maxSpan = Math.max(...spanItems.map((item) => item.span_m ?? 0))
    const minSpan = Math.min(...spanItems.map((item) => item.span_m ?? 0))
    const structureCounts = countBy(bridgeDetails, (item) =>
      formatBridgeFamilyLabel(normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)),
    )
    const dominantStructure = structureCounts[0]
    const environmentPoints = buildBridgeEnvironmentPoints(bridgeDetails, bridgeCatalog)
    const constructionBridgeCount = new Set(bridgeConstructionSteps.map((item) => item.bridge_name)).size

    const stats: ChapterFrameStat[] = [
      {
        label: '精选桥例',
        value: formatNumber(bridgeDetails.length),
        note: '结构、尺度、工艺字段已补齐，可直接支撑桥型总谱、地图与施工叙事。',
      },
      {
        label: '国保桥例',
        value: formatNumber(bridgeCatalog.length),
        note: '空间目录继续提供全国桥梁分布热度，用于地图筛选与环境对照。',
      },
      {
        label: '跨径范围',
        value: `${minSpan.toFixed(1)} - ${maxSpan.toFixed(1)}m`,
        note: '从城市小跨桥到峡谷索桥，桥梁工程呈现连续的尺度梯度。',
      },
      {
        label: '施工叙事',
        value: `${constructionBridgeCount} 座 / ${bridgeConstructionSteps.length} 步`,
        note: `${dominantStructure?.label ?? '桥型'}是当前样本中的主导结构，适合做“工艺—结构—环境”联动叙事。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'bridge-structure-atlas',
        label: '桥型结构总谱',
        sublabel: 'Typology Atlas + Section Profiles',
        kicker: 'Primary Visual',
        title: '桥型剖面与受力总谱',
        summary: '主视觉',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-blue)">
              <BridgeStructureAtlas items={bridgeDetails} bridgeTypes={bridgeTypeMeta} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'bridge-construction-process',
        label: '桥梁施工重演',
        sublabel: 'Installation 04 · Construction Process',
        kicker: 'Signature Process',
        title: '多桥施工步骤重演',
        summary: '装置 04',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard accent="var(--accent-red)">
              <BridgeConstructionAnimator steps={bridgeConstructionSteps} bridges={bridgeDetails} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'bridge-spatial-context',
        label: '桥梁空间格局',
        sublabel: 'Province Density + Relay Map',
        kicker: 'Spatial Narrative',
        title: '从省域分布到桥型接力',
        summary: '空间叙事',
        content: (
          <div className="viz-grid bridge-relay-layout">
            <ChartCard
              accent="var(--accent-gold)"
              eyebrow="Province Linkage"
              title="省域分布联动图"
            >
              <BridgeProvincePoster
                items={bridgeDetails}
                activeProvince={activeProvince}
                activeStructure={activeStructure}
                onSelectProvince={setActiveProvince}
                provinces={provinces}
              />
            </ChartCard>
            <ChartCard
              accent="var(--accent-blue)"
              eyebrow="Relay Axis"
              title="桥型年代接力轴"
            >
              <BridgeSpatialPoster
                items={bridgeDetails}
                activeProvince={activeProvince}
                activeStructure={activeStructure}
                onSelectStructure={setActiveStructure}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'bridge-data-insight',
        label: '桥梁数据剖面',
        sublabel: 'Sankey + Heatmap + Network',
        kicker: 'Analytic Dashboard',
        title: '桥型、材料与年代的多维关系',
        summary: '数据图解',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard
              accent="var(--accent-gold)"
              eyebrow="Data Insight"
              title="桥梁数据图解组合"
            >
              <BridgeDataInsightCharts items={bridgeDetails} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'bridge-scale-environment',
        label: '尺度与环境',
        sublabel: 'Profile Axis + Climate Scatter',
        kicker: 'Context Visual',
        title: '桥梁尺度与环境适配',
        summary: '结构外因',
        content: (
          <div className="viz-grid">
            <ChartCard accent="var(--accent-blue)" eyebrow="Profile Axis" title="桥型尺度对比">
              <BridgeSpanProfileAxis items={bridgeDetails} bridgeTypes={bridgeTypeMeta} />
            </ChartCard>
            <ChartCard accent="var(--accent-green)" eyebrow="Environment Scatter" title="桥梁与降水、海拔关系">
              {environmentPoints.length > 0 ? (
                <>
                  <ScatterPlotChart
                    data={environmentPoints}
                    xLabel="年降水量（mm）"
                    yLabel="海拔（m）"
                  />
                  <p className="viz-inline-note">
                    同一桥型在不同气候与地形中会发展出不同的工艺策略，例如海湾梁桥、山地索桥与西南廊桥。
                  </p>
                </>
              ) : (
                <div className="viz-empty-state">桥梁环境匹配数据仍在整理中。</div>
              )}
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [activeProvince, activeStructure, bridgeConstructionSteps, bridgeDetails, bridgeTypeMeta, buildings, provinces])

  if (!content) {
    return (
      <LoadingState
        title="Loading Bridge"
        body="正在加载桥梁装置数据（跨径剖面 + 施工动画 + 省域传播）"
      />
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter5"
      intro="跨·工程之巧"
      stats={content.stats}
      sections={content.sections}
      showArtifacts={false}
      archiveContent={<BridgeArchiveAtlas items={bridgeDetails ?? []} />}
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
