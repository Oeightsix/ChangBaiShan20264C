import React, { useMemo, useState } from 'react'
import type { ArchitectureTermItem, DougongComponentItem } from '../../types/data'

interface DougongAnatomyExplorerProps {
  components: DougongComponentItem[]
  terms: ArchitectureTermItem[]
}

const HOTSPOT_COLORS = ['#B03A2E', '#B08D4C', '#6B8E6B', '#2E5266', '#8B7355']

export default function DougongAnatomyExplorer({ components, terms }: DougongAnatomyExplorerProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const active = components[Math.max(0, Math.min(activeIndex, components.length - 1))]

  const hotspots = useMemo(() => {
    return components.map((item, index) => {
      const row = Math.floor(index / 5)
      const col = index % 5
      const x = 78 + col * 92 + (row % 2) * 20
      const y = 72 + row * 46
      return { ...item, x, y, color: HOTSPOT_COLORS[index % HOTSPOT_COLORS.length] }
    })
  }, [components])

  if (components.length === 0) {
    return <div className="viz-empty-state">斗拱构件数据为空，无法展示解剖仪。</div>
  }

  return (
    <div className="dougong-anatomy">
      <div className="dougong-anatomy__head">
        <p className="dougong-anatomy__kicker">Installation 01 · Anatomy Viz</p>
        <h4>斗拱解剖仪</h4>
        <p>点击热点查看构件名称、位置与受力功能。</p>
      </div>

      <div className="dougong-anatomy__layout">
        <div className="dougong-anatomy__stage">
          <svg className="viz-svg" viewBox="0 0 620 320" role="img" aria-label="斗拱构件解剖图">
            <rect x="0" y="0" width="620" height="320" fill="rgba(255,255,255,0.62)" />
            <rect x="84" y="250" width="452" height="24" fill="rgba(139,115,85,0.24)" stroke="rgba(26,22,18,0.22)" />
            <path d="M120 248 L300 112 L500 248" fill="none" stroke="rgba(176,141,76,0.42)" strokeWidth="14" />
            <path d="M140 220 L300 132 L480 220" fill="none" stroke="rgba(46,82,102,0.3)" strokeWidth="10" />

            {hotspots.map((item, index) => {
              const isActive = index === activeIndex
              return (
                <g key={`${item.name}-${index}`}>
                  <line
                    x1={item.x}
                    y1={item.y + 14}
                    x2={item.x}
                    y2={isActive ? 244 : 230}
                    stroke={isActive ? item.color : 'rgba(26,22,18,0.2)'}
                    strokeWidth={isActive ? 2.1 : 1.2}
                  />
                  <circle
                    cx={item.x}
                    cy={item.y}
                    r={isActive ? 9.5 : 6.5}
                    fill={isActive ? item.color : 'rgba(26,22,18,0.26)'}
                    onClick={() => setActiveIndex(index)}
                    style={{ cursor: 'pointer' }}
                  />
                  <text x={item.x} y={item.y - 12} textAnchor="middle" className="dougong-anatomy__label">
                    {item.name}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <aside className="dougong-anatomy__panel">
          <article className="dougong-anatomy__detail">
            <h5>{active.name}</h5>
            <p>{`拼音：${active.pinyin}`}</p>
            <p>{`位置：${active.position}`}</p>
            <p>{`功能：${active.function}`}</p>
          </article>

          <div className="dougong-anatomy__chips">
            {components.map((item, index) => (
              <button
                key={`${item.name}-chip`}
                type="button"
                className={`dougong-anatomy__chip ${index === activeIndex ? 'is-active' : ''}`}
                onClick={() => setActiveIndex(index)}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div className="dougong-anatomy__terms">
            <p>相关术语</p>
            <ul>
              {terms.slice(0, 6).map((item) => (
                <li key={item.term}>
                  <strong>{item.term}</strong>
                  <span>{item.definition}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
