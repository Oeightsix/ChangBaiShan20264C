import React, { useMemo } from 'react'
import type { BridgeDetailItem, BridgeTypeItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  normalizeBridgeStructure,
} from '../../utils/bridgeUtils'

interface BridgeStructureAtlasProps {
  items: BridgeDetailItem[]
  bridgeTypes: BridgeTypeItem[]
}

const PROFILE_IMAGE_BY_FAMILY: Record<string, string> = {
  梁: encodeURI('/images/bridge_img/梁桥剖面图.jpg'),
  拱: encodeURI('/images/bridge_img/拱桥剖面图.jpg'),
  浮: encodeURI('/images/bridge_img/浮桥剖面图.jpg'),
  索: encodeURI('/images/bridge_img/索桥剖面图.jpg'),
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
              <img
                src={PROFILE_IMAGE_BY_FAMILY[card.family] ?? PROFILE_IMAGE_BY_FAMILY.梁}
                alt={`${card.type}剖面图`}
                className="bridge-structure-atlas__diagram-image"
                loading="lazy"
                decoding="async"
              />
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
