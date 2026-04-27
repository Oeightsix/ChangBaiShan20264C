import React from 'react'
import TemporalPanorama3D from '../components/visualizations/TemporalPanorama3D'

export default function MuseumTemporalPanoramaPage() {
  return (
    <div
      style={{
        minHeight: '100svh',
        background: '#f2ecdc',
        padding: '0.8rem clamp(0.8rem, 1.6vw, 1.4rem)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: 'min(1580px, 100%)',
          margin: '0 auto',
          display: 'grid',
          gap: '0.5rem',
        }}
      >
        <header style={{ display: 'grid', gap: '0.15rem' }}>
        
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(28px, 3.5vw, 52px)',
              lineHeight: 1.02,
              color: '#201711',
              letterSpacing: '-0.02em',
            }}
          >
            时空长卷
          </h1>
        </header>

        <TemporalPanorama3D data={null} />
      </div>
    </div>
  )
}

