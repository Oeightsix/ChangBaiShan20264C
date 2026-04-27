import React, { useMemo, useState, useEffect, useRef } from 'react'
import type { BuildingPointProperties, GeoJsonFeatureCollection } from '../../types/data'
import '../../styles/catalog-traditional.css'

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

const Seal = ({ text, type = 'dynasty' }: { text: string; type?: 'dynasty' | 'batch' }) => (
  <div className={`catalog-seal catalog-seal--${type}`} title={type === 'dynasty' ? '朝代' : '批次'}>
    {text.length > 2 ? text.substring(0, 2) : text}
  </div>
)

const DataItem = ({ label, value, unit }: { label: string; value: string | number | undefined; unit?: string }) => {
  if (value === undefined || value === null || value === '' || value === 0) return null
  const displayValue = typeof value === 'number' ? Math.round(value * 10) / 10 : value
  return (
    <div className="specimen-data-item">
      <span className="specimen-data-label">{label}</span>
      <span className="specimen-data-value">{displayValue}{unit}</span>
    </div>
  )
}

export default function AncientCatalogWall({ data }: AncientCatalogWallProps) {
  const [mode, setMode] = useState<SortMode>('dynasty')
  const [subFilter, setSubFilter] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const handleModeChange = (newMode: SortMode) => {
    setMode(newMode)
    setSubFilter(null)
  }

  const allItems = useMemo(() => data.features.map((feature) => feature.properties), [data.features])
  
  const filtered = useMemo(() => {
    let result = allItems
    
    const term = query.trim().toLowerCase()
    if (term) {
      result = result.filter((item) => {
        return (
          normalize(item.name).toLowerCase().includes(term) ||
          normalize(item.dynasty).toLowerCase().includes(term) ||
          normalize(item.province).toLowerCase().includes(term) ||
          normalize(item.bld_type).toLowerCase().includes(term)
        )
      })
    }
    
    if (subFilter) {
      result = result.filter((item) => {
        const val =
          mode === 'dynasty' ? normalize(item.dynasty) :
          mode === 'type' ? normalize(item.bld_type) :
          mode === 'province' ? normalize(item.province) :
          mode === 'material' ? normalize(item.material) :
          normalize(item.batch)
        return val === subFilter
      })
    }
    
    return result
  }, [allItems, query, subFilter, mode])

  const sorted = useMemo(() => sortItems(filtered, mode), [filtered, mode])
  
  const statsBase = useMemo(() => {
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

  const previewCounts = useMemo(() => {
    const map = new Map<string, number>()
    statsBase.forEach((item) => {
      const key =
        mode === 'dynasty' ? normalize(item.dynasty) :
        mode === 'type' ? normalize(item.bld_type) :
        mode === 'province' ? normalize(item.province) :
        mode === 'material' ? normalize(item.material) :
        normalize(item.batch)
      map.set(key, (map.get(key) ?? 0) + 1)
    })
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [mode, statsBase])

  return (
    <div className="catalog-wall--traditional" ref={containerRef}>
      <div className="catalog-wall__toolbar">
        <div className="catalog-wall__modes">
          {(Object.keys(SORT_LABELS) as SortMode[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`catalog-wall__mode ${mode === key ? 'is-active' : ''}`}
              onClick={() => handleModeChange(key)}
            >
              {SORT_LABELS[key]}
            </button>
          ))}
        </div>
        <div className="catalog-wall__search-wrap">
          <input
            className="catalog-wall__search"
            type="text"
            value={query}
            placeholder="检索千年遗珍..."
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <div className="catalog-wall__summary">
        <button 
          className={`catalog-wall__chip ${!subFilter ? 'is-active' : ''}`}
          onClick={() => setSubFilter(null)}
        >
          全部 · {statsBase.length}
        </button>
        {previewCounts.map((item) => (
          <button 
            key={item.label}
            className={`catalog-wall__chip ${subFilter === item.label ? 'is-active' : ''}`}
            onClick={() => setSubFilter(subFilter === item.label ? null : item.label)}
          >
            {item.label} · {item.value}
          </button>
        ))}
      </div>

      <div className="catalog-wall__matrix">
        {sorted.map((item, index) => {
          const province = normalize(item.province)
          const bldType = normalize(item.bld_type)
          const material = normalize(item.material)
          const dynasty = normalize(item.dynasty)

          return (
            <article 
              key={`${item.name}-${index}`} 
              className="specimen-box"
              style={{ '--index': index % 100 } as any}
            >
              <div className="specimen-box__inner">
                <span className="specimen-box__num">{String(index + 1).padStart(3, '0')}</span>
                
                <div className="specimen-box__head">
                  <h5 className="specimen-box__name">{item.name}</h5>
                  <div className="specimen-box__seals">
                    {dynasty !== '未标注' && <Seal text={dynasty} type="dynasty" />}
                    {item.batch && item.batch !== '未标注' && <Seal text={item.batch} type="batch" />}
                  </div>
                </div>

                <div className="specimen-box__body">
                  <div className="specimen-box__meta">
                    {province !== '未标注' && <span>{province}</span>}
                    {bldType !== '未标注' && <span>{bldType}</span>}
                    {material !== '未标注' && <span>{material}</span>}
                    {item.build_century && <span>{item.build_century}C</span>}
                  </div>
                  
                  <div className="specimen-box__data">
                    <DataItem label="海拔" value={item.elevation} unit="m" />
                    <DataItem label="降水" value={item.precipitation} unit="mm" />
                    <DataItem label="气温" value={item.temperature} unit="°C" />
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
