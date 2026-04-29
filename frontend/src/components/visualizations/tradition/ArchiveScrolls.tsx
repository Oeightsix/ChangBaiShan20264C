import React, { useEffect, useRef, useState } from 'react'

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

  useEffect(() => {
    if (activeId || itemCount <= 1) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => prev + 1)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [activeId, itemCount])

  useEffect(() => {
    const el = containerRef.current
    if (!el || itemCount <= 1) return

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
          setActiveIndex((prev) => prev + (isDown ? 1 : -1))
        }
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [activeId, itemCount])

  useEffect(() => {
    if (activeId || itemCount <= 1) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setActiveIndex((prev) => prev + 1)
      else if (e.key === 'ArrowLeft') setActiveIndex((prev) => prev - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId, itemCount])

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
    return () => {
      document.body.style.overflow = prev
    }
  }, [activeId])

  const activeItem = activeId ? items.find((i) => i.id === activeId) : null

  return (
    <section className="t-scrolls">
      <header className="t-scrolls__head">
        <div className="t-scrolls__head-text">
          <h2 className="t-scrolls__title">藏经残卷</h2>
          <p className="t-scrolls__desc">
            纸寿千年，木构长存。<br />
            在浩瀚的文献长河中，先匠的营建智慧化作一页页图谱与残卷，静待拾起。
          </p>
        </div>
        <div className="t-scrolls__meta">
          <span>Cat. V-04 · Archive Fragments</span>
          <span>{items.length} 件藏品 / 画廊检阅</span>
        </div>
      </header>

      <div ref={containerRef} className="t-scrolls__stage t-scrolls__stage--gallery" role="group" aria-label="残卷藏品画廊">
        <span className="t-scrolls__stage-mark t-scrolls__stage-mark--left" aria-hidden="true">卷</span>
        <span className="t-scrolls__stage-mark t-scrolls__stage-mark--right" aria-hidden="true">录</span>
        <div className="t-scrolls__gallery-container">
          {items.map((item, idx) => {
            const normalizedActive = itemCount > 0 ? ((activeIndex % itemCount) + itemCount) % itemCount : 0
            const offset = idx - normalizedActive
            const isCenter = idx === normalizedActive
            const img = item.images?.[0]
            const rotation = [-2.4, 1.2, -0.8, 2.1, -1.5, 0.7][idx % 6]
            const span = idx % 7 === 0 || idx % 11 === 0 ? 2 : 1

            return (
              <button
                key={item.id}
                type="button"
                className={`t-scrolls__gallery-item${isCenter ? ' is-center' : ''}`}
                style={{
                  '--fragment-rotate': `${rotation}deg`,
                  '--fragment-span': span,
                  '--fragment-tint': idx % 3,
                } as React.CSSProperties}
                onClick={() => {
                  setActiveIndex((prev) => prev + offset)
                  setActiveId(item.id)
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
                  关闭 ×
                </button>
              </header>

              <div className="t-scrolls__open-body">
                <div className="t-scrolls__open-gallery">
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
