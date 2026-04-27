import type {
  ArchitectureTermItem,
  ArchitectureTermsData,
  ChapterArchiveData,
  ChapterArchiveArtifactsData,
  ChapterHeroStatsData,
  ChapterNodeMediaData,
  ChapterStructureLayersData,
  BookData,
  BridgeConstructionData,
  BridgeConstructionStepItem,
  ChapterRelationData,
  BridgeDetailItem,
  BridgeTypeItem,
  BridgeTypesData,
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  DougongComponentItem,
  DougongComponentsData,
  ForbiddenCityEventItem,
  ForbiddenCityEventsData,
  GlobalPalaceItem,
  GlobalPalacesData,
  GeoJsonFeatureCollection,
  PalaceAxisItem,
  RoofTypeItem,
  RoofTypesData,
  ScienceKnowledgeData,
  ScientistData,
  TaiheHallData,
  TaiheHallMetrics,
  TimelineData,
  YamenHierarchyItem,
  YamenLayoutData,
  YamenTimeMachineData,
  YamenTourData,
  ImperialPalacesData,
} from '../types/data'

const jsonCache = new Map<string, Promise<unknown>>()

async function loadJson<T>(path: string): Promise<T> {
  if (!jsonCache.has(path)) {
    const request = fetch(path).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`)
      }

      return response.json() as Promise<T>
    })

    jsonCache.set(path, request)
  }

  return jsonCache.get(path) as Promise<T>
}

export function loadBuildingsGeoJson() {
  return loadJson<GeoJsonFeatureCollection<BuildingPointProperties>>('/data/buildings_points.geojson')
}

export function loadTimelineData() {
  return loadJson<TimelineData>('/data/chapter1/timeline.json')
}

export function loadSpatialSummary<T = unknown>() {
  return loadJson<T>('/data/chapter2/spatial_summary.json')
}

export function loadScienceKnowledge() {
  return loadJson<ScienceKnowledgeData>('/data/chapter5/science_knowledge.json')
}

export function loadScientists() {
  return loadJson<ScientistData>('/data/chapter5/scientists.json')
}

export function loadBooks() {
  return loadJson<BookData>('/data/chapter5/books.json')
}

export function loadYamenHierarchy() {
  return loadJson<YamenHierarchyItem[]>('/data/chapter2/chapter2_yamen_hierarchy.json')
}

export async function loadYamenTimeMachineData() {
  try {
    const staticData = await loadJson<YamenTimeMachineData>('/data/chapter3/county_network_time_machine.json')
    if (Array.isArray(staticData.records)) {
      return staticData
    }
  } catch {
    // Fall through to API/static fallback chain.
  }

  try {
    const apiData = await loadJson<YamenTimeMachineData>('/api/yamen-time-machine')
    if (Array.isArray(apiData.records)) {
      return apiData
    }
  } catch {
    // Fall through to static data file for local Vite/static hosting.
  }

  return loadJson<YamenTimeMachineData>('/data/chapter3/yamen_time_machine.json')
}

export function loadYamenTourData() {
  return loadJson<YamenTourData>('/data/chapter3/yamen_tour.json')
}

export function loadYamenLayoutData() {
  return loadJson<YamenLayoutData>('/data/add/yamen_layout.json')
}

export function loadPalaceAxis() {
  return loadJson<PalaceAxisItem[]>('/data/chapter3/chapter3_palace_axis.json')
}

export async function loadGlobalPalaces() {
  const data = await loadJson<GlobalPalacesData>('/data/add/global_palaces.json')
  return (data.global_palaces ?? []) as GlobalPalaceItem[]
}

export async function loadTaiheHall() {
  const data = await loadJson<TaiheHallData>('/data/add/taihe_hall.json')
  return data.taihe_hall as TaiheHallMetrics
}

export async function loadRoofTypes() {
  const data = await loadJson<RoofTypesData>('/data/add/roof_types.json')
  return (data.roof_types ?? []) as RoofTypeItem[]
}

export async function loadForbiddenCityEvents() {
  const data = await loadJson<ForbiddenCityEventsData>('/data/add/forbidden_city_events.json')
  return (data.forbidden_city_events ?? []) as ForbiddenCityEventItem[]
}

export async function loadDougongComponents() {
  const data = await loadJson<DougongComponentsData>('/data/add/dougong_components.json')
  return (data.dougong_components ?? []) as DougongComponentItem[]
}

export async function loadBridgeConstructionSteps() {
  const data = await loadJson<BridgeConstructionData>('/data/chapter5/bridge_construction_v2.json')
  return (data.bridge_construction_steps ?? []) as BridgeConstructionStepItem[]
}

export async function loadBridgeTypes() {
  const data = await loadJson<BridgeTypesData>('/data/chapter5/bridge_types_v2.json')
  return (data.bridge_types ?? []) as BridgeTypeItem[]
}

export async function loadArchitectureTerms() {
  const data = await loadJson<ArchitectureTermsData>('/data/add/architecture_terms.json')
  return (data.architecture_terms ?? []) as ArchitectureTermItem[]
}

export function loadBridgeDetails() {
  return loadJson<BridgeDetailItem[]>('/data/chapter5/bridge_details_v2.json')
}

export function loadGlobalRivers() {
  return loadJson<GeoJsonFeatureCollection>('/data/river_system.geojson')
}

export function loadBridgeContextRivers() {
  return loadJson<GeoJsonFeatureCollection>('/data/chapter5/bridge_context_rivers_v2.geojson')
}

export function loadChapterRelations() {
  return loadJson<ChapterRelationData>('/data/chapter5/chapter5_relations.json')
}

export function loadChapterHeroStats() {
  return loadJson<ChapterHeroStatsData>('/data/chapter5/hero_stats.json')
}

export function loadChapterNodeMedia() {
  return loadJson<ChapterNodeMediaData>('/data/chapter5/node_media.json')
}

export function loadChapterStructureLayers() {
  return loadJson<ChapterStructureLayersData>('/data/chapter5/structure_layers.json')
}

export function loadChapterArchiveArtifacts() {
  return loadJson<ChapterArchiveArtifactsData>('/data/chapter5/archive_artifacts.json')
}

export function loadChinaProvinceGeoJson() {
  return loadJson<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties>>('/data/china-provinces.json')
}

const CHAPTER_ARCHIVE_PATHS: Record<string, string> = {
  chapter2: '/data/archives/dwelling_archive.json',
  chapter3: '/data/archives/governance_archive.json',
  chapter4: '/data/archives/palace_archive.json',
  chapter5: '/data/archives/bridge_archive.json',
  chapter6: '/data/archives/tradition_archive.json',
}

export function loadChapterArchive(chapterId: string) {
  const path = CHAPTER_ARCHIVE_PATHS[chapterId]
  if (!path) {
    return Promise.resolve({ chapter: chapterId, items: [] } as ChapterArchiveData)
  }
  return loadJson<ChapterArchiveData>(path)
}

export function loadImperialPalacesData() {
  return loadJson<ImperialPalacesData>('/data/chapter4/imperial_palaces_comparison.json')
    .then((data) => data.palaces)
}
