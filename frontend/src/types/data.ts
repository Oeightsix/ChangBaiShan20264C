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
}

export interface RiskSummary {
  avg_risk: number
  max_risk_building?: string
  level_counts: Record<string, number>
  top_10_risk: { name: string; risk_score: number; province: string }[]
}
