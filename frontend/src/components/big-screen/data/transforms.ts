import type {
  ArchitectureTermItem,
  BookItem,
  BuildingPointProperties,
  ChapterArchiveData,
  ChapterNodeMediaData,
  ChapterArchiveArtifactsData,
  ChapterRelationItem,
  ChapterStructureLayersData,
  DougongComponentItem,
  ForbiddenCityEventItem,
  GeoJsonFeatureCollection,
  GlobalPalaceItem,
  ImperialPalaceItem,
  PalaceAxisItem,
  RoofTypeItem,
  ScienceKnowledgeData,
  ScientistItem,
  TimelineData,
  YamenHierarchyItem,
  YamenTourData,
  BridgeDetailItem,
  BridgeConstructionStepItem,
  BridgeTypeItem,
} from '../../../types/data'

export interface AssetInventoryItem {
  id: string
  label: string
  group: string
  count: number
  unit: string
  path: string
  note: string
}

export interface FieldQualityItem {
  field: keyof BuildingPointProperties
  label: string
  filled: number
  total: number
  ratio: number
  tier: 'high' | 'medium' | 'low'
}

export interface ArchiveCoverageItem {
  id: string
  label: string
  chapter: string
  count: number
  imageReady: number
  refReady: number
  coordReady: number
  score: number
}

export interface CorpusToken {
  token: string
  value: number
  source: 'archive' | 'terms' | 'books' | 'relations'
}

export interface MediaAuditItem {
  label: string
  value: number
  total: number
  tone: 'ready' | 'warning' | 'danger'
  note: string
}

export interface ChapterReadinessItem {
  id: string
  label: string
  focus: string
  assets: number
  archiveCount: number
  readiness: number
  nextGap: string
}

const CHINESE_STOP_WORDS = new Set([
  '中国', '古代', '建筑', '古建筑', '营造', '研究', '史料', '形制', '布局', '制度',
  '以及', '通过', '体现', '相关', '进行', '其中', '当前', '数据', '项目', '可以',
  '与', '和', '的', '在', '于', '及', '为', '之', '中', '上', '下', '是', '将', '把',
])

const REGEX_SPLIT = /[\s,，。；;：:、/\\|（）()【】\[\]《》「」『』·・•+\-—]+/

function safeToken(raw: string) {
  const token = raw.trim()
  if (!token) return ''
  if (token.length <= 1) return ''
  if (/^\d+$/.test(token)) return ''
  if (CHINESE_STOP_WORDS.has(token)) return ''
  return token
}

function tokenizeText(raw: string) {
  return raw
    .split(REGEX_SPLIT)
    .map((item) => safeToken(item))
    .filter(Boolean)
}

function toTopList(map: Map<string, number>, source: CorpusToken['source'], limit = 42) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([token, value]) => ({ token, value, source }))
}

function countFilled<T>(items: T[], getValue: (item: T) => unknown) {
  return items.reduce((sum, item) => {
    const value = getValue(item)
    if (value === null || value === undefined) return sum
    if (typeof value === 'string' && value.trim() === '') return sum
    if (typeof value === 'number' && !Number.isFinite(value)) return sum
    return sum + 1
  }, 0)
}

function qualityTier(ratio: number): FieldQualityItem['tier'] {
  if (ratio >= 0.92) return 'high'
  if (ratio >= 0.72) return 'medium'
  return 'low'
}

function archiveHasImage(item: ChapterArchiveData['items'][number]) {
  return item.images?.some((image) => image.src && !image.src.includes('placeholder')) ?? false
}

function archiveHasRef(item: ChapterArchiveData['items'][number]) {
  return item.refs?.some((ref) => ref.title || ref.url) ?? false
}

function archiveHasCoord(item: ChapterArchiveData['items'][number]) {
  return Boolean(item.coords && Number.isFinite(item.coords.lng) && Number.isFinite(item.coords.lat))
}

