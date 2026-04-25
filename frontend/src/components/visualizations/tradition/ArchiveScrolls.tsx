import React, { useEffect, useState, useRef } from 'react'

interface ArchiveImage {
  src: string
  alt: string
}
interface ArchiveRef {
  title: string
  url?: string
}

export interface ArchiveItem {
  id: string
  name: string
  dynasty: string
  province?: string
  type?: string
  intro_short: string
  intro_long?: string
  story?: string
  keywords?: string[]
  relatedTerms?: string[]
  relatedBuildings?: string[]
  images: ArchiveImage[]
  refs?: ArchiveRef[]
}

export default function ArchiveScrolls({ items }: { items: ArchiveItem[] }) {
  const itemCount = items.length
  const [activeIndex, setActiveIndex] = useState(Math.floor(itemCount / 2))
  const [activeId, setActiveId] = useState<string | null>(null)
  
  const containerRef = useRef<HTMLDivElement>(null)
  const activeIndexRef = useRef(activeIndex)
  activeIndexRef.current = activeIndex
  const wheelTimeout = useRef<number>(0)

  // Auto-play effect
  useEffect(() => {
    if (activeId) return
    const timer = setInterval(() => {
      setActiveIndex(prev => prev + 1)
    }, 2500)
    return () => clearInterval(timer)
  }, [activeId])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      if (activeId) return
      
      const currentIdx = activeIndexRef.current
      const normalizedIdx = ((currentIdx % itemCount) + itemCount) % itemCount
      const isDown = e.deltaY > 0 || e.deltaX > 0
      const threshold = 5

      if (Math.abs(e.deltaY) > threshold || Math.abs(e.deltaX) > threshold) {
        if (isDown) {
          if (normalizedIdx === itemCount - 1) return
          e.preventDefault()
        } else {
          if (normalizedIdx === 0) return
          e.preventDefault()
        }

        const now = performance.now()
        if (now - wheelTimeout.current > 120) {
          wheelTimeout.current = now
          if (isDown) {
            setActiveIndex(prev => prev + 1)
          } else {
            setActiveIndex(prev => prev - 1)
          }
        }
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [activeId, itemCount])

  useEffect(() => {
    if (activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setActiveIndex(prev => prev + 1)
      else if (e.key === 'ArrowLeft') setActiveIndex(prev => prev - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId])

  useEffect(() => {
    if (!activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId])

  useEffect(() => {
    if (!activeId) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [activeId])

  const activeItem = activeId ? items.find((i) => i.id === activeId) : null

  return (
    <section className="t-scrolls">
      <header className="t-scrolls__head">
        <div className="t-scrolls__head-text">
          <h2 className="t-scrolls__title">藏经残卷</h2>
          <p className="t-scrolls__desc">
            纸寿千年，木构长存。<br/>
            在浩瀚的文献长河中，先匠的营建智慧化作一页页图谱与残卷，静待拾起。
          </p>
        </div>
        <div className="t-scrolls__meta">
          <span>Cat. V-04 · Archive Fragments</span>
          <span>{items.length} 件藏品 / 画廊检视</span>
        </div>
      </header>

      <div ref={containerRef} className="t-scrolls__stage t-scrolls__stage--gallery" role="group" aria-label="残卷藏品画廊">
        <div className="t-scrolls__gallery-container">
          {items.map((item, idx) => {
            const normalizedActive = ((activeIndex % itemCount) + itemCount) % itemCount;
            let offset = idx - normalizedActive;
            if (offset > Math.floor(itemCount / 2)) {
              offset -= itemCount;
            } else if (offset < -Math.floor(itemCount / 2)) {
              offset += itemCount;
            }
            
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const img = item.images?.[0];
            
            // Flat layout: pure translation, no 3D rotation
            const translateX = offset * 340; // 340px horizontal spacing
            const scale = isCenter ? 1 : 0.82;
            const zIndex = 100 - absOffset;
            
            // Gallery styling
            const opacity = isCenter ? 1 : Math.max(1 - absOffset * 0.35, 0.15);
            
            const isVisible = absOffset <= 3;

            return (
              <button
                key={item.id}
                type="button"
                className={`t-scrolls__gallery-item ${isCenter ? 'is-center' : ''}`}
                style={{
                  transform: `translate(-50%, -50%) translateX(${translateX}px) scale(${scale})`,
                  zIndex,
                  opacity: isVisible ? opacity : 0,
                  pointerEvents: isVisible ? 'auto' : 'none'
                }}
                onClick={() => {
                  if (!isCenter) {
                    setActiveIndex(prev => prev + offset);
                  } else {
                    setActiveId(item.id);
                  }
                }}
                aria-label={`打开：${item.name}`}
              >
                <div className="t-scrolls__gallery-card">
                  <div className="t-scrolls__gallery-media">
                    {img ? (
                      <img src={img.src} alt={img.alt || item.name} loading="lazy" decoding="async" />
                    ) : (
                      <div className="t-scrolls__gallery-placeholder">{item.name.slice(0, 2)}</div>
                    )}
                  </div>
                  <div className="t-scrolls__gallery-label">
                    <span className="t-scrolls__gallery-cat">Cat. V-04-{String(idx + 1).padStart(2, '0')}</span>
                    <strong className="t-scrolls__gallery-name">{item.name}</strong>
                    <span className="t-scrolls__gallery-dynasty">{item.dynasty}</span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {activeItem && (
        <div
          className="t-scrolls__viewer t-scrolls__viewer--light"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeItem.name} 详览`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveId(null)
          }}
        >
          <article className="t-scrolls__open">
            <div className="t-scrolls__open-content">
              <header className="t-scrolls__open-head">
                <div>
                  <p className="t-scrolls__open-cat">Archive Details</p>
                  <h3>{activeItem.name}</h3>
                  <p className="t-scrolls__open-meta">
                    {activeItem.dynasty}
                    {activeItem.province ? ` · ${activeItem.province}` : ''}
                    {activeItem.type ? ` · ${activeItem.type}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="t-scrolls__close"
                  onClick={() => setActiveId(null)}
                  aria-label="关闭"
                >
                  关闭 ✕
                </button>
              </header>

              <div className="t-scrolls__open-body">
                <div className="t-scrolls__open-gallery">
                  {/* Clean layout for images, stacked vertically to avoid cramped side-by-side */}
                  {activeItem.images.map((img, i) => (
                    <figure key={`${img.src}-${i}`}>
                      <img src={img.src} alt={img.alt || activeItem.name} loading="lazy" />
                      {img.alt && img.alt !== activeItem.name && (
                        <figcaption>{img.alt}</figcaption>
                      )}
                    </figure>
                  ))}
                </div>

                <div className="t-scrolls__open-text">
                  <p className="t-scrolls__open-intro">{activeItem.intro_short}</p>
                  {activeItem.intro_long ? (
                    <p className="t-scrolls__open-body-p">{activeItem.intro_long}</p>
                  ) : null}

                  {activeItem.keywords?.length || activeItem.relatedTerms?.length || activeItem.relatedBuildings?.length ? (
                    <div className="t-scrolls__open-tag-groups" aria-label="藏品关联信息">
                      {activeItem.keywords?.length ? (
                        <div className="t-scrolls__open-tags">
                          <span>关键词</span>
                          <p>
                            {activeItem.keywords.map((item) => <em key={`kw-${item}`}>{item}</em>)}
                          </p>
                        </div>
                      ) : null}
                      {activeItem.relatedTerms?.length ? (
                        <div className="t-scrolls__open-tags">
                          <span>关联术语</span>
                          <p>
                            {activeItem.relatedTerms.map((item) => <em key={`term-${item}`}>{item}</em>)}
                          </p>
                        </div>
                      ) : null}
                      {activeItem.relatedBuildings?.length ? (
                        <div className="t-scrolls__open-tags">
                          <span>关联建筑</span>
                          <p>
                            {activeItem.relatedBuildings.map((item) => <em key={`building-${item}`}>{item}</em>)}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {activeItem.story ? (
                    <blockquote className="t-scrolls__open-story">
                      <p>{activeItem.story}</p>
                    </blockquote>
                  ) : null}

                  {activeItem.refs && activeItem.refs.length > 0 ? (
                    <div className="t-scrolls__open-refs">
                      <span>来源 · References</span>
                      <ul>
                        {activeItem.refs.map((ref) => (
                          <li key={ref.title}>
                            {ref.url ? (
                              <a href={ref.url} target="_blank" rel="noreferrer noopener">{ref.title}</a>
                            ) : (
                              ref.title
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>

              <footer className="t-scrolls__open-foot">
                <span>Press ESC to close · 按 ESC 关闭</span>
              </footer>
            </div>
          </article>
        </div>
      )}
    </section>
  )
}
