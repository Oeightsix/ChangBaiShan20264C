import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..', '..')
const worksheets = path.join(root, 'data', 'ai_workbench', 'worksheets')

function readCsv(name) {
  const raw = fs.readFileSync(path.join(worksheets, name), 'utf8').replace(/^\uFEFF/, '')
  const rows = raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map(parseCsvLine)

  return rows.slice(1)
}

function parseCsvLine(line) {
  const cells = []
  let current = ''
  let quoted = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"' && quoted && next === '"') {
      current += '"'
      i += 1
      continue
    }

    if (char === '"') {
      quoted = !quoted
      continue
    }

    if (char === ',' && !quoted) {
      cells.push(current)
      current = ''
      continue
    }

    current += char
  }

  cells.push(current)
  return cells
}

function numberOrNull(value) {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) return null
  const number = Number(trimmed)
  return Number.isFinite(number) ? number : null
}

function numberOrUndefined(value) {
  const number = numberOrNull(value)
  return number ?? undefined
}

function writeJson(relativePath, data) {
  const target = path.join(root, relativePath)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  console.log(`wrote ${relativePath}`)
}

const palaceAxis = readCsv('05_palaces_basic.csv').map((row) => ({
  id: row[0],
  name_zh: row[1],
  name_en: row[2],
  built_year: numberOrNull(row[3]),
  rebuilt_year: numberOrNull(row[4]),
  roof_form: row[5],
  bay_count: numberOrNull(row[6]) ?? 0,
  terrace_tiers: numberOrNull(row[7]) ?? 0,
  function: row[8],
  ritual_rank: numberOrNull(row[9]),
  note: row[12],
  building_area_sqm: numberOrUndefined(row[13] || row[10]),
  height_m: numberOrUndefined(row[14] || row[11]),
  interior_pillars: numberOrUndefined(row[15]),
  pillar_diameter_m: numberOrUndefined(row[16]),
  platform_height_m: numberOrUndefined(row[17]),
  platform_layers: numberOrUndefined(row[18]),
  ai_confidence: row[19],
  ai_basis: row[20],
  needs_review: row[21],
}))

const taiheAxis = palaceAxis.find((item) => item.id === 'taihedian')
const taiheHall = {
  taihe_hall: {
    name: taiheAxis?.name_zh ?? '太和殿',
    common_name: '金銮殿',
    built_year: taiheAxis?.built_year,
    rebuild_year: taiheAxis?.rebuilt_year,
    bay_count: taiheAxis?.bay_count ?? 11,
    depth_bays: 5,
    building_area_sqm: taiheAxis?.building_area_sqm ?? 2377,
    height_m: 26.92,
    total_height_with_platform_m: taiheAxis?.height_m ?? 35.05,
    roof_type: taiheAxis?.roof_form ?? '重檐庑殿顶',
    platform_height_m: taiheAxis?.platform_height_m ?? 8.13,
    platform_layers: taiheAxis?.platform_layers ?? 3,
    platform_material: '汉白玉',
    interior_pillars: taiheAxis?.interior_pillars ?? 72,
    pillar_diameter_m: taiheAxis?.pillar_diameter_m ?? 1,
    roof_beasts_count: 10,
    ridge_beast_height_m: 3.4,
    ridge_beast_weight_t: 4.3,
    platform_bronze_cauldrons: 18,
    material: '砖木构',
  },
}

const globalPalaces = {
  global_palaces: readCsv('07_global_palaces.csv').map((row) => ({
    id: row[0],
    name: row[1],
    country: row[2],
    area_m2: numberOrNull(row[3]) ?? 0,
    built_year: numberOrUndefined(row[4]),
    completed_year: numberOrUndefined(row[5]),
    style: row[6],
    location_city: row[7],
    footprint_length_m: numberOrUndefined(row[8]),
    footprint_width_m: numberOrUndefined(row[9]),
    area_scope_note: row[10],
    description: row[11],
    current_status: row[12],
    ai_confidence: row[13],
    ai_basis: row[14],
    needs_review: row[15],
  })),
}

const forbiddenCityEvents = {
  forbidden_city_events: readCsv('11_bridge_construction_steps.csv').map((row) => ({
    id: row[0],
    year: numberOrNull(row[1]),
    event: row[2],
    type: row[3],
    entity_id: row[4] || undefined,
    zone_id: row[5] || undefined,
    description: row[6],
    source: row[7],
    ai_confidence: row[8],
    ai_basis: row[9],
    needs_review: row[10],
  })),
}

writeJson('frontend/public/data/chapter3/chapter3_palace_axis.json', palaceAxis)
writeJson('data/source_assets/10_皇宫/chapter3_palace_axis.json', palaceAxis)
writeJson('frontend/public/data/add/global_palaces.json', globalPalaces)
writeJson('data/layer1_entity/global_palaces.json', globalPalaces.global_palaces)
writeJson('frontend/public/data/add/forbidden_city_events.json', forbiddenCityEvents)
writeJson('frontend/public/data/add/taihe_hall.json', taiheHall)
writeJson('data/layer1_entity/palaces.json', palaceAxis.map((item) => ({
  id: item.id,
  name: item.name_zh,
  name_en: item.name_en,
  type: '皇宫',
  complex: '紫禁城',
  dynasty: '明清',
  ...item,
})))
