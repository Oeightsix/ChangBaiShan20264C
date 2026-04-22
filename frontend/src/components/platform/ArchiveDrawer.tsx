import React from 'react'
import type { ArchiveItem } from '../../types/data'

export default function ArchiveDrawer({
  open,
  item,
  onClose,
}: {
  open: boolean
  item: ArchiveItem | null
  onClose: () => void
}) {
  return (
    <>
      <button
        type="button"
        className={`archive-drawer-mask${open ? ' is-open' : ''}`}
        aria-label="关闭档案抽屉"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside
        className={`archive-drawer${open ? ' is-open' : ''}`}
        aria-hidden={!open}
        aria-label="典藏档案详情"
      >
        {item ? (
          <div className="archive-drawer__scroll">
            <header className="archive-drawer__head">
              <p className="archive-drawer__kicker">Archive Entry</p>
              <h3 className="archive-drawer__title">{item.name}</h3>
              <p className="archive-drawer__meta">
                {item.dynasty} · {item.province} · {item.type}
              </p>
              <button type="button" className="archive-drawer__close" onClick={onClose}>
                关闭
              </button>
            </header>

            <section className="archive-drawer__section">
              <h4>图集</h4>
              <div className="archive-drawer__gallery">
                {item.images.map((image) => (
                  <figure key={`${item.id}-${image.src}`} className="archive-drawer__figure">
                    <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
                  </figure>
                ))}
              </div>
            </section>

            <section className="archive-drawer__section">
              <h4>介绍</h4>
              <p>{item.intro_short}</p>
              <p>{item.intro_long}</p>
            </section>

            <section className="archive-drawer__section">
              <h4>故事</h4>
              <p>{item.story}</p>
            </section>

            <section className="archive-drawer__section">
              <h4>出处与延伸</h4>
              {item.coords ? (
                <p className="archive-drawer__coords">
                  坐标：{item.coords.lng ?? '—'}, {item.coords.lat ?? '—'}
                </p>
              ) : null}
              <ul className="archive-drawer__refs">
                {item.refs.map((ref) => (
                  <li key={`${item.id}-${ref.title}`}>
                    {ref.url ? (
                      <a href={ref.url} target="_blank" rel="noreferrer">
                        {ref.title}
                      </a>
                    ) : (
                      <span>{ref.title}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </aside>
    </>
  )
}

