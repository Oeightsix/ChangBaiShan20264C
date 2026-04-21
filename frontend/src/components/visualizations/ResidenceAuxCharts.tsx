import React, { useMemo } from 'react'
import type { BuildingPointProperties } from '../../types/data'

interface ResidenceAuxChartsProps {
  items: BuildingPointProperties[]
}

interface ScatterPoint {
  x: number
  y: number
  label: string
}

interface ProvincePoint {
  province: string
  lon: number
  lat: number
  count: number
}

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export default function ResidenceAuxCharts({ items }: ResidenceAuxChartsProps) {
  const { scatterPoints, provincePoints } = useMemo(() => {
    const step = items.length > 220 ? Math.ceil(items.length / 220) : 1
    const points: ScatterPoint[] = items
      .filter(
        (item, index) =>
          index % step === 0 &&
          typeof item.precipitation === 'number' &&
          typeof item.elevation === 'number',
      )
      .map((item) => ({
        x: item.precipitation as number,
        y: item.elevation as number,
        label: `${item.name} · ${item.province ?? '未知地区'}`,
      }))

    const provinceMap = new Map<
      string,
      { lons: number[]; lats: number[]; count: number }
    >()
    items.forEach((item) => {
      if (typeof item.longitude !== 'number' || typeof item.latitude !== 'number') return
      const province = item.province ?? '未知地区'
      const current = provinceMap.get(province) ?? { lons: [], lats: [], count: 0 }
      current.lons.push(item.longitude)
      current.lats.push(item.latitude)
      current.count += 1
      provinceMap.set(province, current)
    })

    const provinces: ProvincePoint[] = Array.from(provinceMap.entries())
      .map(([province, value]) => ({
        province,
        lon: average(value.lons),
        lat: average(value.lats),
        count: value.count,
      }))
      .sort((a, b) => b.count - a.count)

    return { scatterPoints: points, provincePoints: provinces }
  }, [items])

  const scatterSize = { width: 560, height: 320, margin: { top: 18, right: 22, bottom: 40, left: 56 } }
  const scatterInnerWidth = scatterSize.width - scatterSize.margin.left - scatterSize.margin.right
  const scatterInnerHeight = scatterSize.height - scatterSize.margin.top - scatterSize.margin.bottom
  const scatterXMin = Math.min(...scatterPoints.map((point) => point.x), 0)
  const scatterXMax = Math.max(...scatterPoints.map((point) => point.x), 1000)
  const scatterYMin = Math.min(...scatterPoints.map((point) => point.y), 0)
  const scatterYMax = Math.max(...scatterPoints.map((point) => point.y), 3000)
  const scaleScatterX = (value: number) =>
    ((value - scatterXMin) / Math.max(1, scatterXMax - scatterXMin)) * scatterInnerWidth
  const scaleScatterY = (value: number) =>
    scatterInnerHeight - ((value - scatterYMin) / Math.max(1, scatterYMax - scatterYMin)) * scatterInnerHeight

  const mapSize = { width: 560, height: 320, margin: { top: 14, right: 22, bottom: 20, left: 20 } }
  const mapInnerWidth = mapSize.width - mapSize.margin.left - mapSize.margin.right
  const mapInnerHeight = mapSize.height - mapSize.margin.top - mapSize.margin.bottom
  const lonMin = 73
  const lonMax = 135
  const latMin = 18
  const latMax = 54
  const scaleMapX = (value: number) =>
    ((value - lonMin) / Math.max(1, lonMax - lonMin)) * mapInnerWidth
  const scaleMapY = (value: number) =>
    mapInnerHeight - ((value - latMin) / Math.max(1, latMax - latMin)) * mapInnerHeight
  const maxProvinceCount = Math.max(...provincePoints.map((item) => item.count), 1)
  const topProvinceLabels = provincePoints.slice(0, 7)

  return (
    <div className="res-aux-grid">
      <div className="res-aux-panel">
        <div className="res-aux-panel__head">
          <strong>降水 × 海拔散点</strong>
          <span>样本点按真实环境值映射</span>
        </div>
        <svg viewBox={`0 0 ${scatterSize.width} ${scatterSize.height}`} className="res-aux-svg">
          <g transform={`translate(${scatterSize.margin.left}, ${scatterSize.margin.top})`}>
            <rect
              x={0}
              y={0}
              width={scatterInnerWidth}
              height={scatterInnerHeight}
              fill="none"
              stroke="var(--viz-6)"
              strokeOpacity={0.28}
              strokeWidth={1}
            />

            {[0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={`scatter-grid-x-${ratio}`}
                x1={scatterInnerWidth * ratio}
                x2={scatterInnerWidth * ratio}
                y1={0}
                y2={scatterInnerHeight}
                stroke="var(--viz-6)"
                strokeOpacity={0.16}
                strokeDasharray="4 6"
                strokeWidth={1}
              />
            ))}
            {[0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={`scatter-grid-y-${ratio}`}
                x1={0}
                x2={scatterInnerWidth}
                y1={scatterInnerHeight * ratio}
                y2={scatterInnerHeight * ratio}
                stroke="var(--viz-6)"
                strokeOpacity={0.16}
                strokeDasharray="4 6"
                strokeWidth={1}
              />
            ))}

            {scatterPoints.map((point, index) => (
              <circle
                key={`${point.label}-${index}`}
                cx={scaleScatterX(point.x)}
                cy={scaleScatterY(point.y)}
                r={2.1}
                fill="var(--viz-3)"
                fillOpacity={0.78}
              >
                <title>{point.label}</title>
              </circle>
            ))}
          </g>

          <text x={scatterSize.width / 2} y={scatterSize.height - 10} textAnchor="middle" className="res-axis-label">
            年降水量 (mm)
          </text>
          <text
            x={12}
            y={scatterSize.height / 2}
            transform={`rotate(-90 12 ${scatterSize.height / 2})`}
            textAnchor="middle"
            className="res-axis-label"
          >
            海拔 (m)
          </text>
        </svg>
      </div>

      <div className="res-aux-panel">
        <div className="res-aux-panel__head">
          <strong>省域重心分布图</strong>
          <span>按省级样本重心聚合，不直接等同于真实省界热区</span>
        </div>
        <svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} className="res-aux-svg">
          <g transform={`translate(${mapSize.margin.left}, ${mapSize.margin.top})`}>
            <rect
              x={0}
              y={0}
              width={mapInnerWidth}
              height={mapInnerHeight}
              fill="none"
              stroke="var(--viz-6)"
              strokeOpacity={0.28}
              strokeWidth={1}
            />

            {provincePoints.map((point) => {
              const radius = 3 + (point.count / maxProvinceCount) * 9
              return (
                <circle
                  key={point.province}
                  cx={scaleMapX(point.lon)}
                  cy={scaleMapY(point.lat)}
                  r={radius}
                  fill="var(--viz-4)"
                  fillOpacity={0.36}
                  stroke="var(--viz-4)"
                  strokeWidth={1.2}
                >
                  <title>{`${point.province} · ${point.count}`}</title>
                </circle>
              )
            })}

            {topProvinceLabels.map((point) => (
              <text
                key={`${point.province}-label`}
                x={scaleMapX(point.lon) + 8}
                y={scaleMapY(point.lat) - 8}
                className="res-map-label"
              >
                {point.province}
              </text>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
