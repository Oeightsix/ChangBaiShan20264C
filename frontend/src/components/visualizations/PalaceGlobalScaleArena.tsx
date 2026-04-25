import React, { useMemo } from 'react'
import type { GlobalPalaceItem } from '../../types/data'

interface PalaceGlobalScaleArenaProps {
  items: GlobalPalaceItem[]
}

const COLOR_POOL = ['#B03A2E', '#B08D4C', '#2E5266', '#6B8E6B', '#8B7355', '#C14B3A']

function formatArea(value: number) {
  return `${new Intl.NumberFormat('zh-CN').format(Math.round(value))} m²`
}

function formatPeriod(item: GlobalPalaceItem) {
  if (item.built_year && item.completed_year) return `${item.built_year}-${item.completed_year}`
  if (item.built_year) return `${item.built_year} 起`
  if (item.completed_year) return `${item.completed_year} 完工`
  return '年代待考'
}

export default function PalaceGlobalScaleArena({ items }: PalaceGlobalScaleArenaProps) {
  const prepared = useMemo(() => {
    return items
      .filter((item) => Number.isFinite(item.area_m2) && item.area_m2 > 0)
      .slice()
      .sort((a, b) => b.area_m2 - a.area_m2)
      .map((item, index) => ({
        ...item,
        color: COLOR_POOL[index % COLOR_POOL.length],
      }))
  }, [items])

  if (prepared.length === 0) {
    return <div className="viz-empty-state">世界宫殿数据为空，无法生成同尺度擂台。</div>
  }

  const reference = prepared.find((item) => item.name.includes('紫禁城')) ?? prepared[0]
  const maxArea = Math.max(...prepared.map((item) => item.area_m2))
  const maxSide = 296
  const centerX = 250
  const centerY = 220

  return (
    <div className="global-scale-arena">
      <div className="global-scale-stage">
        <svg className="viz-svg" viewBox="0 0 640 420" role="img" aria-label="世界宫殿占地面积同尺度对比">
          <rect x="0" y="0" width="640" height="420" fill="rgba(255,255,255,0.52)" />
          <line x1="72" y1="358" x2="548" y2="358" stroke="rgba(26,22,18,0.14)" strokeDasharray="4 6" />
          <line x1="250" y1="40" x2="250" y2="360" stroke="rgba(26,22,18,0.1)" strokeDasharray="4 6" />

          {prepared.map((item, index) => {
            const side = Math.sqrt(item.area_m2 / maxArea) * maxSide
            const x = centerX - side / 2
            const y = centerY - side / 2
            const ratio = item.area_m2 / reference.area_m2
            const isReference = item.name === reference.name

            return (
              <g key={item.name}>
                <rect
                  x={x}
                  y={y}
                  width={side}
                  height={side}
                  fill={item.color}
                  fillOpacity={isReference ? 0.2 : 0.1}
                  stroke={item.color}
                  strokeOpacity={0.86}
                  strokeWidth={isReference ? 2.4 : 1.5}
                />
                <text x={368} y={68 + index * 64} className="global-scale-stage__label" fill={item.color}>
                  {`${String(index + 1).padStart(2, '0')} ${item.name}（${item.country}）`}
                </text>
                <text x={368} y={88 + index * 64} className="global-scale-stage__meta">
                  {`${formatArea(item.area_m2)} · 相对${reference.name} ${ratio.toFixed(2)}x`}
                </text>
                <text x={368} y={108 + index * 64} className="global-scale-stage__meta">
                  {`${formatPeriod(item)} · ${item.location_city ?? item.country}`}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="global-scale-legend">
        <p className="global-scale-legend__title">同尺度说明</p>
        <p className="global-scale-legend__note">
          所有方形按同一面积比例缩放，面积越大边长越长；以{reference.name}为参照。
        </p>
        <div className="global-scale-legend__list">
          {prepared.map((item) => {
            const ratio = item.area_m2 / reference.area_m2
            return (
              <article key={`${item.name}-meta`} className="global-scale-legend__item">
                <span className="global-scale-legend__dot" style={{ '--dot-color': item.color } as React.CSSProperties} />
                <div>
                  <h5>{item.name}</h5>
                  <p>{`${formatArea(item.area_m2)} · ${ratio.toFixed(2)}x`}</p>
                  <p>{`${item.style ?? '风格待补'} · ${item.current_status ?? '状态待补'}`}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
