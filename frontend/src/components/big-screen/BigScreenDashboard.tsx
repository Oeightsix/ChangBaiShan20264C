import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { DoorOpen } from 'lucide-react'
import { DASHBOARD_MODELS, loadDashboardData, type DashboardModelId, type PreparedDashboardData } from './data/modelRegistry'
import { useDashboardAutoPlay } from './useDashboardAutoPlay'

/**
 * Data Definition for Architecture Domain
 */
const REGIONAL_STREAMS = [
  { region: '晋/冀 (黄河中游)', dougong: 0.95, color: 0.65, roof: 0.88, stone: 0.45, count: 142 },
  { region: '苏/浙 (长江下游)', dougong: 0.35, color: 0.42, roof: 0.95, stone: 0.65, count: 215 },
  { region: '闽/粤 (东南沿海)', dougong: 0.62, color: 0.98, roof: 0.82, stone: 0.72, count: 188 },
  { region: '云/贵 (西南山地)', dougong: 0.22, color: 0.55, roof: 0.75, stone: 0.15, count: 96 },
  { region: '陕/甘 (丝路重镇)', dougong: 0.45, color: 0.35, roof: 0.42, stone: 0.82, count: 112 },
]

const CRAFT_RELATIONS = [
  { source: '大木作', target: '斗栱组装', value: 85 },
  { source: '大木作', target: '屋架举折', value: 70 },
  { source: '瓦石作', target: '台基须弥', value: 65 },
  { source: '瓦石作', target: '脊饰瑞兽', value: 50 },
  { source: '油漆作', target: '和玺彩画', value: 45 },
  { source: '油漆作', target: '地仗披麻', value: 30 },
]

const HIERARCHY_LEVELS = [
  { name: '皇家宫殿 (一级)', rank: 1, freq: 12, label: '庑殿顶/黄琉璃' },
  { name: '王府官邸 (二级)', rank: 2, freq: 28, label: '歇山顶/绿琉璃' },
  { name: '寺庙祖祠 (三级)', rank: 3, freq: 85, label: '硬山顶/灰瓦' },
  { name: '地方民居 (四级)', rank: 4, freq: 240, label: '悬山顶/小青瓦' },
]

// Mapping model IDs to panel IDs for layout
const PANEL_BY_MODEL: Record<DashboardModelId, string> = {
  'asset-overview': 'center',
  'field-quality': 'quality',
  'archive-coverage': 'archives',
  'corpus-index': 'corpus',
  'media-audit': 'media',
  'chapter-readiness': 'chapters',
}

const DOCK_LABELS: Record<DashboardModelId, string> = {
  'asset-overview': '核心概览',
  'field-quality': '营造矩阵',
  'archive-coverage': '等级环阵',
  'corpus-index': '技艺弦图',
  'media-audit': '营造辞源',
  'chapter-readiness': '气候剖面',
}


function Panel({
  id,
  title,
  stats,
  activePanel,
  onActivate,
  children,
}: {
  id: string
  title: string
  stats?: { label: string; value: string; tone?: 'cyan' | 'mint' | 'red' | 'gold' | 'ink' }[]
  activePanel: string
  onActivate?: () => void
  children: React.ReactNode
}) {
  return (
    <section
      className={`db-tech-panel db-visual-panel ${activePanel === id ? 'is-active' : ''} ${onActivate ? 'is-clickable' : ''}`}
      onClick={onActivate}
    >
      <header className="db-tech-panel__head">
        <span className="db-tech-panel__diamond" />
        <h3>{title}</h3>
      </header>
      <div className="db-tech-panel__body">
        {stats && (
          <div className="db-panel-data-strip">
            {stats.map((stat) => (
              <span key={stat.label} className={`db-panel-data-chip db-panel-data-chip--${stat.tone || 'cyan'}`}>
                <i>{stat.label}</i>
                <b>{stat.value}</b>
              </span>
            ))}
          </div>
        )}
        <div className="db-panel-chart">{children}</div>
      </div>
    </section>
  )
}

function MetricTile({ label, value, displayValue, tone = 0 }: { label: string; value: number; displayValue: string; tone?: number }) {
  const width = Math.max(8, Math.min(100, value))
  const colors = ['#8b7355', '#4a6b5a', '#c14b3a', '#544a42']
  return (
    <div className="db-metric-tile db-metric-tile--compact">
      <span>{label}</span>
      <strong>{displayValue}</strong>
      <i aria-hidden="true"><b style={{ width: `${width}%`, background: colors[tone % colors.length] }} /></i>
    </div>
  )
}

/**
 * Regional Architecture Character Matrix
 * Comparing different architectural styles across China
 */
