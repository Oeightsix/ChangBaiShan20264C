import React, { useMemo, useState } from 'react'
import type { ArchiveItem, BridgeDetailItem } from '../../types/data'
import {
  formatBridgeFamilyLabel,
  normalizeBridgeStructure,
  parseBridgeBuiltYear,
} from '../../utils/bridgeUtils'

const BRIDGE_ATLAS_PNG_IDS = new Set([
  'bridge-001',
  'bridge-004',
  'bridge-038',
  'bridge-040',
  'bridge-042',
  'bridge-048',
])

function formatMetric(value?: number | null, unit = 'm') {
  if (typeof value !== 'number' || Number.isNaN(value)) return '待补'
  return `${value.toFixed(value >= 100 ? 0 : 1)}${unit}`
}

function getBridgeArchiveImageSrc(item: BridgeDetailItem) {
  const extension = BRIDGE_ATLAS_PNG_IDS.has(item.id) ? 'png' : 'jpg'
  return encodeURI(`/images/bridge_img/${item.id} ${item.name}.${extension}`)
}

function getBridgeImageTuning(id: string): React.CSSProperties | undefined {
  if (id === 'bridge-042') {
    return {
      '--bridge-image-position': 'center 42%',
      '--bridge-image-scale': '1.12',
      '--bridge-image-hover-scale': '1.16',
    } as React.CSSProperties
  }

  if (id === 'bridge-049') {
    return {
      '--bridge-image-position': 'center 58%',
      '--bridge-image-scale': '1.08',
      '--bridge-image-hover-scale': '1.12',
    } as React.CSSProperties
  }

  return undefined
}

