import React, { useEffect, useState } from 'react'
import ResidenceHabitatFlow from '../components/visualizations/ResidenceHabitatFlow'
import type { BuildingPointProperties } from '../types/data'
import { loadBuildingsGeoJson } from '../utils/dataLoader'

export default function MuseumHabitatParallelEvolutionPage() {
  const [buildings, setBuildings] = useState<BuildingPointProperties[] | null>(null)
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBuildingsGeoJson()
      .then((data) => {
        if (!isMounted) return
        const residenceItems = data.features
          .map((f) => f.properties)
          .filter((p) => p.bld_type === '民居')
        setBuildings(residenceItems)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (!buildings) {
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
        正在加载栖居多维平行演变谱...
      </div>
    )
  }

  return (
    <div
      className="theme-story-page--chapter2"
      style={{
        minHeight: '100svh',
        background: '#f2ecdc',
        padding: '2rem clamp(1.2rem, 3.2vw, 3rem)',
        overflow: 'auto',
      }}
    >
      <div
        style={{
          width: 'min(1520px, 100%)',
          margin: '0 auto',
          display: 'grid',
          gap: '2rem',
        }}
      >
        <header style={{ display: 'grid', gap: '0.6rem' }}>
          <p style={{ margin: 0, fontSize: '13px', letterSpacing: '0.12em', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase', fontWeight: 900 }}>Habitat Parallel Evolution</p>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(36px, 4.5vw, 64px)',
              lineHeight: 1.05,
              color: '#1a1a1a',
              letterSpacing: '-0.02em',
              fontWeight: 900
            }}
          >
            栖居多维平行演变谱
          </h1>
        </header>

        <div style={{ flex: 1 }}>
          <ResidenceHabitatFlow 
            items={buildings} 
            selectedProvince={selectedProvince}
            onSelectProvince={setSelectedProvince}
          />
        </div>
      </div>
      
      <style>{`
        .theme-story-page--chapter2 .residence-habitat-flow {
          background: rgba(255, 255, 255, 0.3) !important;
          border: 1px solid rgba(0,0,0,0.1) !important;
          padding: 24px !important;
        }
        .theme-story-page--chapter2 .residence-habitat-flow__stage {
          background: #fff !important;
          border-color: rgba(0,0,0,0.1) !important;
        }
      `}</style>
    </div>
  )
}
