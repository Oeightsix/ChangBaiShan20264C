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

// Hand-tuned layout for up to 6 scrolls.
const LAYOUTS: Layout[] = [
  { left: '6%',  top: '8%',  rotate: -5.4, scale: 0.92, z: 3 },
  { left: '54%', top: '4%',  rotate: 3.2,  scale: 1.0,  z: 4 },
  { left: '30%', top: '36%', rotate: -1.6, scale: 1.06, z: 5 },
  { left: '2%',  top: '58%', rotate: 4.1,  scale: 0.88, z: 2 },
  { left: '66%', top: '48%', rotate: -3.4, scale: 0.96, z: 3 },
  { left: '42%', top: '70%', rotate: 2.5,  scale: 0.9,  z: 2 },
]

export default function ArchiveScrolls({ items }: { items: ArchiveItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null)

  const displayItems = useMemo(() => items.slice(0, LAYOUTS.length), [items])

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
            几何骨架消散。聚光灯落下 —— 纸页以不规则破损边缘在桌面上散落交叠。
            拂过一张，感到它轻微抬起；选定一张，它会静静放大至案前，博物馆铭牌随之展开。
          </p>
        </div>
        <div className="t-scrolls__meta">
          <span>Cat. V-04 · Tradition Archive</span>
          <span>{displayItems.length} 件藏品 / 可检视</span>
        </div>
      </header>

      <div className="t-scrolls__stage" role="group" aria-label="残卷藏品散点">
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
          <div className="t-scrolls__spot" aria-hidden="true" />
          <article className="t-scrolls__open">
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
          </article>
        </div>
      ) : null}
    </section>
  )
}