function splitSourceNotes(value?: string) {
  return (value ?? '')
    .split(/[、；;]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function getBridgeKeywords(item: BridgeDetailItem) {
  return [
    formatBridgeFamilyLabel(normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)),
    item.material,
    item.dynasty,
  ].filter(Boolean)
}

function toArchiveItem(item: BridgeDetailItem): ArchiveItem {
  const primaryImage = {
    src: getBridgeArchiveImageSrc(item),
    alt: `${item.name} 档案图`,
  }

  const secondaryImage =
    item.image_src && item.image_src !== primaryImage.src
      ? [
          {
            src: item.image_src,
            alt: item.image_alt ?? `${item.name} 标准照`,
          },
        ]
      : []

  const refs = [
    ...splitSourceNotes(item.source_note).map((title) => ({ title, url: '' })),
    ...(item.coordinate_source ? [{ title: `坐标依据：${item.coordinate_source}`, url: '' }] : []),
    ...(item.current_status ? [{ title: `保存状态：${item.current_status}`, url: '' }] : []),
  ]

  return {
    id: item.id,
    name: item.name,
    dynasty: item.dynasty,
    province: item.province,
    type: `${item.structure_type} · ${item.material}`,
    intro_short: item.description ?? item.note,
    intro_long: item.archive_intro ?? item.engineering_feature ?? item.note,
    images: [primaryImage, ...secondaryImage],
    story: item.archive_story ?? item.note,
    coords:
      typeof item.longitude === 'number' && typeof item.latitude === 'number'
        ? { lng: item.longitude, lat: item.latitude }
        : null,
    refs,
  }
}

export default function BridgeArchiveAtlas({ items }: { items: BridgeDetailItem[] }) {
  const [search, setSearch] = useState('')
  const [activeFamily, setActiveFamily] = useState('全部')
  const [activeProvince, setActiveProvince] = useState('全部')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeSide, setActiveSide] = useState<'left' | 'right'>('right')

  const families = useMemo(() => {
    const labels = new Set(
      items.map((item) =>
        formatBridgeFamilyLabel(normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)),
      ),
    )

    return ['全部', ...Array.from(labels)]
  }, [items])

  const provinces = useMemo(() => {
    const labels = new Set(items.map((item) => item.province).filter(Boolean))
    return ['全部', ...Array.from(labels).sort((a, b) => a.localeCompare(b, 'zh-CN'))]
  }, [items])

  const summary = useMemo(() => {
    const spanItems = items.filter((item) => typeof item.span_m === 'number')
    const maxSpan = spanItems.reduce((max, item) => Math.max(max, item.span_m ?? 0), 0)
    const provinceCount = new Set(items.map((item) => item.province)).size
    const familyCount = new Set(
      items.map((item) => normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)),
    ).size

    return {
      total: items.length,
      provinceCount,
      familyCount,
      maxSpan,
    }
  }, [items])

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return [...items]
      .filter((item) => {
        const family = formatBridgeFamilyLabel(
          normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name),
        )

        if (activeFamily !== '全部' && family !== activeFamily) return false
        if (activeProvince !== '全部' && item.province !== activeProvince) return false
        if (!keyword) return true

        const text = [
          item.id,
          item.name,
          item.dynasty,
          item.province,
          item.material,
          item.structure_type,
          item.note,
          item.engineering_feature,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        return text.includes(keyword)
      })
      .sort((a, b) => parseBridgeBuiltYear(a.built_year, a.dynasty) - parseBridgeBuiltYear(b.built_year, b.dynasty))
  }, [activeFamily, activeProvince, items, search])

  const archiveById = useMemo(
    () => new Map(items.map((item) => [item.id, toArchiveItem(item)])),
    [items],
  )

  return (
    <div className="bridge-archive-atlas">
      <div className="bridge-archive-atlas__hero">
        <div className="bridge-archive-atlas__intro">
          <p className="bridge-archive-atlas__kicker">Bridge Archive Atlas</p>
          <h4>50 座古桥典藏总图谱</h4>
          <p>
            结合桥梁总表字段与新上传的桥梁影像，按结构、地域与年代统一编目；点击卡片可查看单桥档案。
          </p>
        </div>

        <div className="bridge-archive-atlas__stats" aria-label="桥梁档案总图谱统计">
          <article>
            <span>桥例总数</span>
            <strong>{summary.total}</strong>
          </article>
          <article>
            <span>覆盖省份</span>
            <strong>{summary.provinceCount}</strong>
          </article>
          <article>
            <span>结构家族</span>
            <strong>{summary.familyCount}</strong>
          </article>
          <article>
            <span>最大跨径</span>
            <strong>{formatMetric(summary.maxSpan)}</strong>
          </article>
        </div>
      </div>

      <div className="bridge-archive-atlas__toolbar">
        <label className="bridge-archive-atlas__search">
          <span>检索</span>
          <input
            type="search"
            value={search}
            placeholder="搜索桥名、朝代、省份或结构"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <label className="bridge-archive-atlas__filter">
          <span>结构</span>
          <select value={activeFamily} onChange={(event) => setActiveFamily(event.target.value)}>
            {families.map((family) => (
              <option key={family} value={family}>
                {family}
              </option>
            ))}
          </select>
        </label>

        <label className="bridge-archive-atlas__filter">
          <span>省份</span>
          <select value={activeProvince} onChange={(event) => setActiveProvince(event.target.value)}>
            {provinces.map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="bridge-archive-atlas__result">
        <span>当前显示 {filteredItems.length} 座桥梁</span>
        <span>默认按建造年代排序</span>
      </div>

      <div className="bridge-archive-atlas__grid">
        {filteredItems.map((item) => {
          const archive = archiveById.get(item.id)
          const isActive = activeId === item.id
          const keywords = getBridgeKeywords(item)
          const imageTuning = getBridgeImageTuning(item.id)

          return (
            <div key={item.id} className={`bridge-archive-atlas__slot${isActive ? ' is-active' : ''}`}>
              <button
                type="button"
                className={`bridge-archive-atlas__card${isActive ? ' is-active' : ''}`}
                onClick={(event) => {
                  if (isActive) {
                    setActiveId(null)
                    return
                  }

                  const rect = event.currentTarget.getBoundingClientRect()
                  const gap = 16
                  const preferredRightEdge = rect.right + rect.width + gap
                  setActiveSide(preferredRightEdge <= window.innerWidth - 16 ? 'right' : 'left')
                  setActiveId(item.id)
                }}
              >
                <div className="bridge-archive-atlas__image-wrap">
                  <img
                    src={getBridgeArchiveImageSrc(item)}
                    alt={item.name}
                    className="bridge-archive-atlas__image"
                    style={imageTuning}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="bridge-archive-atlas__badge">{item.id.replace('bridge-', '#')}</div>
                </div>

                <div className="bridge-archive-atlas__body">
                  <h5>{item.name}</h5>
                  <p className="bridge-archive-atlas__location">{item.province}</p>

                  <div className="bridge-archive-atlas__keywords">
                    {keywords.map((keyword) => (
                      <span key={`${item.id}-${keyword}`}>{keyword}</span>
                    ))}
                  </div>
                </div>
              </button>

              {isActive && archive ? (
                <article
                  className={`bridge-archive-atlas__card bridge-archive-atlas__card--detail bridge-archive-atlas__card--detail-${activeSide}`}
                >
                  <button
                    type="button"
                    className="bridge-archive-atlas__detail-backdrop"
                    aria-label="收起桥梁详情"
                    onClick={() => setActiveId(null)}
                  />
                  <div className="bridge-archive-atlas__detail-scroll">
                    <div className="bridge-archive-atlas__detail-head">
                      <div>
                        <p className="bridge-archive-atlas__detail-kicker">Archive Detail</p>
                        <h5>{archive.name}</h5>
                      </div>
                      <button
                        type="button"
                        className="bridge-archive-atlas__detail-close"
                        onClick={() => setActiveId(null)}
                      >
                        收起
                      </button>
                    </div>

                    <div className="bridge-archive-atlas__detail-gallery">
                      {archive.images.map((image) => (
                        <figure key={`${archive.id}-${image.src}`} className="bridge-archive-atlas__detail-figure">
                          <img
                            src={image.src}
                            alt={image.alt}
                            className={image.src.includes('/images/bridge_img/') ? 'bridge-archive-atlas__detail-image' : ''}
                            style={image.src.includes('/images/bridge_img/') ? imageTuning : undefined}
                            loading="lazy"
                            decoding="async"
                          />
                        </figure>
                      ))}
                    </div>

                    <div className="bridge-archive-atlas__detail-meta">
                      <span>{archive.dynasty}</span>
                      <span>{archive.province}</span>
                      <span>{archive.type}</span>
                    </div>

                    <div className="bridge-archive-atlas__detail-meta">
                      <span>跨径 {formatMetric(item.span_m)}</span>
                      <span>全长 {formatMetric(item.total_length_m)}</span>
                      {item.current_status ? <span>{item.current_status}</span> : null}
                    </div>

                    <div className="bridge-archive-atlas__detail-copy">
                      <p>{archive.intro_short}</p>
                      <p>{archive.intro_long}</p>
                      <p>{archive.story}</p>
                    </div>

                    {archive.coords ? (
                      <p className="bridge-archive-atlas__detail-coords">
                        坐标：{archive.coords.lng}, {archive.coords.lat}
                      </p>
                    ) : null}

                    {archive.refs.length > 0 ? (
                      <ul className="bridge-archive-atlas__detail-refs">
                        {archive.refs.map((ref) => (
                          <li key={`${archive.id}-${ref.title}`}>{ref.title}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </article>
              ) : null}
            </div>
          )
        })}
      </div>

      {filteredItems.length === 0 ? (
        <p className="chapter-archive-empty">当前筛选条件下没有匹配的桥梁档案，请调整检索词或筛选项。</p>
      ) : null}
    </div>
  )
}
