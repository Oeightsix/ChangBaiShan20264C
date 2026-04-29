import React from 'react'

export default function PlatformDataScreenPage() {
  return (
    <div className="platform-data-screen-page" style={{ width: '100vw', height: '100svh', overflow: 'hidden', background: '#f7f2e7' }}>
      <iframe
        title="Insight Dashboard"
        src={`/insight-dashboard/index.html?v=${Date.now()}`}
        style={{ width: '100%', height: '100%', border: 0 }}
        allow="fullscreen; autoplay"
      />
    </div>
  )
}