export function buildAssetInventory({
  buildings,
  books,
  scientists,
  relations,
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
}: {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  books: BookItem[]
  scientists: ScientistItem[]
  relations: ChapterRelationItem[]
  scienceKnowledge: ScienceKnowledgeData
  architectureTerms: ArchitectureTermItem[]
  nodeMedia: ChapterNodeMediaData
  archives: ChapterArchiveData[]
  timeline: TimelineData
  yamenHierarchy: YamenHierarchyItem[]
  yamenTour: YamenTourData
  palaceAxis: PalaceAxisItem[]
  forbiddenCityEvents: ForbiddenCityEventItem[]
  globalPalaces: GlobalPalaceItem[]
  imperialPalaces: ImperialPalaceItem[]
  bridgeDetails: BridgeDetailItem[]
  bridgeConstructionSteps: BridgeConstructionStepItem[]
  bridgeTypes: BridgeTypeItem[]
  structureLayers: ChapterStructureLayersData
  archiveArtifacts: ChapterArchiveArtifactsData
  dougongComponents: DougongComponentItem[]
  roofTypes: RoofTypeItem[]
}): AssetInventoryItem[] {
  const archiveCount = archives.reduce((sum, archive) => sum + archive.items.length, 0)
  const structureTermCount = structureLayers.layers.reduce((sum, layer) => sum + layer.terms.length + (layer.callouts?.length ?? 0), 0)
  const yamenTourStopCount = yamenTour.sites.reduce((sum, site) => sum + site.stops.length, 0)
  return [
    {
      id: 'building-points',
      label: '古建主样本',
      group: '空间底座',
      count: buildings.features.length,
      unit: '点',
      path: '/data/buildings_points.geojson',
      note: '四类样本空间底座。',
    },
    {
      id: 'timeline',
      label: '朝代时间桶',
      group: '序章总览',
      count: timeline.timeline.length,
      unit: '段',
      path: '/data/chapter1/timeline.json',
      note: '朝代时间切片。',
    },
    {
      id: 'archives',
      label: '章节档案',
      group: '档案抽屉',
      count: archiveCount,
      unit: '件',
      path: '/data/archives/*.json',
      note: '图像、坐标、来源状态。',
    },
    {
      id: 'knowledge-corpus',
      label: '人物典籍关系',
      group: '传承语料',
      count: books.length + scientists.length + relations.length,
      unit: '条',
      path: '/data/chapter5/{books,scientists,relations}.json',
      note: '人物、典籍、关系语料。',
    },
    {
      id: 'construction-lexicon',
      label: '术语与构件',
      group: '构造词典',
      count: architectureTerms.length + dougongComponents.length + roofTypes.length + structureTermCount,
      unit: '条',
      path: '/data/add/{architecture_terms,dougong_components,roof_types}.json',
      note: '术语、构件、屋顶索引。',
    },
    {
      id: 'science-tags',
      label: '工程知识标签',
      group: '科学字段',
      count: scienceKnowledge.engineering.length + scienceKnowledge.techTags.length + scienceKnowledge.climateStrategies.length,
      unit: '条',
      path: '/data/chapter5/science_knowledge.json',
      note: '工程参数与技术标签。',
    },
    {
      id: 'media-artifacts',
      label: '节点媒体藏品',
      group: '素材管理',
      count: nodeMedia.items.length + archiveArtifacts.items.length,
      unit: '条',
      path: '/data/chapter5/{node_media,archive_artifacts}.json',
      note: '节点与藏品图像。',
    },
    {
      id: 'governance-tour-bank',
      label: '衙署游览库',
      group: '政章装置',
      count: yamenHierarchy.length + yamenTour.sites.length + yamenTourStopCount,
      unit: '条',
      path: '/data/chapter3/{yamen_tour,yamen_time_machine}.json',
      note: '衙署游览与等级数据。',
    },
    {
      id: 'palace-event-bank',
      label: '宫殿尺度事件',
      group: '极章装置',
      count: palaceAxis.length + forbiddenCityEvents.length + globalPalaces.length + imperialPalaces.length,
      unit: '条',
      path: '/data/chapter4 + /data/add/global_palaces.json',
      note: '中轴、事件与宫殿尺度。',
    },
    {
      id: 'bridge-engineering-bank',
      label: '桥梁工程库',
      group: '跨章装置',
      count: bridgeDetails.length + bridgeConstructionSteps.length + bridgeTypes.length,
      unit: '条',
      path: '/data/chapter5/{bridge_details,bridge_construction,bridge_types}.json',
      note: '跨径、施工与桥型数据。',
    },
  ]
}

