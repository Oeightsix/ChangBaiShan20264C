import React, { useEffect, useMemo, useState } from 'react'
import ArchiveDrawer from './ArchiveDrawer'
import type {
  ArchiveItem,
  BuildingPointProperties,
  ChapterArchiveData,
  GeoJsonFeatureCollection,
} from '../../types/data'
import { loadBuildingsGeoJson, loadChapterArchive } from '../../utils/dataLoader'

function toPrologueArchiveItem(item: BuildingPointProperties): ArchiveItem {
  return {
    id: `prologue-${item.num ?? item.name}`,
    name: item.name,
    dynasty: item.dynasty ?? '未详',
    province: item.province ?? '未详',
    type: item.bld_type ?? '未详',
    intro_short: `${item.name} 为${item.dynasty ?? '未详'}时期${item.bld_type ?? '建筑'}样本。`,
    intro_long: `该样本位于${item.province ?? '未详地区'}，材料记录为${item.material ?? '未标注'}，可作为序章全样本检索中的基础条目。`,
    images: [],
    story: '该条目当前来自全样本库，建议后续补充实景图、结构平面与更完整的历史叙事。',
    coords: {
      lng: typeof item.longitude === 'number' ? item.longitude : null,
      lat: typeof item.latitude === 'number' ? item.latitude : null,
    },
    refs: [],
  }
}

function PrologueArchiveTable() {
  const [collection, setCollection] =
    useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [typeFilter, setTypeFilter] = useState('全部')
  const [provinceFilter, setProvinceFilter] = useState('全部')
  const [dynastyFilter, setDynastyFilter] = useState('全部')
  const [query, setQuery] = useState('')
  const [activeItem, setActiveItem] = useState<ArchiveItem | null>(null)

  useEffect(() => {
    let mounted = true
    loadBuildingsGeoJson()
      .then((data) => {
        if (!mounted) return
        setCollection(data)
      })
      .catch(() => {
        if (!mounted) return
        setCollection(null)
      })
    return () => {
      mounted = false
    }
  }, [])

  const rows = useMemo(() => collection?.features.map((feature) => feature.properties) ?? [], [collection])

  const options = useMemo(() => {
    const types = new Set<string>()
    const provinces = new Set<string>()
    const dynasties = new Set<string>()
    rows.forEach((item) => {
      if (item.bld_type) types.add(item.bld_type)
      if (item.province) provinces.add(item.province)
      if (item.dynasty) dynasties.add(item.dynasty)
    })

    const sortCn = (a: string, b: string) => a.localeCompare(b, 'zh-Hans-CN')
    return {
      types: [...types].sort(sortCn),
      provinces: [...provinces].sort(sortCn),
      dynasties: [...dynasties].sort(sortCn),
    }
  }, [rows])

  const filteredRows = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return rows.filter((item) => {
      if (typeFilter !== '全部' && item.bld_type !== typeFilter) return false
      if (provinceFilter !== '全部' && item.province !== provinceFilter) return false
      if (dynastyFilter !== '全部' && item.dynasty !== dynastyFilter) return false
      if (!keyword) return true
      return `${item.name} ${item.dynasty} ${item.province} ${item.bld_type}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [dynastyFilter, provinceFilter, query, rows, typeFilter])

  return (
    <div className="chapter-archive-table">
      <div className="chapter-archive-table__filters">
        <input
          className="chapter-archive-table__search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="检索名称 / 省份 / 朝代"
        />
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="全部">全部类型</option>
          {options.types.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select value={provinceFilter} onChange={(event) => setProvinceFilter(event.target.value)}>
          <option value="全部">全部省份</option>
          {options.provinces.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select value={dynastyFilter} onChange={(event) => setDynastyFilter(event.target.value)}>
          <option value="全部">全部朝代</option>
          {options.dynasties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="chapter-archive-table__meta">
        <span>全样本表</span>
        <strong>{filteredRows.length} 条匹配</strong>
      </div>

      <div className="chapter-archive-table__wrap">
        <table className="chapter-archive-table__grid">
          <thead>
            <tr>
              <th>名称</th>
              <th>类型</th>
              <th>朝代</th>
              <th>省份</th>
              <th>坐标</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => (
              <tr key={`${row.num ?? row.name}-${row.name}`} onClick={() => setActiveItem(toPrologueArchiveItem(row))}>
                <td>{row.name}</td>
                <td>{row.bld_type}</td>
                <td>{row.dynasty}</td>
                <td>{row.province ?? '未详'}</td>
                <td>
                  {typeof row.longitude === 'number' && typeof row.latitude === 'number'
                    ? `${row.longitude.toFixed(3)}, ${row.latitude.toFixed(3)}`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ArchiveDrawer open={Boolean(activeItem)} item={activeItem} onClose={() => setActiveItem(null)} />
    </div>
  )
}

export default function ChapterArchiveBlock({ chapterId }: { chapterId: string }) {
  const [archive, setArchive] = useState<ChapterArchiveData | null>(null)
  const [activeItem, setActiveItem] = useState<ArchiveItem | null>(null)

  useEffect(() => {
    let mounted = true
    loadChapterArchive(chapterId)
      .then((data) => {
        if (!mounted) return
        setArchive(data)
      })
      .catch(() => {
        if (!mounted) return
        setArchive({ chapter: chapterId, items: [] })
      })
    return () => {
      mounted = false
    }
  }, [chapterId])

  if (chapterId === 'chapter1') {
    return <PrologueArchiveTable />
  }

  const items = archive?.items ?? []

  return (
    <div className="chapter-archive-block">
      {items.length > 0 ? (
        <div className="chapter-archive-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chapter-archive-card"
              onClick={() => setActiveItem(item)}
            >
              <div className="chapter-archive-card__image-wrap">
                {item.images[0]?.src ? (
                  <img
                    src={item.images[0].src}
                    alt={item.images[0].alt}
                    className="chapter-archive-card__image"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="chapter-archive-card__image-placeholder" />
                )}
              </div>
              <div className="chapter-archive-card__body">
                <h4>{item.name}</h4>
                <p>{item.dynasty} · {item.province}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <p className="chapter-archive-empty">当前章节档案尚未录入，请补充 archive JSON 数据。</p>
      )}

      <ArchiveDrawer open={Boolean(activeItem)} item={activeItem} onClose={() => setActiveItem(null)} />
    </div>
  )
}
