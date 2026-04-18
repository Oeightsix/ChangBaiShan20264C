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
    label: '现存国家重点样本',
    description: '今天被看见的遗存，来自这 861 座样本。',
    accent: CHAPTER_COLORS.gold,
  },
  {
    id: 'timespan',
    value: 2796,
    suffix: ' 年',
    label: '可追溯时间跨度',
    description: '从春秋至今，跨越近三千年营造史。',
    accent: CHAPTER_COLORS.red,
  },
  {
    id: 'ming-qing',
    value: 82.5,
    suffix: '%',
    decimals: 1,
    label: '明清留存占比',
    description: '时间筛选使样本高度集中在晚期王朝。',
    accent: CHAPTER_COLORS.blue,
  },
  {
    id: 'risk',
    value: 166,
    label: '高 / 极高风险样本',
    description: '这批样本最可能在下一轮流失中消失。',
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
      label: '现存国家重点样本',
      description: '当前可被直接观测与决策的样本总量。',
      accent: CHAPTER_COLORS.gold,
    },
    {
      id: 'timespan',
      value: timespan,
      suffix: ' 年',
      label: '可追溯时间跨度',
      description: '最早样本始于春秋，时间断面被压缩在同一视野。',
      accent: CHAPTER_COLORS.red,
    },
    {
      id: 'ming-qing',
      value: total === 0 ? 0 : (mingQingCount / total) * 100,
      suffix: '%',
      decimals: 1,
      label: '明清留存占比',
      description: '晚期王朝样本占优，提示历史记忆存在缺席层。',
      accent: CHAPTER_COLORS.blue,
    },
    {
      id: 'risk',
      value: highRiskCount,
      label: '高 / 极高风险样本',
      description: '第五章将对这批样本建立优先保护次序。',
      accent: CHAPTER_COLORS.red,
    },
  ]
}

export function formatHomeStatValue(stat: HomeStat, currentValue = stat.value) {
  const digits = stat.decimals ?? 0
  const formatted = digits > 0 ? currentValue.toFixed(digits) : Math.round(currentValue).toString()
  return `${formatted}${stat.suffix ?? ''}`
}
