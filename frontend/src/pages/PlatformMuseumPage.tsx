import React, { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { isPresentPath } from '../utils/routeMode'

export default function PlatformMuseumPage() {
  const location = useLocation()
  const presentMode = useMemo(() => isPresentPath(location.pathname), [location.pathname])
  const museumSrc = useMemo(() => `/museum/index.html?v=${Date.now()}`, [])

  return (
    <div
      style={{
        width: '100vw',
        height: presentMode ? '100svh' : 'calc(100svh - var(--nav-height))',
        marginLeft: 'calc(-50vw + 50%)',
        overflow: 'hidden',
        position: 'relative',
        background: '#0a0a0d', // Prevent white flash
      }}
    >
      <iframe
        title="3D Museum"
        src={museumSrc}
        style={{ 
          width: '100%', 
          height: '100%', 
          border: 0,
          opacity: 1,
        }}
        allow="fullscreen; autoplay"
      />
    </div>
  )
}
