import type {
  BuildingPointProperties,
  CaseStudyData,
  EcdfGroup,
  GeoJsonFeatureCollection,
  HexbinProperties,
  IrreplaceabilityData,
  MemoryLossData,
  PriorityMatrixData,
  RiskMapProperties,
  RiskSummary,
  SankeyPayload,
  TimelineData,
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

export function loadHexbinGeoJson() {
  return loadJson<GeoJsonFeatureCollection<HexbinProperties>>('/data/chapter2/hexbin_gwr.geojson')
}

export function loadEcdfData() {
  return loadJson<Record<string, EcdfGroup>>('/data/chapter3/ecdf_analysis.json')
}

export function loadSankeyPayload() {
  return loadJson<SankeyPayload>('/data/chapter4/sankey_data.json')
}

export function loadRiskSummary() {
  return loadJson<RiskSummary>('/data/chapter5/risk_summary.json')
}

export function loadRiskMapGeoJson() {
  return loadJson<GeoJsonFeatureCollection<RiskMapProperties>>('/data/chapter5/risk_map.geojson')
}

export function loadIrreplaceabilityIndex() {
  return loadJson<IrreplaceabilityData>('/data/chapter5/irreplaceability_index.json')
}

export function loadPriorityMatrix() {
  return loadJson<PriorityMatrixData>('/data/chapter5/priority_matrix.json')
}

export function loadMemoryLossSimulation() {
  return loadJson<MemoryLossData>('/data/chapter5/memory_loss_simulation.json')
}

export function loadCaseStudies() {
  return loadJson<CaseStudyData>('/data/chapter5/case_studies.json')
}
