import React, { useEffect, useMemo } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { PLATFORM_GROUPS, getPlatformGroupBySlug, getPlatformPageBySlugs } from '../../content/platformSite'

function PlatformSidebar() {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const activeGroup = getPlatformGroupBySlug(segments[1])
  const activePage = getPlatformPageBySlugs(segments[1], segments[2])

  if (!activeGroup) return null

  return (
    <aside className="platform-sidebar">
      <div className="platform-sidebar-card">
        <span className="platform-sidebar-kicker">Current Section</span>
        <h2>{activeGroup.title}</h2>
        <p>{activeGroup.description}</p>
      </div>

      <div className="platform-sidebar-tree">
        {PLATFORM_GROUPS.map((group) => (
          <section key={group.id} className="platform-sidebar-group">
            <NavLink
              to={`/platform/${group.slug}`}
              className={({ isActive }) =>
                `platform-sidebar-group-link${isActive || group.id === activeGroup.id ? ' is-active' : ''}`
              }
            >
              <span className="platform-sidebar-accent" style={{ background: group.accent }} />
              <div>
                <strong>{group.title}</strong>
                <small>{group.summary}</small>
              </div>
            </NavLink>

            {group.id === activeGroup.id && (
              <div className="platform-sidebar-pages">
                {group.pages.map((page) => (
                  <NavLink
                    key={page.id}
                    to={page.route}
                    className={({ isActive }) =>
                      `platform-sidebar-page-link${isActive || activePage?.id === page.id ? ' is-active' : ''}`
                    }
                  >
                    <span style={{ color: page.accent }}>•</span>
                    <div>
                      <strong>{page.title}</strong>
                      <small>{page.description}</small>
                    </div>
                  </NavLink>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </aside>
  )
}

export default function PlatformLayout() {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const activeGroup = useMemo(() => getPlatformGroupBySlug(segments[1]), [segments])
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
          <span>Architectural Heritage Atlas</span>
          <strong>中国古代建筑成就平台</strong>
        </Link>

        <nav className="platform-topnav" aria-label="平台主导航">
          {PLATFORM_GROUPS.map((group) => (
            <NavLink
              key={group.id}
              to={`/platform/${group.slug}`}
              className={({ isActive }) =>
                `platform-topnav-link${isActive || activeGroup?.id === group.id ? ' is-active' : ''}`
              }
            >
              {group.navTitle}
            </NavLink>
          ))}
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
