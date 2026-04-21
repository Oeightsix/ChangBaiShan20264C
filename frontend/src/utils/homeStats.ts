import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'

const CHAPTER_COLORS = {
  red: '#C14B3A',
  blue: '#2E5266',
  gold: '#B08D4C',
}

export interface HomeStat {
  id: string
  value: number
  suffix?: string
  decimals?: number
  label: string
  description: string
  accent: string
}

const THEME_CHAPTER_COUNT = 6

export const FALLBACK_HOME_STATS: HomeStat[] = [
  {
    id: 'chapter-count',
    value: THEME_CHAPTER_COUNT,
    label: '章节数',
    description: '六章入口。',
    accent: CHAPTER_COLORS.gold,
  },
  {
    id: 'theme-types',
    value: 4,
    label: '建筑类型',
    description: '民居、官府、皇宫、桥梁。',
    accent: CHAPTER_COLORS.red,
  },
  {
    id: 'sample',
    value: 861,
    label: '样本数',
    description: '古建筑样本。',
    accent: CHAPTER_COLORS.blue,
  },
  {
    id: 'dynasties',
    value: 18,
    label: '年代层次',
    description: '多朝代样本分布。',
    accent: CHAPTER_COLORS.red,
  },
]

export function buildHomeStats(
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>,
  timeline: TimelineData,
): HomeStat[] {
  const total = buildings.features.length
  const dynastyCount = timeline.timeline.length

  return [
    {
      id: 'chapter-count',
      value: THEME_CHAPTER_COUNT,
      label: '章节数',
      description: '六章入口。',
      accent: CHAPTER_COLORS.gold,
    },
    {
      id: 'theme-types',
      value: 4,
      label: '建筑类型',
      description: '民居、官府、皇宫、桥梁。',
      accent: CHAPTER_COLORS.red,
    },
    {
      id: 'sample',
      value: total,
      label: '样本数',
      description: '古建筑样本。',
      accent: CHAPTER_COLORS.blue,
    },
    {
      id: 'dynasties',
      value: dynastyCount,
      label: '年代层次',
      description: '多朝代样本分布。',
      accent: CHAPTER_COLORS.red,
    },
  ]
}

export function formatHomeStatValue(stat: HomeStat, currentValue = stat.value) {
  const digits = stat.decimals ?? 0
  const formatted = digits > 0 ? currentValue.toFixed(digits) : Math.round(currentValue).toString()
  return `${formatted}${stat.suffix ?? ''}`
}
