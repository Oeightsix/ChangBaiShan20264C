import type {
  BookData,
  BridgeDetailItem,
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  PalaceAxisItem,
  ScienceKnowledgeData,
  ScientistData,
  TimelineData,
  YamenHierarchyItem,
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
  return loadJson<ScienceKnowledgeData>('/data/chapter7/science_knowledge.json')
}

export function loadScientists() {
  return loadJson<ScientistData>('/data/chapter8/scientists.json')
}

export function loadBooks() {
  return loadJson<BookData>('/data/chapter9/books.json')
}

export function loadYamenHierarchy() {
  return loadJson<YamenHierarchyItem[]>('/data/chapter2_yamen_hierarchy.json')
}

export function loadPalaceAxis() {
  return loadJson<PalaceAxisItem[]>('/data/chapter3_palace_axis.json')
}

export function loadBridgeDetails() {
  return loadJson<BridgeDetailItem[]>('/data/chapter4_bridges_detail.json')
}