export function buildFieldQuality(collection: GeoJsonFeatureCollection<BuildingPointProperties>): FieldQualityItem[] {
  const rows: Array<{ field: keyof BuildingPointProperties; label: string }> = [
    { field: 'name', label: '名称' },
    { field: 'dynasty', label: '朝代' },
    { field: 'province', label: '省域' },
    { field: 'bld_type', label: '类型' },
    { field: 'material', label: '材料' },
    { field: 'climate_zone', label: '气候带' },
    { field: 'longitude', label: '经度' },
    { field: 'latitude', label: '纬度' },
    { field: 'elevation', label: '海拔' },
    { field: 'temperature', label: '温度' },
    { field: 'precipitation', label: '降水' },
    { field: 'year_start', label: '起年' },
    { field: 'year_end', label: '讫年' },
    { field: 'type_conf', label: '置信' },
  ]
  const items = collection.features.map((feature) => feature.properties)
  return rows.map((row) => {
    const filled = countFilled(items, (item) => item[row.field])
    const ratio = items.length ? filled / items.length : 0
    return {
      ...row,
      filled,
      total: items.length,
      ratio,
      tier: qualityTier(ratio),
    }
  })
}

export function buildArchiveCoverage(archives: ChapterArchiveData[]): ArchiveCoverageItem[] {
  const labelMap: Record<string, string> = {
    chapter2: '居',
    chapter3: '政',
    chapter4: '极',
    chapter5: '跨',
    chapter6: '传',
  }

  return archives.map((archive) => {
    const count = archive.items.length
    const imageReady = countFilled(archive.items, archiveHasImage)
    const refReady = countFilled(archive.items, archiveHasRef)
    const coordReady = countFilled(archive.items, archiveHasCoord)
    const score = count > 0 ? (imageReady + refReady + coordReady) / (count * 3) : 0
    return {
      id: archive.chapter,
      label: labelMap[archive.chapter] ?? archive.chapter,
      chapter: archive.chapter,
      count,
      imageReady,
      refReady,
      coordReady,
      score,
    }
  })
}

export function buildCorpusTokens(
  archives: ChapterArchiveData[],
  architectureTerms: ArchitectureTermItem[],
  books: BookItem[],
  relations: ChapterRelationItem[],
  scienceKnowledge: ScienceKnowledgeData,
) {
  const archiveMap = new Map<string, number>()
  archives.forEach((archive) => {
    archive.items.forEach((item) => {
      tokenizeText(`${item.name} ${item.type} ${item.intro_short} ${item.story}`).forEach((token) => {
        archiveMap.set(token, (archiveMap.get(token) ?? 0) + 1)
      })
    })
  })

  const termMap = new Map<string, number>()
  architectureTerms.forEach((term) => {
    tokenizeText(`${term.term} ${term.category ?? ''} ${term.definition} ${term.usage ?? ''}`).forEach((token) => {
      termMap.set(token, (termMap.get(token) ?? 0) + 1)
    })
  })
  scienceKnowledge.techTags.forEach((item) => {
    tokenizeText(`${item.category} ${item.tag} ${item.description} ${item.climateNote}`).forEach((token) => {
      termMap.set(token, (termMap.get(token) ?? 0) + 1)
    })
  })
  scienceKnowledge.glossary.forEach((item) => {
    tokenizeText(`${item.term} ${item.english} ${item.definition} ${item.usage}`).forEach((token) => {
      termMap.set(token, (termMap.get(token) ?? 0) + 1)
    })
  })
  scienceKnowledge.climateStrategies.forEach((item) => {
    tokenizeText(`${item.climateZone} ${item.primaryMaterial} ${item.secondaryMaterial} ${item.reason} ${item.example}`).forEach((token) => {
      termMap.set(token, (termMap.get(token) ?? 0) + 1)
    })
  })

  const bookMap = new Map<string, number>()
  books.forEach((book) => {
    tokenizeText(`${book.title} ${book.category} ${book.typeDivision} ${book.coreContent} ${(book.keywords ?? []).join(' ')}`).forEach((token) => {
      bookMap.set(token, (bookMap.get(token) ?? 0) + 1)
    })
  })

  const relationMap = new Map<string, number>()
  relations.forEach((relation) => {
    tokenizeText(`${relation.relation_type} ${relation.description}`).forEach((token) => {
      relationMap.set(token, (relationMap.get(token) ?? 0) + 1)
    })
  })

  return {
    archive: toTopList(archiveMap, 'archive', 32),
    terms: toTopList(termMap, 'terms', 32),
    books: toTopList(bookMap, 'books', 32),
    relations: toTopList(relationMap, 'relations', 32),
  }
}

