import React, { useEffect, useMemo, useState } from 'react'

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

interface Layout {
  left: string
  top: string
  rotate: number
  scale: number
  z: number
}

const STAGE_ROWS = 3

// Hand-tuned layout for the archive desk. Deterministic positions keep the desk
// from becoming a random pile while still giving every artifact a different posture.
const LAYOUTS: Layout[] = [
  { left: '7%', top: '12%', rotate: -6.5, scale: 0.92, z: 3 },
  { left: '39%', top: '10%', rotate: 3.2, scale: 1.0, z: 5 },
  { left: '70%', top: '8%', rotate: -2.6, scale: 0.9, z: 3 },
  { left: '17%', top: '36%', rotate: 4.8, scale: 0.9, z: 4 },
  { left: '48%', top: '34%', rotate: -4.2, scale: 1.04, z: 6 },
  { left: '76%', top: '37%', rotate: 5.1, scale: 0.84, z: 2 },
  { left: '6%', top: '62%', rotate: -3.2, scale: 0.84, z: 2 },
  { left: '33%', top: '60%', rotate: 2.3, scale: 0.92, z: 4 },
  { left: '62%', top: '58%', rotate: -1.2, scale: 0.98, z: 5 },
  { left: '80%', top: '62%', rotate: 3.6, scale: 0.82, z: 2 },
  { left: '18%', top: '82%', rotate: -5.4, scale: 0.86, z: 3 },
  { left: '49%', top: '83%', rotate: 2.8, scale: 0.9, z: 4 },
]

export default function ArchiveScrolls({ items }: { items: ArchiveItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [page, setPage] = useState(0)

  const totalPages = Math.max(1, Math.ceil(Math.min(items.length, LAYOUTS.length * 2) / LAYOUTS.length))
  const displayItems = useMemo(() => {
    const start = page * LAYOUTS.length
    return items.slice(start, start + LAYOUTS.length)
  }, [items, page])

  // Close on ESC
  useEffect(() => {
    if (!activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId])

  // Lock scroll while opened
  useEffect(() => {
    if (!activeId) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [activeId])

  const activeItem = activeId ? displayItems.find((i) => i.id === activeId) : null

  return (
    <section className="t-scrolls">
      <header className="t-scrolls__head">
        <div>
          <p className="t-scrolls__kicker">Act IV · Archive Fragments</p>
          <h2 className="t-scrolls__title">藏经残卷</h2>
          <p className="t-scrolls__desc">
            几何骨架消散。聚光灯从高处垂落，桌面只留下被光束检视的一小片文献现场。
            纸页以破损边缘散落交叠；选定一张，它会静静放大至案前，博物馆铭牌随之展开。
          </p>
        </div>
        <div className="t-scrolls__meta">
          <span>Cat. V-04 · Tradition Archive</span>
          <span>{items.length} 件藏品 / 分页检视</span>
        </div>
      </header>

      <div className="t-scrolls__controls" aria-label="残卷分页控制">
        <button type="button" className="t-scrolls__pager" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0}>
          上一案
        </button>
        <span className="t-scrolls__pager-status">第 {page + 1} 案 / 共 {totalPages} 案</span>
        <button
          type="button"
          className="t-scrolls__pager"
          onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
          disabled={page >= totalPages - 1}
        >
          下一案
        </button>
      </div>

      <div className="t-scrolls__stage" role="group" aria-label="残卷藏品散点">
        <div className="t-scrolls__beam" aria-hidden="true">
          <span className="t-scrolls__beam-core" />
          <span className="t-scrolls__beam-falloff" />
        </div>
        <div className="t-scrolls__vignette" aria-hidden="true" />
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <defs>
            {/* Torn-edge mask via SVG. Each scroll references it. */}
            <filter id="t-scrolls-torn" x="-2%" y="-2%" width="104%" height="104%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018 0.04" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="9" />
            </filter>
            <filter id="t-scrolls-torn-strong" x="-4%" y="-4%" width="108%" height="108%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="3" seed="13" />
              <feDisplacementMap in="SourceGraphic" scale="14" />
            </filter>
          </defs>
        </svg>

        {displayItems.map((item, idx) => {
          const L = LAYOUTS[idx]
          const img = item.images?.[0]
          return (
            <button
              key={item.id}
              type="button"
              className={`t-scrolls__shard ${activeId === item.id ? 'is-source' : ''}`}
              style={{
                left: L.left,
                top: L.top,
                transform: `rotate(${L.rotate}deg) scale(${L.scale})`,
                zIndex: L.z,
              }}
              onClick={() => setActiveId(item.id)}
              aria-label={`打开：${item.name}`}
            >
              <div className="t-scrolls__shard-paper">
                <div className="t-scrolls__shard-media">
                  {img ? (
                    <img src={img.src} alt={img.alt || item.name} loading="lazy" decoding="async" />
                  ) : (
                    <div className="t-scrolls__shard-placeholder">{item.name.slice(0, 2)}</div>
                  )}
                </div>
                <div className="t-scrolls__shard-label">
                  <span className="t-scrolls__shard-cat">Cat. V-04-{String(idx + 1).padStart(2, '0')}</span>
                  <strong className="t-scrolls__shard-name">{item.name}</strong>
                  <span className="t-scrolls__shard-dynasty">{item.dynasty}</span>
                </div>
              </div>
              <span className="t-scrolls__shard-lift" aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {activeItem ? (
        <div
          className="t-scrolls__viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeItem.name} 详览`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveId(null)
          }}
        >
          <div className="t-scrolls__spot" aria-hidden="true">
            <span className="t-scrolls__spot-cone" />
            <span className="t-scrolls__spot-hot" />
          </div>
          <article className="t-scrolls__open">
            <span className="t-scrolls__open-paper" aria-hidden="true" />
            <div className="t-scrolls__open-content">
              <header className="t-scrolls__open-head">
                <div>
                  <p className="t-scrolls__open-cat">Museum Label · 博物馆铭牌</p>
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
                  {activeItem.images.map((img, i) => (
                    <figure key={`${img.src}-${i}`}>
                      <img src={img.src} alt={img.alt || activeItem.name} loading="lazy" />
                      <figcaption>{img.alt}</figcaption>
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
      ) : null}
    </section>
  )
}
