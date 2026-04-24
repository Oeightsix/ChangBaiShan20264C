import React, { useMemo } from 'react'
import type { BridgeDetailItem, BridgeTypeItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'

interface BridgeStructureAtlasProps {
  items: BridgeDetailItem[]
  bridgeTypes: BridgeTypeItem[]
}

function drawProfile(type: BridgeStructureFamily) {
  if (type === '拱') {
    return (
      <>
        <path d="M 28 108 Q 88 34 148 108" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        <line x1="24" y1="54" x2="152" y2="54" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </>
    )
  }

  if (type === '索') {
    return (
      <>
        <rect x="34" y="24" width="8" height="84" rx="4" fill="currentColor" />
        <rect x="138" y="24" width="8" height="84" rx="4" fill="currentColor" />
        <path d="M 38 28 Q 92 108 142 28" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <line x1="24" y1="90" x2="156" y2="90" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </>
    )
  }

  if (type === '浮') {
    return (
      <>
        <line x1="20" y1="60" x2="160" y2="60" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        {[28, 60, 92, 124].map((x) => (
          <g key={`pontoon-${x}`}>
            <line x1={x + 14} y1="60" x2={x + 14} y2="78" stroke="currentColor" strokeWidth="2.4" />
            <rect x={x} y={78} width="28" height="12" rx="6" fill="currentColor" opacity="0.76" />
          </g>
        ))}
      </>
    )
  }

  return (
    <>
      <line x1="20" y1="70" x2="160" y2="70" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      {[42, 88, 134].map((x) => (
        <g key={`pier-${x}`}>
          <line x1={x} y1="70" x2={x} y2="28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx={x} cy="28" r="6" fill="currentColor" />
        </g>
      ))}
    </>
  )
}

function splitLoadPath(loadPath?: string) {
  return (loadPath ?? '')
    .split('→')
    .map((part) => part.trim())
    .filter(Boolean)
}

export default function BridgeStructureAtlas({ items, bridgeTypes }: BridgeStructureAtlasProps) {
  const cards = useMemo(() => {
    const itemById = new Map(items.map((item) => [item.id, item]))

    return bridgeTypes.map((typeItem) => {
      const family = normalizeBridgeStructure(typeItem.type)
      const familyItems = items.filter((item) => normalizeBridgeStructure(item.structure_type, item.engineering_feature, item.name) === family)
      const representative =
        (typeItem.representative_example_ids ?? [])
          .map((id) => itemById.get(id))
          .find((item): item is BridgeDetailItem => Boolean(item)) ??
        [...familyItems].sort((a, b) => (b.span_m ?? 0) - (a.span_m ?? 0))[0] ??
        items[0]

      return {
        ...typeItem,
        family,
        count: familyItems.length,
        representative,
        loadPathParts: splitLoadPath(typeItem.load_path),
      }
    })
  }, [bridgeTypes, items])

  return (
    <div className="bridge-structure-atlas">
      {cards.map((card) => {
        const color = BRIDGE_STRUCTURE_COLORS[card.family]
        const representativeSpan = card.representative?.span_m ?? null
        const representativeLength = card.representative?.total_length_m ?? null

        return (
          <article key={card.id} className="bridge-structure-atlas__card" style={{ '--bridge-color': color } as React.CSSProperties}>
            <header className="bridge-structure-atlas__head">
              <div>
                <span className="bridge-structure-atlas__eyebrow">Typology</span>
                <h4>{card.type}</h4>
              </div>
              <strong>{card.count} 座</strong>
            </header>

            <div className="bridge-structure-atlas__diagram">
              <svg viewBox="0 0 180 126" role="img" aria-label={`${card.type}剖面示意`}>
                <defs>
                  <linearGradient id={`bridge-water-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(46,82,102,0.16)" />
                    <stop offset="100%" stopColor="rgba(46,82,102,0.04)" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="180" height="126" rx="18" fill="rgba(255,255,255,0.46)" />
                <path d="M 0 98 C 36 92 56 112 90 102 C 126 90 146 106 180 96 L 180 126 L 0 126 Z" fill={`url(#bridge-water-${card.id})`} />
                <g transform="translate(0 4)" style={{ color }}>
                  {drawProfile(card.family)}
                </g>
              </svg>
            </div>

            <div className="bridge-structure-atlas__metrics">
              <span>{card.structure_principle}</span>
              {card.typical_span_range ? <span>{card.typical_span_range}</span> : null}
            </div>

            {card.loadPathParts.length > 0 ? (
              <div className="bridge-structure-atlas__path">
                {card.loadPathParts.map((part, index) => (
                  <span key={`${card.id}-path-${index}`}>{part}</span>
                ))}
              </div>
            ) : null}

            <p className="bridge-structure-atlas__desc">{card.description}</p>

            <div className="bridge-structure-atlas__foot">
              <div>
                <span>代表桥例</span>
                <strong>{card.representative?.name ?? '未匹配样本'}</strong>
              </div>
              <div>
                <span>尺度</span>
                <strong>
                  {representativeSpan ? `跨径 ${representativeSpan.toFixed(1)}m` : '跨径待补'}
                  {representativeLength ? ` / 全长 ${representativeLength.toFixed(0)}m` : ''}
                </strong>
              </div>
            </div>

            {card.representative?.engineering_feature ? (
              <p className="bridge-structure-atlas__feature">{card.representative.engineering_feature}</p>
            ) : null}

            {card.typical_material ? (
              <div className="bridge-structure-atlas__materials">
                {card.typical_material
                  .split(/[、,，]/)
                  .map((material) => material.trim())
                  .filter(Boolean)
                  .map((material) => (
                    <span key={`${card.id}-${material}`}>{material}</span>
                  ))}
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}
