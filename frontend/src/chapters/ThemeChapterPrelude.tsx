import React, { useEffect, useMemo, useState } from 'react'
import AncientDensityContourMap from '../components/visualizations/AncientDensityContourMap'
import AncientCatalogWall from '../components/visualizations/AncientCatalogWall'
import { ChartCard } from '../components/visualizations/DenseCharts'
import TemporalPanorama from '../components/visualizations/TemporalPanorama'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'
import { loadBuildingsGeoJson, loadChinaProvinceGeoJson, loadTimelineData } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

export default function ThemeChapterPrelude() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [provinces, setProvinces] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadTimelineData(), loadChinaProvinceGeoJson()])
      .then(([buildingsData, timelineData, provinceData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setTimeline(timelineData)
        setProvinces(provinceData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setProvinces(null)
        setTimeline(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!buildings || !timeline || !provinces) return null

    const total = buildings.features.length
    const dynastyCount = timeline.timeline.length
    const typeTotals = Object.entries(timeline.type_total ?? {})
    const dominantType = [...typeTotals].sort((a, b) => b[1] - a[1])[0]
    const topProvince = Object.entries(timeline.province_top10 ?? {})
      .sort((a, b) => b[1] - a[1])[0]
    const stats: ChapterFrameStat[] = [
      {
        label: '样本总量',
        value: formatNumber(total),
        note: '新增装置 07：以等高线密度图替代传统散点总览，强化“空间地形感”。',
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
        id: 'temporal-lanes',
        label: '千年木石时空总览泳道图',
        sublabel: 'Installation 01 · Temporal Lanes Panorama',
        kicker: 'Spatial Panorama',
        title: '四类建筑全样本时空平移长卷',
        summary: '装置 01',
        content: <TemporalPanorama data={buildings} />,
      },
      {
        id: 'density-contour',
        label: '密度等高线地图',
        sublabel: 'Installation 07 · Density Topography',
        kicker: 'Spatial Installation',
        title: '古建筑分布密度等高线',
        summary: '装置 07',
        content: <AncientDensityContourMap buildings={buildings} provinces={provinces} />,
      },
      {
        id: 'atlas-wall',
        label: '古建筑图鉴墙',
        sublabel: 'Installation 09 · Atlas Wall',
        kicker: 'Atlas Installation',
        title: '古建筑图鉴重组墙',
        summary: '装置 09',
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard eyebrow="Installation 09" title="古建筑图鉴墙" accent="var(--accent-red)">
              <AncientCatalogWall data={buildings} />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, provinces, timeline])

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
      intro="千年木石"
      stats={content.stats}
      sections={content.sections}
      showSignatureVisual={false}
    />
  )
}
