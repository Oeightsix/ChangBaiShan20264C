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
import TemporalPanorama from '../components/visualizations/TemporalPanorama'

interface SpatialSummaryPayload {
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
        label: '时空长卷',
        sublabel: 'Temporal Panorama',
        kicker: 'Panorama',
        title: '千年木石时空总览',
        summary: '四类建筑全量样本长卷。',
        content: (
          <>
            <div style={{ marginBottom: '2rem' }}>
              <TemporalPanorama data={buildings} />
            </div>
            <div className="viz-grid">
            <ChartCard
              eyebrow="Type Totals"
              title="类型总量"
              description="类型总量"
              accent="var(--accent-gold)"
            >
              <HorizontalBarRankChart items={typeTotals} accent="#B8472A" />
            </ChartCard>
          </div>
          </>
        ),
      },
      {
        id: 'overview',
        label: '时间矩阵',
        sublabel: 'Dynasty Overview',
        kicker: 'Matrix',
        title: '时间矩阵与结构概览',
        summary: '时间矩阵与朝代结构。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty × Type"
              title="朝代矩阵"
              description="朝代矩阵"
              accent="var(--accent-blue)"
            >
              <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Dynasty Layers"
              title="朝代结构"
              description="朝代结构"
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
        label: '省域与环境',
        sublabel: 'Spatial Context',
        kicker: 'Spatial',
        title: '省域与环境',
        summary: '省域分布与环境摘要。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Rank"
              title="省份分布"
              description="省份分布"
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceRank} color="#2D5F8A" height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Spatial Summary"
              title="空间摘要"
              description="空间摘要"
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
      intro="四类建筑全量总览。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
