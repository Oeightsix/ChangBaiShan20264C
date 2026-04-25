import React, { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isPresentPath } from '../utils/routeMode'

export default function PlatformMuseumPage() {
  const location = useLocation()
  const presentMode = useMemo(() => isPresentPath(location.pathname), [location.pathname])
  const [isLoading, setIsLoading] = useState(true)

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
      {isLoading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0a0a0d',
            zIndex: 10,
          }}
        >
          {/* A simple golden spinner or pulse */}
          <div className="museum-loader-pulse" />
        </div>
      )}
      <iframe
        title="3D Museum"
        src="/museum/index.html"
        style={{ 
          width: '100%', 
          height: '100%', 
          border: 0,
          opacity: isLoading ? 0 : 1,
          transition: 'opacity 1s ease-in',
        }}
        onLoad={() => setIsLoading(false)}
        allow="fullscreen; autoplay"
      />
    </div>
  )
}
