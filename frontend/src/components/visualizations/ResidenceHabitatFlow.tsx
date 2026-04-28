import React, { useMemo, useState } from 'react'
import type { BuildingPointProperties } from '../../types/data'
import { normalizeProvinceName } from '../../utils/provinceUtils'

interface HabitatFlowProps {
  items: BuildingPointProperties[]
  onSelectProvince?: (province: string | null) => void
  selectedProvince?: string | null
}

interface HabitatSample {
  id: string
  name: string
  province: string
  elevation: number
  precipitation: number
  material: string
  climate: string
}

const MATERIAL_COLORS: Record<string, string> = {
  木构: '#8B7355',   // Aged Wood
  砖木构: '#B03A2E', // Cinnabar
  石构: '#4A5568',   // Slate
  土坯构: '#D97706', // Ochre
}

function clamp01(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value))
}

function normalize(value: number, min: number, max: number) {
  if (!Number.isFinite(value) || max <= min) return 0.5
  return clamp01((value - min) / (max - min))
}

function safeRange(values: number[], fallback: [number, number]) {
  const finite = values.filter((value) => Number.isFinite(value))
  if (finite.length === 0) return fallback
  return [Math.min(...finite), Math.max(...finite)] as [number, number]
}

function materialColor(material: string) {
  return MATERIAL_COLORS[material] ?? '#718096'
}

