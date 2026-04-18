export type GeoJsonGeometry = GeoJSON.Geometry

export type GeoJsonFeature<P extends object = Record<string, unknown>> = GeoJSON.Feature<GeoJsonGeometry, P>

export type GeoJsonFeatureCollection<P extends object = Record<string, unknown>> = GeoJSON.FeatureCollection<GeoJsonGeometry, P>

export interface BuildingPointProperties {
  batch?: string
  bld_type: string
  build_century?: number
  climate_zone?: string
  dynasty: string
  elevation?: number
  latitude: number
  longitude: number
  material?: string
  name: string
  num?: number
  precipitation?: number
  province?: string
  temperature?: number
  type_conf?: number
  year_end?: number
  year_start?: number
}

export interface HexbinProperties {
  hex_id?: number
  bld_count?: number
  avg_temp?: number
  avg_precip?: number
  avg_elev?: number
  coef_elevation?: number
  coef_precipitation?: number
  local_r2?: number
}

export interface TimelineItem {
  dynasty: string
  count: number
  year?: number
  cumulative?: number
  type_breakdown?: Record<string, number>
  material_breakdown?: Record<string, number>
}

export interface TimelineData {
  total: number
  timeline: TimelineItem[]
  type_total?: Record<string, number>
  material_total?: Record<string, number>
  batch_distribution?: Record<string, number>
  province_top10?: Record<string, number>
}

export interface EcdfGroup {
  count: number
  median_age: number
  [key: string]: unknown
}

export interface SankeyLinkRow {
  source: string
  target: string
  value: number
}

export interface SankeyPayload {
  links: SankeyLinkRow[]
}

export interface RiskMapProperties {
  name: string
  dynasty: string
  bld_type: string
  material?: string
  climate_zone?: string
  risk_score: number
  risk_level: string
  batch?: string
  is_guobao?: boolean
  irreplaceability_score?: number
  priority_score?: number
  priority_level?: string
  province?: string
  year_start?: number
  year_end?: number
}

export interface RiskSummary {
  avg_risk: number
  max_risk_building?: string
  level_counts: Record<string, number>
  top_10_risk: { name: string; risk_score: number; province: string }[]
}

export interface IrreplaceabilityItem {
  name: string
  province: string
  dynasty: string
  bld_type: string
  material: string
  risk_score: number
  risk_level: string
  irreplaceability_raw: number
  irreplaceability_score: number
  priority_score: number
  priority_level: string
  same_type_dynasty_province_count: number
}

export interface IrreplaceabilityData {
  formula: string
  generated_at: string
  count: number
  items: IrreplaceabilityItem[]
}

export interface PriorityMatrixPoint {
  name: string
  province: string
  dynasty: string
  bld_type: string
  material: string
  risk_score: number
  risk_level: string
  irreplaceability_score: number
  priority_score: number
  priority_level: string
}

export interface PriorityMatrixData {
  generated_at: string
  count: number
  quadrants: Record<string, number>
  points: PriorityMatrixPoint[]
  top_priority: PriorityMatrixPoint[]
}

export interface MemoryLossScenario {
  n_removed: number
  removed_examples: string[]
  surviving_samples: number
  extinct_dynasties: string[]
  extinct_types: string[]
  extinct_materials: string[]
  extinct_provinces: string[]
  active_dynasty_count: number
  active_type_count: number
  active_material_count: number
  active_province_count: number
}

export interface MemoryLossData {
  generated_at: string
  baseline: {
    total_samples: number
    dynasty_count: number
    type_count: number
    material_count: number
    province_count: number
  }
  stress_curve: Array<{
    n_removed: number
    surviving_samples: number
    active_dynasty_count: number
    active_type_count: number
    active_material_count: number
    active_province_count: number
  }>
  scenarios: MemoryLossScenario[]
}

export interface CaseStudyItem {
  name: string
  province: string
  dynasty: string
  bld_type: string
  material: string
  climate_zone: string
  risk_score: number
  risk_level: string
  irreplaceability_score: number
  priority_score: number
  priority_level: string
  storyline: {
    chapter1: string
    chapter3: string
    chapter4: string
    chapter5: string
  }
}

export interface CaseStudyData {
  generated_at: string
  count: number
  items: CaseStudyItem[]
}
