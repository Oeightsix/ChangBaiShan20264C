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

export const FALLBACK_HOME_STATS: HomeStat[] = [
  {
    id: 'sample',
    value: 861,
    label: '国家重点古建筑样本',
    description: '现阶段前端叙事围绕这 861 座遗存展开。',
    accent: CHAPTER_COLORS.gold,
  },
  {
    id: 'timespan',
    value: 2796,
    suffix: ' 年',
    label: '可追溯的时间跨度',
    description: '从春秋样本起算，横跨近三千年营造史。',
    accent: CHAPTER_COLORS.red,
  },
  {
    id: 'ming-qing',
    value: 82.5,
    suffix: '%',
    decimals: 1,
    label: '现存遗存来自明清',
    description: '时间筛选把大多数样本压缩到晚期王朝。',
    accent: CHAPTER_COLORS.blue,
  },
  {
    id: 'risk',
    value: 166,
    label: '高 / 极高风险点位',
    description: '风险地图阶段需要优先凸显的保护对象。',
    accent: CHAPTER_COLORS.red,
  },
]

function sumLevelCounts(summary: RiskSummary, targets: string[]) {
  return targets.reduce((total, level) => total + (summary.level_counts?.[level] ?? 0), 0)
}

export function buildHomeStats(
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>,
  timeline: TimelineData,
  riskSummary: RiskSummary,
): HomeStat[] {
  const total = buildings.features.length
  const minYear = buildings.features.reduce((earliest, feature) => {
    const current = feature.properties.year_start
    if (typeof current !== 'number') return earliest
    return Math.min(earliest, current)
  }, Number.POSITIVE_INFINITY)

  const timespan = Number.isFinite(minYear) ? new Date().getFullYear() - minYear : FALLBACK_HOME_STATS[1].value
  const mingQingCount = timeline.timeline.reduce((count, item) => {
    return item.dynasty === '明' || item.dynasty === '清' ? count + item.count : count
  }, 0)
  const highRiskCount = sumLevelCounts(riskSummary, ['高风险', '极高风险'])

  return [
    {
      id: 'sample',
      value: total,
      label: '国家重点古建筑样本',
      description: '全国尺度下可直接进入叙事主线的核心样本库。',
      accent: CHAPTER_COLORS.gold,
    },
    {
      id: 'timespan',
      value: timespan,
      suffix: ' 年',
      label: '可追溯的时间跨度',
      description: '最早样本始于春秋，今天仍与明清遗存同场出现。',
      accent: CHAPTER_COLORS.red,
    },
    {
      id: 'ming-qing',
      value: total === 0 ? 0 : (mingQingCount / total) * 100,
      suffix: '%',
      decimals: 1,
      label: '现存遗存来自明清',
      description: '留存结构高度偏向晚期王朝，这会在第一章直接被点亮。',
      accent: CHAPTER_COLORS.blue,
    },
    {
      id: 'risk',
      value: highRiskCount,
      label: '高 / 极高风险点位',
      description: '第五章优先展示这批必须被先看见的濒危样本。',
      accent: CHAPTER_COLORS.red,
    },
  ]
}

export function formatHomeStatValue(stat: HomeStat, currentValue = stat.value) {
  const digits = stat.decimals ?? 0
  const formatted = digits > 0 ? currentValue.toFixed(digits) : Math.round(currentValue).toString()
  return `${formatted}${stat.suffix ?? ''}`
}
