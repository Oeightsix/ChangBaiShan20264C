import React, { useEffect, useMemo, useState } from 'react'
import { ChartCard, HeatmapChart, StackedBarChart } from '../components/visualizations/DenseCharts'
import TemporalPanorama from '../components/visualizations/TemporalPanorama'
import type { BuildingPointProperties, GeoJsonFeatureCollection, TimelineData } from '../types/data'
import { loadBuildingsGeoJson, loadTimelineData } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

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

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadTimelineData()])
      .then(([buildingsData, timelineData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setTimeline(timelineData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setTimeline(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!buildings || !timeline) return null

    const total = buildings.features.length
    const dynastyCount = timeline.timeline.length
    const typeTotals = Object.entries(timeline.type_total ?? {})
    const dominantType = [...typeTotals].sort((a, b) => b[1] - a[1])[0]
    const topProvince = Object.entries(timeline.province_top10 ?? {})
      .sort((a, b) => b[1] - a[1])[0]
    const heatmap = buildTimelineHeatmapData(timeline)
    const dynastyGroups = buildTimelineGroups(timeline)

    const stats: ChapterFrameStat[] = [
      {
        label: '样本总量',
        value: formatNumber(total),
        note: '序章只保留一张时空泳道主视觉和两张高密度辅助图，用来建立全站阅读基准。',
      },
      {
        label: '时间层级',
        value: `${dynastyCount} 段`,
        note: '从先秦到清末的长时段被压缩进同一条泳道叙事中。',
      },
      {
        label: '主导类型',
        value: dominantType?.[0] ?? '待补全',
        note: `${dominantType?.[1] ?? 0} 例，作为全站古建样本最稳定的一条类型主线。`,
      },
      {
        label: '样本高地',
        value: topProvince?.[0] ?? '待补全',
        note: '省域高地在后续各章中会继续被展开为地方性结构与制度差异。',
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'scope',
        label: '时空泳道',
        sublabel: 'Temporal Panorama',
        kicker: 'Primary Visual',
        title: '千年木石时空总览：提高点密度后的四类建筑泳道',
        summary: '序章不再叠加重复柱图，而是把视觉重心收拢到一张高密度时空泳道图上，让四类建筑在同一时间轴里建立第一层叙事冲击。',
        content: <TemporalPanorama data={buildings} />,
      },
      {
        id: 'overview',
        label: '结构总览',
        sublabel: 'Dynasty Density',
        kicker: 'Supporting Charts',
        title: '保留两张高信息密度辅助图：朝代热度矩阵 + 结构堆叠',
        summary: '热度矩阵负责回答“在哪些朝代、哪类建筑最集中”，堆叠图负责回答“高峰期内部由哪些类型组成”，避免再用同质化柱状图重复表达。',
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty × Type"
              title="朝代热度矩阵"
              accent="var(--accent-blue)"
            >
              <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={440} />
            </ChartCard>

            <ChartCard
              eyebrow="Dynasty Composition"
              title="高峰朝代的类型构成"
              accent="var(--accent-brown)"
            >
              <StackedBarChart
                groups={dynastyGroups}
                keys={Object.keys(timeline.type_total ?? {})}
                colors={{
                  民居: '#8B7355',
                  官府: '#6B8E6B',
                  皇宫: '#B8472A',
                  桥梁: '#2D5F8A',
                }}
                yLabel="样本数量"
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, timeline])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Prelude</span>
        <strong>正在加载序章的样本总览与时空泳道</strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter1"
      intro="序章保留一张时空泳道主视觉，辅以两张高密度结构图，先把四类古建的时间厚度、集中朝代与类型构成建立起来，再把重复信息留给后续分章展开。"
      stats={content.stats}
      sections={content.sections}
    />
  )
}
