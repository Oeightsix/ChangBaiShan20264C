import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { BuildingPointProperties } from '../../types/data'

interface ResidenceClimateMatrixProps {
  items: BuildingPointProperties[]
  externalFocusRow?: ClimateKey | null
}

export type ClimateKey =
  | 'cold-highland'
  | 'arid'
  | 'cool-temperate'
  | 'warm-temperate'
  | 'humid-subtropical'
type FormKey = 'deep-eave' | 'courtyard' | 'thick-wall' | 'raised-base' | 'corridor'

interface MatrixCell {
  climate: ClimateKey
  form: FormKey
  score: number
  triggerCount: number
  sampleCount: number
  samples: BuildingPointProperties[]
  avgPrecipitation: number
  avgTemperature: number
  avgElevation: number
}

const CLIMATE_ROWS: Array<{ key: ClimateKey; label: string; note: string }> = [
  { key: 'cold-highland', label: '寒冷高地', note: '高寒' },
  { key: 'arid', label: '干旱边地', note: '干燥' },
  { key: 'cool-temperate', label: '冷凉温带', note: '冷凉' },
  { key: 'warm-temperate', label: '温润暖带', note: '温润' },
  { key: 'humid-subtropical', label: '湿热亚热带', note: '湿热' },
]

const FORM_COLUMNS: Array<{ key: FormKey; label: string; note: string }> = [
  { key: 'deep-eave', label: '深檐陡坡', note: '导排雨水' },
  { key: 'courtyard', label: '围合院落', note: '聚热与秩序' },
  { key: 'thick-wall', label: '厚墙小窗', note: '保温避风' },
  { key: 'raised-base', label: '高台抬升', note: '隔潮防洪' },
  { key: 'corridor', label: '通廊连房', note: '遮阳通风' },
]

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function formatAverage(value: number) {
  return Number.isFinite(value) ? value.toFixed(1) : '—'
}

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function classifyClimate(item: BuildingPointProperties): ClimateKey {
  const climate = item.climate_zone ?? ''
  const precipitation = typeof item.precipitation === 'number' ? item.precipitation : 800
  const elevation = typeof item.elevation === 'number' ? item.elevation : 240
  const temperature = typeof item.temperature === 'number' ? item.temperature : 16

  if (elevation >= 1500 || temperature < 8) return 'cold-highland'
  if (climate.includes('干旱') || precipitation < 450) return 'arid'
  if (climate.includes('温带') && temperature < 13) return 'cool-temperate'
  if (climate.includes('温润') || ((temperature >= 13 && temperature < 17) && precipitation < 1100)) {
    return 'warm-temperate'
  }
  return 'humid-subtropical'
}

function getFormScore(item: BuildingPointProperties, form: FormKey) {
  const precipitation = typeof item.precipitation === 'number' ? item.precipitation : 800
  const elevation = typeof item.elevation === 'number' ? item.elevation : 240
  const temperature = typeof item.temperature === 'number' ? item.temperature : 16
  const material = item.material ?? ''

  if (form === 'deep-eave') {
    return clamp(((precipitation - 420) / 900) * 100 + (material.includes('木') ? 10 : 0), 8, 98)
  }

  if (form === 'courtyard') {
    return clamp(
      100 - Math.abs(precipitation - 650) / 7 - Math.abs(temperature - 14) * 4 + (material.includes('砖') || material.includes('石') ? 10 : 0),
      6,
      96,
    )
  }

  if (form === 'thick-wall') {
    return clamp(
      ((580 - precipitation) / 5) +
        (14 - temperature) * 4 +
        (material.includes('石') || material.includes('土') ? 18 : 0) +
        (elevation > 1200 ? 8 : 0),
      5,
      94,
    )
  }

  if (form === 'raised-base') {
    return clamp(((precipitation - 650) / 8) + ((600 - elevation) / 20) + (elevation > 1400 ? 14 : 0), 5, 93)
  }

  return clamp(((temperature - 9) * 5) + ((precipitation - 550) / 8) + (material.includes('木') ? 15 : 0), 5, 97)
}

