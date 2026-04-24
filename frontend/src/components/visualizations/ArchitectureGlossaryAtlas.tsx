import React, { useMemo, useState, useRef, useEffect } from 'react'
import type { ArchitectureTermItem } from '../../types/data'
import { toModeRoute } from '../../utils/routeMode'

interface Props {
  terms: ArchitectureTermItem[]
  presentMode?: boolean
}

const CHAPTER_ROUTE_MAP: Record<string, string> = {
  民居: '/platform/dwelling-wisdom',
  官府: '/platform/governance-order',
  皇宫: '/platform/ritual-apex',
  桥梁: '/platform/engineering-ingenuity',
  营造: '/platform/craft-tradition',
}

function TreeFolderIcon({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {open ? (
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      ) : (
        <path d="M2 5v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-9l-2-3H4a2 2 0 0 0-2 2z" />
      )}
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}

function normalizeString(s?: string) {
  if (!s) return ''
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function resolveChapterRoute(chapter: string, presentMode: boolean) {
  const route = CHAPTER_ROUTE_MAP[chapter]
  return route ? toModeRoute(route, presentMode) : null
}

function hasDistinctDescription(usage?: string, description?: string) {
  const u = (usage ?? '').trim()
  const d = (description ?? '').trim()
  if (!d) return false
  if (!u) return true
  return u !== d
}

export default function ArchitectureGlossaryAtlas({ terms, presentMode = false }: Props) {
  const [activeCategory, setActiveCategory] = useState<string>('全部词条')
  const [activeTermId, setActiveTermId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'category': true
  })

  // Resize State
  const [leftWidth, setLeftWidth] = useState(240)
  const [midWidth, setMidWidth] = useState(320)
  const containerRef = useRef<HTMLDivElement>(null)
  const resizingRef = useRef<'left' | 'mid' | null>(null)

  // Actions state
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('glossary-favorites')
      return saved ? new Set(JSON.parse(saved)) : new Set()
    } catch {
      return new Set()
    }
  })

  // Sync favorites to localStorage
  useEffect(() => {
    localStorage.setItem('glossary-favorites', JSON.stringify(Array.from(favorites)))
  }, [favorites])

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!resizingRef.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      
      if (resizingRef.current === 'left') {
        const newWidth = e.clientX - rect.left
        setLeftWidth(Math.max(180, Math.min(newWidth, 400)))
      } else if (resizingRef.current === 'mid') {
        const newWidth = e.clientX - rect.left - leftWidth
        setMidWidth(Math.max(260, Math.min(newWidth, 600)))
      }
    }
    const handlePointerUp = () => {
      if (resizingRef.current) {
        document.body.style.cursor = 'default'
        resizingRef.current = null
      }
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [leftWidth])

  // Fullscreen Listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  const categories = useMemo(() => {
    const cats = new Set<string>()
    terms.forEach(t => {
      if (t.category) cats.add(t.category)
    })
    return Array.from(cats).sort()
  }, [terms])

  const filteredTerms = useMemo(() => {
    let result = terms
    if (activeCategory === 'MY_FAVORITES') {
      result = result.filter(t => favorites.has(t.id || t.term))
    } else if (activeCategory !== '全部词条') {
      result = result.filter(t => t.category === activeCategory)
    }

    if (searchQuery) {
      const q = normalizeString(searchQuery)
      result = result.filter(t => 
        normalizeString(t.term).includes(q) || 
        normalizeString(t.pinyin).includes(q) || 
        normalizeString(t.definition).includes(q)
      )
    }
    return result.sort((a,b) => a.term.localeCompare(b.term, 'zh-CN'))
  }, [terms, activeCategory, searchQuery, favorites])

  const activeTerm = useMemo(() => {
    if (activeTermId) {
      const found = filteredTerms.find(t => (t.id || t.term) === activeTermId)
      if (found) return found
    }
    return filteredTerms[0] || null
  }, [filteredTerms, activeTermId])

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({...prev, [group]: !prev[group]}))
  }

  const handlePointerDown = (type: 'left' | 'mid') => {
    resizingRef.current = type
    document.body.style.cursor = 'col-resize'
  }

  const toggleFullscreen = async () => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(err => console.warn(err))
    } else {
      await document.exitFullscreen().catch(err => console.warn(err))
    }
  }

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div 
      className="glossary-ide" 
      ref={containerRef}
      style={{ 
        '--left-width': `${leftWidth}px`, 
        '--mid-width': `${midWidth}px` 
      } as React.CSSProperties}
    >
      {/* 1. Explorer Panel */}
      <aside className="g-explorer">
        <div className="g-explorer__header">
          <span>卷签</span>
        </div>
        <div className="g-explorer__body">
          <div className="g-tree-section">
            <button className="g-tree-section__header" onClick={() => toggleGroup('category')}>
              <span className={`g-tree-chevron ${expandedGroups['category'] ? 'is-open' : ''}`}>›</span>
              <strong>门类卷目</strong>
            </button>
            {expandedGroups['category'] && (
              <div className="g-tree-list">
                <button 
                  className={`g-tree-item ${activeCategory === '全部词条' ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory('全部词条')}
                >
                  <TreeFolderIcon open={activeCategory === '全部词条'} />
                  <span>全部词条 All Terms</span>
                </button>

                <button 
                  className={`g-tree-item ${activeCategory === 'MY_FAVORITES' ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory('MY_FAVORITES')}
                  style={{ color: favorites.size > 0 ? '#b34232' : undefined }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={activeCategory === 'MY_FAVORITES' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <span>我的收藏 Favorites ({favorites.size})</span>
                </button>

                {categories.map(cat => (
                  <button 
                    key={cat}
                    className={`g-tree-item ${activeCategory === cat ? 'is-active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    <TreeFolderIcon open={activeCategory === cat} />
                    <span>{cat}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* SPLITTER 1 */}
      <div className="g-splitter" onPointerDown={() => handlePointerDown('left')} />

      {/* 2. List Panel */}
      <section className="g-list">
        <div className="g-list__header">
          <div className="g-searchbox">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input 
              type="text" 
              placeholder="搜词名、拼音与释义" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="g-list__body">
          {filteredTerms.length > 0 ? (
            filteredTerms.map((t, i) => {
              const id = t.id || t.term
              const isActive = (activeTerm?.id || activeTerm?.term) === id
              return (
                <button 
                  key={id} 
                  className={`g-list-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveTermId(id)}
                >
                  <div className="g-list-item__thumb">
                    {t.illustration ? (
                      <img src={t.illustration} alt="" loading="lazy" />
                    ) : (
                      <div className="g-list-item__ghost">
                        <DocumentIcon />
                      </div>
                    )}
                  </div>
                  <div className="g-list-item__text">
                    <strong>{t.term}</strong>
                    <span>{t.pinyin || t.category}</span>
                  </div>
                  {t.dynastyRange && (
                    <div className="g-list-item__badge">{t.dynastyRange}</div>
                  )}
                </button>
              )
            })
          ) : (
            <div className="g-list-empty">无匹配术语记录</div>
          )}
        </div>
      </section>

      {/* SPLITTER 2 */}
      <div className="g-splitter" onPointerDown={() => handlePointerDown('mid')} />

      {/* 3. Viewer Panel */}
      <section className="g-viewer">
        {activeTerm ? (
          <>
            <div className="g-viewer__toolbar">
              <div className="g-viewer__breadcrumb">
                {activeTerm.category || '未分类'} <span>/</span> {activeTerm.term}
              </div>
              <div className="g-viewer__actions">
                <button 
                  title="收藏" 
                  className={`g-icon-btn ${favorites.has(activeTerm.id || activeTerm.term) ? 'is-active' : ''}`}
                  onClick={() => toggleFavorite(activeTerm.id || activeTerm.term)}
                >
                  {favorites.has(activeTerm.id || activeTerm.term) ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                  )}
                </button>
                <button title={isFullscreen ? "退出全屏" : "全屏阅读"} className="g-icon-btn" onClick={toggleFullscreen}>
                  {isFullscreen ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>
                  )}
                </button>
              </div>
            </div>
            
            <div className="g-viewer__scrollarea">
              <article className="g-viewer__content">
                <header className="g-viewer__title">
                  <h1>{activeTerm.term}</h1>
                  <span className="g-pinyin">{activeTerm.pinyin}</span>
                </header>

                {activeTerm.illustration && (
                  <figure className="g-viewer__media">
                    <img src={activeTerm.illustration} alt={activeTerm.term} />
                  </figure>
                )}

                <div className="g-markdown">
                  {activeTerm.definition && (
                    <>
                      <h3>词义</h3>
                      <p>{activeTerm.definition}</p>
                    </>
                  )}

                  {activeTerm.usage && (
                    <>
                      <h3>规制与沿用</h3>
                      <p>{activeTerm.usage}</p>
                    </>
                  )}

                  {hasDistinctDescription(activeTerm.usage, activeTerm.description) && (
                    <>
                      <h3>条目详注</h3>
                      <p>{activeTerm.description}</p>
                    </>
                  )}

                  <hr />
                  
                  <div className="g-meta-grid">
                    <div className="g-meta-col">
                      <h4>词目撮要</h4>
                      <dl>
                        <dt>分类</dt>
                        <dd>{activeTerm.category || <span className="g-muted">暂无记录</span>}</dd>
                        
                        <dt>出处典籍</dt>
                        <dd>{activeTerm.sourceBook || <span className="g-muted">暂无记录</span>}</dd>
                        
                        <dt>时代溯源</dt>
                        <dd>{activeTerm.dynastyRange || <span className="g-muted">暂无记录</span>}</dd>
                      </dl>
                    </div>
                    
                    <div className="g-meta-col">
                      <h4>相涉诸义</h4>
                      <dl>
                        <dt>关联词条</dt>
                        <dd className="g-tags">
                          {(activeTerm.relatedTerms || []).length > 0 
                            ? activeTerm.relatedTerms?.map(rt => <span key={rt} className="g-tag">{rt}</span>)
                            : <span className="g-muted">暂无记录</span>}
                        </dd>
                        
                        <dt>实体应用</dt>
                        <dd className="g-tags">
                          {(activeTerm.relatedBuildingTypes || []).length > 0
                            ? activeTerm.relatedBuildingTypes?.map(rb => <span key={rb} className="g-tag">{rb}</span>)
                            : <span className="g-muted">暂无记录</span>}
                        </dd>

                        <dt>可入篇章</dt>
                        <dd className="g-tags">
                          {(activeTerm.chapters || []).length > 0
                            ? activeTerm.chapters?.map((chapter) => {
                                const route = resolveChapterRoute(chapter, presentMode)
                                if (!route) {
                                  return (
                                    <span key={chapter} className="g-tag">
                                      {chapter}
                                    </span>
                                  )
                                }

                                return (
                                  <a
                                    key={chapter}
                                    href={route}
                                    className="g-tag g-tag--link"
                                  >
                                    入{chapter}篇 ↗
                                  </a>
                                )
                              })
                            : <span className="g-muted">独立词条</span>}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </>
        ) : (
          <div className="g-viewer__empty">
            <DocumentIcon />
            <p>请自左侧择一词条</p>
          </div>
        )}
      </section>
    </div>
  )
}
