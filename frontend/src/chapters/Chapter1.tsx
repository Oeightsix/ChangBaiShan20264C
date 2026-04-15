import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'

gsap.registerPlugin(ScrollTrigger)

// 朝代颜色映射
const DYNASTY_COLORS: Record<string, string> = {
  '先秦': '#9C7A4F', '春秋': '#9C7A4F', '战国': '#9C7A4F',
  '秦': '#8B6914', '汉': '#8B6914', '东汉': '#8B6914',
  '唐': '#B8472A', '五代': '#B8472A',
  '宋': '#6B8E6B', '北宋': '#6B8E6B', '南宋': '#6B8E6B',
  '辽': '#7A5C8A', '金': '#7A5C8A', '元': '#7A5C8A',
  '明': '#C9A84C', '清': '#2D5F8A',
}

const DYNASTY_ORDER = [
  '春秋','战国','秦','汉','东汉','隋','唐','五代',
  '宋','北宋','南宋','金','元','北齐','明','清',
]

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

export default function Chapter1() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef     = useRef<SVGSVGElement>(null)
  const [data, setData] = useState<TimelineData | null>(null)
  const [activeStep, setActiveStep] = useState(0)

  // 加载数据
  useEffect(() => {
    fetch('/data/chapter1/timeline.json')
      .then(r => r.json())
      .then(setData)
      .catch(() => {
        // 开发时数据未就绪，使用内联占位
        setData({
          total: 861,
          type_total: { 民居: 408, 官府: 308, 桥梁: 115, 皇宫: 30 },
          timeline: [
            { dynasty: '先秦', year: -600, count: 7, cumulative: 7, type_breakdown: { 桥梁: 5, 官府: 2 } },
            { dynasty: '秦汉', year: -100, count: 19, cumulative: 26, type_breakdown: { 桥梁: 8, 官府: 8, 民居: 3 } },
            { dynasty: '唐', year: 700, count: 9, cumulative: 35, type_breakdown: { 官府: 5, 民居: 3, 桥梁: 1 } },
            { dynasty: '宋金', year: 1100, count: 66, cumulative: 101, type_breakdown: { 官府: 38, 桥梁: 16, 民居: 12 } },
            { dynasty: '元', year: 1300, count: 47, cumulative: 148, type_breakdown: { 官府: 24, 民居: 18, 桥梁: 5 } },
            { dynasty: '明', year: 1450, count: 365, cumulative: 513, type_breakdown: { 民居: 180, 官府: 137, 桥梁: 32, 皇宫: 16 } },
            { dynasty: '清', year: 1750, count: 348, cumulative: 861, type_breakdown: { 民居: 194, 官府: 106, 桥梁: 35, 皇宫: 13 } },
          ]
        })
      })
  }, [])

  // 绘制 D3 时间轴柱状图
  const drawChart = useCallback(() => {
    if (!data || !chartRef.current) return
    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    const W = 360, H = 220, ml = 40, mt = 20, mr = 20, mb = 40
    const w = W - ml - mr, h = H - mt - mb

    svg.attr('viewBox', `0 0 ${W} ${H}`)

    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    const records = data.timeline
    const x = d3.scaleBand()
      .domain(records.map(d => d.dynasty))
      .range([0, w])
      .padding(0.25)

    const y = d3.scaleLinear()
      .domain([0, d3.max(records, d => d.count) ?? 400])
      .nice()
      .range([h, 0])

    // 网格线
    g.append('g')
      .attr('class', 'grid')
      .call(d3.axisLeft(y).tickSize(-w).tickFormat(() => '').ticks(4))
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('line')
        .attr('stroke', 'var(--border)')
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
      .attr('fill', d => DYNASTY_COLORS[d.dynasty] ?? '#C9A84C')
      .attr('opacity', 0.85)
      .transition()
      .duration(600)
      .delay((_, i) => i * 80)
      .attr('y', d => y(d.count))
      .attr('height', d => h - y(d.count))

    // 数值标注
    g.selectAll('.bar-label')
      .data(records)
      .enter()
      .append('text')
      .attr('x', d => x(d.dynasty)! + x.bandwidth() / 2)
      .attr('y', d => y(d.count) - 4)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--text-secondary)')
      .attr('font-size', '9px')
      .attr('font-family', 'var(--font-mono)')
      .attr('opacity', 0)
      .text(d => d.count)
      .transition()
      .duration(400)
      .delay((_, i) => 400 + i * 80)
      .attr('opacity', 1)

    // X轴
    g.append('g')
      .attr('transform', `translate(0,${h})`)
      .call(d3.axisBottom(x).tickSize(0))
      .call(g => g.select('.domain').attr('stroke', 'var(--border)'))
      .call(g => g.selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .attr('font-size', '10px')
        .attr('dy', '1.2em'))

    // Y轴
    g.append('g')
      .call(d3.axisLeft(y).ticks(4).tickSize(0))
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('text')
        .attr('fill', 'var(--text-muted)')
        .attr('font-size', '10px'))

  }, [data])

  useEffect(() => {
    drawChart()
  }, [drawChart])

  // GSAP ScrollTrigger 步骤切换
  useEffect(() => {
    if (!containerRef.current || !data) return
    const ctx = gsap.context(() => {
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
      // 章节标题入场
      gsap.from('.ch1-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch1-title', start: 'top 80%' },
      })
      // 图表卡片入场
      gsap.from('.ch1-chart-card', {
        opacity: 0, y: 20, duration: 0.7, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch1-chart-card', start: 'top 85%' },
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
      title: '明清两代独占七成',
      text: '明代留存 365 座，清代 348 座，合计占全部现存古建筑的 83%。越近代，留存概率越高——这是材料、政策、人口的综合结果。',
    },
    {
      title: '唐代的沉默',
      text: '唐代国力鼎盛、建筑技艺登峰造极，今日却仅留 9 座。木构建筑脆弱，战火、水患、时间共同造就了这片沉默。五台山佛光寺东大殿，是现存最古老的木结构建筑之一。',
    },
    {
      title: '四类建筑的命运分野',
      text: '民居最多（408 座），因为数量基数大、分布广；皇宫最少（30 座），但保护力度最强，留存率最高。桥梁以石构为主，耐久性强，115 座横跨江河至今。',
    },
  ]

  return (
    <div
      ref={containerRef}
      style={{ background: 'var(--bg-base)', position: 'relative' }}
    >
      {/* 章节标题区 */}
      <div
        style={{
          padding: '8rem 8% 4rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {/* 章节编号 */}
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--accent-red)',
              letterSpacing: '0.2em',
              borderLeft: '3px solid var(--accent-red)',
              paddingLeft: '0.75rem',
            }}
          >
            第一章
          </span>
          <h2
            className="ch1-title"
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}
          >
            时间的沉淀
          </h2>
        </div>
        <p
          style={{
            maxWidth: '560px',
            color: 'var(--text-secondary)',
            lineHeight: 1.9,
            fontFamily: 'var(--font-serif)',
          }}
        >
          历史上被建造的建筑不计其数，而今日留存的只是万分之一。
          是什么决定了哪些建筑能活过千年？先从时间的全景出发。
        </p>
      </div>

      {/* 滚动叙事区：侧边固定图表 */}
      <div
        style={{
          display: 'flex',
          minHeight: `${STEPS.length * 80}vh`,
          position: 'relative',
        }}
      >
        {/* 左侧：滚动叙事文字 */}
        <div
          style={{
            width: '45%',
            padding: '4rem 4% 4rem 8%',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {STEPS.map((step, i) => (
            <div
              key={i}
              className="ch1-step"
              style={{
                minHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '2rem 0',
                transition: 'opacity var(--transition-base)',
                opacity: Math.abs(activeStep - i) <= 1 ? 1 : 0.3,
              }}
            >
              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--title-gold)',
                  marginBottom: '1rem',
                  fontSize: '1.375rem',
                }}
              >
                {step.title}
              </h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.9, fontFamily: 'var(--font-serif)' }}>
                {step.text}
              </p>
            </div>
          ))}
        </div>

        {/* 右侧：固定图表（sticky） */}
        <div
          style={{
            width: '55%',
            position: 'sticky',
            top: 0,
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
          }}
        >
          <div
            className="ch1-chart-card card"
            style={{ width: '100%', maxWidth: '440px' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
              }}
            >
              <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)' }}>
                各朝代留存建筑数量
              </h4>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.75rem',
                  color: 'var(--accent-red)',
                  fontWeight: 700,
                }}
              >
                {data?.total ?? 861}
              </span>
            </div>
            <svg
              ref={chartRef}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
            {/* 类型图例 */}
            {data && (
              <div
                style={{
                  display: 'flex',
                  gap: '1rem',
                  marginTop: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                {Object.entries({
                  民居: 'var(--color-house)',
                  官府: 'var(--color-yamen)',
                  桥梁: 'var(--color-bridge)',
                  皇宫: 'var(--color-palace)',
                }).map(([type, color]) => (
                  <div
                    key={type}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 2,
                        background: color,
                        flexShrink: 0,
                      }}
                    />
                    {type}
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {data.type_total?.[type] ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
