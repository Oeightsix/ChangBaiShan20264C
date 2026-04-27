import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ArchiveItem, ChapterArchiveData } from '../../types/data'
import { loadChapterArchive } from '../../utils/dataLoader'

export default function ChapterArchiveBlock({ chapterId }: { chapterId: string }) {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)
  const [activeItemId, setActiveItemId] = useState<string>('')

  useEffect(() => {
    let mounted = true
    loadChapterArchive(chapterId)
      .then((data) => {
        if (!mounted) return
        setArchive(data)
      })
      .catch(() => {
        if (!mounted) return
        setArchive({ chapter: chapterId, items: [] })
      })

    return () => {
      mounted = false
    }
  }, [chapterId])

  const items = archive?.items ?? []
  const activeItem = useMemo(
    () => items.find((item) => item.id === activeItemId) ?? items[0] ?? null,
    [activeItemId, items],
  )
  const activeImages = activeItem?.images ?? []
  const activeRefs = activeItem?.refs ?? []
  const activeItemHasModel = activeItem?.name.includes('直隶总督署') ?? false

  useEffect(() => {
    if (items.length === 0) {
      setActiveItemId('')
      return
    }

    if (!items.some((item) => item.id === activeItemId)) {
      setActiveItemId(items[0].id)
    }
  }, [activeItemId, items])

  return (
    <div className="chapter-archive-block">
      {items.length > 0 ? (
        <div className="chapter-archive-layout">
          <div className="chapter-archive-grid" aria-label="典藏档案列表">
            {items.map((item) => {
              const isActive = activeItem?.id === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`chapter-archive-card${isActive ? ' is-active' : ''}`}
                  onClick={() => setActiveItemId(item.id)}
                  aria-pressed={isActive}
                >
                  <div className="chapter-archive-card__image-wrap">
                    {item.images?.[0]?.src ? (
                      <img
                        src={item.images[0].src}
                        alt={item.images[0].alt ?? item.name}
                        className="chapter-archive-card__image"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="chapter-archive-card__image-placeholder" />
                    )}
                  </div>
                  <div className="chapter-archive-card__body">
                    <span>{item.type}</span>
                    <h4>{item.name}</h4>
                    <p>
                      {item.dynasty} · {item.province}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {activeItem ? (
            <aside className="chapter-archive-detail" aria-label={`${activeItem.name}档案详情`}>
              <div className="chapter-archive-detail__head">
                <p className="chapter-archive-detail__kicker">Archive Detail</p>
                <h4>{activeItem.name}</h4>
                <div className="chapter-archive-detail__meta">
                  <span>{activeItem.dynasty}</span>
                  <span>{activeItem.province}</span>
                  <span>{activeItem.type}</span>
                </div>
              </div>

              <div className="chapter-archive-detail__gallery">
                {activeImages.length > 0 ? (
                  activeImages.map((image) => (
                    <figure key={`${activeItem.id}-${image.src}`} className="chapter-archive-detail__figure">
                      <img src={image.src} alt={image.alt ?? activeItem.name} loading="lazy" decoding="async" />
                    </figure>
                  ))
                ) : (
                  <div className="chapter-archive-detail__placeholder" />
                )}
              </div>

              <div className="chapter-archive-detail__copy">
                {activeItem.intro_short ? <p>{activeItem.intro_short}</p> : null}
                {activeItem.intro_long ? <p>{activeItem.intro_long}</p> : null}
                {activeItem.story ? <p>{activeItem.story}</p> : null}
                {activeItemHasModel ? (
                  <Link className="chapter-archive-detail__model-link" to="/platform/governance-order/governor-office-model">
                    查看三维模型
                  </Link>
                ) : null}
              </div>

              {activeItem.coords ? (
                <p className="chapter-archive-detail__coords">
                  坐标：{activeItem.coords.lng ?? '待补'}, {activeItem.coords.lat ?? '待补'}
                </p>
              ) : null}

              {activeRefs.length > 0 ? (
                <ul className="chapter-archive-detail__refs">
                  {activeRefs.map((ref) => (
                    <li key={`${activeItem.id}-${ref.title}`}>
                      {ref.url ? (
                        <a href={ref.url} target="_blank" rel="noreferrer">
                          {ref.title}
                        </a>
                      ) : (
                        ref.title
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </aside>
          ) : null}
        </div>
      ) : (
        <p className="chapter-archive-empty">当前章节档案尚未录入，请补充 archive JSON 数据。</p>
      )}
    </div>
  )
}

