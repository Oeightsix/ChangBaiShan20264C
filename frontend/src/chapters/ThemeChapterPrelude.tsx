import React, { useEffect, useMemo, useState } from 'react'
import AncientDensityContourMap from '../components/visualizations/AncientDensityContourMap'
import AncientCatalogWall from '../components/visualizations/AncientCatalogWall'
import TemporalPanorama3D from '../components/visualizations/TemporalPanorama3D'
import HeroEaves3D from '../components/visualizations/prelude/HeroEaves3D'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'
import { loadBuildingsGeoJson, loadChinaProvinceGeoJson, loadTimelineData, loadGlobalRivers } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

export default function ThemeChapterPrelude() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [provinces, setProvinces] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [rivers, setRivers] = useState<GeoJsonFeatureCollection | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadBuildingsGeoJson(),
      loadTimelineData(),
      loadChinaProvinceGeoJson(),
    ])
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

    // Rivers are optional and should never block the Prelude.
    loadGlobalRivers()
      .then((riversData) => {
        if (!isMounted) return
        setRivers(riversData)
      })
      .catch(() => {
        if (!isMounted) return
        setRivers(null)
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
        content: <TemporalPanorama3D data={buildings} />,
      },
      {
        id: 'density-contour',
        label: '密度等高线地图',
        sublabel: 'Installation 07 · Density Topography',
        kicker: 'Spatial Installation',
        title: '木石陈迹的时空地形拓扑',
        summary: '装置 07',
        content: (
          <AncientDensityContourMap
            buildings={buildings}
            provinces={provinces}
            rivers={rivers}
          />
        ),
      },
      {
        id: 'catalog-wall',
        label: '建筑样本编目墙',
        sublabel: 'Installation 03 · Cataloging the Ancient',
        kicker: 'Visual Archive',
        title: '千年遗珍的全样本数字化编目',
        summary: '装置 03',
        content: <AncientCatalogWall data={buildings} />,
      },
    ]

    return { stats, sections }
  }, [buildings, provinces, timeline, rivers])

  if (!content) {
    return (
      <div className="prelude-loading">
        <div className="prelude-loading__spinner" />
        <p>正在读取时空样本数据...</p>
      </div>
    )
  }

  return (
    <div className="theme-prelude">
      <HeroEaves3D />
      <ThemeChapterFrame
        chapterId="chapter1"
        intro="千年木石"
        stats={content.stats}
        sections={content.sections}
      />
    </div>
  )
}
