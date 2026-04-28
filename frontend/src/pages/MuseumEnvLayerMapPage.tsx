import React, { useEffect, useMemo, useState } from 'react'
import EnvLayerCompositeMap from '../components/visualizations/EnvLayerCompositeMap'
import type {
  BuildingPointProperties,
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
} from '../types/data'
import { loadBuildingsGeoJson, loadChinaProvinceGeoJson, loadGlobalRivers } from '../utils/dataLoader'

export default function MuseumEnvLayerMapPage() {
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
          background: '#FAF9F6',
          color: '#1a1a1a',
          fontFamily: 'var(--font-serif)',
          fontSize: '1.2rem',
          letterSpacing: '0.1em',
        }}
      >
        <div style={{ display: 'grid', gap: '1rem', textAlign: 'center' }}>
           <div className="museum-spinner" style={{ width: '40px', height: '40px', border: '2px solid rgba(139, 115, 85, 0.15)', borderTopColor: '#8B7355', borderRadius: '50%', margin: '0 auto', animation: 'spin 1s linear infinite' }}></div>
           正在加载环境因子叠加地图...
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: '100svh',
        background: '#FAF9F6',
        padding: '2rem clamp(1rem, 4vw, 3rem)',
        overflow: 'auto',
        color: '#1a1a1a',
      }}
    >
      <div
        style={{
          width: 'min(1400px, 100%)',
          margin: '0 auto',
          display: 'grid',
          gap: '2.4rem',
        }}
      >
        <header className="museum-viz-header">
          <div className="museum-viz-header__left">
            <span className="museum-viz-overline">Installation 08 / Environmental Context</span>
            <h1 className="museum-viz-title">环境因子叠加地图</h1>
            <p className="museum-viz-desc">
              将建筑样本置于宏观地理环境中观察，通过地形、河流、降水量与驿道的叠层分析，揭示古代营造智慧与自然基底的共生逻辑。
            </p>
          </div>
          <div className="museum-viz-header__right">
            <div className="museum-viz-cat">
              <span className="cat-label">Cat.</span>
              <span className="cat-num">08-01</span>
            </div>
          </div>
        </header>

        <EnvLayerCompositeMap
          buildings={buildings}
          provinces={provinces}
          rivers={rivers}
          initialType="民居"
        />
      </div>
    </div>
  )
}

