import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN, CHINA_CENTER, CHINA_ZOOM, MAP_STYLE } from '../config/map'

// @ts-ignore
mapboxgl.accessToken = MAPBOX_TOKEN

// Config colors
const COLOR_GUOBAO = '#C9A84C'
const COLOR_UNCLASSIFIED = '#A0A0A0'
const COLOR_HIGH_RISK = '#B8472A' // 红色边框

interface RiskSummary {
  avg_risk: number
  level_counts: Record<string, number>
  top_10_risk: { name: string, risk_score: number, province: string }[]
}

export default function Chapter5() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const popupRef = useRef<mapboxgl.Popup | null>(null)

  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [geojson, setGeojson] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      fetch('/data/chapter5/risk_summary.json').then(r => r.json()),
      fetch('/data/chapter5/risk_map.geojson').then(r => r.json()),
      fetch('/data/buildings_points.geojson').then(r => r.json()) // for batch info
    ]).then(([s, riskJson, bldJson]) => {
      setSummary(s)

      // Merge batch info from buildings_points
      const batchMap = new Map()
      bldJson.features.forEach((f: any) => {
        batchMap.set(f.properties.name, f.properties.batch)
      })

      const enrichedFeatures = riskJson.features.map((f: any) => {
        const batch = batchMap.get(f.properties.name)
        f.properties.batch = batch || '未定级'
        f.properties.is_guobao = batch && batch.includes('批') ? true : false
        return f
      })

      setGeojson({ type: 'FeatureCollection', features: enrichedFeatures })

    }).catch(console.error)
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current || !geojson || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLE as mapboxgl.StyleSpecification,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: true,
      attributionControl: false,
    })

    map.on('load', () => {
      mapRef.current = map

      map.addSource('risk-points', { type: 'geojson', data: geojson })

      // 添加阴影或背景增加立体感
      map.addLayer({
        id: 'risk-shadow',
        type: 'circle',
        source: 'risk-points',
        paint: {
          'circle-radius': [
            'interpolate', ['linear'], ['get', 'risk_score'],
            0, 3,
            100, 18
          ],
          'circle-color': '#000',
          'circle-opacity': 0.1,
          'circle-translate': [2, 2]
        }
      })

      // 主点渲染
      map.addLayer({
        id: 'risk-circles',
        type: 'circle',
        source: 'risk-points',
        paint: {
          // 半径按 risk_score 比例 (0-100) -> 3px 到 18px
          'circle-radius': [
            'interpolate', ['linear'], ['get', 'risk_score'],
            0, 3,
            100, 18
          ],
          // 颜色按国保或未定级
          'circle-color': [
            'case',
            ['==', ['get', 'is_guobao'], true], COLOR_GUOBAO,
            COLOR_UNCLASSIFIED
          ],
          'circle-opacity': 0.75,
          // 边框逻辑：高风险红框，普通图示隐形补色
          'circle-stroke-width': [
            'case',
            ['>=', ['get', 'risk_score'], 70], 2.5,
            0.5
          ],
          'circle-stroke-color': [
            'case',
            ['>=', ['get', 'risk_score'], 70], COLOR_HIGH_RISK,
            'rgba(255,255,255,0.4)'
          ]
        }
      })

      // hover cursor
      map.on('mouseenter', 'risk-circles', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'risk-circles', () => {
        map.getCanvas().style.cursor = ''
      })

      // Click to popup
      popupRef.current = new mapboxgl.Popup({
        closeButton: true,
        closeOnClick: true,
        className: 'custom-popup',
        maxWidth: '300px'
      })

      map.on('click', 'risk-circles', (e) => {
        if (!e.features || e.features.length === 0) return
        const props = e.features[0].properties
        const coords = (e.features[0].geometry as any).coordinates.slice()

        while (Math.abs(e.lngLat.lng - coords[0]) > 180) {
          coords[0] += e.lngLat.lng > coords[0] ? 360 : -360
        }

        const html = `
          <div style="font-family: var(--font-serif); color: var(--text-base);">
            <div style="font-size: 0.7rem; color: ${COLOR_GUOBAO}; letter-spacing: 0.1em; margin-bottom: 0.3rem">${props?.batch || ''}</div>
            <h3 style="margin: 0 0 0.5rem 0; font-size: 1.1rem; color: var(--title-gold);">${props?.name || ''}</h3>
            <div style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6;">
              <div>🕒 朝代：${props?.dynasty || '未知'}</div>
              <div>🧱 建材：${props?.material || ''} (${props?.bld_type || ''})</div>
              <div>🌧️ 气候：${props?.climate_zone || ''}</div>
              <div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid rgba(0,0,0,0.1);">
                🔥 综合风险指数：<strong style="color: ${(props?.risk_score ?? 0) >= 70 ? COLOR_HIGH_RISK : 'var(--text-base)'}; font-size: 1.1em">${(props?.risk_score ?? 0).toFixed(1)}</strong> <span style="font-size:0.75rem">(${props?.risk_level || ''})</span>
              </div>
            </div>
          </div>
        `

        popupRef.current!.setLngLat(coords as [number, number]).setHTML(html).addTo(map)
      })
    })

    return () => { map.remove(); mapRef.current = null }
  }, [geojson])

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)', minHeight: '100vh', display: 'flex' }}>

      {/* 左侧地图主区域 */}
      <div style={{ flex: '1 1 65%', position: 'relative' }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100vh' }} />

        {/* 章节悬浮标题 */}
        <div className="glass-card" style={{
          position: 'absolute', top: '3rem', left: '3rem',
          padding: '2rem', maxWidth: '380px', zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '0.8rem' }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-gold)',
              letterSpacing: '0.2em', borderLeft: `3px solid var(--accent-gold)`, paddingLeft: '0.75rem',
            }}>第五章</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', fontSize: '1.8rem', margin: 0 }}>
              守护的未来
            </h2>
          </div>
          <p style={{
            color: 'var(--text-secondary)', lineHeight: 1.8,
            fontFamily: 'var(--font-serif)', fontSize: '0.9rem', margin: 0
          }}>
            在这张全国古迹风险地图中，气候剧变、地质偏移与老化共同构成了建筑的催命符。气泡的大小折射着每座建筑当下的脆弱指数。
          </p>
        </div>

        {/* 图例 */}
        <div style={{
          position: 'absolute', bottom: '2.5rem', left: '3rem',
          background: 'rgba(245,239,224,0.95)', padding: '1rem 1.5rem',
          borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-card)',
          border: '1px solid rgba(220,210,190,0.8)', zIndex: 10, fontSize: '0.8rem'
        }}>
          <div style={{ marginBottom: '0.6rem', color: 'var(--title-gold)', fontWeight: 'bold' }}>风险指数图例</div>
          <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: COLOR_GUOBAO, opacity: 0.8 }} />全国重点文保
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: COLOR_UNCLASSIFIED, opacity: 0.8 }} />未定级
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', border: `2.5px solid ${COLOR_HIGH_RISK}` }} />高危状态
            </div>
          </div>
        </div>
      </div>

      {/* 右侧统计信息栏 */}
      <div style={{
        flex: '0 0 35%', maxWidth: '480px',
        background: 'var(--bg-card)', borderLeft: '1px solid var(--border)',
        height: '100vh', overflowY: 'auto', padding: '3rem 2.5rem'
      }}>
        {summary ? (
          <div className="risk-sidebar">
            <h3 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', fontSize: '1.4rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '2rem' }}>
              风险态势监测 (2026)
            </h3>

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2.5rem' }}>
              <div style={{ flex: 1, background: 'rgba(237,230,211,0.5)', padding: '1.5rem', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                <div className="data-red-gradient" style={{ fontSize: '2.5rem', fontFamily: 'var(--font-serif)', lineHeight: 1 }}>{(summary.level_counts?.['高风险'] || 0) + (summary.level_counts?.['极高风险'] || 0)}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>高风险建筑群</div>
              </div>
              <div style={{ flex: 1, background: 'rgba(237,230,211,0.5)', padding: '1.5rem', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                <div className="data-gold-gradient" style={{ fontSize: '2.5rem', fontFamily: 'var(--font-serif)', lineHeight: 1 }}>{summary.avg_risk?.toFixed(1) || '0.0'}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>全国平均风险分</div>
              </div>
            </div>

            <div style={{ marginBottom: '2.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', color: 'var(--text-base)', marginBottom: '1.2rem', fontFamily: 'var(--font-serif)' }}>风险梯形分布</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {Object.entries(summary.level_counts || {}).map(([level, count]: [string, any]) => {
                  const perc = (count / 861) * 100 // Approximation
                  const color = level.includes('高') ? COLOR_HIGH_RISK : (level.includes('中') ? '#D4A373' : '#6B8E6B')
                  return (
                    <div key={level} style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem' }}>
                      <div style={{ width: '4rem', color: 'var(--text-secondary)' }}>{level}</div>
                      <div style={{ flex: 1, height: '6px', background: 'rgba(217,206,188,0.4)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${perc}%`, height: '100%', background: color }} />
                      </div>
                      <div style={{ width: '2.5rem', textAlign: 'right', color: color }}>{count}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '1.05rem', color: 'var(--text-base)', marginBottom: '1.2rem', fontFamily: 'var(--font-serif)' }}>最濒危遗迹 TOP 10</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(summary.top_10_risk || []).slice(0, 10).map((b, i) => (
                  <li key={i} style={{
                    display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem',
                    background: i < 3 ? 'rgba(184,71,42,0.06)' : 'rgba(237,230,211,0.3)',
                    borderLeft: i < 3 ? `3px solid ${COLOR_HIGH_RISK}` : '3px solid transparent',
                    borderRadius: '0 var(--radius-sm) var(--radius-sm) 0'
                  }}>
                    <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', width: '1.2rem' }}>{i + 1}.</span>
                      <span style={{ color: 'var(--text-base)', fontSize: '0.95rem' }}>{b.name}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'baseline' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.province}</span>
                      <strong style={{ color: i < 3 ? COLOR_HIGH_RISK : 'var(--title-gold)', fontSize: '0.95rem' }}>{b.risk_score.toFixed(1)}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        ) : (
          <div style={{ textAlign: 'center', marginTop: '5rem', color: 'var(--text-muted)' }}>加载统计数据中...</div>
        )}
      </div>

    </div>
  )
}
