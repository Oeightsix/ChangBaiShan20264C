import React, { useState } from 'react'
import type { ClimateKey } from './ResidenceClimateMatrix'

interface RibbonItem {
  id: string
  title: string
  note: string
  climate: ClimateKey
  image: string
}

const RIBBON_ITEMS: RibbonItem[] = [
  {
    id: 'dwelling-siheyuan',
    title: '四合院',
    note: '冷凉温带',
    climate: 'cool-temperate',
    image: '/images/dwelling/四合院.jpg',
  },
  {
    id: 'dwelling-huizhou',
    title: '徽派民居',
    note: '温润暖带',
    climate: 'warm-temperate',
    image: '/images/dwelling/徽派：粉墙黛瓦.jpg',
  },
  {
    id: 'dwelling-tulou',
    title: '福建土楼',
    note: '湿热亚热带',
    climate: 'humid-subtropical',
    image: '/images/dwelling/福建承启楼.jpg',
  },
  {
    id: 'dwelling-lingnan',
    title: '岭南街巷',
    note: '湿热亚热带',
    climate: 'humid-subtropical',
    image: '/images/dwelling/岭南镬耳屋街巷.jpg',
  },
  {
    id: 'dwelling-loess',
    title: '黄土窑居',
    note: '干旱边地',
    climate: 'arid',
    image: '/images/dwelling/黄土高原：夯土墙（窑洞）.jpg',
  },
  {
    id: 'dwelling-jin',
    title: '晋派院落',
    note: '寒冷高地',
    climate: 'cold-highland',
    image: '/images/dwelling/晋派：青砖实墙.jpg',
  },
]

export default function ResidenceRibbonHero({
  onClimateHover,
}: {
  onClimateHover: (climate: ClimateKey | null) => void
}) {
  const [activeId, setActiveId] = useState<string | null>(null)

  return (
    <section className="res-ribbon-hero">
      <div className="res-ribbon-hero__head">
        <p className="res-ribbon-hero__kicker">Dwelling Typology Atlas</p>
        <h2 className="res-ribbon-hero__title">居·形制图鉴 Ribbon</h2>
      </div>

      <div
        className="res-ribbon-hero__track"
        onMouseLeave={() => {
          setActiveId(null)
          onClimateHover(null)
        }}
        onWheel={(event) => {
          if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
          event.currentTarget.scrollLeft += event.deltaY
          event.preventDefault()
        }}
      >
        {RIBBON_ITEMS.map((item) => (
          <article
            key={item.id}
            className={`res-ribbon-hero__item${activeId === item.id ? ' is-active' : ''}`}
            onMouseEnter={() => {
              setActiveId(item.id)
              onClimateHover(item.climate)
            }}
            onFocus={() => {
              setActiveId(item.id)
              onClimateHover(item.climate)
            }}
            onBlur={() => {
              setActiveId(null)
              onClimateHover(null)
            }}
            tabIndex={0}
          >
            <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
            <div className="res-ribbon-hero__label">
              <strong>{item.title}</strong>
              <span>{item.note}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
