import React, { useEffect, useMemo, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAP_SOURCE_NOTE } from '../config/map'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  RiskMapProperties,
  RiskSummary,
} from '../types/data'
import { loadBuildingsGeoJson, loadRiskMapGeoJson, loadRiskSummary } from '../utils/dataLoader'
import { createStageMap, ensurePaperOverlay } from '../utils/mapScene'

const COLOR_GUOBAO = '#C9A84C'
const COLOR_CONTEXT = '#B8AA8E'
const COLOR_MEDIUM = '#D4A373'
const COLOR_HIGH = '#B8472A'
const COLOR_CRITICAL = '#7A1A0A'

interface EnrichedRiskProperties extends RiskMapProperties {
  batch?: string
  is_guobao?: boolean
  province?: string
}

function getRiskTone(level: string) {
  if (level.includes('极高')) return COLOR_CRITICAL
  if (level.includes('高')) return COLOR_HIGH
  if (level.includes('中')) return COLOR_MEDIUM
  return '#6B8E6B'
}

export default function Chapter5() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const popupRef = useRef<mapboxgl.Popup | null>(null)

  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [geojson, setGeojson] = useState<GeoJsonFeatureCollection<EnrichedRiskProperties> | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadRiskSummary(), loadRiskMapGeoJson(), loadBuildingsGeoJson()])
      .then(([summaryData, riskGeojson, buildings]) => {
        if (!isMounted) return

        const buildingLookup = new Map<string, BuildingPointProperties>()
        buildings.features.forEach((feature) => {
          buildingLookup.set(feature.properties.name, feature.properties)
        })

        const enriched: GeoJsonFeatureCollection<EnrichedRiskProperties> = {
          type: 'FeatureCollection',
          features: riskGeojson.features.map((feature) => {
            const matched = buildingLookup.get(feature.properties.name)
            return {
              ...feature,
              properties: {
                ...feature.properties,
                batch: matched?.batch ?? '未定级',
                province: matched?.province ?? '',
                is_guobao: Boolean(matched?.batch && matched.batch.includes('批')),
              },
            }
          }),
        }

        setSummary(summaryData)
        setGeojson(enriched)
      })
      .catch(console.error)

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current || !geojson || mapRef.current) return

    const map = createStageMap({
      container: mapContainerRef.current,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: true,
    })

    map.on('load', () => {
      mapRef.current = map
      ensurePaperOverlay(map)

      map.addSource('risk-points', {
        type: 'geojson',
        data: geojson,
        cluster: true,
        clusterMaxZoom: 6,
        clusterRadius: 42,
      })

      map.addLayer({
        id: 'risk-clusters',
        type: 'circle',
        source: 'risk-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            'rgba(201, 168, 76, 0.72)',
            20,
            'rgba(212, 163, 115, 0.84)',
            60,
            'rgba(184, 71, 42, 0.88)',
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            18,
            20,
            28,
            60,
            38,
          ],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.92)',
        },
      })

      map.addLayer({
        id: 'risk-cluster-count',
        type: 'symbol',
        source: 'risk-points',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12,
        },
        paint: {
          'text-color': '#fff9ef',
        },
      })

      map.addLayer({
        id: 'risk-context',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['<', ['get', 'risk_score'], 50]],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'is_guobao'], true], 2.1, 1.6],
          'circle-color': ['case', ['==', ['get', 'is_guobao'], true], COLOR_GUOBAO, COLOR_CONTEXT],
          'circle-opacity': ['case', ['==', ['get', 'is_guobao'], true], 0.28, 0.18],
        },
      })

      map.addLayer({
        id: 'risk-medium',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 50], ['<', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 50, 4, 69.9, 8],
          'circle-color': COLOR_MEDIUM,
          'circle-opacity': 0.42,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.76)',
        },
      })

      map.addLayer({
        id: 'risk-focus-halo',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 70, 14, 100, 30],
          'circle-color': COLOR_HIGH,
          'circle-opacity': 0.16,
          'circle-blur': 0.7,
        },
      })

      map.addLayer({
        id: 'risk-focus',
        type: 'circle',
        source: 'risk-points',
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'risk_score'], 70]],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 70, 7, 100, 22],
          'circle-color': ['interpolate', ['linear'], ['get', 'risk_score'], 70, COLOR_HIGH, 100, COLOR_CRITICAL],
          'circle-opacity': 0.88,
          'circle-stroke-width': 1.4,
          'circle-stroke-color': 'rgba(255, 248, 238, 0.95)',
        },
      })

      const setPointer = (cursor: string) => {
        map.getCanvas().style.cursor = cursor
      }

      ;['risk-clusters', 'risk-medium', 'risk-focus'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => setPointer('pointer'))
        map.on('mouseleave', layerId, () => setPointer(''))
      })

      popupRef.current = new mapboxgl.Popup({
        closeButton: true,
        closeOnClick: true,
        className: 'custom-popup',
        maxWidth: '320px',
      })

      const openPopup = (event: mapboxgl.MapLayerMouseEvent) => {
        if (!event.features || event.features.length === 0) return

        const feature = event.features[0]
        if (feature.geometry.type !== 'Point') return
        const props = feature.properties as EnrichedRiskProperties
        const coordinates = [...feature.geometry.coordinates] as [number, number]

        while (Math.abs(event.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += event.lngLat.lng > coordinates[0] ? 360 : -360
        }

        const riskColor = props.risk_score >= 85 ? COLOR_CRITICAL : props.risk_score >= 70 ? COLOR_HIGH : COLOR_MEDIUM
        const html = `
          <div style="font-family: var(--font-sans); color: var(--text-primary); line-height: 1.6;">
            <div style="font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: ${riskColor}; margin-bottom: 0.35rem;">
              ${props.risk_level || '风险样本'}
            </div>
            <h3 style="margin: 0 0 0.5rem 0; font-size: 1.05rem; color: var(--title-gold); font-family: var(--font-serif);">
              ${props.name || ''}
            </h3>
            <div style="font-size: 0.84rem; color: var(--text-secondary);">
              <div>省份：${props.province || '未知'}</div>
              <div>朝代：${props.dynasty || '未知'} · ${props.bld_type || '类型未知'}</div>
              <div>建材：${props.material || '未知'} · 气候：${props.climate_zone || '未知'}</div>
              <div>定级：${props.batch || '未定级'}</div>
            </div>
            <div style="margin-top: 0.65rem; padding-top: 0.55rem; border-top: 1px solid rgba(61, 43, 31, 0.08); font-size: 0.86rem;">
              综合风险指数：<strong style="color: ${riskColor}; font-size: 1rem;">${props.risk_score.toFixed(1)}</strong>
            </div>
          </div>
        `

        popupRef.current?.setLngLat(coordinates).setHTML(html).addTo(map)
      }

      map.on('click', 'risk-medium', openPopup)
      map.on('click', 'risk-focus', openPopup)

      map.on('click', 'risk-clusters', (event) => {
        const clusterFeature = event.features?.[0]
        const clusterId = clusterFeature?.properties?.cluster_id
        if (!clusterFeature || (typeof clusterId !== 'number' && typeof clusterId !== 'string')) return

        const source = map.getSource('risk-points') as mapboxgl.GeoJSONSource & {
          getClusterExpansionZoom?: (clusterId: number | string, callback: (error: Error | null, zoom: number) => void) => void
        }

        source.getClusterExpansionZoom?.(clusterId, (error, zoom) => {
          if (error || !clusterFeature.geometry || clusterFeature.geometry.type !== 'Point') return
          const [lng, lat] = clusterFeature.geometry.coordinates as [number, number]
          map.easeTo({
            center: [lng, lat] as [number, number],
            zoom,
            duration: 600,
          })
        })
      })
    })

    return () => {
      popupRef.current?.remove()
      popupRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [geojson])

  const highRiskCount = useMemo(() => {
    return (summary?.level_counts?.['高风险'] ?? 0) + (summary?.level_counts?.['极高风险'] ?? 0)
  }, [summary])

  const orderedLevels = useMemo(() => {
    if (!summary) return []
    return ['极高风险', '高风险', '中风险', '低风险']
      .map((level) => ({ level, count: summary.level_counts?.[level] ?? 0 }))
      .filter((item) => item.count > 0)
  }, [summary])

  return (
    <section ref={containerRef} className="chapter-split">
      <div className="chapter-split__map">
        <div className="chapter-split__canvas">
          <div ref={mapContainerRef} className="chapter-stage-map" />
          <div className="chapter-stage-scrim chapter-stage-scrim--light" />

          <div className="chapter-floating-card chapter-floating-card--top glass-card" style={{ '--eyebrow-accent': 'var(--accent-gold)' } as React.CSSProperties}>
            <span className="chapter-panel-eyebrow">Chapter V · 风险前景</span>
            <h2>守护的未来</h2>
            <p>这一章不再平均对待所有建筑，而是直接把高风险遗存推到前景，让保护优先级先被看见。</p>
          </div>

          <div className="chapter-floating-card chapter-floating-card--bottom glass-card map-legend-panel">
            <h4>风险编码说明</h4>
            <div className="map-legend-items">
              <div className="map-legend-item">
                <span className="map-legend-swatch" style={{ background: COLOR_CONTEXT }} />
                <span>低风险与背景样本退到弱视觉层</span>
              </div>
              <div className="map-legend-item">
                <span className="map-legend-swatch" style={{ background: COLOR_MEDIUM }} />
                <span>中风险样本保持可读，但不抢主焦点</span>
              </div>
              <div className="map-legend-item">
                <span className="map-legend-swatch" style={{ background: COLOR_HIGH }} />
                <span>高 / 极高风险样本放大、着色并聚类控制重叠</span>
              </div>
            </div>
          </div>

          <div className="map-credit" style={{ left: 'auto', right: '1rem' }}>
            {MAP_SOURCE_NOTE}
          </div>
        </div>
      </div>

      <aside className="chapter-split__sidebar">
        {summary ? (
          <>
            <div className="chapter-sidebar-title">
              <span className="chapter-panel-eyebrow" style={{ '--eyebrow-accent': 'var(--accent-gold)' } as React.CSSProperties}>
                风险监测面板
              </span>
              <h3>保护优先级总览</h3>
              <p>左侧地图把空间风险前置，右侧面板负责把整体风险结构、最高风险建筑和分级数量解释清楚。</p>
            </div>

            <div className="chapter-stat-grid">
              <div className="chapter-stat-card">
                <strong className="data-red-gradient">{highRiskCount}</strong>
                <span>高 / 极高风险点位</span>
              </div>
              <div className="chapter-stat-card">
                <strong className="data-gold-gradient">{summary.avg_risk.toFixed(1)}</strong>
                <span>全国平均风险分</span>
              </div>
            </div>

            <div className="chapter-sidebar-section">
              <h4>分级结构</h4>
              <div className="chapter-bar-list">
                {orderedLevels.map(({ level, count }) => (
                  <div key={level} className="chapter-bar-row">
                    <span>{level}</span>
                    <div className="chapter-bar-track">
                      <div
                        className="chapter-bar-fill"
                        style={{
                          width: `${(count / (geojson?.features.length ?? 861)) * 100}%`,
                          background: getRiskTone(level),
                        }}
                      />
                    </div>
                    <strong style={{ color: getRiskTone(level) }}>{count}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="chapter-sidebar-section">
              <h4>风险最高样本</h4>
              <p style={{ marginBottom: '0.9rem' }}>
                {summary.max_risk_building
                  ? `当前风险最高建筑为 ${summary.max_risk_building}。`
                  : '下列样本在当前模型中属于最需要优先保护的一组。'}
              </p>
              <div className="chapter-ranking-list">
                {summary.top_10_risk.slice(0, 10).map((item, index) => (
                  <div
                    key={item.name}
                    className={`chapter-ranking-item ${index < 3 ? 'is-emphasis' : ''}`}
                  >
                    <div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{index + 1 < 10 ? `0${index + 1}` : index + 1}</div>
                      <strong>{item.name}</strong>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.province}</div>
                      <strong style={{ color: index < 3 ? COLOR_HIGH : 'var(--title-gold)' }}>{item.risk_score.toFixed(1)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div style={{ color: 'var(--text-muted)' }}>加载风险数据中...</div>
        )}
      </aside>
    </section>
  )
}
