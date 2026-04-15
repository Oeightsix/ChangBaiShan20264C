import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN, CHINA_CENTER, MAP_STYLE } from '../config/map'

gsap.registerPlugin(ScrollTrigger)
mapboxgl.accessToken = MAPBOX_TOKEN

export default function Chapter5() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [riskData, setRiskData] = useState<any>(null)
  const [riskSummary, setRiskSummary] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      fetch('/data/chapter5/risk_summary.json').then(r => r.json()),
      fetch('/data/buildings_points.geojson').then(r => r.json()),
    ]).then(([summary, geo]) => {
      setRiskSummary(summary)
      setRiskData(geo)
    }).catch(console.error)
  }, [])

  // Mapbox
  useEffect(() => {
    if (!mapContainerRef.current || !riskData || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLE as mapboxgl.StyleSpecification,
      center: CHINA_CENTER,
      zoom: 3.8,
      interactive: false,
      attributionControl: false,
    })

    map.on('load', () => {
      mapRef.current = map

      map.addSource('risk', { type: 'geojson', data: riskData })

      // 风险气泡
      map.addLayer({
        id: 'risk-circles',
        type: 'circle',
        source: 'risk',
        paint: {
          'circle-radius': [
            'interpolate', ['linear'], ['zoom'],
            3, 4,
            6, 8,
          ],
          'circle-color': [
            'match', ['get', 'bld_type'],
            '皇宫', '#B8472A',
            '官府', '#2D5F8A',
            '民居', '#6B8E6B',
            '桥梁', '#9C7A4F',
            '#C9A84C',
          ],
          'circle-opacity': 0.75,
          'circle-stroke-width': 1,
          'circle-stroke-color': 'rgba(61,43,31,0.2)',
        },
      })
    })

    return () => { map.remove(); mapRef.current = null }
  }, [riskData])

  // GSAP
  useEffect(() => {
    if (!containerRef.current || !riskSummary) return
    const ctx = gsap.context(() => {
      gsap.from('.ch5-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch5-title', start: 'top 80%' },
      })

      // 保护建议卡片逐张飞入
      gsap.from('.ch5-card', {
        opacity: 0, y: 40, stagger: 0.15, duration: 0.6, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch5-cards', start: 'top 75%' },
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch5-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step, start: 'top center', end: 'bottom center',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [riskSummary])

  const STEPS = [
    {
      title: '风险无处不在',
      text: '861 座古建筑面临着多重威胁：自然灾害、城市化侵蚀、旅游过载、维护不足。每一座建筑都是不可再生的文化遗产。',
    },
    {
      title: '谁最脆弱？',
      text: '木构建筑在湿热地区风险最高。南方的民居群落——宏村、西递、培田——它们是活着的历史，也是最需要保护的对象。',
    },
    {
      title: '保护的优先级',
      text: '综合年龄、材质、气候、保护等级，我们为每座建筑计算了风险指数。高风险建筑需要优先纳入保护计划——在它们消失之前。',
    },
  ]

  const RECOMMENDATIONS = [
    { icon: '🏗', title: '结构性保护', desc: '对高风险木构建筑实施结构加固，重点关注南方湿热区' },
    { icon: '🌿', title: '环境治理', desc: '控制建筑周边湿度、防止植被侵蚀，建立微环境监测系统' },
    { icon: '📋', title: '数据驱动', desc: '建立全量数字档案，利用风险模型动态评估保护优先级' },
    { icon: '👥', title: '社区参与', desc: '鼓励原住民参与古建筑日常维护，实现"活态保护"' },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-gold)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-gold)', paddingLeft: '0.75rem',
          }}>第五章</span>
          <h2 className="ch5-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            守护的未来
          </h2>
        </div>
        <p style={{
          maxWidth: '520px', color: 'var(--text-secondary)', lineHeight: 1.9,
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
        }}>
          穿越千年的建筑，还能再走多远？<br/>
          保护，是我们给未来的承诺。
        </p>
      </div>

      <div style={{ display: 'flex', minHeight: `${STEPS.length * 70}vh`, position: 'relative' }}>
        <div style={{ width: '35%', padding: '3rem 3% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch5-step" style={{
              minHeight: '65vh', display: 'flex', flexDirection: 'column',
              justifyContent: 'center', padding: '2rem 0',
              transition: 'opacity 0.4s ease',
              opacity: Math.abs(activeStep - i) <= 1 ? 1 : 0.2,
            }}>
              <h3 style={{
                fontFamily: 'var(--font-serif)', color: 'var(--title-gold)',
                marginBottom: '0.8rem', fontSize: '1.25rem',
              }}>{step.title}</h3>
              <p style={{
                color: 'var(--text-secondary)', lineHeight: 1.9,
                fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
              }}>{step.text}</p>
            </div>
          ))}
        </div>

        <div style={{
          width: '65%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', flexDirection: 'column', padding: '1rem', gap: '0.5rem',
        }}>
          {/* 地图 */}
          <div style={{
            flex: 1, position: 'relative', borderRadius: 'var(--radius)',
            overflow: 'hidden', boxShadow: 'var(--shadow-lg)',
          }}>
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
            <div className="map-credit">底图审图号：GS(2024)0650 · 数据来源：自然资源部</div>
          </div>

          {/* 保护建议卡片 */}
          <div className="ch5-cards" style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem',
          }}>
            {RECOMMENDATIONS.map((rec, i) => (
              <div key={i} className="ch5-card" style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', padding: '0.6rem',
                boxShadow: 'var(--shadow-sm)',
              }}>
                <div style={{ fontSize: '1.2rem', marginBottom: '0.3rem' }}>{rec.icon}</div>
                <div style={{
                  fontSize: '0.7rem', fontWeight: 600, color: 'var(--title-gold)',
                  fontFamily: 'var(--font-serif)', marginBottom: '0.2rem',
                }}>{rec.title}</div>
                <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {rec.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
