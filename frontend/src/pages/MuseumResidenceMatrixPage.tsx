import React, { useEffect, useMemo, useState } from 'react'
import ResidenceClimateMatrix from '../components/visualizations/ResidenceClimateMatrix'
import type { BuildingPointProperties } from '../types/data'
import { loadBuildingsGeoJson } from '../utils/dataLoader'

export default function MuseumResidenceMatrixPage() {
  const [buildings, setBuildings] = useState<BuildingPointProperties[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBuildingsGeoJson()
      .then((data) => {
        if (!isMounted) return
        // Only pass '民居' (Residence) items to the matrix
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
        正在加载民居气候形制矩阵...
      </div>
    )
  }

  return (
    <div
      className="theme-story-page--chapter2"
      style={{
        minHeight: '100svh',
        background: '#f2ecdc',
        padding: '1.2rem clamp(1.2rem, 2.4vw, 2rem)',
        overflow: 'auto',
      }}
    >
      <div
        style={{
          width: 'min(1440px, 100%)',
          margin: '0 auto',
          display: 'grid',
          gap: '1.2rem',
        }}
      >
        <header style={{ display: 'grid', gap: '0.4rem' }}>
          <p style={{ margin: 0, fontSize: '12px', letterSpacing: '0.1em', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase' }}>Climate × Form Matrix</p>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(32px, 4vw, 56px)',
              lineHeight: 1.1,
              color: '#1a1a1a',
              letterSpacing: '-0.02em',
            }}
          >
            5×5 气候形制矩阵
          </h1>
        </header>

        <div style={{ flex: 1 }}>
          <ResidenceClimateMatrix items={buildings} />
        </div>
      </div>

      <style>{`
        .theme-story-page--chapter2 .res-matrix-grid {
          background: rgba(255, 255, 255, 0.4) !important;
          border-color: rgba(0, 0, 0, 0.15) !important;
        }
        .theme-story-page--chapter2 .res-matrix-detail {
          background: rgba(255, 255, 255, 0.6) !important;
          border-color: rgba(0, 0, 0, 0.15) !important;
          box-shadow: 12px 12px 0 rgba(0,0,0,0.03) !important;
        }
      `}</style>
    </div>
  )
}
