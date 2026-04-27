import React, { useEffect, useMemo } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { PLATFORM_GROUPS, getPlatformPageBySlug } from '../../content/platformSite'
import { toModeRoute } from '../../utils/routeMode'
import ChapterSidebar from '../ui/ChapterSidebar'
import AskAncientArch from './AskAncientArch'
import CommandPalette from './CommandPalette'
import { useGlobalAudio } from '../../contexts/GlobalAudioContext'

export default function PlatformLayout({ presentMode = false }: { presentMode?: boolean }) {
  const location = useLocation()
  const { isMuted, toggleMute } = useGlobalAudio()
  const activePage = useMemo(() => {
    const segments = location.pathname.split('/').filter(Boolean)
    const slug = segments[segments.length - 1]
    return getPlatformPageBySlug(slug)
  }, [location.pathname])
  const isChapterArticle = Boolean(activePage)
  const isMuseumPage = useMemo(() => location.pathname.includes('/museum'), [location.pathname])
  const homeRoute = toModeRoute('/platform', presentMode)

  useEffect(() => {
    document.body.dataset.route = presentMode ? 'present' : 'platform'
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''

    return () => {
      delete document.body.dataset.route
    }
  }, [presentMode])

  return (
    <div className={`platform-shell${presentMode ? ' platform-shell--present' : ''}`}>
      {!presentMode ? (
        <header className="museum-header">
          <Link to={homeRoute} className="platform-brand">
            <span className="mh-left">Museum Catalog Interface · 2026 4C</span>
            <strong>筑迹千年</strong>
          </Link>
          <span className="mh-right">
            {activePage?.title ?? PLATFORM_GROUPS[0]?.title ?? 'Digital Exhibition'}
          </span>
        </header>
      ) : null}

      <div className={`platform-body${isChapterArticle ? ' platform-body--article' : ''}`}>
        <div className="platform-main">
          <Outlet />
        </div>
      </div>

      {!presentMode && isChapterArticle && !isMuseumPage ? (
        <ChapterSidebar accent={activePage?.accent} mode="dot" />
      ) : null}

      {!presentMode ? (
        <div className="platform-floating-tools" aria-label="展厅辅助入口">
          {isMuseumPage && (
            <button
              type="button"
              className="ask-btn volume-btn"
              onClick={toggleMute}
              aria-label={isMuted ? "开启音量" : "静音"}
              style={{ paddingInline: '14px' }}
            >
              <span style={{ fontSize: '14px', marginRight: '4px' }}>
                {isMuted ? '🔇' : '🔊'}
              </span>
              {isMuted ? '静音' : '音量'}
            </button>
          )}
          <AskAncientArch presentMode={presentMode} showTrigger />
          <CommandPalette presentMode={presentMode} showTrigger={false} />
        </div>
      ) : null}
    </div>
  )
}
