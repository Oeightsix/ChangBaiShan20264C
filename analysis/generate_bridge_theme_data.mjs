import fs from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()

const basicCsvPath = path.join(root, 'data', 'ai_workbench', 'worksheets', '01_bridges_basic.csv')
const coordsCsvPath = path.join(root, 'data', 'ai_workbench', 'worksheets', '02_bridges_coords.csv')
const typesCsvPath = path.join(root, 'data', 'ai_workbench', 'worksheets', '12_bridge_types.csv')
const stepsCsvPath = path.join(root, 'data', 'ai_workbench', 'worksheets', '11_bridge_construction_steps.csv')
const bridgeArchivePath = path.join(root, 'frontend', 'public', 'data', 'archives', 'bridge_archive.json')
const riverSystemPath = path.join(root, 'data', 'layer2_spatial', 'river_system.geojson')
const outputDir = path.join(root, 'frontend', 'public', 'data', 'chapter5')

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function parseCsv(text) {
  const rows = []
  let current = ''
  let row = []
  let insideQuotes = false

  const pushCell = () => {
    row.push(current)
    current = ''
  }

  const pushRow = () => {
    if (row.length === 1 && row[0] === '') {
      row = []
      return
    }
    rows.push(row)
    row = []
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]

    if (char === '"') {
      if (insideQuotes && next === '"') {
        current += '"'
        index += 1
      } else {
        insideQuotes = !insideQuotes
      }
      continue
    }

    if (!insideQuotes && char === ',') {
      pushCell()
      continue
    }

    if (!insideQuotes && (char === '\n' || char === '\r')) {
      if (char === '\r' && next === '\n') {
        index += 1
      }
      pushCell()
      pushRow()
      continue
    }

    current += char
  }

  pushCell()
  pushRow()

  const [headers = [], ...records] = rows
  return records
    .filter((record) => record.some((value) => value.trim().length > 0))
    .map((record) =>
      Object.fromEntries(headers.map((header, index) => [header.trim(), (record[index] ?? '').trim()])),
    )
}

async function readCsv(filePath) {
  const text = stripBom(await fs.readFile(filePath, 'utf8'))
  return parseCsv(text)
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'))
}

function toNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const cleaned = String(value).replace(/[,%]/g, '').trim()
  if (!cleaned) return null
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : null
}

function toBoolean(value) {
  if (!value) return false
  return value === '是' || value.toLowerCase?.() === 'true'
}

function normalizeName(value = '') {
  return value
    .replace(/[（）()]/g, '')
    .replace(/[·•・]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function buildNameAliases(value = '') {
  const aliases = new Set()
  const normalized = normalizeName(value)
  if (normalized) aliases.add(normalized)

  const withoutParenthetical = value.replace(/[（(][^）)]*[）)]/g, '')
  const outer = normalizeName(withoutParenthetical)
  if (outer) aliases.add(outer)

  Array.from(value.matchAll(/[（(]([^）)]+)[）)]/g)).forEach((match) => {
    const inner = normalizeName(match[1])
    if (inner) aliases.add(inner)
  })

  value
    .split(/[\/、，,]/)
    .map((part) => normalizeName(part))
    .filter(Boolean)
    .forEach((part) => aliases.add(part))

  return Array.from(aliases)
}

function normalizeStructureFamily(value = '') {
  const raw = value.trim()
  if (raw.includes('索')) return '索桥'
  if (raw.includes('浮') || raw.includes('混合')) return '浮桥'
  if (raw.includes('拱')) return '拱桥'
  return '梁桥'
}

function parseRepresentativeIds(value = '') {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function geometryToLines(geometry) {
  if (!geometry) return []
  if (geometry.type === 'LineString') return [geometry.coordinates]
  if (geometry.type === 'MultiLineString') return geometry.coordinates
  return []
}

function computeBounds(lines) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  lines.forEach((line) => {
    line.forEach(([x, y]) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    })
  })

  if (!Number.isFinite(minX)) {
    return null
  }

  return { minX, minY, maxX, maxY }
}

