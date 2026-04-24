import React, { useEffect, useMemo, useState } from 'react'
import type {
  ArchiveItem,
  YamenHierarchyItem,
  YamenLayoutData,
  YamenTimeMachineData,
  YamenTourData,
  YamenTourSite,
  YamenTourStop,
} from '../../types/data'

interface YamenCountyTourProps {
  data: YamenTourData
  layout: YamenLayoutData
  archives: ArchiveItem[]
  hierarchy: YamenHierarchyItem[]
  timeMachineData: YamenTimeMachineData
  activeSiteId: string
  onSelectSite: (siteId: string) => void
}

type TimeMachineRecord = YamenTimeMachineData['records'][number]

interface ResolvedTourSite {
  id: string
  siteId: string
  archive: ArchiveItem | null
  hierarchyRecord?: YamenHierarchyItem
  selectedRecord: TimeMachineRecord | null
  title: string
  subtitle: string
  intro: string
  routeSummary: string
  transitionLabel: string
  imageIndex?: number
  stops: YamenTourStop[]
  metaProvince: string
  metaDynasty: string
  metaStory: string[]
  metaLabel: string
}

function formatMeters(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? `${Math.round(value)} m` : '待补'
}

function formatYear(year: number | null | undefined) {
  if (typeof year !== 'number') return '?'
  if (year < 0) return `前 ${Math.abs(year)}`
  return `${year}`
}

