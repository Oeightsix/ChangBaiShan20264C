import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as d3 from 'd3'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import type { BuildingPointProperties, CaseStudyData, EcdfGroup, GeoJsonFeatureCollection } from '../types/data'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import ChapterGuidePanel from '../components/ui/ChapterGuidePanel'
import { loadCaseStudies, loadEcdfData, loadBuildingsGeoJson } from '../utils/dataLoader'
import { ChartCard, DataTable, HeatmapChart, HorizontalBarRankChart, LollipopChart, MultiLineChart, RidgelineChart, ScatterPlotChart, ViolinLiteChart } from '../components/visualizations/DenseCharts'

gsap.registerPlugin(ScrollTrigger)

// 提取的定制材料颜色
const C_COLORS: Record<string, string> = {
  '木构': '#9C7A4F',       // 棕色
  '石构': '#8B98A8',       // 蓝灰色
  '砖木构': '#B8472A',      // 赭红色
  '土构': '#D4A373',        // 辅助补充
  '土砖构': '#D4A373',
}

const chapterMeta = CHAPTER_DEFINITIONS.find((chapter) => chapter.id === 'chapter3')

const CH3_SECTIONS = [
  { id: 'material-climate-claim', label: '命题导读', sublabel: '材候共同决定命运' },
  { id: 'ecdf-evidence', label: '寿命曲线', sublabel: 'ECDF 证据' },
  { id: 'matrix-evidence', label: '气候交叉', sublabel: '气候×建材矩阵' },
  { id: 'fate-samples', label: '命运样本', sublabel: '跨章锚点' },
]
const CH3_SELECTORS = ['.ch3-header', '.ch3-ecdf-container', '.ch3-matrix', '.ch3-cases']

