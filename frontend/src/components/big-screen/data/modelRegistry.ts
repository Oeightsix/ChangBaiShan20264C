import type {
  ArchitectureTermItem,
  BookData,
  BridgeConstructionStepItem,
  BridgeDetailItem,
  BridgeTypeItem,
  BuildingPointProperties,
  ChapterArchiveArtifactsData,
  ChapterArchiveData,
  ChapterNodeMediaData,
  ChapterRelationData,
  ChapterStructureLayersData,
  DougongComponentItem,
  ForbiddenCityEventItem,
  GeoJsonFeatureCollection,
  GlobalPalaceItem,
  ImperialPalaceItem,
  PalaceAxisItem,
  RoofTypeItem,
  ScienceKnowledgeData,
  ScientistData,
  TimelineData,
  YamenHierarchyItem,
  YamenTourData,
} from '../../../types/data'
import {
  loadArchitectureTerms,
  loadBooks,
  loadBridgeConstructionSteps,
  loadBridgeDetails,
  loadBridgeTypes,
  loadBuildingsGeoJson,
  loadChapterArchiveArtifacts,
  loadChapterArchive,
  loadChapterNodeMedia,
  loadChapterRelations,
  loadChapterStructureLayers,
  loadDougongComponents,
  loadForbiddenCityEvents,
  loadGlobalPalaces,
  loadImperialPalacesData,
  loadPalaceAxis,
  loadRoofTypes,
  loadScienceKnowledge,
  loadScientists,
  loadTimelineData,
  loadYamenHierarchy,
  loadYamenTourData,
} from '../../../utils/dataLoader'
import {
  buildArchiveCoverage,
  buildAssetInventory,
  buildChapterReadiness,
  buildCorpusTokens,
  buildFieldQuality,
  buildMediaAudit,
} from './transforms'

export type DashboardModelId =
  | 'asset-overview'
  | 'field-quality'
  | 'archive-coverage'
  | 'corpus-index'
  | 'media-audit'
  | 'chapter-readiness'

export interface DashboardModelManifest {
  id: DashboardModelId
  label: string
  subtitle: string
  autoPlayMs: number
  interactive: boolean
  priority: 'P0' | 'P1' | 'P2'
}

export interface DashboardDataStore {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  timeline: TimelineData
  books: BookData
  scientists: ScientistData
  relations: ChapterRelationData
  scienceKnowledge: ScienceKnowledgeData
  architectureTerms: ArchitectureTermItem[]
  nodeMedia: ChapterNodeMediaData
  archiveArtifacts: ChapterArchiveArtifactsData
  structureLayers: ChapterStructureLayersData
  archives: ChapterArchiveData[]
  yamenHierarchy: YamenHierarchyItem[]
  yamenTour: YamenTourData
  palaceAxis: PalaceAxisItem[]
  forbiddenCityEvents: ForbiddenCityEventItem[]
  globalPalaces: GlobalPalaceItem[]
  imperialPalaces: ImperialPalaceItem[]
  bridgeDetails: BridgeDetailItem[]
  bridgeConstructionSteps: BridgeConstructionStepItem[]
  bridgeTypes: BridgeTypeItem[]
  dougongComponents: DougongComponentItem[]
  roofTypes: RoofTypeItem[]
}

export interface PreparedDashboardData {
  raw: DashboardDataStore
  derived: {
    assetInventory: ReturnType<typeof buildAssetInventory>
    fieldQuality: ReturnType<typeof buildFieldQuality>
    archiveCoverage: ReturnType<typeof buildArchiveCoverage>
    corpusTokens: ReturnType<typeof buildCorpusTokens>
    mediaAudit: ReturnType<typeof buildMediaAudit>
    chapterReadiness: ReturnType<typeof buildChapterReadiness>
  }
  telemetry: {
    buildingCount: number
    archiveCount: number
    corpusCount: number
    mediaNodeCount: number
    fieldReadyRatio: number
    chapterCount: number
  }
}

export const DASHBOARD_MODELS: DashboardModelManifest[] = [
  {
    id: 'asset-overview',
    label: '数据总览',
    subtitle: '运行时 JSON / GeoJSON 图形索引',
    autoPlayMs: 14000,
    interactive: true,
    priority: 'P0',
  },
  {
    id: 'field-quality',
    label: '数据曲面',
    subtitle: '字段、资产与频率矩阵',
    autoPlayMs: 14000,
    interactive: true,
    priority: 'P0',
  },
  {
    id: 'archive-coverage',
    label: '极坐标环阵',
    subtitle: '字段、章节与档案状态',
    autoPlayMs: 14000,
    interactive: true,
    priority: 'P0',
  },
  {
    id: 'corpus-index',
    label: '层级弦图',
    subtitle: '空间、时间、档案、素材关系',
    autoPlayMs: 12000,
    interactive: true,
    priority: 'P1',
  },
  {
    id: 'media-audit',
    label: '语义词云',
    subtitle: '档案、术语、著作、关系词元',
    autoPlayMs: 12000,
    interactive: true,
    priority: 'P1',
  },
  {
    id: 'chapter-readiness',
    label: '六章雷达',
    subtitle: '序、居、政、极、跨、传矩阵',
    autoPlayMs: 12000,
    interactive: true,
    priority: 'P2',
  },
]

