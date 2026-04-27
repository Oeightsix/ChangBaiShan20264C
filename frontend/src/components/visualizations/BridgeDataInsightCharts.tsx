import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { BridgeDetailItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  BRIDGE_STRUCTURE_ORDER,
  formatBridgeFamilyLabel,
  normalizeBridgeStructure,
} from '../../utils/bridgeUtils'
import { ViolinLiteChart } from './DenseCharts'

type StructureKey = (typeof BRIDGE_STRUCTURE_ORDER)[number]

type Selection =
  | { kind: 'structure'; value: StructureKey }
  | { kind: 'material'; value: string }
  | null

function structureOf(item: BridgeDetailItem) {
  return normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name)
}

function shortLabel(value: string, max = 7) {
  return value.length > max ? `${value.slice(0, max)}...` : value
}

function selectionLabel(selection: Selection) {
  if (!selection) return '全部桥梁'
  if (selection.kind === 'structure') return formatBridgeFamilyLabel(selection.value)
  return selection.value
}

function buildStructureCounts(items: BridgeDetailItem[]) {
  return BRIDGE_STRUCTURE_ORDER.map((structure) => ({
    structure,
    label: formatBridgeFamilyLabel(structure),
    value: items.filter((item) => structureOf(item) === structure).length,
    color: BRIDGE_STRUCTURE_COLORS[structure],
  })).filter((item) => item.value > 0)
}

function filterItems(items: BridgeDetailItem[], selection: Selection) {
  if (!selection) return items
  if (selection.kind === 'structure') {
    return items.filter((item) => structureOf(item) === selection.value)
  }
  return items.filter((item) => (item.material || '未标注') === selection.value)
}

function BridgeMaterialSankey({
  items,
  selection,
  onSelect,
}: {
  items: BridgeDetailItem[]
  selection: Selection
  onSelect: (selection: Selection) => void
}) {
  const data = useMemo(() => {
    const structures = buildStructureCounts(items)
    const materialCounts = d3.rollups(items, (v) => v.length, (d) => d.material || '未标注')
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }))
    const materialSet = new Set(materialCounts.map((d) => d.label))
    const links = d3.rollups(
      items.filter((item) => materialSet.has(item.material || '未标注')),
      (v) => v.length,
      (d) => structureOf(d),
      (d) => d.material || '未标注',
    ).flatMap(([source, targets]) => targets.map(([target, value]) => ({ source, target, value })))

    return { structures, materials: materialCounts, links }
  }, [items])

  const W = 560
  const H = 360
  const margin = { top: 30, right: 136, bottom: 34, left: 108 }
  const innerH = H - margin.top - margin.bottom
  const leftY = d3.scalePoint<string>().domain(data.structures.map((d) => d.label)).range([0, innerH]).padding(0.7)
  const rightY = d3.scalePoint<string>().domain(data.materials.map((d) => d.label)).range([0, innerH]).padding(0.7)
  const maxLink = d3.max(data.links, (d) => d.value) ?? 1
  const width = d3.scaleLinear().domain([1, maxLink]).range([4, 22])
  const structureColor = new Map(data.structures.map((d) => [d.structure, d.color]))

  function linkIsActive(link: { source: StructureKey; target: string }) {
    if (!selection) return true
    if (selection.kind === 'structure') return link.source === selection.value
    return link.target === selection.value
  }

  return (
    <svg className="viz-svg bridge-insight-chart" viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        <text x="0" y="-12" className="viz-axis-title">桥型</text>
        <text x="344" y="-12" className="viz-axis-title">材料</text>
        {data.links.map((link) => {
          const sourceLabel = formatBridgeFamilyLabel(link.source)
          const y1 = leftY(sourceLabel) ?? 0
          const y2 = rightY(link.target) ?? 0
          const active = linkIsActive(link)
          const path = `M 18 ${y1} C 142 ${y1}, 210 ${y2}, 326 ${y2}`
          return (
            <path
              key={`${link.source}-${link.target}`}
              d={path}
              fill="none"
              stroke={structureColor.get(link.source) ?? 'var(--viz-1)'}
              strokeWidth={width(link.value)}
              strokeOpacity={active ? 0.42 : 0.08}
              strokeLinecap="round"
            >
              <title>{`${sourceLabel} -> ${link.target}: ${link.value}`}</title>
            </path>
          )
        })}
        {data.structures.map((item) => {
          const isActive = selection?.kind === 'structure' && selection.value === item.structure
          return (
            <g
              key={item.label}
              className="bridge-insight-node"
              transform={`translate(0,${leftY(item.label) ?? 0})`}
              onClick={() => onSelect(isActive ? null : { kind: 'structure', value: item.structure })}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  onSelect(isActive ? null : { kind: 'structure', value: item.structure })
                }
              }}
            >
              <circle r={isActive ? 11 : 8} fill={item.color} />
              <text x="-14" y="4" textAnchor="end" className="viz-axis-text">{item.label}</text>
              <text x="16" y="4" className="viz-value-text">{item.value}</text>
            </g>
          )
        })}
        {data.materials.map((item) => {
          const isActive = selection?.kind === 'material' && selection.value === item.label
          return (
            <g
              key={item.label}
              className="bridge-insight-node"
              transform={`translate(344,${rightY(item.label) ?? 0})`}
              onClick={() => onSelect(isActive ? null : { kind: 'material', value: item.label })}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  onSelect(isActive ? null : { kind: 'material', value: item.label })
                }
              }}
            >
              <rect
                x="-9"
                y="-9"
                width={18}
                height={18}
                rx="4"
                fill={isActive ? 'var(--viz-1)' : 'var(--paper-200)'}
                stroke="var(--rule)"
              />
              <text x="16" y="4" className="viz-axis-text">{shortLabel(item.label, 8)}</text>
              <text x="104" y="4" className="viz-value-text">{item.value}</text>
            </g>
          )
        })}
        <text x="168" y={innerH + 26} textAnchor="middle" className="viz-meta-text">
          点击桥型或材料筛选右侧跨径分布
        </text>
      </g>
    </svg>
  )
}