function RegionalCharacterMatrix() {
  const containerRef = useRef<HTMLDivElement>(null)
  const metrics = ['dougong', 'color', 'roof', 'stone']
  const labels = { dougong: '斗栱繁复', color: '色彩明度', roof: '出檐深度', stone: '石作比例' }

  useEffect(() => {
    if (!containerRef.current) return
    const container = d3.select(containerRef.current)
    container.selectAll('*').remove()

    const width = 500
    const height = 360
    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('class', 'db-preview-svg')

    const x = d3.scaleBand().domain(metrics).range([158, width - 24]).padding(0.08)
    const y = d3.scaleBand().domain(REGIONAL_STREAMS.map(d => d.region)).range([40, height - 28]).padding(0.08)
    const colorScale = d3.scaleLinear<string>()
      .domain([0, 0.45, 0.72, 1])
      .range(['#fdfcf0', '#e3d5b8', '#8b7355', '#544a42'])
      .interpolate(d3.interpolateRgb.gamma(1.15))

    // Draw background grid
    svg.selectAll('.grid-x')
      .data(metrics)
      .enter()
      .append('text')
      .attr('x', d => x(d)! + x.bandwidth() / 2)
      .attr('y', 24)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('font-weight', '900')
      .attr('fill', '#113355')
      .text(d => (labels as any)[d])

    REGIONAL_STREAMS.forEach((row) => {
      svg.append('text')
        .attr('x', 150)
        .attr('y', y(row.region)! + y.bandwidth() / 2 + 5)
        .attr('text-anchor', 'end')
        .attr('font-size', '15px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(row.region)

      metrics.forEach((col) => {
        const val = (row as any)[col]
        const isDarkCell = val >= 0.68
        svg.append('rect')
          .attr('x', x(col)!)
          .attr('y', y(row.region)!)
          .attr('width', x.bandwidth())
          .attr('height', y.bandwidth())
          .attr('fill', colorScale(val))
          .attr('stroke', 'rgba(255,255,255,0.82)')
          .attr('stroke-width', 1.4)
          .attr('rx', 5)
          .append('title')
          .text(`${row.region} - ${labels[col as keyof typeof labels]}: ${Math.round(val * 100)}%`)

        svg.append('text')
          .attr('x', x(col)! + x.bandwidth() / 2)
          .attr('y', y(row.region)! + y.bandwidth() / 2 + 5)
          .attr('text-anchor', 'middle')
          .attr('font-size', '11px')
          .attr('font-weight', '900')
          .attr('stroke-width', isDarkCell ? 2.6 : 2)
          .attr('stroke-linejoin', 'round')
          .style('paint-order', 'stroke fill')
          .style('stroke', isDarkCell ? 'rgba(26, 26, 26, 0.4)' : 'rgba(255, 255, 255, 0.88)')
          .style('fill', isDarkCell ? '#ffffff' : '#1a1a1a')
          .text(`${Math.round(val * 100)}%`)
      })
    })
  }, [])

  return <div ref={containerRef} className="db-field-quality-wrap" />
}

/**
 * Craftsmanship Technique Linkage
 * Chord diagram showing how different crafts interact
 */
function CraftsmanshipChord() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const container = d3.select(containerRef.current)
    container.selectAll('*').remove()

    const width = 460
    const height = 430
    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('class', 'db-preview-svg')
    const center = { x: width / 2, y: height / 2 }
    const sourceLayout: Record<string, { x: number; y: number; color: string }> = {
      '大木作': { x: 230, y: 118, color: '#8b7355' },
      '瓦石作': { x: 146, y: 286, color: '#4a6b5a' },
      '油漆作': { x: 314, y: 286, color: '#c14b3a' },
    }
    const targetLayout: Record<string, { x: number; y: number }> = {
      '斗栱组装': { x: 86, y: 72 },
      '屋架举折': { x: 374, y: 72 },
      '台基须弥': { x: 64, y: 220 },
      '脊饰瑞兽': { x: 118, y: 374 },
      '和玺彩画': { x: 342, y: 374 },
      '地仗披麻': { x: 396, y: 220 },
    }
    const bandWidth = d3.scaleLinear().domain([30, 85]).range([7, 18])
    const sourceTotals = d3.rollup(CRAFT_RELATIONS, rows => d3.sum(rows, d => d.value), d => d.source)

    svg.append('circle')
      .attr('cx', center.x)
      .attr('cy', center.y)
      .attr('r', 156)
      .attr('fill', 'rgba(139, 115, 85, 0.045)')
      .attr('stroke', 'rgba(139, 115, 85, 0.12)')
      .attr('stroke-dasharray', '2 8')

    svg.append('circle')
      .attr('cx', center.x)
      .attr('cy', center.y)
      .attr('r', 82)
      .attr('fill', 'rgba(255,252,242,0.62)')
      .attr('stroke', 'rgba(139, 115, 85, 0.12)')

    CRAFT_RELATIONS.forEach((rel, i) => {
      const source = sourceLayout[rel.source]
      const target = targetLayout[rel.target]
      const bendX = center.x + (i % 2 === 0 ? -18 : 18)
      const bendY = center.y + (source.y < center.y ? -10 : 14)
      const path = `M ${source.x} ${source.y} Q ${bendX} ${bendY} ${target.x} ${target.y}`

      svg.append('path')
        .attr('d', path)
        .attr('fill', 'none')
        .attr('stroke', source.color)
        .attr('stroke-width', bandWidth(rel.value))
        .attr('stroke-linecap', 'round')
        .attr('opacity', 0.26)

      svg.append('path')
        .attr('d', path)
        .attr('fill', 'none')
        .attr('stroke', source.color)
        .attr('stroke-width', 1.4)
        .attr('stroke-linecap', 'round')
        .attr('opacity', 0.82)
        .append('title')
        .text(`${rel.source} -> ${rel.target}: ${rel.value}`)
    })

    Object.entries(targetLayout).forEach(([name, pos]) => {
      const rel = CRAFT_RELATIONS.find(item => item.target === name)
      const source = rel ? sourceLayout[rel.source] : sourceLayout['大木作']

      svg.append('rect')
        .attr('x', pos.x - 46)
        .attr('y', pos.y - 17)
        .attr('width', 92)
        .attr('height', 34)
        .attr('rx', 6)
        .attr('fill', 'rgba(255,254,250,0.96)')
        .attr('stroke', source.color)
        .attr('stroke-width', 2)
        .attr('filter', 'drop-shadow(0 6px 12px rgba(139, 115, 85, 0.12))')

      svg.append('text')
        .attr('x', pos.x)
        .attr('y', pos.y - 2)
        .attr('text-anchor', 'middle')
        .attr('font-size', '14px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(name)

      svg.append('text')
        .attr('x', pos.x)
        .attr('y', pos.y + 12)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', '900')
        .attr('fill', source.color)
        .text(`${rel?.value ?? 0} 关联强度`)
    })

    Object.entries(sourceLayout).forEach(([name, pos]) => {
      svg.append('circle')
        .attr('cx', pos.x)
        .attr('cy', pos.y)
        .attr('r', 42)
        .attr('fill', 'rgba(255,254,252,0.98)')
        .attr('stroke', pos.color)
        .attr('stroke-width', 5)
        .attr('filter', 'drop-shadow(0 10px 18px rgba(139, 115, 85, 0.14))')

      svg.append('text')
        .attr('x', pos.x)
        .attr('y', pos.y - 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', '17px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(name)

      svg.append('text')
        .attr('x', pos.x)
        .attr('y', pos.y + 17)
        .attr('text-anchor', 'middle')
        .attr('font-size', '13px')
        .attr('font-weight', '900')
        .attr('fill', pos.color)
        .text(sourceTotals.get(name) ?? 0)
    })

    svg.append('text')
      .attr('x', center.x)
      .attr('y', center.y - 8)
      .attr('text-anchor', 'middle')
      .attr('font-size', '13px')
      .attr('font-weight', '900')
      .attr('fill', 'rgba(17, 51, 85, 0.72)')
      .text('工种')

    svg.append('text')
      .attr('x', center.x)
      .attr('y', center.y + 12)
      .attr('text-anchor', 'middle')
      .attr('font-size', '13px')
      .attr('font-weight', '900')
      .attr('fill', 'rgba(17, 51, 85, 0.72)')
      .text('技法链路')

  }, [])

  return <div ref={containerRef} className="db-layer-chord-wrap" />
}

