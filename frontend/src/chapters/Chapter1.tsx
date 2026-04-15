import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN, CHINA_CENTER, CHINA_ZOOM, MAP_STYLE, DYNASTY_CONFIG, TYPE_COLORS } from '../config/map'

gsap.registerPlugin(ScrollTrigger)

mapboxgl.accessToken = MAPBOX_TOKEN

interface BuildingPoint {
  id: number
  name: string
  lng: number
  lat: number
  type: string
  material: string
}

interface DynastyRecord {
  dynasty: string
  year: number
  count: number
  cumulative: number
  type_breakdown: Record<string, number>
}

interface TimelineData {
  total: number
  timeline: DynastyRecord[]
  type_total: Record<string, number>
}

// 朝代颜色映射表
const dynastyColorMap: Record<string, string> = {}
DYNASTY_CONFIG.forEach(d => { dynastyColorMap[d.dynasty] = d.color })

export default function Chapter1() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<SVGSVGElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [data, setData] = useState<TimelineData | null>(null)
  const [dynastyPoints, setDynastyPoints] = useState<Record<string, BuildingPoint[]> | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [visibleCount, setVisibleCount] = useState(0) // 控制显示多少建筑

  // 加载数据
  useEffect(() => {
    Promise.all([
      fetch('/data/chapter1/timeline.json').then(r => r.json()),
      fetch('/data/chapter1/dynasty_points.json').then(r => r.json()),
    ]).then(([tl, dp]) => {
      setData(tl)
      setDynastyPoints(dp)
    }).catch(console.error)
  }, [])

  // 初始化 Mapbox 地图
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLE as mapboxgl.StyleSpecification,
      center: CHINA_CENTER,
      zoom: CHINA_ZOOM,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    })

    map.on('load', () => {
      mapRef.current = map
    })

    return () => { map.remove() }
  }, [])

  // Canvas 绘制建筑点（性能优化，不用 Mapbox markers）
  const drawPoints = useCallback((count: number) => {
    if (!canvasRef.current || !mapRef.current || !dynastyPoints || !data) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const map = mapRef.current
    const dpr = window.devicePixelRatio || 1
    canvas.width = canvas.offsetWidth * dpr
    canvas.height = canvas.offsetHeight * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight)

    // 按朝代顺序累计绘制
    let drawn = 0
    for (const dc of DYNASTY_CONFIG) {
      const pts = dynastyPoints[dc.dynasty]
      if (!pts) continue
      for (const pt of pts) {
        if (drawn >= count) return
        const projected = map.project([pt.lng, pt.lat])
        const x = projected.x
        const y = projected.y

        // 类型颜色
        const color = TYPE_COLORS[pt.type] || '#C9A84C'

        // 外发光
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, Math.PI * 2)
        ctx.fillStyle = color + '30'
        ctx.fill()

        // 内核
        ctx.beginPath()
        ctx.arc(x, y, 3, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()

        drawn++
      }
    }
  }, [dynastyPoints, data])

  // visibleCount 变化时重绘
  useEffect(() => {
    drawPoints(visibleCount)
  }, [visibleCount, drawPoints])

  // 绘制 D3 柱状图
  const drawChart = useCallback(() => {
    if (!data || !chartRef.current) return
    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    const W = 340, H = 200, ml = 36, mt = 16, mr = 16, mb = 36
    const w = W - ml - mr, h = H - mt - mb

    svg.attr('viewBox', `0 0 ${W} ${H}`)

    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    const records = data.timeline
    const x = d3.scaleBand()
      .domain(records.map(d => d.dynasty))
      .range([0, w])
      .padding(0.2)

    const y = d3.scaleLinear()
      .domain([0, d3.max(records, d => d.count) ?? 400])
      .nice()
      .range([h, 0])

    // 网格线
    g.append('g')
      .call(d3.axisLeft(y).tickSize(-w).tickFormat(() => '').ticks(4))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('line')
        .attr('stroke', '#D9CEBC')
        .attr('stroke-dasharray', '2,3')
        .attr('opacity', 0.6))

    // 柱子
    g.selectAll('.bar')
      .data(records)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', d => x(d.dynasty)!)
      .attr('width', x.bandwidth())
      .attr('y', h)
      .attr('height', 0)
      .attr('rx', 2)
      .attr('fill', d => dynastyColorMap[d.dynasty] ?? '#C9A84C')
      .attr('opacity', 0.85)

    // X轴
    g.append('g')
      .attr('transform', `translate(0,${h})`)
      .call(d3.axisBottom(x).tickSize(0))
      .call(sel => sel.select('.domain').attr('stroke', '#D9CEBC'))
      .call(sel => sel.selectAll('text')
        .attr('fill', '#A8896A')
        .attr('font-size', '8px')
        .attr('dy', '1em')
        .attr('transform', 'rotate(-45)')
        .attr('text-anchor', 'end'))

    // Y轴
    g.append('g')
      .call(d3.axisLeft(y).ticks(4).tickSize(0))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('text')
        .attr('fill', '#A8896A')
        .attr('font-size', '9px'))
  }, [data])

  useEffect(() => { drawChart() }, [drawChart])

  // GSAP ScrollTrigger 动画
  useEffect(() => {
    if (!containerRef.current || !data) return

    const ctx = gsap.context(() => {
      // 标题入场
      gsap.from('.ch1-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch1-title', start: 'top 80%' },
      })

      // 图表卡片入场
      gsap.from('.ch1-chart-card', {
        opacity: 0, y: 30, duration: 0.7, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch1-chart-card', start: 'top 85%' },
      })

      // 柱状图动画 —— 柱子随 scrub 增长
      const totalBuildings = data.total
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top 20%',
        end: 'bottom 80%',
        scrub: 0.5,
        onUpdate: (self) => {
          const progress = self.progress
          // 柱状图动画
          const svg = d3.select(chartRef.current)
          const records = data.timeline
          const y = d3.scaleLinear()
            .domain([0, d3.max(records, d => d.count) ?? 400])
            .nice()
            .range([200 - 16 - 36, 0])
          const h = 200 - 16 - 36

          svg.selectAll<SVGRectElement, DynastyRecord>('.bar')
            .each(function(d, i) {
              const barProgress = Math.min(1, Math.max(0, progress * records.length - i))
              d3.select(this)
                .attr('y', h - (h - y(d.count)) * barProgress)
                .attr('height', (h - y(d.count)) * barProgress)
            })

          // 建筑点动画
          const count = Math.floor(progress * totalBuildings)
          setVisibleCount(count)
        },
      })

      // 叙事文字步骤切换
      const steps = gsap.utils.toArray<HTMLElement>('.ch1-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })
      })
    }, containerRef)

    return () => ctx.revert()
  }, [data])

  const STEPS = [
    {
      title: '千年建造史',
      text: '从先秦到大清，中国人用砖木石土留下了 861 座实体建筑。它们是历史的幸存者——曾经建造的远比这多得多，但只有这些穿越了时间。',
    },
    {
      title: '明清两代独占八成',
      text: '明代留存 365 座，清代 345 座，合计占全部现存古建筑的 83%。越近代，留存概率越高——这是材料退化、战火焚毁、自然灾害的综合结果。',
    },
    {
      title: '唐代的沉默',
      text: '唐代国力鼎盛、建筑技艺登峰造极，今日却仅留 9 座。木构建筑脆弱，战火、水患、时间共同造就了这片沉默。',
    },
    {
      title: '四类建筑的命运分野',
      text: '民居最多（408 座），因为数量基数大、分布广；皇宫最少（30 座），但保护力度最强。桥梁以石构为主，耐久性强，115 座横跨江河至今。',
    },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative' }}>
      {/* 章节标题区 */}
      <div style={{
        padding: '6rem 6% 3rem',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-red)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-red)', paddingLeft: '0.75rem',
          }}>第一章</span>
          <h2 className="ch1-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            时间的沉淀
          </h2>
        </div>
        <p style={{
          maxWidth: '520px', color: 'var(--text-secondary)', lineHeight: 1.9,
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
        }}>
          历史上被建造的建筑不计其数，而今日留存的只是万分之一。<br/>
          是什么决定了哪些建筑能活过千年？先从时间的全景出发。
        </p>
      </div>

      {/* 主体：左侧叙事 + 右侧固定地图+图表 */}
      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        {/* 左侧叙事 */}
        <div style={{ width: '38%', padding: '3rem 3% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch1-step" style={{
              minHeight: '75vh', display: 'flex', flexDirection: 'column',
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

        {/* 右侧固定可视化 */}
        <div style={{
          width: '62%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', flexDirection: 'column', padding: '1rem',
        }}>
          {/* 地图区 */}
          <div style={{ flex: 1, position: 'relative', borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
            <canvas ref={canvasRef} style={{
              position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
              pointerEvents: 'none',
            }} />
            {/* 累计数字 */}
            <div style={{
              position: 'absolute', top: '1rem', right: '1rem',
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', padding: '0.5rem 0.8rem',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>现存建筑</div>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '1.5rem',
                fontWeight: 700, color: 'var(--accent-red)', lineHeight: 1,
              }}>{visibleCount}</div>
            </div>
            {/* 审图号 */}
            <div className="map-credit">底图审图号：GS(2024)0650 · 数据来源：自然资源部</div>
            {/* 类型图例 */}
            <div style={{
              position: 'absolute', bottom: '2rem', left: '0.8rem',
              background: 'rgba(245,239,224,0.92)', borderRadius: 'var(--radius-sm)',
              padding: '0.4rem 0.6rem', display: 'flex', gap: '0.6rem',
              fontSize: '0.65rem', color: 'var(--text-secondary)',
            }}>
              {Object.entries(TYPE_COLORS).map(([t, c]) => (
                <div key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, flexShrink: 0 }} />
                  {t}
                </div>
              ))}
            </div>
          </div>

          {/* 柱状图区 */}
          <div className="ch1-chart-card" style={{
            marginTop: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '0.6rem 0.8rem', boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--title-gold)', fontFamily: 'var(--font-serif)' }}>
                各朝代留存建筑数量
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                共 {data?.total ?? 861} 座
              </span>
            </div>
            <svg ref={chartRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
          </div>
        </div>
      </div>
    </div>
  )
}
