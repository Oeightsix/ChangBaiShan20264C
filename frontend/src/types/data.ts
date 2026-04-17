export interface GeoJsonGeometry {
  type: string
  coordinates: unknown
}

export interface GeoJsonFeature<P extends Record<string, unknown>> {
  type: 'Feature'
  geometry: GeoJsonGeometry
  properties: P
}

export interface GeoJsonFeatureCollection<P extends Record<string, unknown>> {
  type: 'FeatureCollection'
  features: GeoJsonFeature<P>[]
}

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
}

export interface TimelineData {
  total: number
  timeline: TimelineItem[]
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
  level_counts: Record<string, number>
  top_10_risk: { name: string; risk_score: number; province: string }[]
}