/**
 * Ritual Hierarchy Ring Array
 * Ranking building types by traditional status
 */
function HierarchyPolarRings() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const container = d3.select(containerRef.current)
    container.selectAll('*').remove()

    const width = 460
    const height = 520
    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('class', 'db-preview-svg')
    const center = { x: width / 2, y: 218 }

    const maxFreq = d3.max(HIERARCHY_LEVELS, d => d.freq) || 1
    const totalFreq = d3.sum(HIERARCHY_LEVELS, d => d.freq)
    const ringArc = d3.arc<any>()
    const colors = ['#C14B3A', '#D4A84B', '#544a42', '#4a6b5a']
    const outerBase = 176
    const ringStep = 32
    const ringWidth = 20
    const ruleAxes = [
      { label: '顶制', angle: -Math.PI / 2 },
      { label: '瓦色', angle: 0 },
      { label: '台基', angle: Math.PI / 2 },
      { label: '彩画', angle: Math.PI },
      { label: '开间', angle: Math.PI * 0.25 },
      { label: '用途', angle: -Math.PI * 0.75 },
    ]

    svg.append('circle')
      .attr('cx', center.x)
      .attr('cy', center.y)
      .attr('r', outerBase + 20)
      .attr('fill', 'rgba(139, 115, 85, 0.045)')
      .attr('stroke', 'rgba(139, 115, 85, 0.16)')
      .attr('stroke-dasharray', '2 7')

    ruleAxes.forEach(axis => {
      const x1 = center.x + Math.cos(axis.angle) * 58
      const y1 = center.y + Math.sin(axis.angle) * 58
      const x2 = center.x + Math.cos(axis.angle) * (outerBase + 11)
      const y2 = center.y + Math.sin(axis.angle) * (outerBase + 11)
      const labelX = center.x + Math.cos(axis.angle) * (outerBase + 34)
      const labelY = center.y + Math.sin(axis.angle) * (outerBase + 34)

      svg.append('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
        .attr('stroke', 'rgba(17, 51, 85, 0.12)')
        .attr('stroke-width', 1.2)

      svg.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', Math.abs(Math.cos(axis.angle)) < 0.2 ? 'middle' : Math.cos(axis.angle) > 0 ? 'start' : 'end')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '13px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(axis.label)
    })

    HIERARCHY_LEVELS.forEach((level, i) => {
      const outerRadius = outerBase - i * ringStep
      const innerRadius = outerRadius - ringWidth
      const sweep = Math.PI * 2 * (0.34 + (level.freq / maxFreq) * 0.6)
      const startAngle = -Math.PI / 2
      const endAngle = Math.min(startAngle + sweep, Math.PI * 1.5)
      const color = colors[i % colors.length]

      svg.append('path')
        .attr('d', ringArc({ innerRadius, outerRadius, startAngle: 0, endAngle: Math.PI * 2 }) || '')
        .attr('transform', `translate(${center.x}, ${center.y})`)
        .attr('fill', 'rgba(139, 115, 85, 0.065)')
        .attr('stroke', 'rgba(139, 115, 85, 0.16)')

      svg.append('path')
        .attr('d', ringArc({ innerRadius, outerRadius, startAngle, endAngle }) || '')
        .attr('transform', `translate(${center.x}, ${center.y})`)
        .attr('fill', color)
        .attr('fill-opacity', 0.2)
        .attr('stroke', color)
        .attr('stroke-width', 3)
        .attr('stroke-linejoin', 'round')

      const dots = Math.min(34, Math.max(10, Math.round(level.freq / 7)))
      const dotRadius = (innerRadius + outerRadius) / 2
      for (let j = 0; j < dots; j++) {
        const angle = (j / dots) * Math.PI * 2 - Math.PI / 2
        svg.append('circle')
          .attr('cx', center.x + Math.cos(angle) * dotRadius)
          .attr('cy', center.y + Math.sin(angle) * dotRadius)
          .attr('r', j % 5 === 0 ? 3.5 : 2.5)
          .attr('fill', color)
          .attr('opacity', j / dots < level.freq / maxFreq ? 0.88 : 0.22)
      }

      svg.append('text')
        .attr('x', center.x + Math.cos(endAngle - 0.04) * (outerRadius + 8))
        .attr('y', center.y + Math.sin(endAngle - 0.04) * (outerRadius + 8))
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '14px')
        .attr('font-weight', '900')
        .attr('fill', color)
        .text(level.freq)
    })

    svg.append('circle')
      .attr('cx', center.x)
      .attr('cy', center.y)
      .attr('r', 58)
      .attr('fill', 'rgba(255, 252, 242, 0.96)')
      .attr('stroke', 'rgba(139, 115, 85, 0.55)')
      .attr('stroke-width', 2.5)

    svg.append('text')
      .attr('x', center.x)
      .attr('y', center.y - 12)
      .attr('text-anchor', 'middle')
      .attr('font-size', '23px')
      .attr('font-weight', '900')
      .attr('fill', '#113355')
      .text('礼制')

    svg.append('text')
      .attr('x', center.x)
      .attr('y', center.y + 14)
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .attr('font-weight', '900')
      .attr('fill', '#8b7355')
      .text(`${totalFreq} 样本`)

    HIERARCHY_LEVELS.forEach((level, i) => {
      const y = 424 + i * 24
      const color = colors[i % colors.length]

      svg.append('rect')
        .attr('x', 36)
        .attr('y', y - 10)
        .attr('width', 16)
        .attr('height', 16)
        .attr('rx', 3)
        .attr('fill', color)
        .attr('fill-opacity', 0.72)

      svg.append('text')
        .attr('x', 62)
        .attr('y', y + 2)
        .attr('font-size', '13px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(`${level.name} · ${level.label}`)

      svg.append('text')
        .attr('x', 424)
        .attr('y', y + 2)
        .attr('text-anchor', 'end')
        .attr('font-size', '13px')
        .attr('font-weight', '900')
        .attr('fill', color)
        .text(`${level.freq}`)
    })
  }, [])

  return <div ref={containerRef} className="db-polar-matrix-wrap" />
}

