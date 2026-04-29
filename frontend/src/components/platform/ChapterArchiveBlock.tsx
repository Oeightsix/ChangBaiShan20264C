import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ArchiveImage, ArchiveItem, ChapterArchiveData } from '../../types/data'
import { loadChapterArchive } from '../../utils/dataLoader'

function getUniqueOptions(items: ArchiveItem[], getValue: (item: ArchiveItem) => string) {
  return Array.from(new Set(items.map((item) => getValue(item)).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  )
}

function ArchiveImageFrame({
  image,
  fallbackTitle,
  className,
}: {
  image?: ArchiveImage
  fallbackTitle: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [image?.src])

  if (!image?.src || failed) {
    return (
      <div className={`chapter-archive-image-fallback${className ? ` ${className}` : ''}`}>
        <span>档案图像整理中</span>
        <strong>{fallbackTitle}</strong>
      </div>
    )
  }

  return (
    <img
      src={image.src}
      alt={image.alt ?? fallbackTitle}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export default function ChapterArchiveBlock({ chapterId }: { chapterId: string }) {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)
  const [activeItemId, setActiveItemId] = useState<string>('')
  const [query, setQuery] = useState('')
  const [dynastyFilter, setDynastyFilter] = useState('全部朝代')
  const [provinceFilter, setProvinceFilter] = useState('全部地区')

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
  const dynastyOptions = useMemo(() => getUniqueOptions(items, (item) => item.dynasty), [items])
  const provinceOptions = useMemo(() => getUniqueOptions(items, (item) => item.province), [items])
  const normalizedQuery = query.trim().toLowerCase()

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const matchesQuery =
          normalizedQuery.length === 0 ||
          [item.name, item.province, item.dynasty, item.type, item.intro_short, item.intro_long, item.story]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(normalizedQuery))
        const matchesDynasty = dynastyFilter === '全部朝代' || item.dynasty === dynastyFilter
        const matchesProvince = provinceFilter === '全部地区' || item.province === provinceFilter

        return matchesQuery && matchesDynasty && matchesProvince
      }),
    [dynastyFilter, items, normalizedQuery, provinceFilter],
  )

  const activeItem = useMemo(
    () => filteredItems.find((item) => item.id === activeItemId) ?? filteredItems[0] ?? null,
    [activeItemId, filteredItems],
  )
  const activeImages = activeItem?.images ?? []
  const activeRefs = activeItem?.refs ?? []
  const activeItemHasModel = activeItem?.name.includes('直隶总督署') ?? false
  const activeIndex = activeItem ? filteredItems.findIndex((item) => item.id === activeItem.id) + 1 : 0

  useEffect(() => {
    if (filteredItems.length === 0) {
      setActiveItemId('')
      return
    }

    if (!filteredItems.some((item) => item.id === activeItemId)) {
      setActiveItemId(filteredItems[0].id)
    }
  }, [activeItemId, filteredItems])

  return (
    <div className="chapter-archive-block">
      {items.length > 0 ? (
        <>
          <div className="chapter-archive-toolbar">
            <label className="chapter-archive-search">
              <span>检索档案</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="输入官署、地区、类型或说明"
              />
            </label>
            <div className="chapter-archive-filters">
              <label>
                <span>朝代</span>
                <select value={dynastyFilter} onChange={(event) => setDynastyFilter(event.target.value)}>
                  <option>全部朝代</option>
                  {dynastyOptions.map((dynasty) => (
                    <option key={dynasty}>{dynasty}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>地区</span>
                <select value={provinceFilter} onChange={(event) => setProvinceFilter(event.target.value)}>
                  <option>全部地区</option>
                  {provinceOptions.map((province) => (
                    <option key={province}>{province}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="chapter-archive-count">
              已显示 <strong>{filteredItems.length}</strong> / {items.length} 条
            </p>
          </div>

          {filteredItems.length > 0 ? (
            <div className="chapter-archive-layout chapter-archive-layout--atlas">
              {activeItem ? (
                <section className="chapter-archive-feature" aria-label={`${activeItem.name}档案详情`}>
                  <figure className="chapter-archive-feature__media">
                    <ArchiveImageFrame image={activeImages[0]} fallbackTitle={activeItem.name} />
                  </figure>
                  <article className="chapter-archive-feature__copy">
                    <div className="chapter-archive-detail__head">
                      <p className="chapter-archive-detail__kicker">
                        Archive {activeIndex.toString().padStart(2, '0')} / {filteredItems.length}
                      </p>
                      <h4>{activeItem.name}</h4>
                      <div className="chapter-archive-detail__meta">
                        <span>{activeItem.dynasty}</span>
                        <span>{activeItem.province}</span>
                        <span>{activeItem.type}</span>
                      </div>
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

                    <div className="chapter-archive-feature__foot">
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
                    </div>
                  </article>
                </section>
              ) : null}

              <div className="chapter-archive-gallery-head">
                <span>档案索引</span>
                <strong>{provinceFilter === '全部地区' ? '全部地区' : provinceFilter}</strong>
              </div>

              <div className="chapter-archive-grid" aria-label="典藏档案列表">
                {filteredItems.map((item) => {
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
                        <ArchiveImageFrame
                          image={item.images?.[0]}
                          fallbackTitle={item.name}
                          className="chapter-archive-card__image"
                        />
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
            </div>
          ) : (
            <p className="chapter-archive-empty">没有匹配的档案，请调整关键词、朝代或地区筛选。</p>
          )}
        </>
      ) : (
        <p className="chapter-archive-empty">当前章节档案尚未录入，请补充 archive JSON 数据。</p>
      )}
    </div>
  )
}
