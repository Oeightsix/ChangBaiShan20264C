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

export interface ScienceEngineeringItem {
  id: number
  buildingTypes: string[]
  dynasty: string
  structuralElement: string
  parameterName: string
  typicalValue: string
  numericValue: number | null
  unit: string
  modulus: string
  example: string
  note: string
}

export interface ScienceTechTagItem {
  id: number
  category: string
  tag: string
  description: string
  buildingTypes: string[]
  dynastyRange: string
  climateNote: string
}

export interface ScienceClimateStrategyItem {
  id: number
  dynasty: string
  climateZone: string
  buildingTypes: string[]
  primaryMaterial: string
  secondaryMaterial: string
  reason: string
  example: string
  source: string
}

export interface ScienceGlossaryItem {
  id: number
  term: string
  pinyin: string
  english: string
  definition: string
  usage: string
  dynastyRange: string
  example: string
}

export interface ScienceKnowledgeData {
  generatedAt: string
  engineering: ScienceEngineeringItem[]
  techTags: ScienceTechTagItem[]
  climateStrategies: ScienceClimateStrategyItem[]
  glossary: ScienceGlossaryItem[]
}

export interface ScientistItem {
  id: number
  name: string
  dynasty: string
  chronologyText: string
  startYear: number | null
  endYear: number | null
  origin: string
  originProvince: string
  role: string
  roleTags: string[]
  achievement: string
  projects: string[]
  works: string[]
  status: string
  source: string
  focusTypes: string[]
}

export interface ScientistData {
  generatedAt: string
  schemaVersion?: string
  updatedAt?: string
  scientists: ScientistItem[]
}

export interface BookItem {
  id: number
  title: string
  era: string
  dynasty: string
  yearStart: number | null
  author: string
  category: string
  typeDivision: string
  focusTypes: string[]
  coreContent: string
  status: string
  versionLineage: string
  volumeCatalog: string
  keywords: string[]
  officialUrl: string
  database: string
  scholarlyStatus: string
}

export interface BookData {
  generatedAt: string
  schemaVersion?: string
  updatedAt?: string
  books: BookItem[]
}

export interface YamenHierarchyItem {
  name: string
  level: string
  dynasty: string
  province: string
  city: string
  footprint_length_m: number
  footprint_width_m: number
  main_halls: string[]
  note: string
}

export interface YamenTimeMachineRecord {
  entity_id: string
  site_id: string
  name: string
  level: string
  dynasty: string
  start_year: number | null
  end_year: number | null
  status: string
  coord_type: string
  source_ref: string
  confidence: string
  note: string
  lon: number | null
  lat: number | null
  admin_type?: string
  record_kind?: 'featured' | 'county_network' | string
  present_location?: string
  featured_site_ids?: string[]
}

export interface YamenTimeMachineEvent {
  entity_id: string
  site_id: string
  entity_type: 'yamen' | string
  year: number
  year_end: number | null
  event_type: string
  title: string
  source: string
  confidence: string
  description: string
  featured_site_ids?: string[]
}

export interface YamenTimeMachineFeaturedSite {
  id: string
  archive_id: string
  name: string
  county_name: string
  province: string
  description: string
  emphasis: string
  record_site_ids: string[]
}

export interface YamenTimeMachineData {
  generated_at: string
  total_records: number
  total_events: number
  year_range: {
    min: number | null
    max: number | null
  }
  records: YamenTimeMachineRecord[]
  events: YamenTimeMachineEvent[]
  featured_sites?: YamenTimeMachineFeaturedSite[]
}

export interface YamenTourStop {
  id: string
  name: string
  function: string
  zone: string
  threshold: string
  publicness: number
  detail: string
  ritual_signal: string
}

export interface YamenTourSite {
  id: string
  archive_id: string
  title: string
  subtitle: string
  intro: string
  route_summary: string
  transition_label: string
  image_index?: number
  stops: YamenTourStop[]
}

export interface YamenTourData {
  generated_at: string
  sites: YamenTourSite[]
}

export interface YamenLayoutNode {
  name: string
  function: string
}

export interface YamenLayoutData {
  yamen_layout: YamenLayoutNode[]
}

