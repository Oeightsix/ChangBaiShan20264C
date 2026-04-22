import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import ArchitectureGlossaryAtlas from '../components/visualizations/ArchitectureGlossaryAtlas'
import type { ArchitectureTermItem, ScienceKnowledgeData } from '../types/data'
import { loadArchitectureTerms, loadScienceKnowledge } from '../utils/dataLoader'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

export default function PlatformGlossaryPage() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const [terms, setTerms] = useState<ArchitectureTermItem[] | null>(null)
  const [science, setScience] = useState<ScienceKnowledgeData | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadArchitectureTerms(), loadScienceKnowledge()])
      .then(([termData, scienceData]) => {
        if (!isMounted) return
        setTerms(termData)
        setScience(scienceData)
      })
      .catch(() => {
        if (!isMounted) return
        setTerms([])
        setScience({
          generatedAt: '',
          engineering: [],
          techTags: [],
          climateStrategies: [],
          glossary: [],
        })
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (!terms || !science) {
    return (
      <div className="theme-story-loading">
        <span>Loading Glossary</span>
        <strong>正在加载中国古建筑术语词典</strong>
      </div>
    )
  }

  return (
    <div className="platform-glossary-page rx">
      <header className="platform-glossary-page__head">
        <p className="t-over">Independent Tool Route</p>
        <h1 className="t-h1">中国古建筑术语宝典</h1>
        <p className="platform-glossary-page__sub">
          跨章节术语查询工具，可从这里进入，也可在传章内联使用。
        </p>
        <div className="platform-glossary-page__links">
          <a href={toModeRoute('/platform/craft-tradition', presentMode)}>返回传章</a>
          <a href={toModeRoute('/platform', presentMode)}>返回首页</a>
        </div>
      </header>

      <section className="platform-glossary-page__body">
        <ArchitectureGlossaryAtlas terms={terms} scienceGlossary={science.glossary} presentMode={presentMode} />
      </section>
    </div>
  )
}
