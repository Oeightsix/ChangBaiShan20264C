import React, { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { PLATFORM_PAGES } from '../content/platformSite'
import { isPresentPath, toModeRoute } from '../utils/routeMode'
import { useTransition } from '../contexts/TransitionContext'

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
  const navigate = useNavigate()
  const { startMuseumTransition } = useTransition()

  const handleEnterExhibition = () => {
    startMuseumTransition(() => {
      navigate('/platform/museum')
    })
  }

  return (
    <div className="platform-home">
      <svg style={{ width: 0, height: 0, position: 'absolute' }} aria-hidden="true">
        <filter id="dragon-slither">
          <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G">
            <animate attributeName="scale" values="2; 8; 2" dur="6s" repeatCount="indefinite" />
          </feDisplacementMap>
        </filter>
      </svg>
      <section className="platform-home-hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="hero-photo" aria-hidden="true" />

        <div className="watermark-dragon-wrapper" aria-hidden="true">
          <img src="/images/hero/dragon.svg" className="swimming-dragon" alt="龙纹背景" />
        </div>



        <div className="hero-copy">

          <h1 className="t-display home-fade home-fade--2">筑迹千年</h1>
          <p className="hero-museum-sub home-fade home-fade--3">
            Traces of a Thousand Years: Chinese Architecture Before 1911
          </p>
          <div className="hero-dates home-fade home-fade--4">
            <span className="hero-date-from t-num">汉代 · Han Dynasty</span>
            <span className="hero-date-line" />
            <span className="hero-date-to t-num">1911 · 清末</span>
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



        <div className="hero-mist" aria-hidden="true" />

        {/* 入展印章 */}
        <div className="hero-seal home-fade home-fade--4" onClick={handleEnterExhibition}>
          <div className="seal-body">
            <svg viewBox="0 0 100 100" className="seal-svg">
              <defs>
                <filter id="ink-spread">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
                  <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="ink" />
                  <feComposite in="SourceGraphic" in2="ink" operator="atop" />
                </filter>
              </defs>
              <ellipse
                cx="50" cy="50" rx="42" ry="32"
                className="seal-path"
              />
              <text x="50" y="60" textAnchor="middle" className="seal-text">入展</text>
            </svg>
            <div className="seal-ink-glow" />
          </div>
        </div>
      </section>

      <section className="chapter-dock" aria-label="六章入口">
        <div className="chapter-dock__head">
          <span>Exhibition Index</span>
          <strong>六章入口</strong>
          <em>Select a Chapter</em>
        </div>

        <div className="filmstrip">
          <div className="fs-row">
            {PLATFORM_PAGES.map((page, index) => (
              <Link
                key={page.id}
                to={toModeRoute(page.route, presentMode)}
                className="fs-item"
                style={{ '--page-accent': page.accent } as React.CSSProperties}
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
                <div className="fs-content">
                  <span className="fs-cat t-num">{formatChapterNumber(index)}</span>
                  <span className="fs-stripe" style={{ background: page.accent }} />
                  <strong className="fs-title">{page.title}</strong>
                  <span className="fs-en">{page.summary}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
