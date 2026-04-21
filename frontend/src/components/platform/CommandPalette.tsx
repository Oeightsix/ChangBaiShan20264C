import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PLATFORM_PAGES } from '../../content/platformSite'
import { toModeRoute } from '../../utils/routeMode'

interface PaletteItem {
  id: string
  cat: string
  title: string
  desc: string
  route: string
  accent: string
}

const HOME_ITEM: PaletteItem = {
  id: 'platform-home',
  cat: '00',
  title: '首页 · 展览入口',
  desc: 'Museum Entrance · 筑迹千年',
  route: '/platform',
  accent: 'var(--ch-0)',
}

const INDEX_ITEM: PaletteItem = {
  id: 'platform-index',
  cat: '目录',
  title: '目录 · 六章总览',
  desc: 'Catalog Index · 浏览全部章节',
  route: '/platform/chapters',
  accent: 'var(--ch-5)',
}

export default function CommandPalette({
  presentMode = false,
  showTrigger = true,
}: {
  presentMode?: boolean
  showTrigger?: boolean
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const keyboardHint =
    typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'

  const items = useMemo<PaletteItem[]>(() => {
    const chapterItems = PLATFORM_PAGES.map((page, index) => ({
      id: page.id,
      cat: `${index + 1}`.padStart(2, '0'),
      title: `${page.title}`,
      desc: `${page.summary} · ${page.description}`,
      route: toModeRoute(page.route, presentMode),
      accent: page.accent,
    }))

    const merged = [
      { ...HOME_ITEM, route: toModeRoute(HOME_ITEM.route, presentMode) },
      { ...INDEX_ITEM, route: toModeRoute(INDEX_ITEM.route, presentMode) },
      ...chapterItems,
    ]
    const normalizedQuery = query.trim().toLowerCase()

    if (!normalizedQuery) {
      return merged
    }

    return merged.filter((item) =>
      `${item.title} ${item.desc} ${item.cat}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [presentMode, query])

  useEffect(() => {
    setIsOpen(false)
    setQuery('')
    setActiveIndex(0)
  }, [location.pathname])

  useEffect(() => {
    if (!isOpen) return

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })

    return () => window.cancelAnimationFrame(frame)
  }, [isOpen])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isCommand = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)
      if (isCommand) {
        event.preventDefault()
        setIsOpen((prev) => !prev)
        return
      }

      if (!isOpen) return

      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
        return
      }

      if (items.length === 0) return

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => (prev + 1) % items.length)
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length)
      }

      if (event.key === 'Enter') {
        event.preventDefault()
        const item = items[activeIndex]
        if (!item) return
        navigate(item.route)
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeIndex, isOpen, items, navigate])

  return (
    <>
      {showTrigger ? (
        <button
          type="button"
          className="pal-btn"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls="platform-command-palette"
        >
          章节导航 <kbd>{keyboardHint}</kbd>
        </button>
      ) : null}

      <div
        id="platform-command-palette"
        className={`pal-overlay${isOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        onClick={() => setIsOpen(false)}
      >
        <div className="pal-panel" onClick={(event) => event.stopPropagation()}>
          <div className="pal-search">
            <span className="pal-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              ref={inputRef}
              className="pal-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="检索章节 / Search catalog…"
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <p className="pal-sec">Catalog · 图录目次</p>

          <div className="pal-results">
            {items.length === 0 ? (
              <div className="pal-empty">没有匹配项，请尝试章节名或英文 slug。</div>
            ) : (
              items.map((item, index) => {
                const isSelected = activeIndex === index
                const isCurrent = location.pathname === item.route

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`pal-item${isSelected ? ' sel' : ''}${isCurrent ? ' current' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      navigate(item.route)
                      setIsOpen(false)
                    }}
                  >
                    <span className="pal-cat">{item.cat}</span>
                    <span className="pal-dot" style={{ background: item.accent }} />
                    <span className="pal-text">
                      <span className="pal-ttl">{item.title}</span>
                      <span className="pal-desc">{item.desc}</span>
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <div className="pal-foot">
            <span className="pal-hint">
              <kbd>↑↓</kbd> 导航
            </span>
            <span className="pal-hint">
              <kbd>↵</kbd> 前往
            </span>
            <span className="pal-hint">
              <kbd>Esc</kbd> 关闭
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
