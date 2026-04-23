import React, { useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PLATFORM_PAGES } from '../content/platformSite'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

const FILMSTRIP_THUMBNAILS: Record<string, { src: string; alt: string }> = {
  chapter1: { src: '/images/hero/宫门.jpg', alt: '故宫中轴宫门' },
  chapter2: { src: '/images/dwelling/福建承启楼.jpg', alt: '福建承启楼' },
  chapter3: { src: '/images/government/保定直隶总督署二堂.jpg', alt: '直隶总督署' },
  chapter4: { src: '/images/palace/太和门.jpg', alt: '故宫太和门' },
  chapter5: { src: '/images/bridge/安平桥桥梁标准照.jpg', alt: '安平桥' },
  chapter6: { src: '/images/craft/营造法式-华拱，慢拱，瓜子拱.jpg', alt: '营造法式图样' },
}

const HOME_HERO_STATS = [
  { label: 'Samples', value: '433', note: '全样本' },
  { label: 'Before', value: '1911', note: '中国古建' },
  { label: 'Chapters', value: '06', note: '六章装置' },
]

export default function PlatformHomePage() {
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const filmstripRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef({
    pointerId: -1,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    moved: false,
    captured: false,
  })
  const suppressClickRef = useRef(false)

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = filmstripRef.current
    if (!container) return

    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: container.scrollLeft,
      moved: false,
      captured: false,
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = filmstripRef.current
    const dragState = dragStateRef.current
    if (!container || dragState.pointerId !== event.pointerId) return

    const deltaX = event.clientX - dragState.startX
    const deltaY = event.clientY - dragState.startY
    const isHorizontalDrag = Math.abs(deltaX) > Math.abs(deltaY) + 6 && Math.abs(deltaX) > 14

    if (isHorizontalDrag) {
      dragState.moved = true
      if (!dragState.captured) {
        container.setPointerCapture(event.pointerId)
        dragState.captured = true
      }
    }

    if (!dragState.moved) return
    container.scrollLeft = dragState.startScrollLeft - deltaX
  }

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = filmstripRef.current
    const dragState = dragStateRef.current
    if (dragState.pointerId !== event.pointerId) return

    if (container && dragState.captured) {
      container.releasePointerCapture(event.pointerId)
    }

    suppressClickRef.current = dragState.moved
    dragStateRef.current = {
      pointerId: -1,
      startX: 0,
      startY: 0,
      startScrollLeft: container?.scrollLeft ?? 0,
      moved: false,
      captured: false,
    }

    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 80)
    }
  }

  return (
    <div className="platform-home">
      <section className="platform-home-hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="hero-photo" aria-hidden="true" />
        <svg className="hero-arch" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <linearGradient id="hero-roof-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C0905A" />
              <stop offset="100%" stopColor="#A07040" />
            </linearGradient>
            <linearGradient id="hero-wall-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CC8058" />
              <stop offset="100%" stopColor="#AC6038" />
            </linearGradient>
            <linearGradient id="hero-terrace-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D0A878" />
              <stop offset="100%" stopColor="#B88858" />
            </linearGradient>
            <linearGradient id="hero-fog-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E8D090" stopOpacity="0" />
              <stop offset="100%" stopColor="#F7F1E1" stopOpacity="1" />
            </linearGradient>
            <radialGradient id="hero-glow-main" cx="50%" cy="20%" r="50%">
              <stop offset="0%" stopColor="#F0D880" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#F0D880" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse cx="720" cy="160" rx="700" ry="340" fill="url(#hero-glow-main)" />
          <path d="M0 480 Q360 445 720 458 Q1080 471 1440 445 L1440 700 L0 700Z" fill="#D4BC88" opacity="0.22" />

          <rect x="120" y="500" width="1200" height="200" fill="url(#hero-terrace-main)" opacity="0.55" />
          <rect x="120" y="498" width="1200" height="14" fill="#B08858" opacity="0.3" />
          <rect x="350" y="514" width="740" height="12" fill="#D4C0A0" opacity="0.5" />
          <rect x="370" y="526" width="700" height="10" fill="#CEB898" opacity="0.42" />
          <rect x="390" y="536" width="660" height="9" fill="#C8B090" opacity="0.35" />

          <rect x="0" y="440" width="120" height="150" fill="url(#hero-wall-main)" opacity="0.3" />
          <path d="M-20 440 L10 415 L120 415 L120 440Z" fill="url(#hero-roof-main)" opacity="0.3" />
          <rect x="1320" y="440" width="120" height="150" fill="url(#hero-wall-main)" opacity="0.3" />
          <path d="M1320 440 L1320 415 L1430 415 L1460 440Z" fill="url(#hero-roof-main)" opacity="0.3" />

          <rect x="60" y="430" width="450" height="130" fill="url(#hero-wall-main)" opacity="0.38" />
          <path d="M30 430 L75 392 L510 392 L520 430Z" fill="url(#hero-roof-main)" opacity="0.52" />
          <rect x="930" y="430" width="450" height="130" fill="url(#hero-wall-main)" opacity="0.38" />
          <path d="M920 430 L930 392 L1365 392 L1410 430Z" fill="url(#hero-roof-main)" opacity="0.52" />

          <rect x="475" y="295" width="490" height="235" fill="url(#hero-wall-main)" opacity="0.68" />
          <path d="M488 295 L548 244 L892 244 L952 295Z" fill="url(#hero-roof-main)" opacity="0.9" />
          <rect x="548" y="238" width="344" height="8" fill="#D4A048" opacity="0.72" />
          <circle cx="548" cy="242" r="7" fill="#D4A048" opacity="0.82" />
          <circle cx="892" cy="242" r="7" fill="#D4A048" opacity="0.82" />
          <path d="M541 238 Q548 218 557 238" fill="#BC8838" opacity="0.6" />
          <path d="M899 238 Q892 218 883 238" fill="#BC8838" opacity="0.6" />
          <path d="M462 328 L525 293 L915 293 L978 328Z" fill="url(#hero-roof-main)" opacity="0.74" />
          <path d="M436 370 L502 334 L938 334 L1004 370Z" fill="url(#hero-roof-main)" opacity="0.58" />
          <rect x="498" y="370" width="444" height="12" fill="#B87848" opacity="0.35" />

          {[494, 542, 592, 644, 696, 748, 800, 852, 904, 934].map((x, index) => (
            <rect
              key={x}
              x={x}
              y="382"
              width="13"
              height="200"
              fill="#8C5830"
              opacity={index === 0 || index === 9 ? 0.55 : 0.5}
            />
          ))}

          <ellipse cx="562" cy="530" rx="32" ry="46" fill="#C06848" opacity="0.55" />
          <ellipse cx="636" cy="530" rx="32" ry="46" fill="#C06848" opacity="0.55" />
          <ellipse cx="720" cy="530" rx="38" ry="52" fill="#C06848" opacity="0.6" />
          <ellipse cx="804" cy="530" rx="32" ry="46" fill="#C06848" opacity="0.55" />
          <ellipse cx="878" cy="530" rx="32" ry="46" fill="#C06848" opacity="0.55" />

          <rect x="654" y="476" width="12" height="44" fill="#C89848" opacity="0.38" />
          <ellipse cx="660" cy="476" rx="14" ry="6" fill="#C89848" opacity="0.38" />
          <rect x="774" y="476" width="12" height="44" fill="#C89848" opacity="0.38" />
          <ellipse cx="780" cy="476" rx="14" ry="6" fill="#C89848" opacity="0.38" />
          <rect x="475" y="500" width="490" height="8" fill="#D4C8A8" opacity="0.5" />
          <rect x="0" y="0" width="1440" height="700" fill="url(#hero-fog-main)" />
        </svg>

        <div className="museum-label-strip" aria-hidden="true">
          <span className="accession">CAT. NO. CBS-2026</span>
          <span className="accession-divider" />
          <span className="accession">筑迹千年</span>
        </div>

        <div className="hero-copy">
          <div className="hero-kicker home-fade home-fade--1">
            <span className="hero-kicker-dot" />
            <span className="t-over">Special Exhibition · 专题展览</span>
          </div>
          <h1 className="t-display home-fade home-fade--2">筑迹千年</h1>
          <p className="hero-museum-sub home-fade home-fade--3">
            Traces of a Thousand Years: Chinese Architecture Before 1911
          </p>
          <div className="hero-dates home-fade home-fade--4">
            <span className="hero-date-from t-num">汉代 · Han Dynasty</span>
            <span className="hero-date-line" />
            <span className="hero-date-to t-num">1911 · 清末</span>
          </div>
          <div className="ex-num" aria-hidden="true">
            I
          </div>
        </div>

        <aside className="hero-proof-grid home-fade home-fade--4" aria-label="首页关键指标">
          {HOME_HERO_STATS.map((item) => (
            <article key={item.label} className="hero-proof-card">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <em>{item.note}</em>
            </article>
          ))}
        </aside>

        <div className="hero-scroll-cue home-fade home-fade--4" aria-hidden="true">
          Scroll to Index
        </div>

        <div className="hero-mist" aria-hidden="true" />
      </section>

      <section className="chapter-dock home-fade home-fade--4" aria-label="六章入口">
        <div className="chapter-dock__head">
          <span>Exhibition Index</span>
          <strong>六章入口</strong>
          <em>Drag horizontally</em>
        </div>

        <div
          ref={filmstripRef}
          className="filmstrip"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <div className="fs-row">
            {PLATFORM_PAGES.map((page, index) => (
              <Link
                key={page.id}
                to={toModeRoute(page.route, presentMode)}
                className="fs-item"
                style={{ '--page-accent': page.accent } as React.CSSProperties}
                onClick={(event) => {
                  if (suppressClickRef.current) {
                    event.preventDefault()
                    suppressClickRef.current = false
                  }
                }}
              >
                <span className="fs-thumb" aria-hidden="true">
                  <img
                    src={FILMSTRIP_THUMBNAILS[page.chapterId]?.src}
                    alt={FILMSTRIP_THUMBNAILS[page.chapterId]?.alt ?? page.title}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                </span>
                <span className="fs-cat t-num">{formatChapterNumber(index)}</span>
                <span className="fs-stripe" style={{ background: page.accent }} />
                <strong className="fs-title">{page.title}</strong>
                <span className="fs-en">{page.summary}</span>
                <span className="fs-dot-row" aria-hidden="true">
                  <i className="fs-dot fs-dot--fill" />
                  <i className="fs-dot fs-dot--fill" />
                  <i className="fs-dot" />
                  <i className="fs-dot" />
                  <i className="fs-dot" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
