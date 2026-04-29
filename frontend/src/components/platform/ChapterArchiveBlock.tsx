import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ArchiveImage, ArchiveItem, ChapterArchiveData } from '../../types/data'
import { loadChapterArchive } from '../../utils/dataLoader'

function getUniqueOptions(items: ArchiveItem[], getValue: (item: ArchiveItem) => string) {
  return Array.from(new Set(items.map((item) => getValue(item)).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  )
}

const EXCLUDED_ARCHIVE_NAMES = ['西安钟楼', '鼓楼', '瞻园']
const ALL_DYNASTIES = '全部朝代'
const ALL_PROVINCES = '全部地区'

function shouldShowArchiveItem(item: ArchiveItem) {
  return !EXCLUDED_ARCHIVE_NAMES.some((name) => item.name.includes(name))
}

function countItems(items: ArchiveItem[], getValue: (item: ArchiveItem) => string) {
  const counts = new Map<string, number>()

  items.forEach((item) => {
    const key = getValue(item)
    if (!key) return
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'zh-CN'))
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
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

function ArchiveDataViz({
  items,
  activeItemId,
  onSelectItem,
}: {
  items: ArchiveItem[]
  activeItemId: string
  onSelectItem: (id: string) => void
}) {
  const provinceCounts = useMemo(() => countItems(items, (item) => item.province).slice(0, 8), [items])
  const dynastyCounts = useMemo(() => countItems(items, (item) => item.dynasty), [items])
  const maxProvinceCount = Math.max(1, ...provinceCounts.map((item) => item.value))
  const maxDynastyCount = Math.max(1, ...dynastyCounts.map((item) => item.value))
  const mappedItems = items.filter((item) => item.coords?.lng !== null && item.coords?.lat !== null)

  return (
    <section className="chapter-archive-viz" aria-label="典藏档案可视化概览">
      <div className="chapter-archive-viz__head">
        <div>
          <span>Archive Overview</span>
          <h4>官府典藏的时间与地域分布</h4>
        </div>
        <strong>{items.length} 处</strong>
      </div>

      <div className="chapter-archive-viz__body">
        <div className="chapter-archive-map" aria-label="档案坐标分布">
          <svg viewBox="0 0 360 230" role="img">
            <path
              className="chapter-archive-map__shape"
              d="M57 72 C88 35 151 26 204 38 C266 53 313 83 326 126 C341 177 292 206 221 205 C157 204 86 194 54 154 C33 128 35 95 57 72 Z"
            />
            <path className="chapter-archive-map__route" d="M76 150 C126 120 162 102 205 92 C245 82 281 91 312 122" />
          </svg>
          {mappedItems.map((item, index) => {
            const lng = item.coords?.lng ?? 104
            const lat = item.coords?.lat ?? 35
            const clusterOffset = ((index % 7) - 3) * 0.45
            const rowOffset = ((Math.floor(index / 7) % 3) - 1) * 0.55
            const x = clamp(18 + ((lng - 78) / (130 - 78)) * 62 + clusterOffset, 14, 82)
            const projectedY = 80 - ((lat - 20) / (48 - 20)) * 54 + rowOffset
            const rightEdgeTopGuard = x > 70 ? 31 + (x - 70) * 0.72 : 22
            const y = clamp(Math.max(projectedY, rightEdgeTopGuard), 24, 82)
            const isActive = item.id === activeItemId

            return (
              <button
                key={item.id}
                type="button"
                className={`chapter-archive-map__point${isActive ? ' is-active' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => onSelectItem(item.id)}
                aria-label={`查看${item.name}`}
                title={item.name}
              />
            )
          })}
        </div>

        <div className="chapter-archive-bars" aria-label="地区数量排行">
          <span>地区聚集</span>
          {provinceCounts.map((item) => (
            <button key={item.label} type="button" className="chapter-archive-bar" title={`${item.label} ${item.value} 处`}>
              <em>{item.label.replace(/省|壮族自治区|维吾尔自治区|自治区/g, '')}</em>
              <i style={{ transform: `scaleX(${item.value / maxProvinceCount})` }} />
              <strong>{item.value}</strong>
            </button>
          ))}
        </div>

        <div className="chapter-archive-era" aria-label="年代分布">
          <span>年代层次</span>
          <div className="chapter-archive-era__grid">
            {dynastyCounts.map((item) => (
              <div key={item.label} className="chapter-archive-era__item">
                <b style={{ height: `${36 + (item.value / maxDynastyCount) * 76}px` }} />
                <strong>{item.value}</strong>
                <em>{item.label}</em>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function ChapterArchiveBlock({ chapterId }: { chapterId: string }) {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)
  const [activeItemId, setActiveItemId] = useState<string>('')
  const [query, setQuery] = useState('')
  const [dynastyFilter, setDynastyFilter] = useState(ALL_DYNASTIES)
  const [provinceFilter, setProvinceFilter] = useState(ALL_PROVINCES)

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

  const items = useMemo(() => (archive?.items ?? []).filter(shouldShowArchiveItem), [archive])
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
        const matchesDynasty = dynastyFilter === ALL_DYNASTIES || item.dynasty === dynastyFilter
        const matchesProvince = provinceFilter === ALL_PROVINCES || item.province === provinceFilter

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
                  <option>{ALL_DYNASTIES}</option>
                  {dynastyOptions.map((dynasty) => (
                    <option key={dynasty}>{dynasty}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>地区</span>
                <select value={provinceFilter} onChange={(event) => setProvinceFilter(event.target.value)}>
                  <option>{ALL_PROVINCES}</option>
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

          <ArchiveDataViz items={filteredItems} activeItemId={activeItemId} onSelectItem={setActiveItemId} />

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
                <strong>{provinceFilter === ALL_PROVINCES ? ALL_PROVINCES : provinceFilter}</strong>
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
