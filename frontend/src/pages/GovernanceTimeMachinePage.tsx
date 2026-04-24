import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import YamenTimeMachine from '../components/visualizations/YamenTimeMachine'
import type {
  ChinaProvinceFeatureProperties,
  GeoJsonFeatureCollection,
  YamenTimeMachineData,
} from '../types/data'
import { loadChinaProvinceGeoJson, loadYamenTimeMachineData } from '../utils/dataLoader'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

function useProvinces() {
  const [provinces, setProvinces] = useState<GeoJsonFeatureCollection<ChinaProvinceFeatureProperties> | null>(null)

  useEffect(() => {
    let isMounted = true

    loadChinaProvinceGeoJson()
      .then((data) => {
        if (!isMounted) return
        setProvinces(data)
      })
      .catch(() => {
        if (!isMounted) return
        setProvinces(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return provinces
}

function useYamenTimeMachine() {
  const [data, setData] = useState<YamenTimeMachineData | null>(null)

  useEffect(() => {
    let isMounted = true

    loadYamenTimeMachineData()
      .then((payload) => {
        if (!isMounted) return
        setData(payload)
      })
      .catch(() => {
        if (!isMounted) return
        setData(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return data
}

export default function GovernanceTimeMachinePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const presentMode = isPresentPath(location.pathname)
  const backRoute =
    searchParams.get('from') || toModeRoute('/platform/governance-order', presentMode)
  const initialSiteId = searchParams.get('site') ?? ''
  const initialYear = searchParams.get('year')
  const initialTypeFilter = searchParams.get('type') ?? 'all'
  const initialStatusFilter = searchParams.get('status') ?? 'all'

  const provinces = useProvinces()
  const yamenTimeMachine = useYamenTimeMachine()
  const [activeSiteId, setActiveSiteId] = useState(initialSiteId)

  const fallbackSiteId = useMemo(() => {
    if (!yamenTimeMachine) return ''
    return yamenTimeMachine.records.find((record) => record.featured_site_ids?.includes('gov-neixiang-yamen'))?.site_id
      ?? yamenTimeMachine.records[0]?.site_id
      ?? ''
  }, [yamenTimeMachine])

  useEffect(() => {
    if (initialSiteId) {
      setActiveSiteId(initialSiteId)
      return
    }

    if (fallbackSiteId) {
      setActiveSiteId(fallbackSiteId)
    }
  }, [fallbackSiteId, initialSiteId])

  if (!provinces || !yamenTimeMachine || !activeSiteId) {
    return (
      <div className="governance-time-machine-page">
        <div className="governance-time-machine-page__head">
          <button type="button" className="governance-time-machine-page__back" onClick={() => navigate(backRoute)}>
            返回章节
          </button>
          <div>
            <p className="governance-time-machine-page__kicker">County Network Time Machine</p>
            <h1>县治网络时光机</h1>
          </div>
        </div>
        <div className="theme-story-loading">
          <span>Loading Government Map</span>
          <strong>正在加载全屏地图数据</strong>
        </div>
      </div>
    )
  }

  return (
    <div className="governance-time-machine-page">
      <div className="governance-time-machine-page__head">
        <button type="button" className="governance-time-machine-page__back" onClick={() => navigate(backRoute)}>
          返回章节
        </button>
        <div>
          <p className="governance-time-machine-page__kicker">County Network Time Machine</p>
          <h1>县治网络时光机</h1>
          <p className="governance-time-machine-page__desc">
            这是县衙官府页里的同一套装置，但在副页面里用更大尺寸单独展开，便于看点位、年份和事件联动。
          </p>
        </div>
      </div>

      <YamenTimeMachine
        data={yamenTimeMachine}
        provinces={provinces}
        activeSiteId={activeSiteId}
        onSelectSite={setActiveSiteId}
        expandLabel="返回章节"
        onExpand={() => navigate(backRoute)}
        initialYear={initialYear ? Number(initialYear) : undefined}
        initialTypeFilter={initialTypeFilter}
        initialStatusFilter={initialStatusFilter}
      />
    </div>
  )
}