/**
 * Climate Adaptation Profiles
 * Radar charts for structural performance
 */
function ClimateRadarMatrix() {
  const containerRef = useRef<HTMLDivElement>(null)
  const features = ['保温', '排水', '抗震', '通风', '采光', '遮阳']
  const profiles = [
    { name: '北京官式', note: '厚墙屋面 · 强抗震', values: [0.95, 0.45, 0.9, 0.35, 0.75, 0.6], color: '#C14B3A' },
    { name: '福建民居', note: '高排水 · 强通风', values: [0.35, 0.98, 0.75, 0.95, 0.82, 0.92], color: '#00BFA8' },
    { name: '山西大院', note: '保温蓄热 · 防风沙', values: [0.98, 0.55, 0.85, 0.45, 0.65, 0.55], color: '#D4A84B' },
  ]

  useEffect(() => {
    if (!containerRef.current) return
    const container = d3.select(containerRef.current)
    container.selectAll('*').remove()

    const width = 1080
    const height = 230
    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('class', 'db-preview-svg')
    const line = d3.line<[number, number]>()
      .x(d => d[0])
      .y(d => d[1])
      .curve(d3.curveLinearClosed)

    profiles.forEach((p, idx) => {
      const cx = 180 + idx * 360
      const cy = 96
      const radius = 58
      const point = (value: number, i: number, offset = 0) => {
        const angle = (i * 60 - 90) * Math.PI / 180
        const r = radius * value + offset
        return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as [number, number]
      }

      svg.append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', radius + 24)
        .attr('fill', 'rgba(139, 115, 85, 0.025)')
        .attr('stroke', 'rgba(139, 115, 85, 0.06)')

      for (let level = 1; level <= 4; level++) {
        const gridPoints = features.map((_, i) => point(level / 4, i))
        svg.append('polygon')
          .attr('points', gridPoints.map(d => d.join(',')).join(' '))
          .attr('fill', level === 4 ? 'rgba(255, 252, 242, 0.45)' : 'none')
          .attr('stroke', 'rgba(17, 51, 85, 0.12)')
          .attr('stroke-width', level === 4 ? 1.4 : 0.9)
      }

      features.forEach((f, i) => {
        const angle = (i * 60 - 90) * Math.PI / 180
        const labelX = cx + Math.cos(angle) * (radius + 25)
        const labelY = cy + Math.sin(angle) * (radius + 25)

        svg.append('line')
          .attr('x1', cx)
          .attr('y1', cy)
          .attr('x2', cx + Math.cos(angle) * radius)
          .attr('y2', cy + Math.sin(angle) * radius)
          .attr('stroke', 'rgba(17, 51, 85, 0.14)')
          .attr('stroke-width', 1)

        svg.append('text')
          .attr('x', labelX)
          .attr('y', labelY)
          .attr('text-anchor', Math.abs(Math.cos(angle)) < 0.2 ? 'middle' : Math.cos(angle) > 0 ? 'start' : 'end')
          .attr('dominant-baseline', 'middle')
          .attr('font-size', '13px')
          .attr('font-weight', '900')
          .attr('fill', '#113355')
          .text(f)
      })

      const points = p.values.map((v, i) => point(v, i))
      svg.append('path')
        .attr('d', line(points) || '')
        .attr('fill', p.color)
        .attr('fill-opacity', 0.28)
        .attr('stroke', p.color)
        .attr('stroke-width', 4)
        .attr('stroke-linejoin', 'round')
        .attr('filter', 'drop-shadow(0 8px 14px rgba(0,0,0,0.10))')

      points.forEach((pt, i) => {
        svg.append('circle')
          .attr('cx', pt[0])
          .attr('cy', pt[1])
          .attr('r', 4.2)
          .attr('fill', '#fffefc')
          .attr('stroke', p.color)
          .attr('stroke-width', 3)

        svg.append('text')
          .attr('x', pt[0])
          .attr('y', pt[1] - 8)
          .attr('text-anchor', 'middle')
          .attr('font-size', '9px')
          .attr('font-weight', '900')
          .attr('fill', p.color)
          .text(Math.round(p.values[i] * 100))
      })

      svg.append('line')
        .attr('x1', cx - 86)
        .attr('x2', cx + 86)
        .attr('y1', 189)
        .attr('y2', 189)
        .attr('stroke', p.color)
        .attr('stroke-width', 4)
        .attr('stroke-linecap', 'round')

      svg.append('text')
        .attr('x', cx)
        .attr('y', 209)
        .attr('text-anchor', 'middle')
        .attr('font-size', '18px')
        .attr('font-weight', '900')
        .attr('fill', '#113355')
        .text(p.name)

      svg.append('text')
        .attr('x', cx)
        .attr('y', 226)
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px')
        .attr('font-weight', '800')
        .attr('fill', 'rgba(17, 51, 85, 0.62)')
        .text(p.note)
    })

  }, [])

  return <div ref={containerRef} className="db-radar-matrix-wrap" />
}

