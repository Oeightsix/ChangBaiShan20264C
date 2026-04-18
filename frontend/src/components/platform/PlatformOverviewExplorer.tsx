import React, { useEffect, useMemo, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
} from '../visualizations/DenseCharts'
import { TYPE_COLORS } from '../../config/map'
import type {
  BuildingPointProperties,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  RiskMapProperties,
} from '../../types/data'
import { loadBuildingsGeoJson, loadRiskMapGeoJson } from '../../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../../utils/mapScene'

interface ExplorerBuildingProperties extends BuildingPointProperties {
  risk_score?: number
  risk_level?: string
  priority_score?: number
  priority_level?: string
  irreplaceability_score?: number
}

interface ProvinceProfile {
  name: string
  count: number
  center: [number, number]
  bounds: [number, number, number, number]
  avgRisk: number
  highRiskCount: number
  earliestYear: number | null
  dominantType: string
  typeCounts: Array<{ label: string; value: number }>
  dynastyCounts: Array<{ label: string; value: number }>
  materialCounts: Array<{ label: string; value: number }>
  topBuildings: ExplorerBuildingProperties[]
}

function getCoordinates(
  feature: GeoJsonFeature<ExplorerBuildingProperties>,
): [number, number] | null {
  if (feature.geometry.type !== 'Point') return null
  const [lng, lat] = feature.geometry.coordinates
  if (typeof lng !== 'number' || typeof lat !== 'number') return null
  return [lng, lat]
}

function rankCounts(values: string[]) {
  return Array.from(
    values.reduce((map, value) => {
      const key = value || '待补充'
      map.set(key, (map.get(key) ?? 0) + 1)
      return map
    }, new Map<string, number>()),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value }))
}

function toRiskLookup(
  collection: GeoJsonFeatureCollection<RiskMapProperties>,
) {
  const lookup = new Map<string, RiskMapProperties>()
  collection.features.forEach((feature) => {
    const props = feature.properties
    if (!props?.name) return
    lookup.set(`${props.name}__${props.province ?? ''}`, props)
  })
  return lookup
}

function mergeFeatures(
  buildings: GeoJsonFeatureCollection<BuildingPointProperties>,
  riskLookup: Map<string, RiskMapProperties>,
): GeoJsonFeatureCollection<ExplorerBuildingProperties> {
  return {
    type: 'FeatureCollection',
    features: buildings.features
      .map((feature) => {
        const key = `${feature.properties.name}__${feature.properties.province ?? ''}`
        const risk = riskLookup.get(key)
        return {
          ...feature,
          properties: {
            ...feature.properties,
            risk_score: risk?.risk_score,
            risk_level: risk?.risk_level,
            priority_score: risk?.priority_score,
            priority_level: risk?.priority_level,
            irreplaceability_score: risk?.irreplaceability_score,
          },
        }
      })
      .filter((feature) => feature.geometry.type === 'Point') as GeoJsonFeature<ExplorerBuildingProperties>[],
  }
}

function buildProvinceProfiles(
  collection: GeoJsonFeatureCollection<ExplorerBuildingProperties>,
) {
  const grouped = new Map<string, GeoJsonFeature<ExplorerBuildingProperties>[]>()

  collection.features.forEach((feature) => {
    const province = feature.properties.province || '待补充省份'
    const bucket = grouped.get(province) ?? []
    bucket.push(feature)
    grouped.set(province, bucket)
  })

  const profiles: ProvinceProfile[] = Array.from(grouped.entries()).map(([name, features]) => {
    const coords = features.map((feature) => getCoordinates(feature)).filter((item): item is [number, number] => Boolean(item))
    const lngs = coords.map((item) => item[0])
    const lats = coords.map((item) => item[1])
    const center: [number, number] = [
      lngs.reduce((sum, value) => sum + value, 0) / Math.max(lngs.length, 1),
      lats.reduce((sum, value) => sum + value, 0) / Math.max(lats.length, 1),
    ]

    const bounds: [number, number, number, number] = [
      Math.min(...lngs),
      Math.min(...lats),
      Math.max(...lngs),
      Math.max(...lats),
    ]

    const riskScores = features
      .map((feature) => feature.properties.risk_score)
      .filter((value): value is number => typeof value === 'number')
    const highRiskCount = riskScores.filter((value) => value >= 70).length
    const avgRisk = riskScores.length
      ? riskScores.reduce((sum, value) => sum + value, 0) / riskScores.length
      : 0

    const typeCounts = rankCounts(features.map((feature) => feature.properties.bld_type))
    const dynastyCounts = rankCounts(features.map((feature) => feature.properties.dynasty))
    const materialCounts = rankCounts(features.map((feature) => feature.properties.material || '待补充'))
    const earliestYear = features
      .map((feature) => feature.properties.year_start)
      .filter((value): value is number => typeof value === 'number')
      .sort((a, b) => a - b)[0] ?? null

    const topBuildings = [...features]
      .sort(
        (a, b) =>
          (b.properties.priority_score ?? b.properties.risk_score ?? 0) -
          (a.properties.priority_score ?? a.properties.risk_score ?? 0),
      )
      .slice(0, 8)
      .map((feature) => feature.properties)

    return {
      name,
      count: features.length,
      center,
      bounds,
      avgRisk,
      highRiskCount,
      earliestYear,
      dominantType: typeCounts[0]?.label ?? '待补充',
      typeCounts,
      dynastyCounts,
      materialCounts,
      topBuildings,
    }
  })

  return profiles.sort((a, b) => b.count - a.count)
}

