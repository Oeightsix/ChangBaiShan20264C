import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, '..', '..')

const worksheetDir = path.join(repoRoot, 'data', 'ai_workbench', 'worksheets')
const chapter5DataDir = path.join(repoRoot, 'frontend', 'public', 'data', 'chapter5')
const nodeMediaImageDir = path.join(repoRoot, 'frontend', 'public', 'images', 'craft', 'node-media')
const craftImageDir = path.join(repoRoot, 'frontend', 'public', 'images', 'craft')
const architectureTermsPath = path.join(repoRoot, 'frontend', 'public', 'data', 'add', 'architecture_terms.json')
const scientistsPath = path.join(chapter5DataDir, 'scientists.json')
const booksPath = path.join(chapter5DataDir, 'books.json')
const relationsPath = path.join(chapter5DataDir, 'chapter5_relations.json')

const today = new Date().toISOString().slice(0, 10)
const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif']
const IGNORE_CRAFT_DIRS = new Set(['hero', 'structure', '术语词典'])

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

function parseCsv(content) {
  const rows = []
  let row = []
  let value = ''
  let inQuotes = false
  const text = content.replace(/^\uFEFF/, '')

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]

    if (inQuotes) {
      if (ch === '"') {
        const next = text[i + 1]
        if (next === '"') {
          value += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        value += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
      continue
    }

    if (ch === ',') {
      row.push(value)
      value = ''
      continue
    }

    if (ch === '\n') {
      row.push(value)
      value = ''
      if (row.length > 1 || (row.length === 1 && row[0] !== '')) rows.push(row)
      row = []
      continue
    }

    if (ch === '\r') continue
    value += ch
  }

  row.push(value)
  if (row.length > 1 || (row.length === 1 && row[0] !== '')) rows.push(row)
  return rows
}

function readCsvRows(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8')
  const table = parseCsv(raw)
  if (table.length === 0) return []
  const headers = table[0].map((h) => h.trim())
  return table.slice(1)
    .filter((cells) => cells.some((cell) => cell.trim() !== ''))
    .map((cells) => {
      const obj = {}
      headers.forEach((header, idx) => {
        obj[header] = (cells[idx] ?? '').trim()
      })
      return obj
    })
}

function toInt(v, fallback = 0) {
  if (v == null || v === '') return fallback
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n) : fallback
}

function splitList(v) {
  if (!v) return []
  const sep = v.includes(';') ? ';' : ','
  return v.split(sep).map((item) => item.trim()).filter(Boolean)
}

function normalizeWebPath(raw) {
  if (!raw) return ''
  const normalized = raw.replace(/\\/g, '/').trim()
  if (!normalized) return ''
  if (normalized.startsWith('/')) return normalized
  const marker = '/frontend/public/'
  const markerIndex = normalized.indexOf(marker)
  if (markerIndex >= 0) return `/${normalized.slice(markerIndex + marker.length)}`
  if (normalized.startsWith('images/')) return `/${normalized}`
  return normalized
}

function normalizeName(raw) {
  return String(raw ?? '')
    .replace(/\.[^/.]+$/g, '')
    .replace(/[《》「」『』()（）\[\]【】·・•,，、:：;；.。\-\s]/g, '')
    .toLowerCase()
}

function listImageFiles(dir, base = dir) {
  const items = []
  if (!fs.existsSync(dir)) return items
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  entries.forEach((entry) => {
    const abs = path.join(dir, entry.name)
    const rel = path.relative(base, abs).replace(/\\/g, '/')
    if (entry.isDirectory()) {
      items.push(...listImageFiles(abs, base))
      return
    }
    const ext = path.extname(entry.name).toLowerCase()
    if (!IMAGE_EXTS.includes(ext)) return
    items.push({
      abs,
      rel,
      baseName: path.basename(entry.name, ext),
      ext,
    })
  })
  return items
}

function buildCraftImageIndex() {
  const allFiles = listImageFiles(craftImageDir)
  return allFiles
    .filter((item) => {
      const topDir = item.rel.split('/')[0]
      return !IGNORE_CRAFT_DIRS.has(topDir)
    })
    .map((item) => {
      const webPath = `/images/craft/${item.rel}`
      return {
        ...item,
        webPath,
        normBase: normalizeName(item.baseName),
        inNodeMedia: item.rel.startsWith('node-media/'),
      }
    })
}

const craftImageIndex = buildCraftImageIndex()

