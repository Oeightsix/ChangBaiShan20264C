import React, { useEffect, useMemo, useState } from 'react'
import type { ArchiveItem, YamenHierarchyItem, YamenTourData, YamenTourStop } from '../../types/data'

interface YamenCountyTourProps {
  data: YamenTourData
  archives: ArchiveItem[]
  hierarchy: YamenHierarchyItem[]
  activeArchiveId: string
  onSelectArchive: (archiveId: string) => void
}

function formatMeters(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? `${Math.round(value)} m` : '待补'
}

function publicnessLabel(value: number) {
  if (value >= 80) return '高度公开'
  if (value >= 55) return '半公开'
  if (value >= 30) return '内部空间'
  return '私密空间'
}

function buildStopTitle(stop: YamenTourStop, index: number) {
  return `${String(index + 1).padStart(2, '0')} · ${stop.name}`
}

export default function YamenCountyTour({
  data,
  archives,
  hierarchy,
  activeArchiveId,
  onSelectArchive,
}: YamenCountyTourProps) {
  const tourSites = useMemo(() => {
    return data.sites.reduce<Array<typeof data.sites[number] & { archive: ArchiveItem; hierarchyRecord?: YamenHierarchyItem }>>(
      (list, site) => {
        const archive = archives.find((item) => item.id === site.archive_id)
        if (!archive) {
          return list
        }

        list.push({
          ...site,
          archive,
          hierarchyRecord: hierarchy.find((item) => item.name === archive.name),
        })
        return list
      },
      [],
    )
  }, [archives, data.sites, hierarchy])

  const activeSite = tourSites.find((site) => site.archive.id === activeArchiveId) ?? tourSites[0] ?? null
  const [activeStopId, setActiveStopId] = useState<string>(activeSite?.stops[0]?.id ?? '')

  useEffect(() => {
    setActiveStopId(activeSite?.stops[0]?.id ?? '')
  }, [activeSite?.id])

  if (!activeSite) {
    return <div className="viz-empty-state">县衙游览数据仍在整理中。</div>
  }

  const activeStop =
    activeSite.stops.find((stop) => stop.id === activeStopId) ?? activeSite.stops[0] ?? null
  const activeImage =
    activeSite.archive.images[activeSite.image_index ?? 0] ?? activeSite.archive.images[0] ?? null
  const hierarchyRecord = activeSite.hierarchyRecord

  return (
    <div className="yamen-tour">
      <div className="yamen-tour__head">
        <div className="yamen-tour__copy">
          <p className="yamen-tour__kicker">Installation · County Yamen Tour</p>
          <h4 className="yamen-tour__title">县衙游览</h4>
          <p className="yamen-tour__desc">
            把县衙看成一条可步行的制度路径。沿着门序推进，空间会从公开理事逐层过渡到内署与起居。
          </p>
        </div>

        <div className="yamen-tour__site-tabs" role="tablist" aria-label="县衙样本切换">
          {tourSites.map((site) => {
            const isActive = site.archive.id === activeSite.archive.id
            return (
              <button
                key={site.archive.id}
                type="button"
                className={`yamen-tour__site-tab${isActive ? ' is-active' : ''}`}
                onClick={() => onSelectArchive(site.archive.id)}
              >
                <span>{site.archive.name}</span>
                <strong>{site.archive.province}</strong>
              </button>
            )
          })}
        </div>
      </div>

      <div className="yamen-tour__layout">
        <div className="yamen-tour__main">
          <div className="yamen-tour__intro-card">
            <div>
              <p className="yamen-tour__intro-kicker">{activeSite.title}</p>
              <h5>{activeSite.subtitle}</h5>
            </div>
            <p>{activeSite.intro}</p>
          </div>

          <div className="yamen-tour__track-shell">
            <div className="yamen-tour__track-labels">
              <span>{activeSite.transition_label}</span>
              <strong>{activeSite.route_summary}</strong>
            </div>

            <div className="yamen-tour__track" role="list" aria-label={`${activeSite.archive.name}空间节点`}>
              {activeSite.stops.map((stop, index) => {
                const isActive = stop.id === activeStop?.id
                return (
                  <button
                    key={stop.id}
                    type="button"
                    role="listitem"
                    className={`yamen-tour__stop${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveStopId(stop.id)}
                  >
                    <span className="yamen-tour__stop-num">{String(index + 1).padStart(2, '0')}</span>
                    <strong className="yamen-tour__stop-name">{stop.name}</strong>
                    <span className="yamen-tour__stop-func">{stop.function}</span>
                    <span className="yamen-tour__stop-zone">{stop.zone}</span>
                    <span className="yamen-tour__stop-meter">
                      <i style={{ width: `${stop.publicness}%` }} />
                    </span>
                    <small>{publicnessLabel(stop.publicness)}</small>
                  </button>
                )
              })}
            </div>
          </div>

          {activeStop ? (
            <div className="yamen-tour__detail">
              <div className="yamen-tour__detail-head">
                <p>{buildStopTitle(activeStop, activeSite.stops.findIndex((stop) => stop.id === activeStop.id))}</p>
                <h5>{activeStop.threshold}</h5>
              </div>

              <div className="yamen-tour__detail-grid">
                <article>
                  <span>空间角色</span>
                  <strong>{activeStop.function}</strong>
                  <p>{activeStop.detail}</p>
                </article>
                <article>
                  <span>礼制信号</span>
                  <strong>{activeStop.zone}</strong>
                  <p>{activeStop.ritual_signal}</p>
                </article>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="yamen-tour__aside">
          {activeImage ? (
            <figure className="yamen-tour__media">
              <img src={activeImage.src} alt={activeImage.alt} loading="lazy" decoding="async" />
            </figure>
          ) : null}

          <div className="yamen-tour__site-meta">
            <div>
              <span>样本县衙</span>
              <strong>{activeSite.archive.name}</strong>
            </div>
            <div>
              <span>时代 / 地域</span>
              <strong>{`${activeSite.archive.dynasty} · ${activeSite.archive.province}`}</strong>
            </div>
            <div>
              <span>轴线尺度</span>
              <strong>
                {`${formatMeters(hierarchyRecord?.footprint_length_m)} × ${formatMeters(
                  hierarchyRecord?.footprint_width_m,
                )}`}
              </strong>
            </div>
            <div>
              <span>主厅节点</span>
              <strong>{hierarchyRecord?.main_halls.join(' / ') ?? '待补'}</strong>
            </div>
          </div>

          <div className="yamen-tour__site-story">
            <p>{activeSite.archive.intro_long}</p>
            <p>{activeSite.archive.story}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