function formatYear(year: number | null) {
  if (year === null || Number.isNaN(year)) return '待补充'
  return year > 0 ? `${Math.round(year)} 年` : `公元前 ${Math.abs(Math.round(year))} 年`
}

export default function PlatformOverviewExplorer() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const popupRef = useRef<mapboxgl.Popup | null>(null)
  const [collection, setCollection] = useState<GeoJsonFeatureCollection<ExplorerBuildingProperties> | null>(null)
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<string>('全部')
  const [selectedBuilding, setSelectedBuilding] = useState<ExplorerBuildingProperties | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadRiskMapGeoJson()])
      .then(([buildings, riskMap]) => {
        if (!isMounted) return
        const merged = mergeFeatures(buildings, toRiskLookup(riskMap))
        setCollection(merged)
      })
      .catch(() => {
        if (!isMounted) return
        setCollection(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const provinceProfiles = useMemo(
    () => (collection ? buildProvinceProfiles(collection) : []),
    [collection],
  )

  const provinceGeoJson = useMemo<GeoJsonFeatureCollection<{ name: string; count: number; avgRisk: number }>>(
    () => ({
      type: 'FeatureCollection',
      features: provinceProfiles.map((province) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: province.center,
        },
        properties: {
          name: province.name,
          count: province.count,
          avgRisk: province.avgRisk,
        },
      })),
    }),
    [provinceProfiles],
  )

  const typeOptions = useMemo(
    () => ['全部', ...rankCounts(collection?.features.map((feature) => feature.properties.bld_type) ?? []).map((item) => item.label)],
    [collection],
  )

  const filteredFeatures = useMemo(() => {
    if (!collection) return []
    return collection.features.filter((feature) => {
      const matchesProvince = selectedProvince ? feature.properties.province === selectedProvince : true
      const matchesType = selectedType === '全部' ? true : feature.properties.bld_type === selectedType
      return matchesProvince && matchesType
    })
  }, [collection, selectedProvince, selectedType])

  const activeProvinceProfile = useMemo(
    () => provinceProfiles.find((province) => province.name === selectedProvince) ?? null,
    [provinceProfiles, selectedProvince],
  )

  const activeTypeCounts = useMemo(
    () => rankCounts(filteredFeatures.map((feature) => feature.properties.bld_type)).slice(0, 6),
    [filteredFeatures],
  )

  const activeDynastyCounts = useMemo(
    () => rankCounts(filteredFeatures.map((feature) => feature.properties.dynasty)).slice(0, 8),
    [filteredFeatures],
  )

  const activeMaterialCounts = useMemo(
    () => rankCounts(filteredFeatures.map((feature) => feature.properties.material || '待补充')).slice(0, 6),
    [filteredFeatures],
  )

  const activeTopBuildings = useMemo(
    () =>
      [...filteredFeatures]
        .sort(
          (a, b) =>
            (b.properties.priority_score ?? b.properties.risk_score ?? 0) -
            (a.properties.priority_score ?? a.properties.risk_score ?? 0),
        )
        .slice(0, 8)
        .map((feature) => feature.properties),
    [filteredFeatures],
  )

  const activeAvgRisk = useMemo(() => {
    const values = filteredFeatures
      .map((feature) => feature.properties.risk_score)
      .filter((value): value is number => typeof value === 'number')
    if (!values.length) return 0
    return values.reduce((sum, value) => sum + value, 0) / values.length
  }, [filteredFeatures])

  const activeHighRisk = useMemo(
    () =>
      filteredFeatures.filter((feature) => {
        const risk = feature.properties.risk_score ?? 0
        return risk >= 70
      }).length,
    [filteredFeatures],
  )

  const activeEarliestYear = useMemo(() => {
    const years = filteredFeatures
      .map((feature) => feature.properties.year_start)
      .filter((value): value is number => typeof value === 'number')
      .sort((a, b) => a - b)
    return years[0] ?? null
  }, [filteredFeatures])

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = createStageMap({
      container: mapContainerRef.current,
      center: [104.5, 35],
      zoom: 3.4,
      attributionControl: true,
    })

    mapRef.current = map

    map.on('load', () => {
      ensurePaperOverlay(map)

      map.addSource('platform-overview-provinces', {
        type: 'geojson',
        data: provinceGeoJson,
      })

      map.addSource('platform-overview-buildings', {
        type: 'geojson',
        data: collection ?? { type: 'FeatureCollection', features: [] },
      })

      map.addLayer({
        id: 'platform-overview-context',
        type: 'circle',
        source: 'platform-overview-buildings',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 2.2, 7, 5.5],
          'circle-color': 'rgba(122,92,62,0.62)',
          'circle-opacity': 0.1,
        },
      })

      map.addLayer({
        id: 'platform-overview-focus',
        type: 'circle',
        source: 'platform-overview-buildings',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'risk_score'], 0],
            0,
            3,
            70,
            6,
            90,
            9,
          ],
          'circle-color': [
            'match',
            ['get', 'bld_type'],
            '民居',
            TYPE_COLORS['民居'],
            '官府',
            TYPE_COLORS['官府'],
            '皇宫',
            TYPE_COLORS['皇宫'],
            '桥梁',
            TYPE_COLORS['桥梁'],
            '#9C7A4F',
          ],
          'circle-stroke-color': 'rgba(255,251,241,0.94)',
          'circle-stroke-width': 1.1,
          'circle-opacity': 0.55,
        },
      })

      map.addLayer({
        id: 'platform-overview-province-bubbles',
        type: 'circle',
        source: 'platform-overview-provinces',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 10, 10, 100, 26],
          'circle-color': '#C9A84C',
          'circle-opacity': 0.82,
          'circle-stroke-color': 'rgba(255,251,241,0.95)',
          'circle-stroke-width': 2,
        },
      })

      map.addLayer({
        id: 'platform-overview-province-labels',
        type: 'symbol',
        source: 'platform-overview-provinces',
        layout: {
          'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'count']]],
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Regular'],
          'text-size': 11,
          'text-offset': [0, 1.4],
          'text-anchor': 'top',
        },
        paint: {
          'text-color': '#5B4632',
          'text-halo-color': 'rgba(255,251,241,0.95)',
          'text-halo-width': 1.2,
        },
      })

      map.on('click', 'platform-overview-province-bubbles', (event) => {
        const clickedProvince = event.features?.[0]?.properties?.name
        if (typeof clickedProvince === 'string') {
          setSelectedProvince(clickedProvince)
          setSelectedBuilding(null)
        }
      })

      map.on('click', 'platform-overview-focus', (event) => {
        const feature = event.features?.[0]
        if (!feature || feature.geometry.type !== 'Point') return

        const props = feature.properties as ExplorerBuildingProperties
        setSelectedProvince(props.province ?? null)
        setSelectedBuilding(props)

        popupRef.current?.remove()
        popupRef.current = new mapboxgl.Popup({
          closeButton: false,
          offset: 16,
          className: 'platform-map-popup',
        })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(
            `<div class="platform-map-popup__body">
              <strong>${props.name ?? '未命名建筑'}</strong>
              <span>${props.province ?? '待补充省份'} · ${props.bld_type ?? '待补充类型'}</span>
              <p>${props.dynasty ?? '年代待补充'} · ${props.material ?? '材料待补充'}</p>
              <small>风险 ${typeof props.risk_score === 'number' ? props.risk_score.toFixed(1) : '待评估'}</small>
            </div>`,
          )
          .addTo(map)
      })

      ;['platform-overview-province-bubbles', 'platform-overview-focus'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = ''
        })
      })
    })

    return () => {
      popupRef.current?.remove()
      map.remove()
      mapRef.current = null
    }
  }, [collection, provinceGeoJson])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const syncData = () => {
      const provinceSource = map.getSource('platform-overview-provinces') as mapboxgl.GeoJSONSource | undefined
      provinceSource?.setData(provinceGeoJson)

      const buildingSource = map.getSource('platform-overview-buildings') as mapboxgl.GeoJSONSource | undefined
      buildingSource?.setData(collection ?? { type: 'FeatureCollection', features: [] })
    }

    if (map.isStyleLoaded()) {
      syncData()
    } else {
      map.once('load', syncData)
    }
  }, [collection, provinceGeoJson])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.getLayer('platform-overview-focus')) return

    const filters: mapboxgl.Expression = [
      'all',
      ...(selectedProvince ? ([['==', ['get', 'province'], selectedProvince]] as mapboxgl.Expression[]) : []),
      ...(selectedType !== '全部' ? ([['==', ['get', 'bld_type'], selectedType]] as mapboxgl.Expression[]) : []),
    ] as unknown as mapboxgl.Expression

    map.setFilter('platform-overview-focus', filters)
    map.setPaintProperty(
      'platform-overview-focus',
      'circle-opacity',
      selectedProvince ? 0.9 : 0.58,
    )
    map.setPaintProperty(
      'platform-overview-province-bubbles',
      'circle-opacity',
      selectedProvince ? 0.26 : 0.82,
    )
  }, [selectedProvince, selectedType])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!selectedProvince) {
      popupRef.current?.remove()
      map.flyTo({ center: [104.5, 35], zoom: 3.4, essential: true })
      return
    }

    const province = provinceProfiles.find((item) => item.name === selectedProvince)
    if (!province) return

    const [minLng, minLat, maxLng, maxLat] = province.bounds
    if (minLng === maxLng || minLat === maxLat) {
      map.flyTo({ center: province.center, zoom: 6.2, essential: true })
      return
    }

    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      {
        padding: { top: 80, right: 360, bottom: 80, left: 80 },
        maxZoom: 7.2,
        duration: 1200,
      },
    )
  }, [provinceProfiles, selectedProvince])

  return (
    <section className="platform-overview-explorer">
      <div className="platform-overview-head">
        <div>
          <span className="platform-section-kicker">Interactive Map</span>
          <h2>全国地图总览</h2>
          <p>
            默认从全国尺度查看四类建筑的空间分布。点击省份气泡后，地图会切换到省域模式，并联动右侧的类型、朝代、材料和风险图表。
          </p>
        </div>

        <div className="platform-overview-actions">
          <button type="button" className="platform-secondary-link platform-button-reset" onClick={() => setSelectedProvince(null)}>
            返回全国
          </button>
          <button type="button" className="platform-secondary-link platform-button-reset" onClick={() => setSelectedType('全部')}>
            清除类型筛选
          </button>
        </div>
      </div>

      <div className="platform-overview-layout">
        <div className="platform-overview-map-panel">
          <div className="platform-overview-map-toolbar">
            <div>
              <span>{selectedProvince ? '省域模式' : '全国模式'}</span>
              <strong>{selectedProvince ?? '中国古代建筑空间总览'}</strong>
            </div>
            <p>{selectedProvince ? '点击建筑点可查看样本详情' : '点击省份气泡进入省域详情'}</p>
          </div>
          <div ref={mapContainerRef} className="platform-overview-map-canvas" />
        </div>

        <aside className="platform-overview-sidepanel">
          <div className="platform-overview-summary-card">
            <span>当前范围</span>
            <strong>{selectedProvince ?? '全国样本'}</strong>
            <div className="platform-overview-metrics">
              <div>
                <small>样本数量</small>
                <strong>{selectedProvince ? activeProvinceProfile?.count ?? 0 : filteredFeatures.length}</strong>
              </div>
              <div>
                <small>高风险样本</small>
                <strong>{selectedProvince ? activeProvinceProfile?.highRiskCount ?? 0 : activeHighRisk}</strong>
              </div>
              <div>
                <small>平均风险</small>
                <strong>{(selectedProvince ? activeProvinceProfile?.avgRisk ?? 0 : activeAvgRisk).toFixed(1)}</strong>
              </div>
              <div>
                <small>主导类型</small>
                <strong>{selectedProvince ? activeProvinceProfile?.dominantType ?? '待补充' : activeTypeCounts[0]?.label ?? '待补充'}</strong>
              </div>
              <div>
                <small>时间起点</small>
                <strong>{formatYear(selectedProvince ? activeProvinceProfile?.earliestYear ?? null : activeEarliestYear)}</strong>
              </div>
              <div>
                <small>覆盖省份</small>
                <strong>{provinceProfiles.length}</strong>
              </div>
            </div>
          </div>

          <div className="platform-filter-group">
            <span>类型筛选</span>
            <div className="platform-filter-chips">
              {typeOptions.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`platform-filter-chip${selectedType === type ? ' is-active' : ''}`}
                  onClick={() => setSelectedType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="platform-filter-group">
            <span>省份快捷入口</span>
            <div className="platform-province-list">
              {provinceProfiles.slice(0, 12).map((province) => (
                <button
                  key={province.name}
                  type="button"
                  className={`platform-province-item${selectedProvince === province.name ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedProvince(province.name)
                    setSelectedBuilding(null)
                  }}
                >
                  <strong>{province.name}</strong>
                  <span>{province.count} 处样本</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <div className="platform-overview-chart-grid">
        <ChartCard
          eyebrow="Type Structure"
          title={selectedProvince ? `${selectedProvince} 的类型构成` : '全国类型构成'}
          description="按当前地图范围统计四类建筑的样本数量。"
          accent="var(--accent-blue)"
        >
          <HorizontalBarRankChart
            items={activeTypeCounts.map((item) => ({
              label: item.label,
              value: item.value,
            }))}
            accent="#2D5F8A"
          />
        </ChartCard>

        <ChartCard
          eyebrow="Dynasty Spread"
          title={selectedProvince ? `${selectedProvince} 的朝代分布` : '全国朝代分布'}
          description="当前范围内样本最集中的朝代层次。"
          accent="var(--accent-red)"
        >
          <LollipopChart items={activeDynastyCounts.map((item) => ({ label: item.label, value: item.value }))} color="#B8472A" />
        </ChartCard>

        <ChartCard
          eyebrow="Material Profile"
          title={selectedProvince ? `${selectedProvince} 的材料构成` : '全国材料构成'}
          description="材料类型是后续做营造科学和气候适应分析的重要入口。"
          accent="var(--accent-brown)"
        >
          <HorizontalBarRankChart
            items={activeMaterialCounts.map((item) => ({ label: item.label, value: item.value }))}
            accent="#9C7A4F"
          />
        </ChartCard>

        <ChartCard
          eyebrow="Risk Table"
          title={selectedProvince ? `${selectedProvince} 的重点样本` : '全国重点样本'}
          description="按风险与优先级排序的样本清单，可直接继续挂接到详情页。"
          accent="var(--accent-gold)"
        >
          <DataTable
            columns={[
              { key: 'name', label: '建筑' },
              { key: 'type', label: '类型' },
              { key: 'dynasty', label: '朝代' },
              { key: 'risk', label: '风险', align: 'right' },
            ]}
            rows={activeTopBuildings.map((item) => ({
              name: <strong>{item.name}</strong>,
              type: item.bld_type,
              dynasty: item.dynasty,
              risk: typeof item.risk_score === 'number' ? item.risk_score.toFixed(1) : '待评估',
            }))}
          />
        </ChartCard>
      </div>

      <div className="platform-overview-bottom">
        <div className="platform-overview-highlight">
          <span className="platform-card-kicker">Focused Sample</span>
          <h3>{selectedBuilding?.name ?? activeTopBuildings[0]?.name ?? '点击地图中的建筑点查看详情'}</h3>
          <p>
            {selectedBuilding
              ? `${selectedBuilding.province ?? '待补充省份'} · ${selectedBuilding.bld_type ?? '待补充类型'} · ${selectedBuilding.dynasty ?? '待补充朝代'}`
              : '当前没有选中具体建筑。你可以先点击地图上的省份，再点击点位样本。'}
          </p>
          <div className="platform-overview-highlight-meta">
            <span>材料：{selectedBuilding?.material ?? activeTopBuildings[0]?.material ?? '待补充'}</span>
            <span>风险：{typeof (selectedBuilding?.risk_score ?? activeTopBuildings[0]?.risk_score) === 'number' ? (selectedBuilding?.risk_score ?? activeTopBuildings[0]?.risk_score ?? 0).toFixed(1) : '待评估'}</span>
            <span>优先级：{selectedBuilding?.priority_level ?? activeTopBuildings[0]?.priority_level ?? '待评估'}</span>
          </div>
        </div>

        <div className="platform-overview-next">
          <span className="platform-card-kicker">Next Reading</span>
          <h3>从地图总览继续进入专题页面</h3>
          <p>总览页负责帮用户找到空间入口，真正的叙事深挖仍然由后面的专题页承担。</p>
        </div>
      </div>
    </section>
  )
}
