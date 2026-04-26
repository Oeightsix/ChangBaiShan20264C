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

// Some datasets store temperature in a compressed scale (e.g. 0.3~2.4).
// Normalize to a Celsius-like range before climate classification/scoring.
function normalizeTemperature(raw: unknown) {
  const value = typeof raw === 'number' ? raw : 16
  if (!Number.isFinite(value)) return 16
  return value < 6 ? value * 10 : value
}

function classifyClimate(item: BuildingPointProperties): ClimateKey {
  const climate = item.climate_zone ?? ''
  const precipitation = typeof item.precipitation === 'number' ? item.precipitation : 800
  const elevation = typeof item.elevation === 'number' ? item.elevation : 240
  const temperature = normalizeTemperature(item.temperature)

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
  const temperature = normalizeTemperature(item.temperature)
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
  const imagePath = `/images/dwelling/matrix_forms/${formKey}.png`
  
  return (
    <div className="res-matrix-sketch">
      <img src={imagePath} alt={formKey} />
    </div>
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
          .map((item) => normalizeTemperature(item.temperature))
          .filter((value): value is number => Number.isFinite(value))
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
      <div className="res-matrix-layout">
        <div className="res-matrix-grid-container">
          <div className="res-matrix-grid">
            <div className="res-matrix-corner">
              <div className="res-matrix-corner__diag" aria-hidden="true">
                <span className="res-matrix-corner__col">形制变量</span>
                <span className="res-matrix-corner__row">气候环境带</span>
              </div>
            </div>
            {FORM_COLUMNS.map((column) => (
              <div key={column.key} className="res-matrix-col-head">
                <div className="res-matrix-col-head__sketch">
                  <FormSketch formKey={column.key} />
                </div>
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
                          <div className="res-matrix-cell__empty">—</div>
                          <div className="res-matrix-cell__metric" style={{ opacity: 0.4 }}>暂无样本</div>
                        </>
                      ) : (
                        <>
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

            {/* 矩阵括号层：绝对定位在 grid-area 2/2/7/7，不干扰自动布局 */}
            <div className="res-matrix-bracket-overlay" aria-hidden="true" />
          </div>
        </div>

        <aside className="res-matrix-detail" aria-label="矩阵说明面板">
          {selectedData ? (
            <>
              <div className="res-matrix-detail__visual">
                <FormSketch formKey={selectedData.cell.form} />
              </div>
              <div className="res-matrix-detail__title">
                {selectedData.rowLabel} × {selectedData.colLabel}
              </div>
              <div className="res-matrix-detail__content">
                <div className="res-matrix-detail__metric-group">
                  <div className="res-matrix-detail__item">
                    <div className="res-matrix-detail__label">形态适应指数</div>
                    <div className="res-matrix-detail__value">{selectedData.cell.score}/100</div>
                  </div>
                  <div className="res-matrix-detail__item">
                    <div className="res-matrix-detail__label">环境触发频率</div>
                    <div className="res-matrix-detail__value">{selectedData.cell.triggerCount}/{selectedData.cell.sampleCount}</div>
                  </div>
                </div>
                <div className="res-matrix-detail__desc">
                  <p><b>环境均值：</b>降水 {formatAverage(selectedData.cell.avgPrecipitation)} mm · 气温 {formatAverage(selectedData.cell.avgTemperature)} °C · 海拔 {formatAverage(selectedData.cell.avgElevation)} m</p>
                  <p><b>优势分布：</b>{selectedData.provinces.map(([name, count]) => `${name}(${count})`).join(' / ') || '暂无'}</p>
                  <p><b>典型样本：</b>{selectedData.samples.map((sample) => sample.name).join('、') || '暂无'}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="res-matrix-detail__placeholder">
              点击矩阵单元格查看形制与气候的内在关联
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