function formatYearRange(startYear: number | null | undefined, endYear: number | null | undefined) {
  return `${formatYear(startYear)} - ${typeof endYear === 'number' ? formatYear(endYear) : '未定'}`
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

function buildFallbackStops(layout: YamenLayoutData['yamen_layout']) {
  const publicnessValues = [100, 84, 72, 56, 38, 22, 10]

  return layout.map<YamenTourStop>((item, index) => ({
    id: `fallback-${index + 1}`,
    name: item.name,
    function: item.function,
    zone:
      index <= 1
        ? '礼制门序'
        : index <= 3
          ? '前朝理事'
          : index <= 4
            ? '后署管理'
            : index === 5
              ? '后宅'
              : '尾声空间',
    threshold:
      index === 0
        ? '城市与官署的第一道边界'
        : index === 1
          ? '由公开进入转为按礼制筛选进入'
          : index === 2
            ? '县权最公开的展示场'
            : index === 3
              ? '从审理转入日常行政'
              : index === 4
                ? '由外朝逐渐过渡到内部运转'
                : index === 5
                  ? '从官署体系进入居住层'
                  : '轴线尽端的情绪缓冲',
    publicness: publicnessValues[index] ?? 12,
    detail:
      index <= 1
        ? '这一段首先负责把城中来访者纳入秩序，门序让县衙成为一个有边界的治理系统。'
        : index <= 3
          ? '这一段是县衙处理政务、审案与行政执行的核心，空间公开性仍然很强。'
          : index <= 4
            ? '这一段开始把外部治理与内部运转区分开来，空间也变得更收敛。'
            : '这一段不再面向普通公众，而是把县衙转回真实官员与家属的生活场景。',
    ritual_signal:
      index <= 2
        ? '门序、轴线和视线集中共同强化了官署威仪'
        : index <= 4
          ? '空间由开放转向收拢，礼制开始内化为日常运行秩序'
          : '生活空间的出现提醒人们，县衙也是带有居住属性的地方治理建筑',
  }))
}

function buildFallbackTourSite(
  archive: ArchiveItem,
  hierarchyRecord: YamenHierarchyItem | undefined,
  layout: YamenLayoutData['yamen_layout'],
  selectedRecord: TimeMachineRecord | null,
): ResolvedTourSite {
  return {
    id: `fallback-${archive.id}`,
    siteId: selectedRecord?.site_id ?? archive.id,
    archive,
    hierarchyRecord,
    selectedRecord,
    title: `${archive.name}游览轴`,
    subtitle: `${archive.province}的县级治理空间样本`,
    intro:
      archive.intro_long ||
      `${archive.name}可作为县衙空间序列的代表样本。虽然细部资料不如内乡与平遥完整，但仍能通过中轴与门序看见县级治理建筑的典型结构。`,
    routeSummary:
      hierarchyRecord?.main_halls.length
        ? `主厅节点包括 ${hierarchyRecord.main_halls.join(' / ')}，前朝与后署关系清晰。`
        : '县衙通常沿中轴由外向内展开，前朝理事，后部转入内署与起居。',
    transitionLabel: '前朝公署 → 后部内宅',
    imageIndex: 0,
    stops: buildFallbackStops(layout),
    metaProvince: archive.province,
    metaDynasty: archive.dynasty,
    metaLabel: archive.name,
    metaStory: [archive.intro_long, archive.story].filter(Boolean),
  }
}

function buildGenericTourSite(
  record: TimeMachineRecord,
  layout: YamenLayoutData['yamen_layout'],
  hierarchyRecord?: YamenHierarchyItem,
): ResolvedTourSite {
  const stops = buildFallbackStops(layout)
  const locationLabel = record.present_location?.trim() || '历史治所位置待补'

  return {
    id: `generic-${record.site_id}`,
    siteId: record.site_id,
    archive: null,
    hierarchyRecord,
    selectedRecord: record,
    title: `${record.name}通用县衙游览`,
    subtitle: `${record.level}治理节点 · ${locationLabel}`,
    intro: `当前点位来自 ${record.source_ref}，时间范围为 ${formatYearRange(
      record.start_year,
      record.end_year,
    )}。它未必有完整单体档案，但仍可以借助项目里的县衙空间序列，把这类地方治理节点放回一条可步行的门序装置里观看。`,
    routeSummary:
      hierarchyRecord?.main_halls.length
        ? `可结合 ${hierarchyRecord.main_halls.join(' / ')} 这些主厅节点，理解它在礼制、审理和后署之间的空间转换。`
        : '沿通用县衙布局，从门序进入，再穿过审理空间，最后抵达后署与内宅。',
    transitionLabel: '门序礼制 → 审理执行 → 后署起居',
    stops,
    metaProvince: locationLabel,
    metaDynasty: record.dynasty,
    metaLabel: `${record.name} · ${record.level}`,
    metaStory: [
      `这一联动视图使用项目内已有的县衙平面逻辑，去解释 dataverse 县治点所承载的治理空间角色。`,
      `也就是说，当前看到的不只是一个地理点，而是一种能够在不同县治节点上反复出现的官署空间结构。`,
    ],
  }
}

export default function YamenCountyTour({
  data,
  layout,
  archives,
  hierarchy,
  timeMachineData,
  activeSiteId,
  onSelectSite,
}: YamenCountyTourProps) {
  const tourSites = useMemo(() => {
    const detailedByArchiveId = new Map(data.sites.map((site) => [site.archive_id, site]))

    return archives.map((archive) => {
      const hierarchyRecord = hierarchy.find((item) => item.name === archive.name)
      const selectedRecord =
        timeMachineData.records
          .filter((record) => record.featured_site_ids?.includes(archive.id))
          .sort((left, right) => {
            const endDiff = (right.end_year ?? -9999) - (left.end_year ?? -9999)
            if (endDiff !== 0) return endDiff
            return (right.start_year ?? -9999) - (left.start_year ?? -9999)
          })[0] ?? null
      const detailed = detailedByArchiveId.get(archive.id)

      const resolved: ResolvedTourSite = detailed
        ? {
            id: detailed.id,
            siteId: selectedRecord?.site_id ?? archive.id,
            archive,
            hierarchyRecord,
            selectedRecord,
            title: detailed.title,
            subtitle: detailed.subtitle,
            intro: detailed.intro,
            routeSummary: detailed.route_summary,
            transitionLabel: detailed.transition_label,
            imageIndex: detailed.image_index,
            stops: detailed.stops,
            metaProvince: archive.province,
            metaDynasty: archive.dynasty,
            metaLabel: archive.name,
            metaStory: [archive.intro_long, archive.story].filter(Boolean),
          }
        : buildFallbackTourSite(archive, hierarchyRecord, layout.yamen_layout, selectedRecord)

      return resolved
    })
  }, [archives, data.sites, hierarchy, layout.yamen_layout, timeMachineData.records])

  const archiveById = useMemo(
    () => new Map(archives.map((archive) => [archive.id, archive])),
    [archives],
  )

  const activeRecord = useMemo(
    () => timeMachineData.records.find((record) => record.site_id === activeSiteId) ?? null,
    [activeSiteId, timeMachineData.records],
  )

  const activeArchiveId = activeRecord?.featured_site_ids?.find((id) => archiveById.has(id)) ?? null
  const activeArchiveSite = tourSites.find((site) => site.archive?.id === activeArchiveId) ?? null
  const genericHierarchyRecord = activeRecord
    ? hierarchy.find((item) => item.name === activeRecord.name)
    : undefined
  const activeSite =
    activeArchiveSite ??
    (activeRecord ? buildGenericTourSite(activeRecord, layout.yamen_layout, genericHierarchyRecord) : null) ??
    tourSites[0] ??
    null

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
    activeSite.archive?.images[activeSite.imageIndex ?? 0] ?? activeSite.archive?.images[0] ?? null
  const hierarchyRecord = activeSite.hierarchyRecord
  const selectionMeta = activeSite.selectedRecord
    ? `${activeSite.selectedRecord.level} · ${formatYearRange(
        activeSite.selectedRecord.start_year,
        activeSite.selectedRecord.end_year,
      )}`
    : '档案样本'

  return (
    <div className="yamen-tour">
      <div className="yamen-tour__head">
        <div className="yamen-tour__copy">
          <p className="yamen-tour__kicker">Installation · County Yamen Tour</p>
          <h4 className="yamen-tour__title">县衙游览</h4>
          <p className="yamen-tour__desc">
            现在县衙游览不只接已建档的样本县衙。地图里点到任何一个县治节点，这里都会切换到对应对象；有档案的显示实证县衙，没有档案的则显示通用县衙空间解释。
          </p>
        </div>

        <div className="yamen-tour__selection">
          <span>当前联动点位</span>
          <strong>{activeSite.metaLabel}</strong>
          <em>{selectionMeta}</em>
        </div>

        <div className="yamen-tour__site-tabs" role="tablist" aria-label="县衙样本切换">
          {tourSites.map((site) => {
            const isActive = site.siteId === activeSiteId || site.archive?.id === activeArchiveId
            return (
              <button
                key={site.archive?.id ?? site.id}
                type="button"
                className={`yamen-tour__site-tab${isActive ? ' is-active' : ''}`}
                onClick={() => onSelectSite(site.siteId)}
              >
                <span>{site.archive?.name ?? site.metaLabel}</span>
                <strong>{site.archive?.province ?? site.metaProvince}</strong>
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
              <span>{activeSite.transitionLabel}</span>
              <strong>{activeSite.routeSummary}</strong>
            </div>

            <div className="yamen-tour__track" role="list" aria-label={`${activeSite.metaLabel}空间节点`}>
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
          ) : (
            <div className="yamen-tour__media yamen-tour__media--placeholder">
              <strong>{activeSite.metaLabel}</strong>
              <p>
                当前点位没有接入单体图片，页面改为使用通用县衙空间序列来解释这类治理节点的礼制入口、审理空间和后署关系。
              </p>
            </div>
          )}

          <div className="yamen-tour__site-meta">
            <div>
              <span>联动对象</span>
              <strong>{activeSite.metaLabel}</strong>
            </div>
            <div>
              <span>时段 / 地域</span>
              <strong>{`${activeSite.metaDynasty} · ${activeSite.metaProvince}`}</strong>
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
              <strong>{hierarchyRecord?.main_halls.join(' / ') ?? '通用县衙布局'}</strong>
            </div>
          </div>

          <div className="yamen-tour__site-story">
            {activeSite.metaStory.map((paragraph, index) => (
              <p key={`${activeSite.id}-${index}`}>{paragraph}</p>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
