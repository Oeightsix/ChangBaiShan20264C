import React, { useEffect, useMemo, useState } from 'react'
import AncientDensityContourMap from '../components/visualizations/AncientDensityContourMap'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../types/data'
import { loadBuildingsGeoJson, loadChinaProvinceGeoJson, loadGlobalRivers } from '../utils/dataLoader'

export default function MuseumDensityTopographyPage() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [provinces, setProvinces] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)
  const [rivers, setRivers] = useState<GeoJsonFeatureCollection | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadChinaProvinceGeoJson()])
      .then(([buildingsData, provincesData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setProvinces(provincesData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setProvinces(null)
      })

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

  const ready = useMemo(() => Boolean(buildings && provinces), [buildings, provinces])

  if (!ready || !buildings || !provinces) {
    return (
      <div
        style={{
          minHeight: '100svh',
          display: 'grid',
          placeItems: 'center',
          background: '#f2ecdc',
          color: '#3d3329',
          fontFamily: 'var(--font-serif)',
        }}
      >
        正在加载木石陈迹时空地形拓扑...
      </div>
    )
  }

  return (
    <div
      className="theme-story-page--chapter1"
      style={{
        minHeight: '100svh',
        background: '#f2ecdc',
        padding: '0.6rem clamp(0.6rem, 1.2vw, 1rem)',
        overflow: 'auto',
      }}
    >
      <div
        style={{
          width: 'min(1380px, 100%)',
          minHeight: '100%',
          margin: '0 auto',
          display: 'grid',
          gridTemplateRows: 'auto auto',
          gap: '0.4rem',
        }}
      >
        <header style={{ display: 'grid', gap: '0.2rem' }}>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(26px, 3.3vw, 46px)',
              lineHeight: 1.02,
              color: '#201711',
              letterSpacing: '-0.02em',
            }}
          >
            木石陈迹的时空地形拓扑
          </h1>
        </header>

        <div style={{ flex: 1, minHeight: 0 }}>
          <AncientDensityContourMap
            buildings={buildings}
            provinces={provinces}
            rivers={rivers}
            projectionScale={1020}
            projectionTranslateY={38}
            showEnglishFooterLabel={false}
            autoPlayOnceFromStart
            autoPlayIntervalMs={450}
          />
        </div>
      </div>

      <style>{`
        .theme-story-page--chapter1 .density-contour__controls {
          padding: 12px !important;
          grid-template-columns: minmax(0, 1fr) minmax(300px, 420px) !important;
          gap: 12px !important;
        }
        .theme-story-page--chapter1 .density-contour__slider-wrap {
          margin-top: 0 !important;
          padding-top: 8px !important;
        }
        .theme-story-page--chapter1 .density-contour__stage {
          aspect-ratio: 1180 / 840 !important;
        }
      `}</style>
    </div>
  )
}
