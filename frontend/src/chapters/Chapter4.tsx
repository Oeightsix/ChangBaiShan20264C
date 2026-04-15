import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import { d3Sankey, d3SankeyLinkHorizontal } from '../utils/sankey'
import { CHAPTER_COLORS } from '../config/map'

gsap.registerPlugin(ScrollTrigger)

interface SankeyLink { source: string; target: string; value: number }
interface SankeyData { links: SankeyLink[] }

// 节点颜色
const NODE_COLORS: Record<string, string> = {
  '元代': '#7A5C8A', '唐宋辽金': '#B8472A', '明代': '#C9A84C', '清代': '#2D5F8A', '其他': '#A8896A',
  '皇宫': '#B8472A', '官府': '#2D5F8A', '民居': '#6B8E6B', '桥梁': '#9C7A4F',
  '木构': '#8B6914', '砖木构': '#9C7A4F', '石构': '#7A5C8A', '土砖构': '#B8472A', '石木构': '#5A7A8A',
  '湿热区': '#2D5F8A', '温带季风区': '#6B8E6B', '干旱与半干旱区': '#C9A84C', '温润区': '#9C7A4F',
}

export default function Chapter4() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<SVGSVGElement>(null)
  const [sankeyData, setSankeyData] = useState<SankeyData | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const [flowProgress, setFlowProgress] = useState(0)

  useEffect(() => {
    fetch('/data/chapter4/sankey_data.json')
      .then(r => r.json())
      .then(setSankeyData)
      .catch(console.error)
  }, [])

  const drawSankey = useCallback(() => {
    if (!sankeyData || !chartRef.current) return
    const svg = d3.select(chartRef.current)
    svg.selectAll('*').remove()

    const W = 700, H = 460, ml = 10, mt = 10, mr = 10, mb = 10
    const w = W - ml - mr, h = H - mt - mb
    svg.attr('viewBox', `0 0 ${W} ${H}`)

    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    // 构建桑基图数据
    const nodeSet = new Set<string>()
    sankeyData.links.forEach(l => { nodeSet.add(l.source); nodeSet.add(l.target) })
    const nodes = Array.from(nodeSet).map(name => ({ name }))
    const nodeIndex = new Map(nodes.map((n, i) => [n.name, i]))

    const links = sankeyData.links.map(l => ({
      source: nodeIndex.get(l.source)!,
      target: nodeIndex.get(l.target)!,
      value: l.value,
    }))

    // 简单桑基布局（手动实现，因为 d3-sankey 不在标准 d3 中）
    // 分层：第 1 层 = 朝代, 第 2 层 = 类型, 第 3 层 = 建材, 第 4 层 = 气候
    const dynasties = ['元代', '唐宋辽金', '明代', '清代', '其他']
    const types = ['皇宫', '官府', '民居', '桥梁']
    const materials = ['木构', '砖木构', '石构', '土砖构', '石木构']
    const climates = ['湿热区', '温带季风区', '干旱与半干旱区', '温润区']

    const layers = [
      dynasties.filter(d => nodeSet.has(d)),
      types.filter(t => nodeSet.has(t)),
      materials.filter(m => nodeSet.has(m)),
      climates.filter(c => nodeSet.has(c)),
    ]

    const layerX = [0, w * 0.28, w * 0.56, w * 0.84]
    const nodeWidth = 14
    const nodePadding = 8

    // 计算每个节点总流量
    const nodeFlows = new Map<string, number>()
    sankeyData.links.forEach(l => {
      nodeFlows.set(l.source, (nodeFlows.get(l.source) ?? 0) + l.value)
      nodeFlows.set(l.target, (nodeFlows.get(l.target) ?? 0) + l.value)
    })

    // 节点位置
    interface NodeRect { name: string; x: number; y: number; w: number; h: number }
    const nodeRects: NodeRect[] = []
    const nodeRectMap = new Map<string, NodeRect>()

    layers.forEach((layer, li) => {
      const totalFlow = layer.reduce((s, n) => s + (nodeFlows.get(n) ?? 0), 0)
      const totalPad = (layer.length - 1) * nodePadding
      const scale = (h - totalPad) / totalFlow

      let cy = 0
      layer.forEach(name => {
        const flow = nodeFlows.get(name) ?? 0
        const nh = Math.max(2, flow * scale)
        const rect: NodeRect = { name, x: layerX[li], y: cy, w: nodeWidth, h: nh }
        nodeRects.push(rect)
        nodeRectMap.set(name, rect)
        cy += nh + nodePadding
      })
    })

    // 绘制链接
    const linkGroup = g.append('g')
    // 追踪源/目标的已用 y 位置
    const sourceUsed = new Map<string, number>()
    const targetUsed = new Map<string, number>()
    nodeRects.forEach(r => { sourceUsed.set(r.name, r.y); targetUsed.set(r.name, r.y) })

    sankeyData.links.forEach((link, idx) => {
      const srcRect = nodeRectMap.get(link.source)
      const tgtRect = nodeRectMap.get(link.target)
      if (!srcRect || !tgtRect) return

      const srcFlow = nodeFlows.get(link.source) ?? 1
      const tgtFlow = nodeFlows.get(link.target) ?? 1
      const linkH_src = (link.value / srcFlow) * srcRect.h
      const linkH_tgt = (link.value / tgtFlow) * tgtRect.h

      const sy = sourceUsed.get(link.source)!
      const ty = targetUsed.get(link.target)!

      sourceUsed.set(link.source, sy + linkH_src)
      targetUsed.set(link.target, ty + linkH_tgt)

      const x0 = srcRect.x + srcRect.w
      const x1 = tgtRect.x
      const color = NODE_COLORS[link.source] || '#A8896A'

      const path = d3.path()
      path.moveTo(x0, sy)
      path.bezierCurveTo(x0 + (x1 - x0) * 0.5, sy, x1 - (x1 - x0) * 0.5, ty, x1, ty)
      path.lineTo(x1, ty + linkH_tgt)
      path.bezierCurveTo(x1 - (x1 - x0) * 0.5, ty + linkH_tgt, x0 + (x1 - x0) * 0.5, sy + linkH_src, x0, sy + linkH_src)
      path.closePath()

      linkGroup.append('path')
        .attr('d', path.toString())
        .attr('fill', color)
        .attr('opacity', 0)
        .attr('class', 'sankey-link')
        .attr('data-idx', idx)
    })

    // 绘制节点
    nodeRects.forEach(rect => {
      g.append('rect')
        .attr('x', rect.x).attr('y', rect.y)
        .attr('width', rect.w).attr('height', rect.h)
        .attr('fill', NODE_COLORS[rect.name] || '#A8896A')
        .attr('rx', 2)

      // 标签
      const isLeft = rect.x < w / 2
      g.append('text')
        .attr('x', isLeft ? rect.x - 4 : rect.x + rect.w + 4)
        .attr('y', rect.y + rect.h / 2)
        .attr('dy', '0.35em')
        .attr('text-anchor', isLeft ? 'end' : 'start')
        .attr('fill', '#7A5C3E')
        .attr('font-size', '9px')
        .text(rect.name)
    })
  }, [sankeyData])

  useEffect(() => { drawSankey() }, [drawSankey])

  // 流动动画
  useEffect(() => {
    if (!chartRef.current) return
    const svg = d3.select(chartRef.current)
    const totalLinks = svg.selectAll('.sankey-link').size()

    svg.selectAll<SVGPathElement, unknown>('.sankey-link').each(function() {
      const el = d3.select(this)
      const idx = +el.attr('data-idx')
      const start = (idx / totalLinks) * 0.6
      const end = start + 0.4
      const p = Math.max(0, Math.min(1, (flowProgress - start) / (end - start)))
      el.attr('opacity', p * 0.35)
    })
  }, [flowProgress])

  // GSAP
  useEffect(() => {
    if (!containerRef.current || !sankeyData) return
    const ctx = gsap.context(() => {
      gsap.from('.ch4-title', {
        opacity: 0, x: -30, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch4-title', start: 'top 80%' },
      })

      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top 20%',
        end: 'bottom 80%',
        scrub: 0.5,
        onUpdate: (self) => setFlowProgress(self.progress),
      })

      const steps = gsap.utils.toArray<HTMLElement>('.ch4-step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step, start: 'top center', end: 'bottom center',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [sankeyData])

  const STEPS = [
    {
      title: '朝代与类型的流转',
      text: '桑基图展示了古建筑从朝代到类型、从类型到建材、从建材到气候的多层流转关系。每一条流线，都是历史的脉络。',
    },
    {
      title: '皇宫：权力的象征',
      text: '仅 30 座皇宫留存，却集中了最高规格的建筑工艺。它们多为砖木构，分布在政治中心——北京、南京、西安。权力赋予了它们超越时间的护身符。',
    },
    {
      title: '民居：最大的群体',
      text: '408 座民居构成了留存建筑的主体。它们遍布南方的湿热气候区，以木构为主，是普通人智慧的结晶。但也正因为缺乏权力保护，许多已在时间中消失。',
    },
    {
      title: '桥梁：跨越江河',
      text: '115 座古桥以石构为主，横跨大江南北。石桥不惧水患，不畏风雨——它们是最"务实"的建筑类型，用最耐久的材料完成最实用的使命。',
    },
  ]

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)' }}>
      <div style={{ padding: '6rem 6% 3rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', marginBottom: '1rem' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-green)',
            letterSpacing: '0.2em', borderLeft: '3px solid var(--accent-green)', paddingLeft: '0.75rem',
          }}>第四章</span>
          <h2 className="ch4-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
            权力的印记
          </h2>
        </div>
        <p style={{
          maxWidth: '520px', color: 'var(--text-secondary)', lineHeight: 1.9,
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem',
        }}>
          皇宫、官府、民居、桥梁——四类建筑承载着不同的权力与记忆。<br/>
          它们的命运，折射出中国社会千年的等级结构。
        </p>
      </div>

      <div style={{ display: 'flex', minHeight: `${STEPS.length * 80}vh`, position: 'relative' }}>
        <div style={{ width: '32%', padding: '3rem 2% 3rem 6%', display: 'flex', flexDirection: 'column' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="ch4-step" style={{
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
          width: '68%', position: 'sticky', top: 0, height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem',
        }}>
          <div style={{
            width: '100%', maxWidth: '740px', background: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius)',
            padding: '1.2rem', boxShadow: 'var(--shadow-card)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--title-gold)', fontFamily: 'var(--font-serif)' }}>
                朝代 → 类型 → 建材 → 气候
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>桑基图 · 多层流转</span>
            </div>
            <svg ref={chartRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
          </div>
        </div>
      </div>
    </div>
  )
}