function distanceToBounds(point, bounds) {
  const dx =
    point.lon < bounds.minX ? bounds.minX - point.lon : point.lon > bounds.maxX ? point.lon - bounds.maxX : 0
  const dy =
    point.lat < bounds.minY ? bounds.minY - point.lat : point.lat > bounds.maxY ? point.lat - bounds.maxY : 0
  return Math.sqrt(dx * dx + dy * dy)
}

function simplifyLine(line, maxPoints = 28) {
  if (line.length <= maxPoints) return line
  const step = Math.ceil((line.length - 1) / (maxPoints - 1))
  const sampled = []

  for (let index = 0; index < line.length; index += step) {
    sampled.push(line[index])
  }

  const last = line[line.length - 1]
  const tail = sampled[sampled.length - 1]
  if (!tail || tail[0] !== last[0] || tail[1] !== last[1]) {
    sampled.push(last)
  }

  return sampled
}

function simplifyGeometry(geometry) {
  if (geometry.type === 'LineString') {
    return {
      ...geometry,
      coordinates: simplifyLine(geometry.coordinates),
    }
  }

  if (geometry.type === 'MultiLineString') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((line) => simplifyLine(line)),
    }
  }

  return geometry
}

function mapArchiveByName(archiveItems) {
  const result = new Map()
  archiveItems.forEach((item) => {
    buildNameAliases(item.name).forEach((key) => {
      if (!result.has(key)) {
        result.set(key, item)
      }
    })
  })
  return result
}

function findArchiveItem(archiveByName, name) {
  const aliases = buildNameAliases(name)

  for (const alias of aliases) {
    const direct = archiveByName.get(alias)
    if (direct) return direct
  }

  for (const alias of aliases) {
    for (const [archiveKey, archiveItem] of archiveByName.entries()) {
      if (archiveKey.includes(alias) || alias.includes(archiveKey)) {
        return archiveItem
      }
    }
  }

  return null
}

