import React, { useEffect, useState } from 'react'
import type { ArchiveItem, ChapterArchiveData } from '../../types/data'
import { loadChapterArchive } from '../../utils/dataLoader'
import ArchiveDrawer from './ArchiveDrawer'

export default function ChapterArchiveBlock({ chapterId }: { chapterId: string }) {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)
  const [activeItem, setActiveItem] = useState<ArchiveItem | null>(null)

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

  return (
    <div className="chapter-archive-block">
      {items.length > 0 ? (
        <div className="chapter-archive-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chapter-archive-card"
              onClick={() => setActiveItem(item)}
            >
              <div className="chapter-archive-card__image-wrap">
                {item.images[0]?.src ? (
                  <img
                    src={item.images[0].src}
                    alt={item.images[0].alt}
                    className="chapter-archive-card__image"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="chapter-archive-card__image-placeholder" />
                )}
              </div>
              <div className="chapter-archive-card__body">
                <h4>{item.name}</h4>
                <p>
                  {item.dynasty} · {item.province}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <p className="chapter-archive-empty">当前章节档案尚未录入，请补充 archive JSON 数据。</p>
      )}

      <ArchiveDrawer open={Boolean(activeItem)} item={activeItem} onClose={() => setActiveItem(null)} />
    </div>
  )
}