/**
 * Architectural Word Cloud
 * Densified with real technical terms
 */
function ArchitecturalEtymologyCloud({ data }: { data: PreparedDashboardData }) {
  const width = 520
  const height = 280

  const terms = [
    { t: '斗栱', v: 95 }, { t: '营造法式', v: 92 }, { t: '抬梁式', v: 88 },
    { t: '穿斗式', v: 85 }, { t: '庑殿顶', v: 82 }, { t: '歇山顶', v: 80 },
    { t: '雀替', v: 75 }, { t: '垂花门', v: 72 }, { t: '须弥座', v: 70 },
    { t: '戗脊', v: 68 }, { t: '吻兽', v: 65 }, { t: '藻井', v: 62 },
    { t: '如意斗栱', v: 60 }, { t: '霸王拳', v: 58 }, { t: '抱鼓石', v: 55 },
    { t: '和玺彩画', v: 52 }, { t: '旋子彩画', v: 50 }, { t: '苏式彩画', v: 48 },
    { t: '一斗三升', v: 45 }, { t: '计心造', v: 42 }, { t: '偷心造', v: 40 },
    { t: '铺作', v: 38 }, { t: '普拍枋', v: 36 }, { t: '阑额', v: 35 },
    { t: '月梁', v: 33 }, { t: '驼峰', v: 32 }, { t: '瓜柱', v: 30 },
    { t: '平梁', v: 28 }, { t: '角梁', v: 26 }, { t: '昂', v: 25 },
    { t: '重栱', v: 24 }, { t: '单栱', v: 22 }, { t: '慢栱', v: 20 },
    { t: '泥道栱', v: 18 }, { t: '瓜子栱', v: 16 }, { t: '令栱', v: 15 },
    { t: '替木', v: 14 }, { t: '散斗', v: 12 }, { t: '齐心斗', v: 10 },
    { t: '柱础', v: 34 }, { t: '金柱', v: 31 }, { t: '檩条', v: 29 },
    { t: '博风板', v: 27 }, { t: '封檐板', v: 24 }, { t: '槅扇', v: 23 },
    { t: '隔扇', v: 22 }, { t: '雀板', v: 21 }, { t: '檐柱', v: 20 },
    { t: '阑槛', v: 19 }, { t: '勾阑', v: 18 }, { t: '台明', v: 17 },
    { t: '地仗', v: 16 }, { t: '望板', v: 15 }, { t: '飞椽', v: 14 },
    { t: '老角梁', v: 13 }, { t: '仔角梁', v: 13 }, { t: '叉手', v: 12 },
    { t: '托脚', v: 12 }, { t: '驼墩', v: 11 }, { t: '压脊', v: 11 },
    { t: '博脊', v: 10 }, { t: '收山', v: 10 }, { t: '步架', v: 9 },
    { t: '檐口', v: 9 }, { t: '戗兽', v: 9 }, { t: '栌斗', v: 8 },
    { t: '散水', v: 8 }, { t: '垫板', v: 8 }, { t: '台基', v: 8 },
  ]

  type CloudWord = {
    token: { t: string; v: number }
    x: number
    y: number
    fontSize: number
    opacity: number
    colorIndex: number
    box: { left: number; right: number; top: number; bottom: number }
  }

  const placedWords: CloudWord[] = []
  const sortedTerms = terms
    .map((token, index) => ({ token, index }))
    .sort((a, b) => b.token.v - a.token.v)

  const overlaps = (box: CloudWord['box']) =>
    placedWords.some((word) => (
      box.left < word.box.right &&
      box.right > word.box.left &&
      box.top < word.box.bottom &&
      box.bottom > word.box.top
    ))

  sortedTerms.forEach(({ token, index }) => {
    const fontSize = 8 + Math.sqrt(token.v / 100) * 18
    const textWidth = token.t.length * fontSize * 1.02
    const textHeight = fontSize * 1.18
    const padding = Math.max(3, fontSize * 0.18)

    for (let attempt = 0; attempt < 900; attempt += 1) {
      const angle = attempt * 0.48 + index * 0.17
      const radius = Math.sqrt(attempt) * 7.2
      const x = width / 2 + Math.cos(angle) * radius * 1.38
      const y = height / 2 + Math.sin(angle) * radius * 0.82
      const box = {
        left: x - textWidth / 2 - padding,
        right: x + textWidth / 2 + padding,
        top: y - textHeight / 2 - padding,
        bottom: y + textHeight / 2 + padding,
      }

      if (
        box.left < 10 ||
        box.right > width - 10 ||
        box.top < 12 ||
        box.bottom > height - 12 ||
        overlaps(box)
      ) {
        continue
      }

      placedWords.push({
        token,
        x,
        y,
        fontSize,
        opacity: 0.68 + 0.32 * (token.v / 100),
        colorIndex: index,
        box,
      })
      break
    }
  })

  const cloudWords = placedWords.sort((a, b) => a.colorIndex - b.colorIndex)

  const colors = ['#C14B3A', '#544a42', '#4a6b5a', '#D4A84B', '#8B7355']

  return (
    <div className="db-semantic-word-cloud-container">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="db-preview-svg db-semantic-word-cloud">
        <g className="db-word-cloud__words">
          {cloudWords.map((word, i) => (
            <text key={i} x={word.x} y={word.y} fontSize={word.fontSize} fill={colors[word.colorIndex % colors.length]} fillOpacity={word.opacity} textAnchor="middle" dominantBaseline="middle" fontWeight="900" style={{ fill: colors[word.colorIndex % colors.length], filter: 'drop-shadow(0 0 2px rgba(255,252,242,0.85))' }}>
              {word.token.t}
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
}

function CentralGlobe({ data, activePanel, onSelect }: { data: PreparedDashboardData; activePanel: string; onSelect: (id: DashboardModelId) => void }) {
  const nodes = [
    { id: 'field-quality', label: '营造矩阵', value: 28, color: '#00A7D8' },
    { id: 'archive-coverage', label: '等级分布', value: 85, color: '#00BFA8' },
    { id: 'corpus-index', label: '技艺链条', value: 142, color: '#C14B3A' },
    { id: 'media-audit', label: '辞源术语', value: 524, color: '#D4A84B' },
  ] as { id: DashboardModelId; label: string; value: number; color: string }[]

  const totalValue = data.telemetry.buildingCount + data.telemetry.archiveCount + data.telemetry.corpusCount + data.telemetry.mediaNodeCount

  return (
    <section className={`db-center-stage ${activePanel === 'center' ? 'is-active' : ''}`}>
      <div className="db-center-stage__topline">
        <span aria-hidden="true" />
        <strong>古建筑营造技艺数字图谱</strong>
        <span aria-hidden="true" />
      </div>
      <div className="db-center-stage__copy">
        <p>TRADITIONAL KNOWLEDGE GRAPH</p>
        <strong>营造法式 · 匠心传承 · 数字化索引</strong>
      </div>
      <div className="db-globe-stage">
        <div className="db-center-stage__halo" style={{ background: 'radial-gradient(circle, rgba(139, 115, 85, 0.12) 0%, transparent 70%)' }} />
        <svg viewBox="0 0 720 520" preserveAspectRatio="xMidYMid meet" className="db-globe-stage__svg">
          <defs>
            <radialGradient id="globeGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff" />
              <stop offset="100%" stopColor="#fdfcf0" />
            </radialGradient>
          </defs>
          <circle cx="360" cy="260" r="160" fill="none" stroke="rgba(139, 115, 85, 0.15)" strokeWidth="1" strokeDasharray="10 5" />
          <circle cx="360" cy="260" r="120" fill="url(#globeGrad)" stroke="rgba(139, 115, 85, 0.3)" strokeWidth="2" />
          <text x="360" y="260" textAnchor="middle" fontSize="64" fontWeight="900" fill="#113355" style={{ filter: 'drop-shadow(0 4px 12px rgba(139, 115, 85, 0.2))' }}>{totalValue}</text>
          <text x="360" y="300" textAnchor="middle" fontSize="16" fontWeight="800" fill="#8b7355" letterSpacing="0.5em">DATA NODES</text>
          {nodes.map((node, i) => {
            const angle = (i * 90 - 45) * Math.PI / 180
            const x = 360 + Math.cos(angle) * 200
            const y = 260 + Math.sin(angle) * 200
            return (
              <g key={node.id} className="db-globe-node" onClick={() => onSelect(node.id)}>
                <line x1="360" y1="260" x2={x} y2={y} stroke="rgba(139, 115, 85, 0.2)" strokeWidth="1" />
                <circle cx={x} cy={y} r="52" fill="#fffefb" stroke="#b03a2e" strokeWidth="3" filter="drop-shadow(0 4px 12px rgba(139, 115, 85, 0.1))" />
                <text x={x} y={y - 8} textAnchor="middle" fontSize="14" fontWeight="900" fill="#1a1a1a">{node.label}</text>
                <text x={x} y={y + 18} textAnchor="middle" fontSize="18" fontWeight="900" fill="#b03a2e">{node.value}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="db-center-stage__metrics">
        <MetricTile label="营造样本" value={78} displayValue="433" tone={0} />
        <MetricTile label="匠心条目" value={45} displayValue="8.2k" tone={1} />
        <MetricTile label="语义关联" value={92} displayValue="12.5k" tone={2} />
        <MetricTile label="数字化率" value={90} displayValue="90.4%" tone={3} />
      </div>
    </section>
  )
}

function DashboardShell({ data, onEnterMuseum, activePanel, autoPlay }: { data: PreparedDashboardData; onEnterMuseum?: () => void; activePanel: string; autoPlay: any }) {
  const activateModel = (id: DashboardModelId) => {
    const index = DASHBOARD_MODELS.findIndex(m => m.id === id)
    if (index >= 0) {
      autoPlay.setActiveIndex(index)
      autoPlay.markInteraction()
    }
  }

  return (
    <div className="db-dashboard-container">
      <header className="db-command-header db-command-header--visual">
        <div className="db-command-title">
          <h1>古建筑数据可视化大屏</h1>
          {onEnterMuseum && (
            <button className="db-enter-museum-btn db-enter-museum-btn--header" onClick={onEnterMuseum}>
              进入 3D 博物馆
            </button>
          )}
        </div>
      </header>

      <main className="db-command-grid db-command-grid--visual">
        <div className="db-column db-column--left db-column--visual-left">
          <Panel id="quality" title="区域营造特征测度矩阵" activePanel={activePanel} onActivate={() => activateModel('field-quality')}>
            <RegionalCharacterMatrix />
          </Panel>
          <Panel id="corpus" title="营造技艺谱系关联图" activePanel={activePanel} onActivate={() => activateModel('corpus-index')}>
            <CraftsmanshipChord />
          </Panel>
        </div>

        <div className="db-center-stack">
          <CentralGlobe data={data} activePanel={activePanel} onSelect={activateModel} />
          <Panel id="chapters" title="建筑物理适应性剖面分析" activePanel={activePanel} onActivate={() => activateModel('chapter-readiness')}>
            <ClimateRadarMatrix />
          </Panel>
        </div>

        <div className="db-column db-column--right db-column--visual-right">
          <Panel id="archives" title="礼制等级规制模数环阵" activePanel={activePanel} onActivate={() => activateModel('archive-coverage')}>
            <HierarchyPolarRings />
          </Panel>
          <Panel id="media" title="营造辞源术语语义词云" activePanel={activePanel} onActivate={() => activateModel('media-audit')}>
            <ArchitecturalEtymologyCloud data={data} />
          </Panel>
        </div>
      </main>
    </div>
  )
}

export default function BigScreenDashboard({ onEnterMuseum, mode = 'standalone' }: { onEnterMuseum?: () => void; mode?: 'standalone' | 'museum-entry' }) {
  const [data, setData] = useState<PreparedDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const autoPlay = useDashboardAutoPlay(DASHBOARD_MODELS)

  useEffect(() => {
    loadDashboardData().then(d => {
      setData(d)
      setLoading(false)
    })
  }, [])

  const activePanel = autoPlay.activeIndex !== null ? PANEL_BY_MODEL[DASHBOARD_MODELS[autoPlay.activeIndex].id] : 'center'

  if (loading || !data) return <div className="db-loading-state"><div className="db-spinner" /></div>

  return (
    <div className={`db-dashboard db-dashboard--visual ${mode === 'museum-entry' ? 'db-dashboard--museum-entry' : ''}`}>
      <style dangerouslySetInnerHTML={{
        __html: `
        :root {
          --tech-cyan: #b03a2e; /* Cinnabar Red */
          --tech-blue: #1a1a1a; /* Deep Ink */
          --tech-border: #d7cbb6; /* Paper Crease Color */
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          height: 100vh !important;
          overflow: hidden !important;
        }
        .db-dashboard--visual {
          height: 100vh !important;
          overflow: hidden !important;
          padding: 8px !important;
          background: #f7f2e7 !important;
          display: grid !important;
          grid-template-rows: 54px 1fr !important;
          gap: 10px !important;
        }
        .db-command-header--visual {
          height: 100% !important;
          margin: 0 !important;
        }
        .db-command-wing {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 15px !important;
          height: 100% !important;
          padding: 0 10px !important;
          clip-path: none !important;
          background: transparent !important;
        }
        .db-command-header--visual {
          height: 100% !important;
          margin: 0 !important;
          background: #fdfcf0 !important;
          border-bottom: 2px solid #8b7355 !important;
          display: flex !important;
          justify-content: center !important;
          align-items: center !important;
          box-shadow: 0 4px 20px rgba(139, 115, 85, 0.08) !important;
        }
        .db-command-title {
          display: flex !important;
          justify-content: center !important;
          align-items: center !important;
          gap: 20px !important;
          width: 100% !important;
        }
        .db-command-title h1 {
          font-size: 24px !important;
          color: #113355 !important;
          font-weight: 900 !important;
          margin: 0 !important;
          letter-spacing: 2px !important;
        }
        .db-command-grid--visual {
          height: calc(100vh - 80px) !important;
          display: grid !important;
          grid-template-columns: 320px 1fr 320px !important;
          gap: 12px !important;
        }
        .db-dashboard--museum-entry .db-command-grid--visual {
          grid-template-columns: clamp(340px, 18vw, 400px) minmax(0, 1fr) clamp(340px, 18vw, 400px) !important;
          gap: 10px !important;
        }
        .db-center-stack {
          display: grid !important;
          grid-template-rows: 1fr 260px !important;
          gap: 12px !important;
          height: 100% !important;
        }
        .db-tech-panel {
          background: #fdfcf0 !important;
          border: 1px solid #d7cbb6 !important;
          border-radius: 2px !important;
          display: flex !important;
          flex-direction: column !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.02) !important;
        }
        .db-tech-panel__head {
          background: transparent !important;
          border-bottom: 1px solid #d7cbb6 !important;
          padding: 8px 12px !important;
          display: flex !important;
          align-items: center !important;
        }
        .db-tech-panel__diamond {
          display: none !important;
        }
        .db-tech-panel__head h3 {
          color: #8b7355 !important;
          font-size: 15px !important;
          letter-spacing: 1px !important;
        }
        .db-tech-panel__body {
          flex: 1 !important;
          padding: 10px !important;
          display: flex !important;
          flex-direction: column !important;
          min-height: 0 !important;
        }
        .db-panel-chart {
          flex: 1 !important;
          min-height: 0 !important;
        }
        .db-field-quality-wrap,
        .db-layer-chord-wrap,
        .db-polar-matrix-wrap,
        .db-semantic-word-cloud-container {
          width: 100% !important;
          height: 100% !important;
          min-height: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          overflow: hidden !important;
        }
        .db-field-quality-wrap .db-preview-svg,
        .db-layer-chord-wrap .db-preview-svg,
        .db-polar-matrix-wrap .db-preview-svg,
        .db-semantic-word-cloud-container .db-preview-svg {
          width: 100% !important;
          height: 100% !important;
        }
        .db-radar-matrix-wrap,
        .db-radar-matrix-wrap .db-preview-svg {
          width: 100% !important;
          height: 100% !important;
          min-height: 0 !important;
        }
        .db-center-stage {
          display: flex !important;
          flex-direction: column !important;
          height: 100% !important;
          padding: 15px !important;
          background: rgba(255, 255, 255, 0.2) !important;
          border-radius: 8px !important;
          border: 1px dashed #d7cbb6 !important;
        }
        .db-globe-stage {
          flex: 1 !important;
          min-height: 0 !important;
          position: relative !important;
          display: flex !important;
          justify-content: center !important;
          align-items: center !important;
        }
        .db-globe-stage__svg {
          height: 100% !important;
          max-height: 100% !important;
        }
        .db-semantic-word-cloud text {
          transition: all 0.3s ease !important;
        }
      `}} />
      <DashboardShell data={data} onEnterMuseum={onEnterMuseum} activePanel={activePanel} autoPlay={autoPlay} />
    </div>
  )
}