export interface PalaceAxisItem {
  id: string
  name_zh: string
  name_en: string
  built_year: number | null
  rebuilt_year: number | null
  roof_form: string
  bay_count: number
  terrace_tiers: number
  function: string
  ritual_rank: number | null
  note: string
  building_area_sqm?: number
  height_m?: number
  interior_pillars?: number
  pillar_diameter_m?: number
  platform_height_m?: number
  platform_layers?: number
  ai_confidence?: string
  ai_basis?: string
  needs_review?: string
}

export interface GlobalPalaceItem {
  id?: string
  name: string
  country: string
  area_m2: number
  built_year?: number
  completed_year?: number
  style?: string
  location_city?: string
  footprint_length_m?: number
  footprint_width_m?: number
  area_scope_note?: string
  description?: string
  current_status?: string
  ai_confidence?: string | number
  ai_basis?: string
  needs_review?: string
}

export interface GlobalPalacesData {
  global_palaces: GlobalPalaceItem[]
}

export interface TaiheHallMetrics {
  name: string
  common_name?: string
  built_year?: number
  rebuild_year?: number
  bay_count: number
  depth_bays: number
  building_area_sqm: number
  height_m: number
  total_height_with_platform_m: number
  roof_type: string
  ridge_beast_height_m?: number
  ridge_beast_weight_t?: number
  roof_beasts_count?: number
  platform_height_m: number
  platform_layers: number
  platform_material?: string
  interior_pillars?: number
  pillar_diameter_m?: number
  platform_bronze_cauldrons?: number
  material?: string
}

export interface TaiheHallData {
  taihe_hall: TaiheHallMetrics
}

export interface RoofTypeItem {
  name: string
  level: number
}

export interface RoofTypesData {
  roof_types: RoofTypeItem[]
}

export interface ForbiddenCityEventItem {
  id?: string
  year: number
  event: string
  type: 'construction' | 'rebuild' | 'disaster' | 'political' | 'modern' | string
  entity_id?: string
  zone_id?: string
  description?: string
  source?: string
  ai_confidence?: string
  ai_basis?: string
  needs_review?: string
}

export interface ForbiddenCityEventsData {
  forbidden_city_events: ForbiddenCityEventItem[]
}

export interface DougongComponentItem {
  name: string
  pinyin: string
  position: string
  function: string
}

export interface DougongComponentsData {
  dougong_components: DougongComponentItem[]
}

export interface BridgeConstructionStepItem {
  id: string
  bridge_name: string
  structure_type: string
  step_order: number
  title: string
  description: string
  duration_note?: string | null
  confidence?: string
  source_note?: string
}

export interface BridgeConstructionData {
  bridge_construction_steps: BridgeConstructionStepItem[]
}

export interface BridgeTypeItem {
  id: string
  type: string
  structure_principle: string
  load_path?: string
  typical_span_range?: string
  typical_material?: string
  representative_example_ids?: string[]
  description?: string
  confidence?: string
  source_note?: string
}

export interface BridgeTypesData {
  bridge_types: BridgeTypeItem[]
}

export interface ArchitectureTermItem {
  id?: string
  term: string
  pinyin?: string
  english?: string
  definition: string
  usage?: string
  dynastyRange?: string
  category?: string
  relatedBuildingTypes?: string[]
  relatedBuildingIds?: string[]
  sourceBook?: string
  illustration?: string
  description?: string
  relatedTerms?: string[]
  chapters?: string[]
}

export interface ArchitectureTermsData {
  architecture_terms: ArchitectureTermItem[]
}

export interface BridgeDetailItem {
  id: string
  name: string
  dynasty: string
  province: string
  material: string
  span_m: number | null
  structure_type: string
  arch_count: number | null
  note: string
  built_year?: string
  total_length_m?: number | null
  width_m?: number | null
  height_m?: number | null
  engineering_feature?: string
  current_status?: string
  description?: string
  longitude?: number | null
  latitude?: number | null
  confidence?: string
  source_note?: string
  structure_family?: string
  coordinate_confidence?: string
  coordinate_source?: string
  coordinate_needs_review?: boolean
  image_src?: string | null
  image_alt?: string | null
  archive_story?: string
  archive_intro?: string
}

