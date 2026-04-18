import { CHAPTER_COLORS } from '../config/map'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  RiskSummary,
  TimelineData,
} from '../types/data'

export interface HomeStat {
  id: string
  value: number
  suffix?: string
  decimals?: number
  label: string
  description: string
  accent: string
}

const THEME_CHAPTER_COUNT = 10

export const FALLBACK_HOME_STATS: HomeStat[] = [
  {
    id: 'chapter-count',
    value: THEME_CHAPTER_COUNT,
    label: '细分主题章节',
    description: '从题界到守护，整套叙事被拆成更适合深化展示的 10 章。',
    accent: CHAPTER_COLORS.gold,
  },
  {
    id: 'theme-types',
    value: 4,
    label: '核心建筑类型',
    description: '民居、官府、皇宫、桥梁共同构成比赛主题的主体范围。',
    accent: CHAPTER_COLORS.red,
  },
  {
    id: 'sample',
    value: 861,
    label: '研究样本基座',
    description: '现阶段前端叙事仍以这批古建筑样本作为证据底盘。',
    accent: CHAPTER_COLORS.blue,
  },
  {
    id: 'dynasties',
    value: 18,
    label: '朝代纵深层次',
    description: '从先秦到清末的长时段演化，为章节细分提供时间深度。',
    accent: CHAPTER_COLORS.red,
  },
]

export function buildHomeStats(
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>,
  timeline: TimelineData,
  _riskSummary: RiskSummary,
): HomeStat[] {
  const total = buildings.features.length
  const dynastyCount = timeline.timeline.length

  return [
    {
      id: 'chapter-count',
      value: THEME_CHAPTER_COUNT,
      label: '细分主题章节',
      description: '章节结构已经拆细，后续更适合继续扩写图表、案例和专题页面。',
      accent: CHAPTER_COLORS.gold,
    },
    {
      id: 'theme-types',
      value: 4,
      label: '核心建筑类型',
      description: '作品内容严格限定在民居、官府、皇宫、桥梁四类古代建筑中。',
      accent: CHAPTER_COLORS.red,
    },
    {
      id: 'sample',
      value: total,
      label: '研究样本基座',
      description: '现有样本会继续作为后续专题章节的数据底盘和案例池。',
      accent: CHAPTER_COLORS.blue,
    },
    {
      id: 'dynasties',
      value: dynastyCount,
      label: '朝代纵深层次',
      description: '覆盖多朝代营造演化，为细分章节提供时间上的连续性。',
      accent: CHAPTER_COLORS.red,
    },
  ]
}

export function formatHomeStatValue(stat: HomeStat, currentValue = stat.value) {
  const digits = stat.decimals ?? 0
  const formatted = digits > 0 ? currentValue.toFixed(digits) : Math.round(currentValue).toString()
  return `${formatted}${stat.suffix ?? ''}`
}
