import { readFile } from 'node:fs/promises'
import path from 'node:path'

interface VercelLikeRequest {
  method?: string
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse
  setHeader: (name: string, value: string) => void
  json: (body: unknown) => void
}

interface YamenTimePointFeature {
  properties?: {
    entity_id?: string
    site_id?: string
    name?: string
    level?: string
    dynasty?: string
    start_year?: number | null
    end_year?: number | null
    status?: string
    coord_type?: string
    source_ref?: string
    confidence?: string
    note?: string
  }
  geometry?: {
    coordinates?: [number | null, number | null]
  }
}

interface YamenTimePointCollection {
  features?: YamenTimePointFeature[]
}

interface YamenEvent {
  entity_id?: string
  site_id?: string
  entity_type?: string
  year?: number
  year_end?: number | null
  event_type?: string
  title?: string
  source?: string
  confidence?: string
  description?: string
}

function json(res: VercelLikeResponse, statusCode: number, body: unknown) {
  res.status(statusCode)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.json(body)
}

async function readJson<T>(filePath: string): Promise<T> {
  const content = await readFile(filePath, 'utf8')
  return JSON.parse(content) as T
}

function numberOrNull(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return null
}

function stringOrEmpty(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function buildPayloadFromLayers(points: YamenTimePointCollection, events: YamenEvent[]) {
  const records = (points.features ?? []).map((feature) => {
    const coordinates = feature.geometry?.coordinates ?? [null, null]
    return {
      entity_id: stringOrEmpty(feature.properties?.entity_id),
      site_id: stringOrEmpty(feature.properties?.site_id),
      name: stringOrEmpty(feature.properties?.name),
      level: stringOrEmpty(feature.properties?.level),
      dynasty: stringOrEmpty(feature.properties?.dynasty),
      start_year: numberOrNull(feature.properties?.start_year),
      end_year: numberOrNull(feature.properties?.end_year),
      status: stringOrEmpty(feature.properties?.status),
      coord_type: stringOrEmpty(feature.properties?.coord_type),
      source_ref: stringOrEmpty(feature.properties?.source_ref),
      confidence: stringOrEmpty(feature.properties?.confidence),
      note: stringOrEmpty(feature.properties?.note),
      lon: numberOrNull(coordinates[0]),
      lat: numberOrNull(coordinates[1]),
    }
  })

  const normalizedEvents = (events ?? []).map((event) => ({
    entity_id: stringOrEmpty(event.entity_id),
    site_id: stringOrEmpty(event.site_id),
    entity_type: stringOrEmpty(event.entity_type) || 'yamen',
    year: typeof event.year === 'number' ? event.year : 0,
    year_end: numberOrNull(event.year_end),
    event_type: stringOrEmpty(event.event_type),
    title: stringOrEmpty(event.title),
    source: stringOrEmpty(event.source),
    confidence: stringOrEmpty(event.confidence),
    description: stringOrEmpty(event.description),
  }))

  const years = records
    .flatMap((record) => [record.start_year, record.end_year])
    .filter((value): value is number => typeof value === 'number')

  const yearRange =
    years.length > 0
      ? { min: Math.min(...years), max: Math.max(...years) }
      : { min: null, max: null }

  return {
    generated_at: new Date().toISOString(),
    total_records: records.length,
    total_events: normalizedEvents.length,
    year_range: yearRange,
    records,
    events: normalizedEvents,
  }
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return json(res, 405, { error: 'Method not allowed.' })
  }

  const cwd = process.cwd()
  const countyNetworkPath = path.join(
    cwd,
    'frontend',
    'public',
    'data',
    'chapter3',
    'county_network_time_machine.json',
  )
  const pointsPath = path.join(cwd, 'data', 'layer2_spatial', 'yamen_time_points.geojson')
  const eventsPath = path.join(cwd, 'data', 'layer4_timeline', 'yamen_events.json')
  const staticPath = path.join(cwd, 'frontend', 'public', 'data', 'chapter3', 'yamen_time_machine.json')

  try {
    const countyNetwork = await readJson<unknown>(countyNetworkPath)
    return json(res, 200, countyNetwork)
  } catch {
    // Fall through to legacy generated layers.
  }

  try {
    const [points, events] = await Promise.all([
      readJson<YamenTimePointCollection>(pointsPath),
      readJson<YamenEvent[]>(eventsPath),
    ])
    return json(res, 200, buildPayloadFromLayers(points, events))
  } catch {
    try {
      const fallback = await readJson<unknown>(staticPath)
      return json(res, 200, fallback)
    } catch (error) {
      return json(res, 500, {
        error: 'Failed to load yamen time machine data.',
        detail: error instanceof Error ? error.message : 'Unknown error.',
      })
    }
  }
}