export interface ChapterRelationItem {
  id?: string
  source_id: string
  source_type: string
  target_id: string
  target_type: string
  relation_type: string
  description: string
}

export interface ChapterRelationData {
  schemaVersion?: string
  updatedAt?: string
  items: ChapterRelationItem[]
}

export interface ChapterHeroStatItem {
  id: string
  label: string
  value: number
  unit: string
  shortNote: string
  sourceDataset?: string
  sourcedDataset?: string
  sourceField?: string
  visualRole?: string
}

export interface ChapterHeroStatsData {
  schemaVersion?: string
  chapter?: string
  updatedAt?: string
  stats: ChapterHeroStatItem[]
}

export interface ChapterNodeMediaItem {
  nodeType: 'person' | 'book' | 'building' | string
  nodeName: string
  image?: string
  imageKind?: string
  caption?: string | null
  shortIdentity?: string
  keyContribution?: string
  relatedBooks?: string[]
  relatedBuildings?: string[]
  priority?: number
}

export interface ChapterNodeMediaData {
  schemaVersion?: string
  chapter?: string
  updatedAt?: string
  items: ChapterNodeMediaItem[]
}

export interface ChapterStructureLayerTermItem {
  term: string
  x: number
  y: number
  importance?: string
  explain?: string
  detailImage?: string
}

export interface ChapterStructureLayerCalloutItem {
  id: string
  label: string
  term: string
  x: number
  y: number
}

export interface ChapterStructureLayerItem {
  layerId: string
  layerName: string
  order: number
  plainText: string
  image?: string
  diagramImage?: string
  terms: ChapterStructureLayerTermItem[]
  callouts?: ChapterStructureLayerCalloutItem[]
}

export interface ChapterStructureLayersData {
  schemaVersion?: string
  chapter?: string
  updatedAt?: string
  coordinateSystem?: string
  layers: ChapterStructureLayerItem[]
}

export interface ChapterArchiveArtifactItem {
  id: string
  title: string
  dynasty: string
  author: string
  artifactType: string
  shortLabel: string
  summary: string
  image: string
  detailImage: string
  keywords: string[]
  relatedTerms: string[]
  relatedBuildings: string[]
  spotlightRank: number
}

export interface ChapterArchiveArtifactsData {
  schemaVersion?: string
  chapter?: string
  updatedAt?: string
  items: ChapterArchiveArtifactItem[]
}

export interface ChinaProvinceFeatureProperties {
  adcode: number
  name: string
  center?: [number, number]
  centroid?: [number, number]
  childrenNum?: number
  level?: string
  parent?: {
    adcode: number
  }
  subFeatureIndex?: number
  acroutes?: number[]
}

export interface ArchiveImage {
  src: string
  alt: string
}

export interface ArchiveRef {
  title: string
  url: string
}

export interface ArchiveCoords {
  lng: number | null
  lat: number | null
}

export interface ArchiveItem {
  id: string
  name: string
  dynasty: string
  province: string
  type: string
  intro_short: string
  intro_long: string
  images: ArchiveImage[]
  story: string
  coords: ArchiveCoords | null
  refs: ArchiveRef[]
}

export interface ChapterArchiveData {
  chapter: string
  updated_at?: string
  items: ArchiveItem[]
}

export interface ImperialPalaceZone {
  name: string
  function: string
}

export interface ImperialPalaceItem {
  id: string
  name: string
  dynasty: string
  location: string
  type: string
  area: {
    total_m2: number
    length_m?: number
    width_m?: number
    shape?: string
    wall_perimeter_m?: number
  }
  spatial_structure: {
    axis: { exists: boolean; strength: string; length_m?: number }
    layout: string
    zones: ImperialPalaceZone[]
    water_system?: { exists: boolean; dominant?: boolean; area_m2?: number }
  }
  architecture: {
    hall_count?: number
    room_count?: number
    main_hall?: string
    main_halls?: string[]
    gate_count?: number
    courtyard_count?: number
    building_count?: number
    building_features?: string[]
  }
  system_features: Record<string, unknown>
  notes?: string
}

export interface ImperialPalacesData {
  palaces: ImperialPalaceItem[]
}