export function buildMediaAudit(
  nodeMedia: ChapterNodeMediaData,
  archives: ChapterArchiveData[],
  archiveArtifacts: ChapterArchiveArtifactsData,
): MediaAuditItem[] {
  const mediaItems = nodeMedia.items ?? []
  const mediaWithImage = countFilled(mediaItems, (item) => item.image)
  const mediaWithText = countFilled(mediaItems, (item) => (
    tokenizeText(`${item.nodeName} ${item.caption ?? ''} ${item.shortIdentity ?? ''} ${item.keyContribution ?? ''}`).length
  ))
  const archiveItems = archives.flatMap((archive) => archive.items)
  const archiveImages = countFilled(archiveItems, archiveHasImage)
  const archiveRefs = countFilled(archiveItems, archiveHasRef)
  const archiveCoords = countFilled(archiveItems, archiveHasCoord)
  const artifactItems = archiveArtifacts.items ?? []
  const artifactImages = countFilled(artifactItems, (item) => item.image || item.detailImage)

  return [
    {
      label: '节点图片已配',
      value: mediaWithImage,
      total: mediaItems.length,
      tone: mediaItems.length && mediaWithImage / mediaItems.length > 0.7 ? 'ready' : 'warning',
      note: 'node_media 中具备可用图片字段的节点。',
    },
    {
      label: '节点语义',
      value: mediaWithText,
      total: mediaItems.length,
      tone: mediaItems.length && mediaWithText / mediaItems.length > 0.8 ? 'ready' : 'warning',
      note: 'node_media 中具备名称、说明、身份或贡献描述的节点。',
    },
    {
      label: '档案图片',
      value: archiveImages,
      total: archiveItems.length,
      tone: archiveItems.length && archiveImages / archiveItems.length > 0.75 ? 'ready' : 'warning',
      note: '五章档案中至少有一张图片的条目。',
    },
    {
      label: '档案来源',
      value: archiveRefs,
      total: archiveItems.length,
      tone: archiveItems.length && archiveRefs / archiveItems.length > 0.75 ? 'ready' : 'warning',
      note: '五章档案中具备来源或参考链接的条目。',
    },
    {
      label: '档案坐标',
      value: archiveCoords,
      total: archiveItems.length,
      tone: archiveItems.length && archiveCoords / archiveItems.length > 0.75 ? 'ready' : 'warning',
      note: '五章档案中可落到地图的条目。',
    },
    {
      label: '藏品图像',
      value: artifactImages,
      total: artifactItems.length,
      tone: artifactItems.length && artifactImages / artifactItems.length > 0.75 ? 'ready' : 'warning',
      note: 'archive_artifacts 中具备主图或细节图的条目。',
    },
  ]
}