async function main() {
  const [basicRows, coordRows, typeRows, stepRows, bridgeArchive, riverSystem] = await Promise.all([
    readCsv(basicCsvPath),
    readCsv(coordsCsvPath),
    readCsv(typesCsvPath),
    readCsv(stepsCsvPath),
    readJson(bridgeArchivePath),
    readJson(riverSystemPath),
  ])

  const coordById = new Map(coordRows.map((row) => [row.id, row]))
  const archiveByName = mapArchiveByName(bridgeArchive.items ?? [])

  const bridges = basicRows.map((row) => {
    const coordRow = coordById.get(row.id)
    const archiveItem = findArchiveItem(archiveByName, row['名称'])
    const image = archiveItem?.images?.[0] ?? null

    return {
      id: row.id,
      name: row['名称'],
      dynasty: row['朝代'],
      province: row['省份'],
      material: row['材料'],
      structure_type: row['结构类型'],
      structure_family: normalizeStructureFamily(row['结构类型']),
      span_m: toNumber(row['跨径m']),
      arch_count: toNumber(row['拱数']),
      note: row['备注'],
      built_year: row['建造年份'] || null,
      total_length_m: toNumber(row['全长m']),
      width_m: toNumber(row['宽m']),
      height_m: toNumber(row['高m']),
      engineering_feature: row['工程特征'] || '',
      current_status: row['当前状态'] || '',
      description: row['简介'] || '',
      longitude: toNumber(coordRow?.['经度']),
      latitude: toNumber(coordRow?.['纬度']),
      confidence: row['AI置信度'] || coordRow?.['AI置信度'] || '',
      source_note: row['AI依据'] || '',
      coordinate_confidence: coordRow?.['AI置信度'] || '',
      coordinate_source: coordRow?.['AI依据'] || '',
      coordinate_needs_review: toBoolean(coordRow?.['需人工复核']),
      image_src: image?.src ?? null,
      image_alt: image?.alt ?? row['名称'],
      archive_story: archiveItem?.story ?? '',
      archive_intro: archiveItem?.intro_long ?? archiveItem?.intro_short ?? '',
    }
  })

  const bridgeTypes = typeRows.map((row) => ({
    id: row.id,
    type: row['类型'],
    structure_principle: row['结构原理'],
    load_path: row['传力路径'] || '',
    typical_span_range: row['典型跨径范围'] || '',
    typical_material: row['典型材料'] || '',
    representative_example_ids: parseRepresentativeIds(row['代表桥例ids']),
    description: row['简介'] || '',
    confidence: row['AI置信度'] || '',
    source_note: row['AI依据'] || '',
  }))

  const bridgeConstructionSteps = stepRows.map((row) => ({
    id: row.id,
    bridge_name: row['所属桥梁'],
    structure_type: row['结构类型'],
    step_order: toNumber(row['步骤序号']) ?? 0,
    title: row['标题'],
    description: row['详细描述'],
    duration_note: row['工期说明'] || '',
    confidence: row['AI置信度'] || '',
    source_note: row['AI依据'] || '',
  }))

  const bridgePoints = {
    type: 'FeatureCollection',
    features: bridges
      .filter((bridge) => Number.isFinite(bridge.longitude) && Number.isFinite(bridge.latitude))
      .map((bridge) => ({
        type: 'Feature',
        properties: {
          id: bridge.id,
          name: bridge.name,
          dynasty: bridge.dynasty,
          province: bridge.province,
          structure_type: bridge.structure_type,
          structure_family: bridge.structure_family,
          span_m: bridge.span_m,
          total_length_m: bridge.total_length_m,
          image_src: bridge.image_src,
          engineering_feature: bridge.engineering_feature,
        },
        geometry: {
          type: 'Point',
          coordinates: [bridge.longitude, bridge.latitude],
        },
      })),
  }

  const bridgeLocations = bridges
    .filter((bridge) => Number.isFinite(bridge.longitude) && Number.isFinite(bridge.latitude))
    .map((bridge) => ({ lon: bridge.longitude, lat: bridge.latitude }))

  const selectedRiverFeatures = (riverSystem.features ?? [])
    .map((feature) => {
      const lines = geometryToLines(feature.geometry)
      const bounds = computeBounds(lines)
      if (!bounds) return null

      const nearestDistance = bridgeLocations.reduce((best, point) => {
        const distance = distanceToBounds(point, bounds)
        return Math.min(best, distance)
      }, Infinity)

      const order = Number(feature.properties?.ORDER_ ?? 0)
      const hasNamedRiver = Boolean(feature.properties?.NAME_CH)

      if (nearestDistance > 1.9 || (order < 2 && !hasNamedRiver)) {
        return null
      }

      return {
        distance: nearestDistance,
        order,
        feature: {
          ...feature,
          geometry: simplifyGeometry(feature.geometry),
        },
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance || b.order - a.order)
    .slice(0, 120)
    .map((item) => item.feature)

  const bridgeContextRivers = {
    type: 'FeatureCollection',
    features: selectedRiverFeatures,
  }

  await fs.mkdir(outputDir, { recursive: true })
  await Promise.all([
    fs.writeFile(path.join(outputDir, 'bridge_details_v2.json'), JSON.stringify(bridges, null, 2)),
    fs.writeFile(path.join(outputDir, 'bridge_types_v2.json'), JSON.stringify({ bridge_types: bridgeTypes }, null, 2)),
    fs.writeFile(
      path.join(outputDir, 'bridge_construction_v2.json'),
      JSON.stringify({ bridge_construction_steps: bridgeConstructionSteps }, null, 2),
    ),
    fs.writeFile(path.join(outputDir, 'bridge_points_v2.geojson'), JSON.stringify(bridgePoints, null, 2)),
    fs.writeFile(
      path.join(outputDir, 'bridge_context_rivers_v2.geojson'),
      JSON.stringify(bridgeContextRivers, null, 2),
    ),
  ])

  console.log(`Generated ${bridges.length} bridges, ${bridgeTypes.length} bridge types, ${bridgeConstructionSteps.length} steps.`)
  console.log(`Selected ${bridgePoints.features.length} bridge points and ${bridgeContextRivers.features.length} river features.`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
