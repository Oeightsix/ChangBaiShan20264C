import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HeatmapChart,
  HorizontalBarRankChart,
  LollipopChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'
import { loadBuildingsGeoJson, loadSpatialSummary, loadTimelineData } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

interface SpatialSummaryPayload {
  active_hubs_count?: number
  spatial_autocorrelation?: {
    morans_i?: number
    p_value?: number
    conclusion?: string
  }
  gwr_model?: {
    global_r2?: number
    feature_importances?: string[]
  }
  elevation_stats?: {
    mean?: number
    median?: number
  }
  precip_stats?: {
    mean?: number
    median?: number
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function buildTimelineHeatmapData(timeline: TimelineData) {
  const cols = Object.keys(timeline.type_total ?? {})
  const rows = timeline.timeline.map((item) => item.dynasty)
  const values = timeline.timeline.flatMap((item) =>
    cols.map((col) => ({
      row: item.dynasty,
      col,
      value: item.type_breakdown?.[col] ?? 0,
    })),
  )

  return { rows, cols, values }
}

function buildTimelineGroups(timeline: TimelineData, limit = 8) {
  return [...timeline.timeline]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .slice(0, limit)
    .map((item) => ({
      label: item.dynasty,
      values: item.type_breakdown ?? {},
    }))
}

function buildPreludeRows() {
  return [
    {
      scope: <strong>切入主线叙事</strong>,
      content: '民居、官府、皇宫、桥梁',
      note: '各章结构围绕这四类古代建筑展开，不再向其他建筑门类发散。',
    },
    {
      scope: <strong>时间边界</strong>,
      content: '1911 年以前',
      note: '把研究锁定在古代建筑成就的历史范围内，避免现代建筑混入。',
    },
    {
      scope: <strong>序章职责</strong>,
      content: '题界 + 样本 + 总览',
      note: '用一章先建立完整的观察坐标。',
    },
  ]
}

export default function ThemeChapterPrelude() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [spatial, setSpatial] = useState<SpatialSummaryPayload | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadBuildingsGeoJson(),
      loadTimelineData(),
      loadSpatialSummary<SpatialSummaryPayload>(),
    ])
      .then(([buildingsData, timelineData, spatialData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setTimeline(timelineData)
        setSpatial(spatialData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setTimeline(null)
        setSpatial(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!buildings || !timeline || !spatial) return null

    const total = buildings.features.length
    const dynastyCount = timeline.timeline.length
    const topProvince = Object.entries(timeline.province_top10 ?? {})
      .sort((a, b) => b[1] - a[1])[0]
    const typeTotals = Object.entries(timeline.type_total ?? {}).map(([label, value]) => ({ label, value }))
    const provinceRank = Object.entries(timeline.province_top10 ?? {})
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
    const heatmap = buildTimelineHeatmapData(timeline)
    const dynastyGroups = buildTimelineGroups(timeline)
    const stats: ChapterFrameStat[] = [
      {
        label: '样本总量',
        value: formatNumber(total),
        note: '平台当前用于叙事的古建筑样本总数。',
      },
      {
        label: '核心类型',
        value: '4 类',
        note: '民居、官府、皇宫、桥梁构成六章结构的四条建筑主线。',
      },
      {
        label: '时间层次',
        value: `${dynastyCount} 段`,
        note: '从先秦到清末的长时段被压缩进序章总览。',
      },
      {
        label: '样本高地',
        value: topProvince?.[0] ?? '待补充',
        note: `现有统计中样本最密集的省份为 ${topProvince?.[0] ?? '待补充'}。`,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'scope',
        label: '题界与样本',
        sublabel: '先把研究边界钉稳',
        kicker: 'Scope',
        title: '序章回答：我们究竟在看哪一批古代建筑',
        summary:
          '序章首先交代样本边界，再进入图谱，先回答我们的研究问题。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Theme Boundary"
              title="各章结构的边界说明"
              description="先把纳入范围、时间边界和序章职责讲清楚，后续五章才有稳定的比较坐标。"
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'scope', label: '范围' },
                  { key: 'content', label: '内容' },
                  { key: 'note', label: '说明' },
                ]}
                rows={buildPreludeRows()}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Type Totals"
              title="四种建筑的样本体量"
              description="序章在开头直接展示四类建筑的基本体量差异，帮助读者理解后续章节为什么采用不同的叙事密度。"
              accent="var(--accent-gold)"
            >
              <HorizontalBarRankChart items={typeTotals} accent="#B8472A" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'overview',
        label: '四类总览',
        sublabel: '把时间与类型放进同一张图',
        kicker: 'Overview',
        title: '总览能力被折叠进序章中央',
        summary:
          '不再把总览单独拆出去，而是直接用时间矩阵和分层堆叠图，把四类建筑的整体分布作为序章的第二幕，建立全局印象。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty × Type"
              title="时间矩阵里的四类建筑"
              description="同一张热力矩阵同时展示时间结构与类型结构，帮助读者快速进入整体叙事。"
              accent="var(--accent-blue)"
            >
              <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Dynasty Layers"
              title="高密度朝代的类型构成"
              description="选出样本最密集的朝代，观察不同历史阶段中四类建筑的相对占比差异。"
              accent="var(--accent-brown)"
            >
              <StackedBarChart
                groups={dynastyGroups}
                keys={Object.keys(timeline.type_total ?? {})}
                colors={{
                  民居: '#6B8E6B',
                  官府: '#2D5F8A',
                  皇宫: '#B8472A',
                  桥梁: '#9C7A4F',
                }}
                yLabel="样本数量"
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'spatial',
        label: '空间线索',
        sublabel: '把总览落到地理尺度',
        kicker: 'Spatial',
        title: '序章的第三幕是把全局印象落到省域与空间统计上',
        summary:
          '总览不是纯粹的时间叙事。省域密度、聚集特征和环境统计一起决定了后面哪些地区、哪些类型最值得继续深化。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Rank"
              title="样本最密集的省份"
              description="省域高地决定了地图页与类型页最值得优先打开的地区。"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceRank} color="#2D5F8A" height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Spatial Summary"
              title="空间统计摘要"
              description="把 Moran's I、GWR 与地形气候摘要压缩成一张表，为序章提供可引用的空间证据。"
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'metric', label: '指标' },
                  { key: 'value', label: '数值', align: 'right' },
                  { key: 'note', label: '解释' },
                ]}
                rows={[
                  {
                    metric: <strong>活动聚集核心</strong>,
                    value: spatial.active_hubs_count ?? '—',
                    note: '空间分析识别出的主要聚集单元数量。',
                  },
                  {
                    metric: <strong>Moran&apos;s I</strong>,
                    value: spatial.spatial_autocorrelation?.morans_i?.toFixed(3) ?? '—',
                    note: spatial.spatial_autocorrelation?.conclusion ?? '空间自相关结论待补充。',
                  },
                  {
                    metric: <strong>GWR 全局 R²</strong>,
                    value: spatial.gwr_model?.global_r2?.toFixed(3) ?? '—',
                    note: (spatial.gwr_model?.feature_importances ?? []).join(' / ') || '主要影响因子待补充。',
                  },
                  {
                    metric: <strong>平均海拔</strong>,
                    value: spatial.elevation_stats?.mean?.toFixed(1) ?? '—',
                    note: `中位数 ${spatial.elevation_stats?.median?.toFixed(1) ?? '—'}`,
                  },
                  {
                    metric: <strong>平均降水</strong>,
                    value: spatial.precip_stats?.mean?.toFixed(1) ?? '—',
                    note: `中位数 ${spatial.precip_stats?.median?.toFixed(1) ?? '—'}`,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },

    ]

    return { stats, sections }
  }, [buildings, spatial, timeline])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Prelude</span>
        <strong>正在加载序章的题界、样本与总览数据</strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter1"
      intro="「千年木石」以民居、官府、皇宫、桥梁四类古建筑为研究对象，先确立题界与样本范围，再用时间与空间的总览图谱把整部作品的坐标一次性建立起来。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