export default function ResidenceHabitatFlow({
  items,
  onSelectProvince,
  selectedProvince,
}: HabitatFlowProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const processed = useMemo(() => {
    const provinceCounts = new Map<string, number>()
    const samples: HabitatSample[] = items
      .map((item, index) => {
        const province = normalizeProvinceName(item.province) || '未标注'
        provinceCounts.set(province, (provinceCounts.get(province) ?? 0) + 1)
        return {
          id: `${item.name}-${index}`,
          name: item.name || `民居样本 ${index + 1}`,
          province,
          elevation: Number(item.elevation ?? 0),
          precipitation: Number(item.precipitation ?? 0),
          material: item.material || '未标注',
          climate: item.climate_zone || '未标注',
        }
      })
      .filter((item) => Number.isFinite(item.elevation) && Number.isFinite(item.precipitation))

    const provinces = Array.from(provinceCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([province, count]) => ({ province, count }))

    const climates = Array.from(new Set(samples.map((item) => item.climate))).slice(0, 8)
    const materials = Array.from(new Set(samples.map((item) => item.material))).slice(0, 8)

    return { provinces, samples, climates, materials }
  }, [items])

  const visibleSamples = useMemo(() => {
    const base = selectedProvince
      ? processed.samples.filter((sample) => sample.province === selectedProvince)
      : processed.samples
    const step = base.length > 200 ? Math.ceil(base.length / 200) : 1
    return base.filter((_, index) => index % step === 0).slice(0, 200)
  }, [processed.samples, selectedProvince])

  const hoveredSample = useMemo(
    () => processed.samples.find((sample) => sample.id === hoveredId) ?? null,
    [hoveredId, processed.samples],
  )

  const [minElev, maxElev] = safeRange(processed.samples.map((sample) => sample.elevation), [0, 2600])
  const [minRain, maxRain] = safeRange(processed.samples.map((sample) => sample.precipitation), [0, 1800])
  const topProvinces = processed.provinces.slice(0, 12)
  const provinceIndex = new Map(topProvinces.map((item, index) => [item.province, index]))
  const materialIndex = new Map(processed.materials.map((item, index) => [item, index]))
  const climateIndex = new Map(processed.climates.map((item, index) => [item, index]))

  const W = 1040
  const H = 340
  const axis = {
    province: 80,
    elevation: 320,
    precipitation: 540,
    material: 760,
    climate: 960,
  }
  const top = 60
  const bottom = H - 40
  const innerH = bottom - top
  const yByIndex = (index: number, count: number) => top + (index / Math.max(1, count - 1)) * innerH

  return (
    <div className="residence-habitat-flow">
      {/* Top Filter Bar */}
      <nav className="residence-habitat-flow__filters" aria-label="省域快捷筛选">
        <button
          type="button"
          className={`filter-chip ${!selectedProvince ? 'is-active' : ''}`}
          onClick={() => onSelectProvince?.(null)}
        >
          <strong>ALL</strong>
          <span>全部样本</span>
        </button>
        {topProvinces.map((item) => (
          <button
            key={item.province}
            type="button"
            className={`filter-chip ${selectedProvince === item.province ? 'is-active' : ''}`}
            onClick={() => onSelectProvince?.(item.province)}
          >
            <strong>{item.province}</strong>
            <span>{item.count}</span>
          </button>
        ))}
      </nav>

      {/* Main Stage */}
      <div className="residence-habitat-flow__stage">
        <svg
          className="residence-habitat-flow__svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <filter id="res-flow-glow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <g className="residence-habitat-flow__grid">
            <line x1={axis.elevation} y1={top} x2={axis.elevation} y2={bottom} stroke="var(--rh-rule)" strokeDasharray="4 4" />
            <line x1={axis.precipitation} y1={top} x2={axis.precipitation} y2={bottom} stroke="var(--rh-rule)" strokeDasharray="4 4" />
          </g>

          <g className="residence-habitat-flow__paths">
            {visibleSamples.map((sample) => {
              const pIndex = provinceIndex.get(sample.province) ?? 9
              const mIndex = materialIndex.get(sample.material) ?? 0
              const cIndex = climateIndex.get(sample.climate) ?? 0

              const y1 = yByIndex(Math.min(pIndex, 11), 12)
              const y2 = bottom - normalize(sample.elevation, minElev, maxElev) * innerH
              const y3 = bottom - normalize(sample.precipitation, minRain, maxRain) * innerH
              const y4 = yByIndex(mIndex, Math.max(1, processed.materials.length))
              const y5 = yByIndex(cIndex, Math.max(1, processed.climates.length))

              const d = [
                `M ${axis.province},${y1}`,
                `C ${axis.province + 90},${y1} ${axis.elevation - 90},${y2} ${axis.elevation},${y2}`,
                `C ${axis.elevation + 80},${y2} ${axis.precipitation - 80},${y3} ${axis.precipitation},${y3}`,
                `C ${axis.precipitation + 75},${y3} ${axis.material - 75},${y4} ${axis.material},${y4}`,
                `C ${axis.material + 60},${y4} ${axis.climate - 60},${y5} ${axis.climate},${y5}`,
              ].join(' ')

              const isHovered = hoveredId === sample.id
              return (
                <path
                  key={sample.id}
                  d={d}
                  stroke={materialColor(sample.material)}
                  strokeWidth={isHovered ? 4 : 1.2}
                  opacity={isHovered ? 1 : selectedProvince ? 0.8 : 0.2}
                  className={isHovered ? 'is-hovered' : ''}
                  onMouseEnter={() => setHoveredId(sample.id)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              )
            })}
          </g>

          <g className="residence-habitat-flow__axis">
            {Object.entries(axis).map(([key, x]) => (
              <line key={key} x1={x} y1={top - 10} x2={x} y2={bottom + 10} stroke="var(--rh-ink)" strokeWidth="1.5" opacity="0.8" />
            ))}
          </g>

          <g className="residence-habitat-flow__labels">
            <text x={axis.province} y={top - 30} textAnchor="middle" fontWeight="900">省域</text>
            <text x={axis.elevation} y={top - 30} textAnchor="middle" fontWeight="900">海拔</text>
            <text x={axis.precipitation} y={top - 30} textAnchor="middle" fontWeight="900">降水</text>
            <text x={axis.material} y={top - 30} textAnchor="middle" fontWeight="900">材料</text>
            <text x={axis.climate} y={top - 30} textAnchor="middle" fontWeight="900">气候带</text>

            <text x={axis.elevation + 6} y={top - 5} fontSize="10" fill="var(--rh-wood)">{Math.round(maxElev)}m</text>
            <text x={axis.elevation + 6} y={bottom + 12} fontSize="10" fill="var(--rh-wood)">{Math.round(minElev)}m</text>
            <text x={axis.precipitation + 6} y={top - 5} fontSize="10" fill="var(--rh-wood)">{Math.round(maxRain)}mm</text>
            <text x={axis.precipitation + 6} y={bottom + 12} fontSize="10" fill="var(--rh-wood)">{Math.round(minRain)}mm</text>

            {topProvinces.map((p, i) => (
              <text key={p.province} x={axis.province - 10} y={yByIndex(i, 12) + 4} textAnchor="end" fontSize="10" fill="var(--rh-ink)">{p.province}</text>
            ))}
            {processed.materials.map((m, i) => (
              <text key={m} x={axis.material + 10} y={yByIndex(i, processed.materials.length) + 4} textAnchor="start" fontSize="10" fill="var(--rh-ink)">{m}</text>
            ))}
            {processed.climates.map((c, i) => (
              <text key={c} x={axis.climate + 10} y={yByIndex(i, processed.climates.length) + 4} textAnchor="start" fontSize="10" fill="var(--rh-ink)">{c}</text>
            ))}
          </g>
        </svg>

        <div className="residence-habitat-flow__legend">
          {Object.entries(MATERIAL_COLORS).map(([label, color]) => (
            <span key={label}><i style={{ background: color }} />{label}</span>
          ))}
        </div>
      </div>

      {/* Bottom Shelf */}
      <footer className="residence-habitat-flow__footer">
        <div className="info-chip">
          <label>当前筛选</label>
          <strong>{selectedProvince || '全国民居样本'}</strong>
        </div>
        <div className="info-chip">
          <label>悬停样本</label>
          <strong>{hoveredSample ? `${hoveredSample.name} · ${hoveredSample.material}` : '移动查看详情'}</strong>
        </div>

      </footer>
    </div>
  )
}