export async function loadDashboardData(): Promise<PreparedDashboardData> {
  const [
    buildings,
    timeline,
    books,
    scientists,
    relations,
    scienceKnowledge,
    architectureTerms,
    nodeMedia,
    archiveArtifacts,
    structureLayers,
    archives,
    yamenHierarchy,
    yamenTour,
    palaceAxis,
    forbiddenCityEvents,
    globalPalaces,
    imperialPalaces,
    bridgeDetails,
    bridgeConstructionSteps,
    bridgeTypes,
    dougongComponents,
    roofTypes,
  ] = await Promise.all([
    loadBuildingsGeoJson(),
    loadTimelineData(),
    loadBooks(),
    loadScientists(),
    loadChapterRelations(),
    loadScienceKnowledge(),
    loadArchitectureTerms(),
    loadChapterNodeMedia(),
    loadChapterArchiveArtifacts(),
    loadChapterStructureLayers(),
    Promise.all([
      loadChapterArchive('chapter2'),
      loadChapterArchive('chapter3'),
      loadChapterArchive('chapter4'),
      loadChapterArchive('chapter5'),
      loadChapterArchive('chapter6'),
    ]),
    loadYamenHierarchy(),
    loadYamenTourData(),
    loadPalaceAxis(),
    loadForbiddenCityEvents(),
    loadGlobalPalaces(),
    loadImperialPalacesData(),
    loadBridgeDetails(),
    loadBridgeConstructionSteps(),
    loadBridgeTypes(),
    loadDougongComponents(),
    loadRoofTypes(),
  ])

  const assetInventory = buildAssetInventory({
    buildings,
    books: books.books,
    scientists: scientists.scientists,
    relations: relations.items,
    scienceKnowledge,
    architectureTerms,
    nodeMedia,
    archives,
    timeline,
    yamenHierarchy,
    yamenTour,
    palaceAxis,
    forbiddenCityEvents,
    globalPalaces,
    imperialPalaces,
    bridgeDetails,
    bridgeConstructionSteps,
    bridgeTypes,
    structureLayers,
    archiveArtifacts,
    dougongComponents,
    roofTypes,
  })
  const fieldQuality = buildFieldQuality(buildings)
  const archiveCoverage = buildArchiveCoverage(archives)
  const corpusTokens = buildCorpusTokens(archives, architectureTerms, books.books, relations.items, scienceKnowledge)
  const mediaAudit = buildMediaAudit(nodeMedia, archives, archiveArtifacts)
  const chapterReadiness = buildChapterReadiness({
    buildings,
    archives,
    timeline,
    yamenHierarchy,
    yamenTour,
    palaceAxis,
    forbiddenCityEvents,
    globalPalaces,
    imperialPalaces,
    bridgeDetails,
    bridgeConstructionSteps,
    bridgeTypes,
    scienceKnowledge,
    architectureTerms,
    structureLayers,
    archiveArtifacts,
  })

  const archiveCount = archives.reduce((sum, archive) => sum + archive.items.length, 0)
  const corpusCount = books.books.length + scientists.scientists.length + relations.items.length + architectureTerms.length
  const fieldReadyRatio = fieldQuality.reduce((sum, item) => sum + item.ratio, 0) / Math.max(1, fieldQuality.length)

  return {
    raw: {
      buildings,
      timeline,
      books,
      scientists,
      relations,
      scienceKnowledge,
      architectureTerms,
      nodeMedia,
      archiveArtifacts,
      structureLayers,
      archives,
      yamenHierarchy,
      yamenTour,
      palaceAxis,
      forbiddenCityEvents,
      globalPalaces,
      imperialPalaces,
      bridgeDetails,
      bridgeConstructionSteps,
      bridgeTypes,
      dougongComponents,
      roofTypes,
    },
    derived: {
      assetInventory,
      fieldQuality,
      archiveCoverage,
      corpusTokens,
      mediaAudit,
      chapterReadiness,
    },
    telemetry: {
      buildingCount: buildings.features.length,
      archiveCount,
      corpusCount,
      mediaNodeCount: nodeMedia.items.length,
      fieldReadyRatio,
      chapterCount: 6,
    },
  }
}
