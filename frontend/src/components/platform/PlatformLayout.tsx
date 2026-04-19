import React, { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { PLATFORM_GROUPS, getPlatformPageBySlug } from '../../content/platformSite'

const CHAPTER_GROUP = PLATFORM_GROUPS[0]

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

function PlatformSidebar() {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const activePage = getPlatformPageBySlug(segments[2])

  return (
    <aside className="platform-sidebar">
      <div className="platform-sidebar-header">
        <span className="platform-sidebar-kicker">Contents</span>
        <h2>{activePage?.title ?? '六章'}</h2>
      </div>

      <div className="platform-sidebar-pages">
        {CHAPTER_GROUP.pages.map((page, index) => (
          <NavLink
            key={page.id}
            to={page.route}
            className={({ isActive }) => `platform-sidebar-page-link${isActive ? ' is-active' : ''}`}
          >
            <span
              className="platform-sidebar-page-index"
              style={{ '--page-accent': page.accent } as React.CSSProperties}
            >
              {formatChapterNumber(index)}
            </span>
            <span className="platform-sidebar-page-copy">
              <strong>{page.title}</strong>
            </span>
          </NavLink>
        ))}
      </div>

      <Link to="/platform" className="platform-sidebar-home">
        首页
      </Link>
    </aside>
  )
}

export default function PlatformLayout() {
  const location = useLocation()
  const showSidebar = location.pathname !== '/platform'

  useEffect(() => {
    document.body.dataset.route = 'platform'
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''

    return () => {
      delete document.body.dataset.route
    }
  }, [])

  return (
    <div className={`platform-shell${showSidebar ? ' platform-shell--nested' : ''}`}>
      <header className="platform-topbar">
        <Link to="/platform" className="platform-brand">
          <strong>筑迹千年</strong>
        </Link>

        <nav className="platform-topnav" aria-label="平台导航">
          <NavLink to="/platform" end className={({ isActive }) => `platform-topnav-link${isActive ? ' is-active' : ''}`}>
            首页
          </NavLink>
          <NavLink
            to={`/platform/${CHAPTER_GROUP.slug}`}
            className={({ isActive }) =>
              `platform-topnav-link${isActive || location.pathname.startsWith('/platform/chapters/') ? ' is-active' : ''}`
            }
          >
            目录
          </NavLink>
        </nav>
      </header>

      <div className="platform-body">
        {showSidebar && <PlatformSidebar />}
        <div className="platform-main">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