export default function Chapter3() {
  const { registerSteps, setActiveStep: setCtxStep } = useChapterStepContext()
  const containerRef = useRef<HTMLDivElement>(null)
  const ecdfRef = useRef<SVGSVGElement>(null)
  const matrixRef = useRef<SVGSVGElement>(null)
  const [ecdfData, setEcdfData] = useState<Record<string, EcdfGroup> | null>(null)
  const [bldData, setBldData] = useState<BuildingPointProperties[] | null>(null)
  const [caseStudies, setCaseStudies] = useState<CaseStudyData | null>(null)
  const [drawProgress, setDrawProgress] = useState(0)

  // Hover 状态用于 Tooltip
  const [hoverInfo, setHoverInfo] = useState<{ x: number, y: number, name: string, age: number, material: string } | null>(null)

  useEffect(() => {
    registerSteps(CH3_SECTIONS, (n) => {
      document.querySelector(CH3_SELECTORS[n])?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    Promise.all([
      loadEcdfData(),
      loadBuildingsGeoJson(),
      loadCaseStudies().catch(() => null),
    ]).then(([ecdf, g, cases]) => {
      setEcdfData(ecdf)
      const features = g.features.map((f) => f.properties)
      setBldData(features)
      if (cases) setCaseStudies(cases)
    }).catch(console.error)
  }, [])

  const materialStats = React.useMemo(() => {
    if (!ecdfData) return []
    const MAT_META: Record<string, { color: string; insight: string }> = {
      '木构': { color: '#9C7A4F', insight: '受潮湿气候与虫蛀侵害，保存期限受限于修缮频率' },
      '石构': { color: '#8B98A8', insight: '耐候性最强，唐宋以前的石桥、石阙至今屹立不倒' },
      '砖木构': { color: '#B8472A', insight: '砖石包裹木结构，寿命介于两者之间，明清大量采用' },
    }
    return ['木构', '石构', '砖木构'].map(mat => {
      const keys = Object.keys(ecdfData).filter(k => k.startsWith(mat + '_'))
      let totalCount = 0
      const allAges: number[] = []
      keys.forEach(k => {
        totalCount += ecdfData[k].count
        const ages = ecdfData[k].ages as number[] | undefined
        if (ages) allAges.push(...ages)
      })
      const mean = allAges.length > 0
        ? Math.round(allAges.reduce((a, b) => a + b, 0) / allAges.length)
        : Math.round(ecdfData[keys[0]]?.median_age ?? 0)
      return { mat, count: totalCount, mean, ...MAT_META[mat] }
    })
  }, [ecdfData])

  const climateRidgelineSeries = React.useMemo(() => {
    if (!ecdfData) return []
    return Object.entries(ecdfData)
      .filter(([key, group]) => key.includes('_') && !key.startsWith('土砖构') && group.count >= 5 && Array.isArray(group.ages))
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([key, group]) => {
        const [material, climate] = key.split('_')
        return {
          label: `${material} · ${climate}`,
          values: (group.ages as number[]) ?? [],
          color: C_COLORS[material] ?? '#9C7A4F',
        }
      })
  }, [ecdfData])

  const materialViolinSeries = React.useMemo(() => {
    if (!ecdfData) return []
    return ['木构', '砖木构', '石构'].map((mat) => {
      const keys = Object.keys(ecdfData).filter((k) => k.startsWith(mat + '_'))
      const allAges: number[] = []
      keys.forEach((k) => {
        const ages = ecdfData[k].ages as number[] | undefined
        if (ages) allAges.push(...ages)
      })
      return { label: mat, values: allAges, color: C_COLORS[mat] ?? '#9C7A4F' }
    }).filter((s) => s.values.length > 0)
  }, [ecdfData])

  const materialSummaryRows = React.useMemo(() => {
    return materialStats.map((item) => {
      const sorted = (() => {
        if (!ecdfData) return []
        const keys = Object.keys(ecdfData).filter((k) => k.startsWith(item.mat + '_'))
        const ages: number[] = []
        keys.forEach((k) => { const a = ecdfData[k].ages as number[] | undefined; if (a) ages.push(...a) })
        return [...ages].sort((a, b) => a - b)
      })()
      const q1 = sorted[Math.floor(sorted.length * 0.25)] ?? 0
      const q3 = sorted[Math.floor(sorted.length * 0.75)] ?? 0
      const pct200 = sorted.length > 0 ? Math.round((sorted.filter((v) => v > 200).length / sorted.length) * 100) : 0
      return {
        mat: item.mat,
        count: `${item.count}`,
        mean: `${item.mean} 年`,
        q1: `${Math.round(q1)} 年`,
        q3: `${Math.round(q3)} 年`,
        pct200: `${pct200}%`,
        insight: item.insight,
      }
    })
  }, [materialStats, ecdfData])

  const materialClimateHeatmap = React.useMemo(() => {
    if (!ecdfData) return null
    const mats = ['木构', '砖木构', '石构', '土砖构']
    const all = Object.entries(ecdfData).map(([key, g]) => {
      const [mat, ...rest] = key.split('_')
      const cli = rest.join('_').replace('与半干旱', '/半干旱')
      return { row: mat, col: cli, value: Math.round(g.median_age) }
    }).filter((v) => mats.includes(v.row) && v.value > 0)
    const rows = [...new Set(all.map((v) => v.row))]
    const cols = [...new Set(all.map((v) => v.col))]
    return { values: all, rows, cols }
  }, [ecdfData])

  const groupScatterData = React.useMemo(() => {
    if (!ecdfData) return []
    return Object.entries(ecdfData).map(([key, group]) => {
      const mat = key.split('_')[0]
      return {
        x: group.count,
        y: group.median_age,
        r: Math.max(4, Math.min(10, Math.sqrt(group.count) * 1.2)),
        fill: C_COLORS[mat] ?? '#9C7A4F',
        opacity: 0.72,
        label: `${key} · n=${group.count} · 中位${Math.round(group.median_age)}年`,
      }
    })
  }, [ecdfData])

  const woodClimateLines = React.useMemo(() => {
    if (!ecdfData) return []
    const climateColors: Record<string, string> = {
      '干旱与半干旱区': '#5C7A8D', '温带季风区': '#C9A84C', '温润区': '#6F9D7A', '湿热区': '#B8472A',
    }
    return Object.entries(ecdfData)
      .filter(([k]) => k.startsWith('木构_'))
      .map(([key, group]) => {
        const climate = key.replace('木构_', '')
        const sorted = [...((group.ages as number[]) ?? [])].sort((a, b) => a - b)
        const n = sorted.length
        if (n === 0) return null
        const step = Math.max(1, Math.floor(n / 25))
        const sampled = sorted.filter((_, i) => i % step === 0 || i === n - 1)
        const points = sampled.map((age) => ({ x: age, y: parseFloat(((sorted.indexOf(age) + 1) / n).toFixed(3)) }))
        return { label: climate, color: climateColors[climate] ?? '#9C7A4F', points }
      })
      .filter((s): s is NonNullable<typeof s> => s !== null && s.points.length > 0)
  }, [ecdfData])

  const climateCountRank = React.useMemo(() => {
    if (!ecdfData) return []
    const m: Record<string, number> = {}
    Object.entries(ecdfData).forEach(([key, group]) => {
      const climate = key.split('_').slice(1).join('_')
      m[climate] = (m[climate] ?? 0) + group.count
    })
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))
  }, [ecdfData])

  const groupMedAgeRank = React.useMemo(() => {
    if (!ecdfData) return []
    return Object.entries(ecdfData)
      .filter(([, g]) => g.count >= 5)
      .sort((a, b) => b[1].median_age - a[1].median_age)
      .slice(0, 8)
      .map(([key, g]) => ({ label: key.replace('_', ' · '), value: Math.round(g.median_age) }))
  }, [ecdfData])

  // 绘制 ECDF 曲线
  const drawEcdf = useCallback(() => {
    if (!bldData || !ecdfRef.current) return
    const svg = d3.select(ecdfRef.current)
    svg.selectAll('*').remove()

    const W = 900, H = 450, ml = 60, mt = 40, mr = 40, mb = 50
    const w = W - ml - mr, h = H - mt - mb

    // 重新从原始数据计算以附加名称
    const materials = ['木构', '石构', '砖木构']
    let allAges: number[] = []
    
    interface DataPoint { age: number, prob: number, name: string, material: string }
    const curves: { material: string; points: DataPoint[] }[] = []

    materials.forEach(mat => {
      const items = bldData.filter(d => d.material === mat && d.year_start && d.year_end).map(d => {
        const estAge = 2026 - (d.year_start! + d.year_end!) / 2
        return { name: d.name, age: estAge, material: mat }
      }).sort((a, b) => a.age - b.age)

      if (items.length === 0) return

      const n = items.length
      const pts: DataPoint[] = []
      items.forEach((item, i) => {
        pts.push({ ...item, prob: (i + 1) / n })
        allAges.push(item.age)
      })
      curves.push({ material: mat, points: pts })
    })

    svg.attr('viewBox', `0 0 ${W} ${H}`)
    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    const xMax = d3.max(allAges) ?? 2000
    // X轴转为世纪
    const x = d3.scaleLinear().domain([0, xMax / 100]).range([0, w])
    const y = d3.scaleLinear().domain([0, 1]).range([h, 0])

    // 网格与坐标轴
    g.append('g')
      .call(d3.axisLeft(y).tickSize(-w).tickFormat(d3.format('.0%')).ticks(5))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('line').attr('stroke', 'rgba(217,206,188,0.4)').attr('stroke-dasharray', '2,4'))
      .call(sel => sel.selectAll('text').attr('fill', '#A8896A').attr('font-size', '12px'))

    g.append('g')
      .attr('transform', `translate(0,${h})`)
      .call(d3.axisBottom(x).ticks(10))
      .call(sel => sel.select('.domain').attr('stroke', '#D9CEBC'))
      .call(sel => sel.selectAll('text').attr('fill', '#A8896A').attr('font-size', '12px'))

    // 轴标签
    g.append('text')
      .attr('x', w / 2).attr('y', h + 42)
      .attr('text-anchor', 'middle').attr('fill', '#7A5C3E').attr('font-size', '13px')
      .text('建筑年龄（世纪）')

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -h / 2).attr('y', -45)
      .attr('text-anchor', 'middle').attr('fill', '#7A5C3E').attr('font-size', '13px')
      .text('累计存留比例')

    // 绘制曲线
    const line = d3.line<DataPoint>()
      .x(d => x(d.age / 100))
      .y(d => y(d.prob))
      .curve(d3.curveStepAfter)

    const tooltipLayer = g.append('g').attr('class', 'tooltip-points')

    curves.forEach((curve, idx) => {
      const color = C_COLORS[curve.material] || '#9C7A4F'
      
      const path = g.append('path')
        .datum(curve.points)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 3)
        .attr('opacity', 0.85)
        .attr('d', line)

      const totalLength = (path.node() as SVGPathElement)?.getTotalLength() || 0
      path
        .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
        .attr('stroke-dashoffset', totalLength)
        .attr('class', `ecdf-line ecdf-line-${idx}`)

      // 隐形的大圆点用于交互 hover
      tooltipLayer.selectAll(`.dot-${idx}`)
        .data(curve.points)
        .enter()
        .append('circle')
        .attr('class', `dot-${idx}`)
        .attr('cx', d => x(d.age / 100))
        .attr('cy', d => y(d.prob))
        .attr('r', 5)
        .attr('fill', 'transparent')
        .on('mouseenter', (e, d) => {
          setHoverInfo({
            x: e.pageX, y: e.pageY,
            name: d.name, age: d.age, material: d.material
          })
          d3.select(e.target).attr('fill', color).attr('r', 6).attr('opacity', 0.8)
        })
        .on('mouseleave', (e) => {
          setHoverInfo(null)
          d3.select(e.target).attr('fill', 'transparent').attr('r', 5)
        })
    })

    // 图例
    const legend = svg.append('g').attr('transform', `translate(${W - 120}, 20)`)
    materials.forEach((mat, i) => {
      const lg = legend.append('g').attr('transform', `translate(0, ${i * 25})`)
      lg.append('line').attr('x1', 0).attr('x2', 20).attr('y1', 5).attr('y2', 5)
        .attr('stroke', C_COLORS[mat]).attr('stroke-width', 3)
      lg.append('text').attr('x', 28).attr('y', 9)
        .attr('fill', '#7A5C3E').attr('font-size', '12px').text(mat)
    })

  }, [bldData])

  // 绘制 气候区 x 建材 矩阵
  const drawMatrix = useCallback(() => {
    if (!ecdfData || !matrixRef.current || !bldData) return
    const svg = d3.select(matrixRef.current)
    svg.selectAll('*').remove()

    const W = 600, H = 300, ml = 100, mt = 50, mr = 40, mb = 40

    // 提取消耗与汇总
    const climates = ['干旱与半干旱区', '温带季风区', '温润区', '湿热区']
    const materials = ['石构', '砖木构', '木构', '土砖构']

    const matrixData: { climate: string, material: string, count: number, median_age: number }[] = []
    
    climates.forEach(cli => {
      materials.forEach(mat => {
        const key = `${mat}_${cli}`
        if (ecdfData[key]) {
          matrixData.push({ climate: cli, material: mat, count: ecdfData[key].count, median_age: ecdfData[key].median_age })
        } else {
          // manually derive from bldData if needed
          const items = bldData.filter((d) => {
            const climate = d.climate_zone ?? ''
            if (!climate) return false
            return (climate === cli || climate.replace('与', '') === cli.replace('与', '')) && d.material === mat
          })
          if(items.length > 0) {
            matrixData.push({
              climate: cli,
              material: mat,
              count: items.length,
              median_age: d3.median(items, (d) => {
                if (d.year_start && d.year_end) {
                  return 2026 - (d.year_start + d.year_end) / 2
                }
                return 0
              }) || 0
            })
          } else {
            matrixData.push({ climate: cli, material: mat, count: 0, median_age: 0 })
          }
        }
      })
    })

    const x = d3.scaleBand().domain(materials).range([0, W - ml - mr]).padding(0.05)
    const y = d3.scaleBand().domain(climates).range([0, H - mt - mb]).padding(0.05)
    
    const countMax = d3.max(matrixData, d => d.count) || 1
    // 使用一种单色系颜色插值
    const colorScale = d3.scaleSequential(t => d3.interpolateYlOrBr(0.1 + t * 0.8)).domain([0, countMax])

    svg.attr('viewBox', `0 0 ${W} ${H}`)
    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`)

    g.append('g')
      .attr('transform', `translate(0, ${-5})`)
      .call(d3.axisTop(x).tickSize(0))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('text').attr('fill', '#7A5C3E').attr('font-size', '13px').attr('font-weight', '500'))

    g.append('g')
      .attr('transform', `translate(-5, 0)`)
      .call(d3.axisLeft(y).tickSize(0))
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('text').attr('fill', '#7A5C3E').attr('font-size', '13px'))

    const cells = g.selectAll('.cell')
      .data(matrixData)
      .enter()
      .append('g')
      .attr('transform', d => `translate(${x(d.material)}, ${y(d.climate)})`)

    cells.append('rect')
      .attr('width', x.bandwidth())
      .attr('height', y.bandwidth())
      .attr('fill', d => d.count > 0 ? colorScale(d.count) : 'rgba(217,206,188,0.2)')
      .attr('rx', 4)
      .attr('stroke', '#E7E0D2')
      .attr('stroke-width', 1)

    cells.append('text')
      .attr('x', x.bandwidth() / 2)
      .attr('y', y.bandwidth() / 2 + 5)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.count > countMax * 0.5 ? '#fff' : '#7A5C3E')
      .attr('font-size', '12px')
      .text(d => d.count > 0 ? d.count : '')

    // 标题
    svg.append('text')
      .attr('x', ml).attr('y', 25)
      .attr('fill', '#A8896A').attr('font-size', '12px')
      .text('气候区 × 建材 样本量分布')

  }, [ecdfData, bldData])

  useEffect(() => { drawEcdf(); drawMatrix(); }, [drawEcdf, drawMatrix])

  // 动画：根据 progress 控制 stroke-dashoffset
  useEffect(() => {
    if (!ecdfRef.current) return
    const svg = d3.select(ecdfRef.current)

    svg.selectAll<SVGPathElement, unknown>('.ecdf-line').each(function(_, idx) {
      const path = d3.select(this)
      const totalLength = (this as SVGPathElement).getTotalLength()
      // 曲线依次绘制
      const lineStart = idx * 0.2
      const lineEnd = lineStart + 0.5
      const lineProgress = Math.max(0, Math.min(1, (drawProgress - lineStart) / (lineEnd - lineStart)))
      path.attr('stroke-dashoffset', totalLength * (1 - lineProgress))
    })
  }, [drawProgress])

  // GSAP 绑定
  useEffect(() => {
    if (!containerRef.current || !bldData) return
    const ctx = gsap.context(() => {
      // 标题视差进入
      gsap.from('.ch3-title', {
        opacity: 0, y: 30, duration: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '.ch3-header', start: 'top 80%' },
      })
      
      // 矩阵图淡入
      gsap.from('.ch3-matrix', {
        opacity: 0, y: 50, duration: 1,
        scrollTrigger: { trigger: '.ch3-matrix', start: 'top 85%' }
      })

      // 侧边栏/导航 section 追踪
      CH3_SELECTORS.forEach((sel, i) => {
        ScrollTrigger.create({
          trigger: sel,
          start: 'top 60%',
          end: 'bottom 40%',
          onEnter: () => setCtxStep(i),
          onEnterBack: () => setCtxStep(i),
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [bldData, setCtxStep])

  const ecdfProgressPercent = Math.round(drawProgress * 100)

  return (
    <div ref={containerRef} style={{ background: 'var(--bg-base)', position: 'relative', borderTop: '1px solid var(--border)', paddingBottom: '6rem' }}>
      {/* Tooltip */}
      {hoverInfo && (
        <div style={{
          position: 'fixed', left: hoverInfo.x + 15, top: hoverInfo.y - 20, zIndex: 100,
          background: 'rgba(25,25,25,0.85)', color: '#fff', padding: '0.6rem 0.8rem',
          borderRadius: '4px', fontSize: '13px', pointerEvents: 'none', backdropFilter: 'blur(4px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ fontWeight: 600, marginBottom: '0.2rem', color: '#E7E0D2' }}>{hoverInfo.name}</div>
          <div style={{ color: 'rgba(255,255,255,0.7)' }}>建材: {hoverInfo.material}</div>
          <div style={{ color: 'rgba(255,255,255,0.7)' }}>预估年龄: <span style={{color: '#C9A84C'}}>{Math.round(hoverInfo.age)}年</span></div>
        </div>
      )}

      {/* 顶部全宽叙事 */}
      <div className="ch3-header" style={{ padding: '8rem 10% 4rem', textAlign: 'center', maxWidth: '1000px', margin: '0 auto' }}>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--accent-brown)',
          letterSpacing: '0.2em', display: 'block', marginBottom: '1rem'
        }}>第三章</span>
        <h2 className="ch3-title" style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', fontSize: '2.8rem', marginBottom: '2rem' }}>
          材料与气候共同决定命运
        </h2>
        <div style={{
          color: 'var(--text-secondary)', lineHeight: 2, fontFamily: 'var(--font-serif)', fontSize: '1.2rem', textAlign: 'left', columnCount: 2, columnGap: '3rem'
        }}>
          <p style={{ marginBottom: '1rem' }}>“石头更耐久”只是第一层答案。真正影响留存的，是材料性能与气候压力的持续耦合，以及是否有人、也有资源去长期修缮。</p>
          <p style={{ marginBottom: '1rem' }}>同一种材料在不同气候区会走向完全不同的命运曲线；同一座建筑在不同时代的维护条件下，也会出现显著分化。材料不是单因变量，气候和制度把它变成了命运系统。</p>
        </div>

        {chapterMeta && (
          <div style={{ marginTop: '1.5rem' }}>
            <ChapterGuidePanel
              question={chapterMeta.question}
              conclusion={chapterMeta.conclusion}
              handoff={chapterMeta.handoff}
              evidenceLines={chapterMeta.evidenceLines}
              readMinutes={chapterMeta.readMinutes}
              accent={chapterMeta.accent}
            />
          </div>
        )}
      </div>

      {/* 中心嵌入图表：ECDF */}
      <div className="ch3-ecdf-container" style={{ margin: '0 auto', maxWidth: '1000px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', 
          borderRadius: 'var(--radius)', padding: '2rem', boxShadow: 'var(--shadow-card)',
          position: 'relative'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>
              中国古建筑存留时间分布规律
            </h4>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>经验累积分布函数（ECDF）分析 · 不同建材质地对比</span>
          </div>
          <svg ref={ecdfRef} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }} />

          <div
            className="chapter-progress-card"
            style={{ '--progress': `${ecdfProgressPercent}%` } as React.CSSProperties}
          >
            <div className="chapter-progress-header">
              <span>曲线演变进度</span>
              <strong>{ecdfProgressPercent}%</strong>
            </div>
            <input
              className="chapter-progress-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={ecdfProgressPercent}
              aria-label="第三章 ECDF 曲线演变进度"
              onChange={(event) => setDrawProgress(Number(event.target.value) / 100)}
            />
            <div className="chapter-progress-markers">
              <span>起始</span>
              <span>木构显影</span>
              <span>石构拉开</span>
              <span>完整对比</span>
            </div>
          </div>
        </div>
        
        <p style={{ marginTop: '1.5rem', fontSize: '0.95rem', color: 'var(--text-muted)', fontFamily: 'var(--font-serif)', maxWidth: '800px', textAlign: 'center', lineHeight: 1.8 }}>
          <strong style={{color:'var(--accent-brown)'}}>木构（棕线）</strong>的半衰期极其陡峭，大量建筑集中在近 400 年（明清）；相比之下，<strong style={{color:'#8B98A8'}}>石构（灰线）</strong>分布更为平缓，有着数百乃至上千年的长寿跨度。<strong style={{color:'#B8472A'}}>砖木构（红色）</strong>则位于两者之间，凭借砖石的保护获得了中等偏上的韧性。
        </p>
      </div>

      {/* 三建材对比洞察卡片 */}
      {materialStats.length > 0 && (
        <div className="ch3-insight-strip">
          {materialStats.map(item => (
            <div
              key={item.mat}
              className="ch3-insight-card"
              style={{ '--card-accent': item.color } as React.CSSProperties}
            >
              <span className="ch3-card-mat-name">{item.mat}</span>
              <strong className="ch3-card-age">{item.mean}</strong>
              <span className="ch3-card-age-label">年 · 平均估算年龄</span>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
                {item.insight}
              </p>
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <span className="ch3-card-count">样本量 {item.count} 座</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {materialViolinSeries.length > 0 && (
        <section style={{ margin: '3rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Age Distribution · Violin"
              title="三种材料的年龄分布形态：木构扁平，石构拉伸，砖木居中"
              description="小提琴图将每种材料的年龄概率密度直观呈现。中间的矩形为四分位区间（Q1–Q3），竖线为中位数，空心圆为均值。"
              accent="var(--accent-brown)"
            >
              <ViolinLiteChart
                series={materialViolinSeries}
                height={300}
                xLabel="建筑年龄（年）"
              />
              <p className="viz-note">年龄来自建材分组的估算年龄原始数组；各组样本数量参见右侧汇总表。</p>
            </ChartCard>

            {materialSummaryRows.length > 0 && (
              <ChartCard
                eyebrow="Statistical Summary"
                title="三材料核心统计量对照"
                description="汇总各建材的样本量、平均年龄、四分位区间，以及超过 200 年的高龄样本占比——这一比例直接反映材料在极端时间尺度上的留存能力。"
                accent="var(--accent-brown)"
              >
                <DataTable
                  columns={[
                    { key: 'mat', label: '建材类型', align: 'left' },
                    { key: 'count', label: '样本数', align: 'right' },
                    { key: 'mean', label: '平均年龄', align: 'right' },
                    { key: 'q1', label: 'Q1', align: 'right' },
                    { key: 'q3', label: 'Q3', align: 'right' },
                    { key: 'pct200', label: '超200年占比', align: 'right' },
                  ]}
                  rows={materialSummaryRows}
                />
                <p className="viz-note">Q1/Q3 为四分位数；超200年占比越高，表明该建材在长时间尺度的留存概率越大。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {/* 辅助图表：气候区 x 建材 矩阵 */}
      <div className="ch3-matrix" style={{ margin: '4rem auto 0', maxWidth: '800px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '2rem' }}>
          气候变量的隐秘影响
        </h4>
        <div style={{ display: 'flex', gap: '3rem', alignItems: 'center', width: '100%' }}>
          <div style={{ flex: 1 }}>
            <svg ref={matrixRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
          </div>
          <div style={{ flex: '0 0 280px', color: 'var(--text-secondary)', lineHeight: 1.8, fontFamily: 'var(--font-serif)', fontSize: '0.95rem' }}>
            <p>同样是木构建筑，在湿热的南方和干燥的北方，其命运常常截然不同。</p>
            <p style={{ marginTop: '1rem' }}>湿热气候会放大木构与土构脆弱性，干冷区则更可能延缓损耗。左侧矩阵显示的不是“谁更好”，而是“谁在什么环境下更容易活下来”。</p>
            <p style={{ marginTop: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>结论：材料决定上限，气候决定速度，维护条件决定最终命运。</p>
          </div>
        </div>
      </div>

      {materialClimateHeatmap && (
        <section style={{ margin: '3.2rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Material × Climate Heatmap"
              title="气候区 × 建材 中位年龄矩阵：哪种组合能活得最久"
              description="横轴是气候分区，纵轴是建材类型，颜色深浅对应该材候组合的现存建筑中位年龄。颜色越深代表中位寿命越长，说明这种材料与气候的组合历史上有更高的留存概率。"
              accent="var(--accent-brown)"
            >
              <HeatmapChart
                rows={materialClimateHeatmap.rows}
                cols={materialClimateHeatmap.cols}
                values={materialClimateHeatmap.values}
                height={240}
                minColor="#f8f0e4"
                maxColor="#7A5C2E"
                valueFormatter={(v) => `${v}年`}
              />
              <p className="viz-note">中位年龄越高不代表"更好的建材"，而是表明该组合在过去的环境中更难被淘汰——幸存者偏差的空间化呈现。</p>
            </ChartCard>
          </div>
        </section>
      )}

      {groupScatterData.length > 0 && (
        <section style={{ margin: '3.2rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Group Scatter · Count vs Age"
              title="材候分组散点：样本越多的组合，中位年龄反而越集中"
              description="每个点代表一个「建材 × 气候区」分组，x 轴是该组样本数量，y 轴是中位年龄，点的大小也与样本数相关。可以观察到大样本组中位年龄往往趋中，小样本组则呈现极端值。"
              accent="var(--accent-brown)"
            >
              <ScatterPlotChart data={groupScatterData} xLabel="组内样本数量" yLabel="中位年龄（年）" height={280} />
              <p className="viz-note">颜色编码与建材类型一致；悬停工具提示显示完整组标签。</p>
            </ChartCard>

            {climateCountRank.length > 0 && (
              <ChartCard
                eyebrow="Climate Zone Distribution"
                title="各气候区的样本量分布：温带季风区贡献最多遗存"
                description="按气候分区统计所有 ecdf 分析组的样本总量。温带季风区因地域广阔且历史上人口密集，在现存古建中占据主导份额；干旱区虽样本少，但保存年代普遍更久远。"
                accent="var(--accent-brown)"
              >
                <HorizontalBarRankChart items={climateCountRank} accent="#9C7A4F" valueFormatter={(v) => `${v} 座`} />
                <p className="viz-note">样本量基于 ecdf_analysis.json 中各材候分组 count 字段的气候维度加总。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {woodClimateLines.length > 0 && (
        <section style={{ margin: '3.2rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
          <div className="viz-grid">
            <ChartCard
              eyebrow="Wood × Climate · ECDF"
              title="木构建筑在不同气候区的年龄 ECDF：气候决定木构的命运速率"
              description="将木构建筑在各气候区的年龄单独绘制成 ECDF 曲线。曲线越陡说明年龄越集中在较短区间（被快速淘汰），越平缓说明高龄样本更多（气候保护更好）。"
              accent="var(--accent-brown)"
            >
              <MultiLineChart series={woodClimateLines} xLabel="建筑年龄（年）" yLabel="累积比例" height={300} />
              <p className="viz-note">ECDF 曲线以原始年龄数组排序后等步长采样绘制，每条线代表一个气候区内全部木构建筑。</p>
            </ChartCard>

            {groupMedAgeRank.length > 0 && (
              <ChartCard
                eyebrow="Top Groups by Median Age"
                title="材候组合中位年龄排行：哪种材料在哪种气候下活得最久"
                description="取样本量不少于 5 座的材候分组，按中位年龄降序排列，展示前 8 名。排名越靠前，说明该材料与气候的历史组合具有更高的时间穿透力。"
                accent="var(--accent-brown)"
              >
                <LollipopChart items={groupMedAgeRank} color="#9C7A4F" height={280} valueFormatter={(v) => `${v} 年`} />
                <p className="viz-note">中位年龄越高表明该组合留存的时间跨度更大；但也需结合样本量判断，小样本组的中位值波动更大。</p>
              </ChartCard>
            )}
          </div>
        </section>
      )}

      {climateRidgelineSeries.length > 0 && (
        <section style={{ margin: '3.6rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Material × Climate"
              title="同一材料在不同气候中的寿命分布，会长成不同地形"
              description="山脊图把多个材候组合的年龄分布压入同一坐标中。峰越高，说明样本越集中在某一寿命区间；峰越平，说明留存跨度越长。"
              accent="var(--accent-brown)"
            >
              <RidgelineChart series={climateRidgelineSeries} xLabel="建筑年龄（年）" />
            </ChartCard>
          </div>
        </section>
      )}

      <section className="ch3-cases" style={{ margin: '4.2rem auto 0', maxWidth: '1000px', padding: '0 1.5rem' }}>
        <h4 style={{ color: 'var(--title-gold)', fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '1.2rem' }}>
          命运样本库：同一批建筑，跨章重复出现
        </h4>
        {caseStudies && caseStudies.items.length > 0 ? (
          <div className="ch3-cases-grid">
            {caseStudies.items.slice(0, 3).map((item) => (
              <article
                key={item.name}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  background: 'rgba(250, 246, 236, 0.72)',
                  padding: '1rem 1rem 0.9rem',
                }}
              >
                <strong style={{ display: 'block', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
                  {item.name}
                </strong>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                  {item.province} · {item.dynasty} · {item.material} · {item.climate_zone}
                </p>
                <p style={{ margin: '0.7rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                  {item.storyline.chapter3}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>命运样本库加载中…</p>
        )}
      </section>
    </div>
  )
}