function deriveNodeMediaImage(nodeName) {
  const exactByNodeMedia = IMAGE_EXTS
    .map((ext) => `/images/craft/node-media/${nodeName}${ext}`)
    .find((webPath) => fs.existsSync(path.join(repoRoot, 'frontend', 'public', webPath.replace(/^\//, ''))))
  if (exactByNodeMedia) return exactByNodeMedia

  const nodeNorm = normalizeName(nodeName)
  if (!nodeNorm) return ''

  const candidates = craftImageIndex
    .map((item) => {
      let score = 0
      if (item.baseName === nodeName) score = 140
      else if (item.normBase === nodeNorm) score = 130
      else if (item.baseName.includes(nodeName) || nodeName.includes(item.baseName)) score = 110
      else if (item.normBase.includes(nodeNorm) || nodeNorm.includes(item.normBase)) score = 90
      if (item.inNodeMedia) score += 20
      score -= Math.max(0, item.baseName.length - nodeName.length) * 0.6
      return { ...item, score }
    })
    .filter((item) => item.score >= 96)
    .sort((a, b) => b.score - a.score || a.baseName.length - b.baseName.length)

  if (candidates.length > 0) return candidates[0].webPath

  for (const ext of IMAGE_EXTS) {
    const fileName = `${nodeName}${ext}`
    const abs = path.join(nodeMediaImageDir, fileName)
    if (fs.existsSync(abs)) return `/images/craft/node-media/${fileName}`
  }
  return ''
}

function normalizeNodeType(rawType) {
  const type = (rawType || '').trim().toLowerCase()
  if (type === '人物' || type === 'person') return 'person'
  if (type === '著作' || type === 'book') return 'book'
  if (type === '建筑' || type === 'building') return 'building'
  return type
}

function loadBaseCounts() {
  const scientists = readJson(scientistsPath)
  const books = readJson(booksPath)
  const relations = readJson(relationsPath)
  const terms = readJson(architectureTermsPath)
  return {
    stat_scholars: scientists.scientists?.length ?? 0,
    stat_codices: books.books?.length ?? 0,
    stat_lineages: relations.items?.length ?? 0,
    stat_terminology: terms.architecture_terms?.length ?? 0,
  }
}

function buildNodeMedia() {
  const rows = readCsvRows(path.join(worksheetDir, '16_chapter5_node_media.csv'))
  const items = rows
    .filter((row) => row.nodeType && row.nodeName)
    .map((row) => {
      const item = {
        nodeType: normalizeNodeType(row.nodeType),
        nodeName: row.nodeName,
      }

      const image = normalizeWebPath(row.image) || deriveNodeMediaImage(row.nodeName)
      if (image) item.image = image
      if (row.imageKind) item.imageKind = row.imageKind
      if (row.caption) item.caption = row.caption
      if (row.shortIdentity) item.shortIdentity = row.shortIdentity
      if (row.keyContribution) item.keyContribution = row.keyContribution

      const relatedBooks = splitList(row.relatedBooks)
      const relatedBuildings = splitList(row.relatedBuildings)
      if (relatedBooks.length) item.relatedBooks = relatedBooks
      if (relatedBuildings.length) item.relatedBuildings = relatedBuildings

      const priority = toInt(row.priority, NaN)
      if (Number.isFinite(priority)) item.priority = priority

      return item
    })

  return {
    schemaVersion: 'node-media-v1',
    chapter: 'chapter5',
    updatedAt: today,
    items,
  }
}

function buildArchiveArtifacts() {
  const rows = readCsvRows(path.join(worksheetDir, '18_chapter5_archive_artifacts.csv'))
  const items = rows
    .filter((row) => row.id && row.title)
    .map((row, idx) => ({
      id: row.id,
      title: row.title,
      dynasty: row.dynasty || '',
      author: row.author || '',
      artifactType: row.artifactType || '',
      shortLabel: row.shortLabel || '',
      summary: row.summary || '',
      image: normalizeWebPath(row.image),
      detailImage: normalizeWebPath(row.detailImage) || normalizeWebPath(row.image),
      keywords: splitList(row.keywords),
      relatedTerms: splitList(row.relatedTerms),
      relatedBuildings: splitList(row.relatedBuildings),
      spotlightRank: toInt(row.spotlightRank, idx + 1),
    }))

  return {
    schemaVersion: 'archive-artifacts-v1',
    chapter: 'chapter5',
    updatedAt: today,
    items,
  }
}

function buildStructureLayers() {
  const rows = readCsvRows(path.join(worksheetDir, '17_chapter5_structure_layers.csv'))
  const layerMap = new Map()

  rows
    .filter((row) => row.layerId && row.layerName)
    .forEach((row) => {
      if (!layerMap.has(row.layerId)) {
        layerMap.set(row.layerId, {
          layerId: row.layerId,
          layerName: row.layerName,
          order: toInt(row.order, layerMap.size + 1),
          plainText: row.plainText || '',
          image: normalizeWebPath(row.layerImage),
          diagramImage: normalizeWebPath(row.diagramImage),
          terms: [],
          callouts: [],
          _calloutIds: new Set(),
        })
      }

      const layer = layerMap.get(row.layerId)
      if (row.term) {
        const term = {
          term: row.term,
          x: toInt(row.x, 50),
          y: toInt(row.y, 50),
        }
        if (row.importance) term.importance = row.importance
        if (row.explain) term.explain = row.explain
        const detailImage = normalizeWebPath(row.detailImage)
        if (detailImage) term.detailImage = detailImage
        layer.terms.push(term)
      }

      if (row.calloutId && !layer._calloutIds.has(row.calloutId)) {
        layer._calloutIds.add(row.calloutId)
        layer.callouts.push({
          id: row.calloutId,
          label: row.calloutLabel || row.term || row.calloutId,
          term: row.term || '',
          x: toInt(row.x, 50),
          y: toInt(row.y, 50),
        })
      }
    })

  const layers = [...layerMap.values()]
    .sort((a, b) => a.order - b.order)
    .map(({ _calloutIds, ...layer }) => layer)

  return {
    schemaVersion: 'structure-layers-v1',
    chapter: 'chapter5',
    updatedAt: today,
    coordinateSystem: 'normalized-100',
    layers,
  }
}

function buildHeroStats() {
  const rows = readCsvRows(path.join(worksheetDir, '19_chapter5_hero_stats.csv'))
  const counts = loadBaseCounts()

  const defaults = [
    {
      id: 'stat_scholars',
      label: '人物',
      unit: '位',
      shortNote: '自鲁班至梁思成——构筑中国营造文明的千年匠师与学人谱系。',
      sourceDataset: 'scientists.json',
      sourceField: 'Array.length',
      visualRole: 'hero-top-left',
    },
    {
      id: 'stat_codices',
      label: '著作',
      unit: '部',
      shortNote: '从《考工记》的礼制到《营造法式》的材分，沉淀为可视检索的文本图录。',
      sourceDataset: 'books.json',
      sourceField: 'Array.length',
      visualRole: 'hero-top-right',
    },
    {
      id: 'stat_lineages',
      label: '关系血脉',
      unit: '条',
      shortNote: '人物、典籍与真实建筑交织的无形网络，每一条脉络皆可溯源。',
      sourceDataset: 'chapter5_relations.json',
      sourceField: 'items.length',
      visualRole: 'hero-bottom-left',
    },
    {
      id: 'stat_terminology',
      label: '术语词条',
      unit: '条',
      shortNote: '昂、斗、柱、额——解构古典木构建筑的底层物理与美学词汇。',
      sourceDataset: 'architecture_terms.json',
      sourceField: 'Array.length',
      visualRole: 'hero-bottom-right',
    },
  ]

  const mapById = new Map(defaults.map((item) => [item.id, item]))
  const baseRows = rows.length > 0 ? rows : defaults

  const stats = baseRows.map((row) => {
    const fallback = mapById.get(row.id) || defaults[0]
    const id = row.id || fallback.id
    const valueFromRow = toInt(row.value, NaN)
    return {
      id,
      label: row.label || fallback.label,
      value: Number.isFinite(valueFromRow) ? valueFromRow : (counts[id] ?? 0),
      unit: row.unit || fallback.unit,
      shortNote: row.shortNote || fallback.shortNote,
      sourceDataset: row.sourceDataset || fallback.sourceDataset,
      sourceField: row.sourceField || fallback.sourceField,
      visualRole: row.visualRole || fallback.visualRole,
    }
  })

  return {
    schemaVersion: 'hero-stats-v1',
    chapter: 'chapter5',
    updatedAt: today,
    stats,
  }
}

function main() {
  ensureDir(chapter5DataDir)
  const nodeMedia = buildNodeMedia()
  const structureLayers = buildStructureLayers()
  const archiveArtifacts = buildArchiveArtifacts()
  const heroStats = buildHeroStats()

  writeJson(path.join(chapter5DataDir, 'node_media.json'), nodeMedia)
  writeJson(path.join(chapter5DataDir, 'structure_layers.json'), structureLayers)
  writeJson(path.join(chapter5DataDir, 'archive_artifacts.json'), archiveArtifacts)
  writeJson(path.join(chapter5DataDir, 'hero_stats.json'), heroStats)

  const summary = {
    updatedAt: today,
    nodeMediaItems: nodeMedia.items.length,
    structureLayerItems: structureLayers.layers.length,
    structureTermItems: structureLayers.layers.reduce((sum, layer) => sum + layer.terms.length, 0),
    archiveArtifactsItems: archiveArtifacts.items.length,
    heroStatsItems: heroStats.stats.length,
  }

  // eslint-disable-next-line no-console
  console.log(JSON.stringify(summary, null, 2))
}

main()
