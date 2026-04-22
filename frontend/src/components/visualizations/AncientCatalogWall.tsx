import React, { useMemo, useState } from 'react'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../types/data'

type SortMode = 'dynasty' | 'type' | 'province' | 'material' | 'batch'

interface AncientCatalogWallProps {
  data: GeoJsonFeatureCollection<BuildingPointProperties>
}

const SORT_LABELS: Record<SortMode, string> = {
  dynasty: '按朝代',
  type: '按类型',
  province: '按省份',
  material: '按材料',
  batch: '按国保批次',
}

function normalize(text: string | undefined) {
  return (text ?? '未标注').trim() || '未标注'
}

function sortItems(items: BuildingPointProperties[], mode: SortMode) {
  const ranked = items.map((item, index) => ({ ...item, __index: index }))

  const getGroup = (item: BuildingPointProperties) => {
    if (mode === 'type') return normalize(item.bld_type)
    if (mode === 'province') return normalize(item.province)
    if (mode === 'material') return normalize(item.material)
    if (mode === 'batch') return normalize(item.batch)
    return normalize(item.dynasty)
  }

  return ranked.sort((a, b) => {
    if (mode === 'dynasty') {
      const yearA = typeof a.year_start === 'number' ? a.year_start : Number.MAX_SAFE_INTEGER
      const yearB = typeof b.year_start === 'number' ? b.year_start : Number.MAX_SAFE_INTEGER
      if (yearA !== yearB) return yearA - yearB
      return a.__index - b.__index
    }

    const groupA = getGroup(a)
    const groupB = getGroup(b)
    if (groupA !== groupB) return groupA.localeCompare(groupB, 'zh-CN')
    return a.__index - b.__index
  })
}

export default function AncientCatalogWall({ data }: AncientCatalogWallProps) {
  const [mode, setMode] = useState<SortMode>('dynasty')
  const [query, setQuery] = useState('')

  const allItems = useMemo(() => data.features.map((feature) => feature.properties), [data.features])
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return allItems
    return allItems.filter((item) => {
      return (
        normalize(item.name).toLowerCase().includes(term) ||
        normalize(item.dynasty).toLowerCase().includes(term) ||
        normalize(item.province).toLowerCase().includes(term) ||
        normalize(item.bld_type).toLowerCase().includes(term)
      )
    })
  }, [allItems, query])

  const sorted = useMemo(() => sortItems(filtered, mode), [filtered, mode])
  const previewCounts = useMemo(() => {
    const map = new Map<string, number>()
    sorted.forEach((item) => {
      const key =
        mode === 'dynasty'
          ? normalize(item.dynasty)
          : mode === 'type'
          ? normalize(item.bld_type)
          : mode === 'province'
          ? normalize(item.province)
          : mode === 'material'
          ? normalize(item.material)
          : normalize(item.batch)
      map.set(key, (map.get(key) ?? 0) + 1)
    })

    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [mode, sorted])

  return (
    <div className="catalog-wall">
      <div className="catalog-wall__head">
        <p className="catalog-wall__kicker">Installation 09 · Encyclopedia Wall</p>
        <h4>古建筑图鉴墙</h4>
        <p>{`同屏 ${sorted.length} 条，支持多维重组（朝代 / 类型 / 省份 / 材料 / 批次）。`}</p>
      </div>

      <div className="catalog-wall__toolbar">
        <div className="catalog-wall__modes">
          {(Object.keys(SORT_LABELS) as SortMode[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`catalog-wall__mode ${mode === key ? 'is-active' : ''}`}
              onClick={() => setMode(key)}
            >
              {SORT_LABELS[key]}
            </button>
          ))}
        </div>
        <input
          className="catalog-wall__search"
          type="text"
          value={query}
          placeholder="搜索：建筑名 / 朝代 / 省份 / 类型"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="catalog-wall__summary">
        {previewCounts.map((item) => (
          <span key={item.label}>{`${item.label} · ${item.value}`}</span>
        ))}
      </div>

      <div className="catalog-wall__grid">
        {sorted.map((item, index) => (
          <article key={`${item.name}-${index}`} className="catalog-wall__card">
            <span className="catalog-wall__num">{String(index + 1).padStart(3, '0')}</span>
            <h5>{item.name}</h5>
            <p>{`${normalize(item.dynasty)} · ${normalize(item.bld_type)}`}</p>
            <p>{`${normalize(item.province)} · ${normalize(item.material)}`}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
