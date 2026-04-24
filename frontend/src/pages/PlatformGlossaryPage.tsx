import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import ArchitectureGlossaryAtlas from '../components/visualizations/ArchitectureGlossaryAtlas'
import type { ArchitectureTermItem } from '../types/data'
import { loadArchitectureTerms } from '../utils/dataLoader'
import { isPresentPath } from '../utils/routeMode'

export default function PlatformGlossaryPage() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const [terms, setTerms] = useState<ArchitectureTermItem[] | null>(null)

  useEffect(() => {
    let isMounted = true

    loadArchitectureTerms()
      .then((termData) => {
        if (!isMounted) return
        setTerms(termData)
      })
      .catch(() => {
        if (!isMounted) return
        setTerms([])
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (!terms) {
    return (
      <div className="theme-story-loading">
        <span>Loading Glossary</span>
        <strong>正在加载中国古建筑术语词典</strong>
      </div>
    )
  }

  return (
    <div className="platform-glossary-ide-container" style={{ padding: '24px' }}>
      <ArchitectureGlossaryAtlas terms={terms} presentMode={presentMode} />
    </div>
  )
}
