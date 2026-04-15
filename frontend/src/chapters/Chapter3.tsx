import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import { MATERIAL_COLORS } from '../config/map'

gsap.registerPlugin(ScrollTrigger)

interface EcdfGroup {
  material: string
  climate_zone: string
  ages: number[]
  probabilities: number[]
  count: number
  median_age: number
}

export default function Chapter3() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<SVGSVGElement>(null)
  const [ecdfData, setEcdfData] = useState<Record<string, EcdfGroup> | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [drawProgress, setDrawProgress] = useState(0)

  useEffect(() => {
    fetch('/data/chapter3/ecdf_analysis.json')
      .then(r => r.json())
      .then(setEcdfData)
      .catch(console.error)
  }, [])

  // 绘制 ECDF 曲线
  const drawChart = useCallback(() => {
    if (!ecdfData || !chartRef.current) return
    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    const W = 600, H = 360, ml = 55, mt = 20, mr = 30, mb = 45
    const w = W - ml - mr, h = H - mt - mb

    svg.attr('viewBox', `0 0 ${W} ${H}`)
    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    // 收集所有材质的全局数据
    const materials = ['木构', '砖木构', '石构']
    const allAges: number[] = []
    const curves: { material: string; points: [number, number][] }[] = []

    for (const mat of materials) {
      // 合并同材质所有气候区
      const groups = Object.values(ecdfData).filter(g => g.material === mat)
      const ages: number[] = []
      const probs: number[] = []

      // 合并 + 排序
      const allPts: { age: number; prob: number }[] = []
      for (const group of groups) {
        for (let i = 0; i < group.ages.length; i++) {
          allPts.push({ age: group.ages[i], prob: group.probabilities[i] })
        }
      }
      allPts.sort((a, b) => a.age - b.age)

      // 构建累积分布
      const n = allPts.length
      const pts: [number, number][] = []
      for (let i = 0; i < n; i++) {
        pts.push([allPts[i].age, (i + 1) / n])
        allAges.push(allPts[i].age)
      }
      curves.push({ material: mat, points: pts })
    }

    const xMax = d3.max(allAges) ?? 2000
    const x = d3.scaleLinear().domain([0, xMax]).range([0, w])
    const y = d3.scaleLinear().domain([0, 1]).range([h, 0])

    // 网格
    g.append('g')
      .call(d3.axisLeft(y).tickSize(-w).tickFormat(d3.format('.0%')).ticks(5))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('line').attr('stroke', '#D9CEBC').attr('stroke-dasharray', '2,3').attr('opacity', 0.5))
      .call(sel => sel.selectAll('text').attr('fill', '#A8896A').attr('font-size', '10px'))

    g.append('g')
      .attr('transform', `translate(0,${h})`)
      .call(d3.axisBottom(x).ticks(8).tickSize(0))
      .call(sel => sel.select('.domain').attr('stroke', '#D9CEBC'))
      .call(sel => sel.selectAll('text').attr('fill', '#A8896A').attr('font-size', '10px'))

    // 坐标轴标签
    g.append('text')
      .attr('x', w / 2).attr('y', h + 38)
      .attr('text-anchor', 'middle')
      .attr('fill', '#7A5C3E').attr('font-size', '11px')
      .text('建筑年龄（年）')

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -h / 2).attr('y', -42)
      .attr('text-anchor', 'middle')
      .attr('fill', '#7A5C3E').attr('font-size', '11px')
      .text('累计占比')

    // 绘制曲线
    const line = d3.line<[number, number]>()
      .x(d => x(d[0]))
      .y(d => y(d[1]))
      .curve(d3.curveStepAfter)

    curves.forEach((curve, idx) => {
      const color = MATERIAL_COLORS[curve.material] || '#9C7A4F'
      const path = g.append('path')
        .datum(curve.points)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2.5)
        .attr('opacity', 0.9)
        .attr('d', line)

      // 动画：stroke-dasharray
      const totalLength = (path.node() as SVGPathElement)?.getTotalLength() || 0
      path
        .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
        .attr('stroke-dashoffset', totalLength)
        .attr('class', `ecdf-line ecdf-line-${idx}`)

      // 标签
      if (curve.points.length > 0) {
        const lastPt = curve.points[curve.points.length - 1]
        g.append('text')
          .attr('x', x(lastPt[0]) + 4)
          .attr('y', y(lastPt[1]) + 3)
          .attr('fill', color)
          .attr('font-size', '10px')
          .attr('font-weight', '600')
          .attr('opacity', 0)
          .attr('class', `ecdf-label ecdf-label-${idx}`)
          .text(curve.material)
      }
    })
  }, [ecdfData])

  useEffect(() => { drawChart() }, [drawChart])

  // 动画：根据 progress 控制 stroke-dashoffset
  useEffect(() => {
    if (!chartRef.current) return
    const svg = d3.select(chartRef.current)

    svg.selectAll<SVGPathElement, unknown>('.ecdf-line').each(function(_, idx) {
      const path = d3.select(this)
      const totalLength = (this as SVGPathElement).getTotalLength()
      // 三条线按顺序出现
      const lineStart = idx * 0.25
      const lineEnd = lineStart + 0.35
      const lineProgress = Math.max(0, Math.min(1, (drawProgress - lineStart) / (lineEnd - lineStart)))
      path.attr('stroke-dashoffset', totalLength * (1 - lineProgress))
    })

    svg.selectAll<SVGTextElement, unknown>('.ecdf-label').each(function(_, idx) {
      const lineStart = idx * 0.25
      const show = drawProgress > lineStart + 0.3
      d3.select(this).attr('opacity', show ? 1 : 0)
    })
  }, [drawProgress])

  // GSAP
  useEffect(() => {
    if (!containerRef.current || !ecdfData) return
    const ctx = gsap.context(() => {
      gsap.from('.ch3-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch3-title', start: 'top 80%' },
      })

      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top 20%',
        end: 'bottom 80%',
        scrub: 0.5,
        onUpdate: (self) => setDrawProgress(self.progress),
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch3-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step, start: 'top center', end: 'bottom center',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [ecdfData])

  const STEPS = [
    {
      title: '材料决定寿命？',
      text: '直觉告诉我们，石头比木头更耐久。但数据揭示的故事比这更复杂——材料的寿命不仅取决于自身，还受气候、地理、人为保护等多重因素影响。',
    },
    {
      title: '木构：脆弱的传奇',
      text: '中国古建筑以木构为特色，但木构也最脆弱。在 145 座木构建筑中，大多数年龄不超过 600 年——明清时期。唐代木构建筑仅存数座，它们是真正的奇迹。',
    },
    {
      title: '石构：时间的赢家',
      text: '114 座石构建筑展现了石头的韧性。石桥、石阙、石柱——它们是与时间博弈的赢家。石构建筑的年龄中位数明显高于木构。',
    },
    {
      title: '气候的变量',
      text: '同样是木构建筑，在湿热的南方和干燥的北方，命运截然不同。湿热气候加速腐蚀，而干旱区的建筑反而更容易保存——这是材料与环境协同演化的结果。',
    },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-brown)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-brown)', paddingLeft: '0.75rem',
          }}>第三章</span>
          <h2 className="ch3-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            材料的博弈
          </h2>
        </div>
        <p style={{
          maxWidth: '520px', color: 'var(--text-secondary)', lineHeight: 1.9,
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
        }}>
          木、石、砖——不同材料的建筑在时间面前有着截然不同的命运。<br/>
          谁能穿越千年？答案可能出乎意料。
        </p>
      </div>

      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        <div style={{ width: '38%', padding: '3rem 3% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch3-step" style={{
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

        <div style={{
          width: '62%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem',
        }}>
          <div style={{
            width: '100%', maxWidth: '640px', background: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius)',
            padding: '1.5rem', boxShadow: 'var(--shadow-card)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
              <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', fontSize: '1rem' }}>
                建筑年龄累积分布
              </h4>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ECDF · 按建材分组</span>
            </div>
            <svg ref={chartRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.8rem', justifyContent: 'center' }}>
              {['木构', '砖木构', '石构'].map(mat => (
                <div key={mat} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  <span style={{ width: 12, height: 3, borderRadius: 2, background: MATERIAL_COLORS[mat], display: 'block' }} />
                  {mat}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
