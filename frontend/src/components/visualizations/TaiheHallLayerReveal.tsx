import React, { useEffect, useMemo, useState } from 'react'
import type { ForbiddenCityEventItem, TaiheHallMetrics } from '../../types/data'

interface TaiheHallLayerRevealProps {
  hall: TaiheHallMetrics
  events?: ForbiddenCityEventItem[]
}

interface LayerItem {
  id: string
  label: string
  subtitle: string
  metrics: string[]
  bottom: number
  height: number
  color: string
}

function formatNumber(value: number, fractionDigits = 2) {
  return Number.isFinite(value) ? value.toFixed(fractionDigits) : '—'
}

function buildLayers(hall: TaiheHallMetrics): LayerItem[] {
  return [
    {
      id: 'roof',
      label: '屋顶层',
      subtitle: '重檐与屋脊构件',
      metrics: [
        `形制：${hall.roof_type}`,
        `脊兽数量：${hall.roof_beasts_count ?? '待补'} 个`,
        `吻兽高度：${hall.ridge_beast_height_m ? `${formatNumber(hall.ridge_beast_height_m, 2)} m` : '待补'}`,
      ],
      bottom: 74,
      height: 16,
      color: '#B03A2E',
    },
    {
      id: 'beam',
      label: '梁架层',
      subtitle: '殿体抬升与承重骨架',
      metrics: [
        `殿体高度：${formatNumber(hall.height_m, 2)} m`,
        `总高（含台基）：${formatNumber(hall.total_height_with_platform_m, 2)} m`,
        `建筑面积：${formatNumber(hall.building_area_sqm, 2)} ㎡`,
      ],
      bottom: 60,
      height: 13,
      color: '#B08D4C',
    },
    {
      id: 'dougong',
      label: '斗拱层',
      subtitle: '檐下承托与出挑转换',
      metrics: [
        `面阔 × 进深：${hall.bay_count} × ${hall.depth_bays} 间`,
        `主体材质：${hall.material ?? '木构（待补细分）'}`,
        `当前为启动版：斗拱朵数与构件级联待补`,
      ],
      bottom: 48,
      height: 11,
      color: '#6B8E6B',
    },
    {
      id: 'column',
      label: '柱网层',
      subtitle: '内柱与受力框架',
      metrics: [
        `内柱数量：${hall.interior_pillars ?? '待补'} 根`,
        `柱径：${hall.pillar_diameter_m ? `${formatNumber(hall.pillar_diameter_m, 2)} m` : '待补'}`,
        `开间：${hall.bay_count} 间`,
      ],
      bottom: 22,
      height: 26,
      color: '#2E5266',
    },
    {
      id: 'platform',
      label: '台基层',
      subtitle: '三层须弥座台基',
      metrics: [
        `台基层数：${hall.platform_layers} 层`,
        `台基高度：${formatNumber(hall.platform_height_m, 2)} m`,
        `材质：${hall.platform_material ?? '待补'}`,
      ],
      bottom: 8,
      height: 14,
      color: '#8B7355',
    },
  ]
}

export default function TaiheHallLayerReveal({ hall, events = [] }: TaiheHallLayerRevealProps) {
  const layers = useMemo(() => buildLayers(hall), [hall])
  const [activeIndex, setActiveIndex] = useState(0)
  const [autoPlaying, setAutoPlaying] = useState(false)
  const activeLayer = layers[Math.max(0, Math.min(activeIndex, layers.length - 1))]
  const keyEvents = useMemo(() => {
    return events
      .filter((item) => item.year >= 1400 && item.year <= 1912)
      .filter((item) => item.type === 'construction' || item.type === 'rebuild' || item.type === 'disaster')
      .sort((a, b) => a.year - b.year)
      .slice(0, 6)
  }, [events])

  useEffect(() => {
    if (!autoPlaying || layers.length === 0) return

    const timer = window.setInterval(() => {
      setActiveIndex((previous) => (previous >= layers.length - 1 ? 0 : previous + 1))
    }, 1200)

    return () => window.clearInterval(timer)
  }, [autoPlaying, layers.length])

  if (!activeLayer) {
    return <div className="viz-empty-state">太和殿剥层数据为空。</div>
  }

  return (
    <div className="taihe-layer-reveal">
      <div className="taihe-layer-stage" role="img" aria-label="太和殿分层剥离启动版">
        {layers.map((layer, index) => {
          const stateClass =
            index < activeIndex ? 'is-removed' : index === activeIndex ? 'is-active' : 'is-resting'

          return (
            <div
              key={layer.id}
              className={`taihe-layer-slab ${stateClass}`}
              style={
                {
                  '--layer-bottom': `${layer.bottom}%`,
                  '--layer-height': `${layer.height}%`,
                  '--layer-color': layer.color,
                  '--layer-order': String(index),
                } as React.CSSProperties
              }
            />
          )
        })}
        <div className="taihe-layer-stage__line" />
      </div>

      <div className="taihe-layer-panel">
        <div className="taihe-layer-panel__head">
          <p className="taihe-layer-panel__kicker">Installation 02 · Layer Reveal</p>
          <h4>{`${hall.name}剥层动画`}</h4>
          <p>{`${hall.common_name ?? hall.name} · 建于 ${hall.built_year ?? '未知'} · 现存形制 ${
            hall.rebuild_year ?? '未知'
          }`}</p>
        </div>

        <div className="taihe-layer-actions">
          <button
            type="button"
            className="taihe-layer-action"
            onClick={() => setAutoPlaying((previous) => !previous)}
          >
            {autoPlaying ? '暂停自动播放' : '自动播放'}
          </button>
          <button
            type="button"
            className="taihe-layer-action"
            onClick={() => {
              setActiveIndex(0)
              setAutoPlaying(false)
            }}
          >
            回到首层
          </button>
        </div>

        <div className="taihe-layer-steps">
          {layers.map((layer, index) => (
            <button
              key={layer.id}
              type="button"
              className={`taihe-layer-step ${index === activeIndex ? 'is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
            >
              <span>{`0${index + 1}`}</span>
              <strong>{layer.label}</strong>
            </button>
          ))}
        </div>

        <input
          className="taihe-layer-slider"
          type="range"
          min={0}
          max={layers.length - 1}
          step={1}
          value={activeIndex}
          onChange={(event) => setActiveIndex(Number(event.target.value))}
          aria-label="切换太和殿剥层步骤"
        />

        <article className="taihe-layer-detail">
          <h5>{activeLayer.label}</h5>
          <p>{activeLayer.subtitle}</p>
          <ul>
            {activeLayer.metrics.map((metric) => (
              <li key={metric}>{metric}</li>
            ))}
          </ul>
        </article>

        {keyEvents.length > 0 ? (
          <article className="taihe-layer-events">
            <h5>相关年代事件</h5>
            <ul>
              {keyEvents.map((item) => (
                <li key={`${item.year}-${item.event}`}>
                  <span>{item.year}</span>
                  <p>{item.event}</p>
                </li>
              ))}
            </ul>
          </article>
        ) : null}
      </div>
    </div>
  )
}
