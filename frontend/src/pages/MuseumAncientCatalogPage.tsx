import React, { useEffect, useState } from 'react'
import AncientCatalogWall from '../components/visualizations/AncientCatalogWall'
import { loadBuildingsGeoJson } from '../utils/dataLoader'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../types/data'

export default function MuseumAncientCatalogPage() {
  const [data, setData] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBuildingsGeoJson()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div style={{ 
        height: '100vh', 
        display: 'grid', 
        placeItems: 'center', 
        background: '#f2ecdc',
        fontFamily: 'var(--font-serif)',
        color: 'var(--ink-500)'
      }}>
        载入博古柜中...
      </div>
    )
  }

  if (!data) return null

  return (
    <div style={{ background: '#f2ecdc', minHeight: '100vh' }}>
      <AncientCatalogWall data={data} />
    </div>
  )
}