function getTopProvinces(items: BuildingPointProperties[], limit = 4) {
  const countMap = new Map<string, number>()
  items.forEach((item) => {
    const province = item.province ?? '未知地区'
    countMap.set(province, (countMap.get(province) ?? 0) + 1)
  })

  return Array.from(countMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
}

function FormSketch({ formKey }: { formKey: FormKey }) {
  const strokeColor = 'var(--ch-1)'
  const strokeWidth = 1.5

  if (formKey === 'deep-eave') {
    return (
      <svg viewBox="0 0 64 36" className="res-matrix-sketch" aria-hidden="true">
        <path d="M6 24 L20 10 L44 10 L58 24" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <path d="M14 24 L24 16 L40 16 L50 24" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <line x1="10" y1="26" x2="54" y2="26" stroke={strokeColor} strokeWidth={strokeWidth} />
      </svg>
    )
  }

  if (formKey === 'courtyard') {
    return (
      <svg viewBox="0 0 64 36" className="res-matrix-sketch" aria-hidden="true">
        <rect x="8" y="8" width="48" height="20" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <rect x="24" y="14" width="16" height="8" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
      </svg>
    )
  }

  if (formKey === 'thick-wall') {
    return (
      <svg viewBox="0 0 64 36" className="res-matrix-sketch" aria-hidden="true">
        <rect x="10" y="8" width="44" height="20" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <line x1="18" y1="8" x2="18" y2="28" stroke={strokeColor} strokeWidth={strokeWidth} />
        <line x1="46" y1="8" x2="46" y2="28" stroke={strokeColor} strokeWidth={strokeWidth} />
        <line x1="28" y1="18" x2="36" y2="18" stroke={strokeColor} strokeWidth={strokeWidth} />
      </svg>
    )
  }

  if (formKey === 'raised-base') {
    return (
      <svg viewBox="0 0 64 36" className="res-matrix-sketch" aria-hidden="true">
        <rect x="10" y="16" width="44" height="10" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <path d="M8 16 L20 8 L44 8 L56 16" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
        <line x1="18" y1="28" x2="46" y2="28" stroke={strokeColor} strokeWidth={strokeWidth} />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 64 36" className="res-matrix-sketch" aria-hidden="true">
      <path d="M8 24 L20 12 L44 12 L56 24" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
      <line x1="14" y1="24" x2="14" y2="30" stroke={strokeColor} strokeWidth={strokeWidth} />
      <line x1="50" y1="24" x2="50" y2="30" stroke={strokeColor} strokeWidth={strokeWidth} />
      <line x1="18" y1="30" x2="46" y2="30" stroke={strokeColor} strokeWidth={strokeWidth} />
    </svg>
  )
}

export default function ResidenceClimateMatrix({
  items,
  externalFocusRow = null,
}: ResidenceClimateMatrixProps) {
  const [hoveredCell, setHoveredCell] = useState<{ row: ClimateKey; col: FormKey } | null>(null)
  const [selectedCell, setSelectedCell] = useState<{ row: ClimateKey; col: FormKey } | null>(null)
  const didAutoSelect = useRef(false)

  const matrix = useMemo(() => {
    const cellMap = new Map<string, MatrixCell>()

    CLIMATE_ROWS.forEach((row) => {
      const rowItems = items.filter((item) => classifyClimate(item) === row.key)

      FORM_COLUMNS.forEach((col) => {
        const scoredSamples = rowItems.map((item) => ({
          item,
          score: getFormScore(item, col.key),
        }))
        const scores = scoredSamples.map((entry) => entry.score)
        const triggerCount = scoredSamples.filter((entry) => entry.score >= 60).length
        const precipitation = rowItems
          .map((item) => item.precipitation)
          .filter((value): value is number => typeof value === 'number')
        const temperature = rowItems
          .map((item) => item.temperature)
          .filter((value): value is number => typeof value === 'number')
        const elevation = rowItems
          .map((item) => item.elevation)
          .filter((value): value is number => typeof value === 'number')

        cellMap.set(`${row.key}:${col.key}`, {
          climate: row.key,
          form: col.key,
          score: Math.round(average(scores)),
          triggerCount,
          sampleCount: rowItems.length,
          samples: scoredSamples
            .sort((a, b) => b.score - a.score)
            .map((entry) => entry.item),
          avgPrecipitation: average(precipitation),
          avgTemperature: average(temperature),
          avgElevation: average(elevation),
        })
      })
    })

    return cellMap
  }, [items])

  // Auto-select the cell with highest score + sample count on first render
  useEffect(() => {
    if (didAutoSelect.current || selectedCell) return
    didAutoSelect.current = true

    let bestKey: { row: ClimateKey; col: FormKey } | null = null
    let bestScore = -1

    matrix.forEach((cell) => {
      const rank = cell.score * 0.6 + cell.sampleCount * 0.4
      if (cell.sampleCount > 0 && rank > bestScore) {
        bestScore = rank
        bestKey = { row: cell.climate, col: cell.form }
      }
    })

    if (bestKey) setSelectedCell(bestKey)
  }, [matrix, selectedCell])

  const selectedData = useMemo(() => {
    if (!selectedCell) return null
    const key = `${selectedCell.row}:${selectedCell.col}`
    const cell = matrix.get(key)
    if (!cell) return null

    const provinces = getTopProvinces(cell.samples)
    const samples = cell.samples.slice(0, 3)
    const rowLabel = CLIMATE_ROWS.find((row) => row.key === selectedCell.row)?.label ?? selectedCell.row
    const colLabel = FORM_COLUMNS.find((col) => col.key === selectedCell.col)?.label ?? selectedCell.col

    return { rowLabel, colLabel, cell, provinces, samples }
  }, [matrix, selectedCell])

  return (
    <div className="res-matrix-wrap">
      <div className="res-matrix-grid">
        <div className="res-matrix-corner">5 个环境带 × 5 个形制变量</div>
        {FORM_COLUMNS.map((column) => (
          <div key={column.key} className="res-matrix-col-head">
            <strong>{column.label}</strong>
            <span>{column.note}</span>
          </div>
        ))}

        {CLIMATE_ROWS.map((row) => (
          <React.Fragment key={row.key}>
            <div className={`res-matrix-row-head${externalFocusRow === row.key ? ' is-external-focus' : ''}`}>
              <strong>{row.label}</strong>
              <span>{row.note}</span>
            </div>
            {FORM_COLUMNS.map((column) => {
              const key = `${row.key}:${column.key}`
              const cell = matrix.get(key)
              const isEmpty = (cell?.sampleCount ?? 0) === 0
              const isExternalRowFocus = externalFocusRow === row.key
              const isHovered = Boolean(hoveredCell && (hoveredCell.row === row.key || hoveredCell.col === column.key))
              const isSelected = selectedCell?.row === row.key && selectedCell?.col === column.key
              const intensity = isEmpty ? '0' : ((cell?.score ?? 0) / 100).toFixed(2)

              return (
                <button
                  key={key}
                  type="button"
                  className={`res-matrix-cell${isHovered ? ' is-hovered' : ''}${isSelected ? ' is-selected' : ''}${isExternalRowFocus ? ' is-external-focus' : ''}${isEmpty ? ' is-empty' : ''}`}
                  style={{ ['--cell-alpha' as string]: intensity }}
                  onMouseEnter={() => setHoveredCell({ row: row.key, col: column.key })}
                  onMouseLeave={() => setHoveredCell(null)}
                  onClick={() => setSelectedCell({ row: row.key, col: column.key })}
                >
                  {isEmpty ? (
                    <>
                      <div className="res-matrix-cell__tag" style={{ opacity: 0.4 }}>{column.label}</div>
                      <div className="res-matrix-cell__empty">—</div>
                      <div className="res-matrix-cell__metric" style={{ opacity: 0.4 }}>暂无样本</div>
                    </>
                  ) : (
                    <>
                      <div className="res-matrix-cell__tag">{column.label}</div>
                      <FormSketch formKey={column.key} />
                      <div className="res-matrix-cell__value">{cell?.score ?? 0}</div>
                      <div className="res-matrix-cell__metric">
                        {cell?.triggerCount ?? 0}/{cell?.sampleCount ?? 0} 触发
                      </div>
                    </>
                  )}
                </button>
              )
            })}
          </React.Fragment>
        ))}
      </div>

      <div className="res-matrix-detail">
        {selectedData ? (
          <div className="res-detail-card">
            <div className="res-detail-card__title">
              {selectedData.rowLabel} × {selectedData.colLabel}
            </div>
            <div className="res-detail-card__meta">
              指数：{selectedData.cell.score}/100
            </div>
            <div className="res-detail-card__meta">
              触发：{selectedData.cell.triggerCount}/{selectedData.cell.sampleCount}
            </div>
            <div className="res-detail-card__meta">
              均值：降水 {formatAverage(selectedData.cell.avgPrecipitation)} mm / 气温 {formatAverage(selectedData.cell.avgTemperature)} °C / 海拔 {formatAverage(selectedData.cell.avgElevation)} m
            </div>
            <div className="res-detail-card__meta">
              省份：{selectedData.provinces.map(([name, count]) => `${name}(${count})`).join(' / ') || '暂无'}
            </div>
            <div className="res-detail-card__meta">
              样本：{selectedData.samples.map((sample) => sample.name).join('、') || '暂无'}
            </div>
          </div>
        ) : (
          <div className="res-detail-placeholder">
            选择矩阵格
          </div>
        )}
      </div>
    </div>
  )
}
