import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../../types/data'
import {
  DYNASTIES,
  DYNASTY_YEAR_HINTS,
  HEIGHT_RANGE,
  LANE_COLORS,
  LANES,
  SECTION_DEPTH,
  SECTION_GAP,
} from './constants'

export interface DynastySlab {
  dynastyIdx: number
  label: string
  pin: string
  start: number
  end: number
  x: number
  width: number
  count: number
}

export interface BuildingDef {
  dynastyIdx: number
  lane: string
  localX: number
  localZ: number
  width: number
  depth: number
  height: number
  color: number
  isImperial: boolean
  delay: number
}

export interface CityLayout {
  slabs: DynastySlab[]
  buildings: BuildingDef[]
  laneCounts: Record<string, number>
  totalWidth: number
}

function normalizeYear(item: BuildingPointProperties): number {
  if (typeof item.year_start === 'number' && Number.isFinite(item.year_start)) return item.year_start
  if (typeof item.year_end === 'number' && Number.isFinite(item.year_end)) return item.year_end
  for (const [dynasty, year] of Object.entries(DYNASTY_YEAR_HINTS)) {
    if ((item.dynasty ?? '').includes(dynasty)) return year
  }
  return 1500
}

function prng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 10000) / 10000
  }
}

function assignDynasty(year: number): number {
  // Find best matching dynasty by year range
  let best = 0
  let bestOverlap = -Infinity
  DYNASTIES.forEach((d, i) => {
    const overlap = Math.min(year, d.end) - Math.max(year, d.start)
    if (overlap > bestOverlap) { bestOverlap = overlap; best = i }
  })
  return best
}

export function buildCityLayout(
  data: GeoJsonFeatureCollection<BuildingPointProperties>,
): CityLayout {
  // Count buildings per dynasty per lane
  const counts: number[][] = DYNASTIES.map(() => LANES.map(() => 0))
  const laneCounts: Record<string, number> = { 民居: 0, 官府: 0, 皇宫: 0, 桥梁: 0 }

  data.features.forEach((feat) => {
    const p = feat.properties
    const laneIdx = LANES.indexOf(p.bld_type as typeof LANES[number])
    if (laneIdx < 0) return
    const year = normalizeYear(p)
    const dynIdx = assignDynasty(year)
    counts[dynIdx][laneIdx] += 1
    laneCounts[p.bld_type] = (laneCounts[p.bld_type] ?? 0) + 1
  })

  // Compute slab widths proportional to sqrt(total)
  const rawWidths = DYNASTIES.map((_, i) => {
    const total = counts[i].reduce((a, b) => a + b, 0)
    return 30 + Math.sqrt(Math.max(total, 1)) * 14
  })

  const slabs: DynastySlab[] = []
  let cursor = 0
  DYNASTIES.forEach((dyn, i) => {
    const w = rawWidths[i]
    const total = counts[i].reduce((a, b) => a + b, 0)
    slabs.push({
      dynastyIdx: i,
      label: dyn.label,
      pin: dyn.pin,
      start: dyn.start,
      end: dyn.end,
      x: cursor + w / 2,
      width: w,
      count: total,
    })
    cursor += w + SECTION_GAP
  })

  const totalWidth = cursor - SECTION_GAP

  // Build building definitions
  const buildings: BuildingDef[] = []

  DYNASTIES.forEach((_, di) => {
    const slab = slabs[di]
    const eraScale = 0.6 + (di / (DYNASTIES.length - 1)) * 0.8

    LANES.forEach((lane, li) => {
      const count = counts[di][li]
      const rand = prng(`${lane}-${di}`)
      const halfW = slab.width / 2 - 3
      const [hMin, hMax] = HEIGHT_RANGE[lane]

      for (let bi = 0; bi < count; bi++) {
        const localX = (rand() - 0.5) * halfW * 2
        const laneZ = [-32, -11, 11, 32][li]
        const localZ = laneZ + (rand() - 0.5) * 16

        let bw: number, bd: number
        if (lane === '皇宫') { bw = 3 + rand() * 3; bd = 3 + rand() * 3 }
        else if (lane === '桥梁') { bw = 1.5 + rand() * 2; bd = 5 + rand() * 7 }
        else { bw = 1.8 + rand() * 2.2; bd = 1.8 + rand() * 2.2 }

        const h = (hMin + rand() * (hMax - hMin)) * eraScale

        buildings.push({
          dynastyIdx: di,
          lane,
          localX,
          localZ,
          width: bw,
          depth: bd,
          height: h,
          color: LANE_COLORS[lane],
          isImperial: lane === '皇宫' && h > 10,
          delay: rand() * 0.5,
        })
      }
    })
  })

  return { slabs, buildings, laneCounts, totalWidth }
}