export function buildChapterReadiness({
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
}: {
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>
  archives: ChapterArchiveData[]
  timeline: TimelineData
  yamenHierarchy: YamenHierarchyItem[]
  yamenTour: YamenTourData
  palaceAxis: PalaceAxisItem[]
  forbiddenCityEvents: ForbiddenCityEventItem[]
  globalPalaces: GlobalPalaceItem[]
  imperialPalaces: ImperialPalaceItem[]
  bridgeDetails: BridgeDetailItem[]
  bridgeConstructionSteps: BridgeConstructionStepItem[]
  bridgeTypes: BridgeTypeItem[]
  scienceKnowledge: ScienceKnowledgeData
  architectureTerms: ArchitectureTermItem[]
  structureLayers: ChapterStructureLayersData
  archiveArtifacts: ChapterArchiveArtifactsData
}): ChapterReadinessItem[] {
  const archiveByChapter = new Map(archives.map((archive) => [archive.chapter, archive.items.length]))
  const archiveQualityByChapter = new Map(archives.map((archive) => {
    const count = archive.items.length
    if (!count) return [archive.chapter, 0] as const
    const imageReady = countFilled(archive.items, archiveHasImage)
    const refReady = countFilled(archive.items, archiveHasRef)
    const coordReady = countFilled(archive.items, archiveHasCoord)
    return [archive.chapter, (imageReady + refReady + coordReady) / (count * 3)] as const
  }))
  const typeCounts = new Map<string, number>()
  buildings.features.forEach((feature) => {
    const type = feature.properties.bld_type || '未标注'
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1)
  })

  const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
  const stableRatio = (value: number, target: number) => clamp01(value / Math.max(1, target))
  const rounded = (value: number) => Math.round(clamp01(value) * 100) / 100
  const archiveQuality = (chapter: string) => archiveQualityByChapter.get(chapter) ?? 0
  const readiness = (assetCount: number, targetCount: number, chapter: string, supportScore = 0) => rounded(
    stableRatio(assetCount, targetCount) * 0.52
    + archiveQuality(chapter) * 0.36
    + clamp01(supportScore) * 0.12,
  )

  const dwellingAssets = typeCounts.get('民居') ?? 0
  const governanceAssets = yamenHierarchy.length + yamenTour.sites.length
  const palaceAssets = palaceAxis.length + forbiddenCityEvents.length + globalPalaces.length + imperialPalaces.length
  const bridgeAssets = bridgeDetails.length + bridgeConstructionSteps.length + bridgeTypes.length
  const traditionAssets = scienceKnowledge.engineering.length + architectureTerms.length + structureLayers.layers.length + archiveArtifacts.items.length

  const rows: ChapterReadinessItem[] = [
    {
      id: 'prelude',
      label: '序',
      focus: '全样本时空总览',
      assets: buildings.features.length + timeline.timeline.length,
      archiveCount: 0,
      readiness: rounded(stableRatio(buildings.features.length, 433) * 0.72 + stableRatio(timeline.timeline.length, 10) * 0.28),
      nextGap: '继续控制总览装置数量，避免重复地图。',
    },
    {
      id: 'dwelling',
      label: '居',
      focus: '民居与环境适应',
      assets: dwellingAssets,
      archiveCount: archiveByChapter.get('chapter2') ?? 0,
      readiness: readiness(dwellingAssets, 240, 'chapter2', scienceKnowledge.climateStrategies.length / 8),
      nextGap: '补民居构造剥层数据。',
    },
    {
      id: 'governance',
      label: '政',
      focus: '官署秩序与游览',
      assets: governanceAssets,
      archiveCount: archiveByChapter.get('chapter3') ?? 0,
      readiness: readiness(governanceAssets, 12, 'chapter3', yamenTour.sites.reduce((sum, site) => sum + site.stops.length, 0) / 20),
      nextGap: '补县衙游览与拓扑装置数据。',
    },
    {
      id: 'palace',
      label: '极',
      focus: '礼制、时间与尺度',
      assets: palaceAssets,
      archiveCount: archiveByChapter.get('chapter4') ?? 0,
      readiness: readiness(palaceAssets, 66, 'chapter4', globalPalaces.length / 5),
      nextGap: '强化同尺度轮廓的图像素材。',
    },
    {
      id: 'bridge',
      label: '跨',
      focus: '桥梁结构与施工',
      assets: bridgeAssets,
      archiveCount: archiveByChapter.get('chapter5') ?? 0,
      readiness: readiness(bridgeAssets, 64, 'chapter5', bridgeConstructionSteps.length / 8),
      nextGap: '补桥梁受力路径与叠层地图。',
    },
    {
      id: 'tradition',
      label: '传',
      focus: '知识、术语与编年',
      assets: traditionAssets,
      archiveCount: archiveByChapter.get('chapter6') ?? 0,
      readiness: readiness(traditionAssets, 84, 'chapter6', scienceKnowledge.techTags.length / 24),
      nextGap: '补《营造法式》卷目沙盘。',
    },
  ]

  return rows
}
