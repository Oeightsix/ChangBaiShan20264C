import React, { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { toModeRoute } from '../../utils/routeMode'

interface SwitcherItem {
  id: string
  label: string
  eyebrow: string
  route: string
}

const SWITCHER_ITEMS: SwitcherItem[] = [
  {
    id: 'data-screen',
    label: '数字大屏',
    eyebrow: 'Screen',
    route: '/platform/data-screen',
  },
  {
    id: 'museum',
    label: '3D 博物馆',
    eyebrow: 'Museum',
    route: '/platform/museum',
  },
  {
    id: 'chapter3',
    label: '治理秩序',
    eyebrow: 'Chapter 03',
    route: '/platform/governance-order',
  },
  {
    id: 'chapter4',
    label: '礼制中轴',
    eyebrow: 'Chapter 04',
    route: '/platform/ritual-apex',
  },
  {
    id: 'chapter5',
    label: '桥梁工程',
    eyebrow: 'Chapter 05',
    route: '/platform/engineering-ingenuity',
  },
  {
    id: 'chapter6',
    label: '营造传承',
    eyebrow: 'Chapter 06',
    route: '/platform/craft-tradition',
  },
]

export default function ChapterSwitcher({ presentMode = false }: { presentMode?: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()

  const activeItem = useMemo(() => {
    const normalizedPath = location.pathname.replace(/^\/present/, '/platform')
    return SWITCHER_ITEMS.find((item) => normalizedPath === item.route || normalizedPath.startsWith(`${item.route}/`))
  }, [location.pathname])

  return (
    <div className={`chapter-switcher${isOpen ? ' open' : ''}`}>
      <button
        type="button"
        className={`chapter-switcher__btn${isOpen ? ' open' : ''}`}
        onClick={() => setIsOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="chapter-switcher-menu"
      >
        章节切换 <span>{activeItem?.eyebrow ?? 'Nav'}</span>
      </button>

      <nav id="chapter-switcher-menu" className="chapter-switcher__menu" aria-label="章节与展厅切换">
        {SWITCHER_ITEMS.map((item) => {
          const route = toModeRoute(item.route, presentMode)
          const isActive = activeItem?.id === item.id

          return (
            <Link
              key={item.id}
              to={route}
              className={`chapter-switcher__item${isActive ? ' is-active' : ''}`}
              onClick={() => setIsOpen(false)}
            >
              <span>{item.eyebrow}</span>
              <strong>{item.label}</strong>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
