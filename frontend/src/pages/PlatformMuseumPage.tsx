import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import BigScreenDashboard from '../components/big-screen/BigScreenDashboard'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

export default function PlatformMuseumPage() {
  const [hasEnteredMuseum, setHasEnteredMuseum] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const presentMode = useMemo(() => isPresentPath(location.pathname), [location.pathname])
  const museumSrc = useMemo(() => `/museum/index.html?skipDashboard=1&v=${Date.now()}`, [])

  useEffect(() => {
    const handleMuseumMessage = (event: MessageEvent) => {
      const message = event.data
      if (!message || message.type !== 'NAVIGATE' || typeof message.payload !== 'string') return

      const route = message.payload
      if (!route.startsWith('/platform/') && !route.startsWith('/present/')) return

      navigate(route.startsWith('/platform/') ? toModeRoute(route, presentMode) : route)
    }

    window.addEventListener('message', handleMuseumMessage)
    return () => window.removeEventListener('message', handleMuseumMessage)
  }, [navigate, presentMode])

  return (
    <div
      style={{
        width: '100vw',
        minHeight: '100svh',
        height: '100svh',
        marginLeft: 0,
        overflow: 'hidden',
        position: 'relative',
        background: '#10120f',
      }}
    >
      {hasEnteredMuseum ? (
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
      ) : (
        <BigScreenDashboard
          onEnterMuseum={() => setHasEnteredMuseum(true)}
          mode="museum-entry"
        />
      )}
    </div>
  )
}