function buildViolinSeries(items: BridgeDetailItem[], selection: Selection) {
  const filtered = filterItems(items, selection).filter((item) => (item.span_m ?? 0) > 0)

  if (selection?.kind === 'structure') {
    return d3.rollups(filtered, (values) => values.map((item) => item.span_m ?? 0), (item) => item.material || '未标注')
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 5)
      .map(([label, values], index) => ({
        label: shortLabel(label, 6),
        values,
        color: d3.schemeTableau10[index % d3.schemeTableau10.length],
      }))
      .filter((series) => series.values.length > 1)
  }

  if (selection?.kind === 'material') {
    return BRIDGE_STRUCTURE_ORDER.map((structure) => ({
      label: formatBridgeFamilyLabel(structure),
      values: filtered.filter((item) => structureOf(item) === structure).map((item) => item.span_m ?? 0),
      color: BRIDGE_STRUCTURE_COLORS[structure],
    })).filter((series) => series.values.length > 1)
  }

  return BRIDGE_STRUCTURE_ORDER.map((structure) => ({
    label: formatBridgeFamilyLabel(structure),
    values: filtered.filter((item) => structureOf(item) === structure).map((item) => item.span_m ?? 0),
    color: BRIDGE_STRUCTURE_COLORS[structure],
  })).filter((series) => series.values.length > 1)
}

export default function BridgeDataInsightCharts({ items }: { items: BridgeDetailItem[] }) {
  const [selection, setSelection] = useState<Selection>(null)
  const selectedItems = useMemo(() => filterItems(items, selection), [items, selection])
  const violinSeries = useMemo(() => buildViolinSeries(items, selection), [items, selection])
  const spanValues = selectedItems.map((item) => item.span_m ?? 0).filter((value) => value > 0)
  const avgSpan = d3.mean(spanValues) ?? 0
  const maxSpan = d3.max(spanValues) ?? 0

  return (
    <div className="bridge-insight-grid bridge-insight-grid--linked">
      <div className="bridge-insight-panel">
        <div className="bridge-insight-panel__head">
          <span>Flow Linkage</span>
          <strong>桥型与材料流向</strong>
        </div>
        <BridgeMaterialSankey items={items} selection={selection} onSelect={setSelection} />
      </div>
      <div className="bridge-insight-panel">
        <div className="bridge-insight-panel__head">
          <span>Span Distribution</span>
          <strong>{selectionLabel(selection)} · 跨径分布</strong>
          <button type="button" onClick={() => setSelection(null)} disabled={!selection}>重置</button>
        </div>
        <div className="bridge-insight-summary">
          <span>{selectedItems.length} 例</span>
          <span>均值 {avgSpan.toFixed(1)}m</span>
          <span>最大 {maxSpan.toFixed(1)}m</span>
        </div>
        {violinSeries.length > 0 ? (
          <ViolinLiteChart series={violinSeries} xLabel="跨径分布（m）" height={360} />
        ) : (
          <div className="viz-empty-state">当前筛选下可用于跨径分布的样本不足。</div>
        )}
      </div>
      <p className="bridge-insight-note">
        桥型与材料并不是孤立分类：石构更常支撑梁桥、拱桥的稳定尺度，索桥与浮桥则把跨越能力转向锚碇、舟体和水位条件。左侧关系图选择某一类后，右侧跨径分布会显示这种工程策略在尺度上的集中或离散程度。
      </p>
    </div>
  )
}
