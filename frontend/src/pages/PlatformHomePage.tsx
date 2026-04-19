import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import { PLATFORM_PAGES } from '../content/platformSite'
import { loadBuildingsGeoJson, loadTimelineData } from '../utils/dataLoader'
import { FALLBACK_HOME_STATS, buildHomeStats, formatHomeStatValue, type HomeStat } from '../utils/homeStats'

interface HomeStatCardProps {
  stat: HomeStat
  index: number
}

function formatChapterNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

function HomeStatCard({ stat, index }: HomeStatCardProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [displayValue, setDisplayValue] = useState(
    prefersReducedMotion ? formatHomeStatValue(stat) : formatHomeStatValue(stat, 0),
  )

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(formatHomeStatValue(stat))
      return
    }

    const proxy = { value: 0 }
    const tween = gsap.to(proxy, {
      value: stat.value,
      duration: 1 + index * 0.12,
      delay: 0.12 + index * 0.04,
      ease: 'power3.out',
      onUpdate: () => setDisplayValue(formatHomeStatValue(stat, proxy.value)),
    })

    return () => {
      tween.kill()
    }
  }, [index, prefersReducedMotion, stat])

  return (
    <article className="platform-stat-card" style={{ '--stat-accent': stat.accent } as React.CSSProperties}>
      <strong>{displayValue}</strong>
      <span>{stat.label}</span>
    </article>
  )
}

export default function PlatformHomePage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [stats, setStats] = useState<HomeStat[]>(FALLBACK_HOME_STATS)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadTimelineData()])
      .then(([buildings, timeline]) => {
        if (!isMounted) return
        setStats(buildHomeStats(buildings, timeline))
      })
      .catch(() => {
        if (!isMounted) return
        setStats(FALLBACK_HOME_STATS)
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!rootRef.current) return

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        gsap.set('.platform-reveal', { opacity: 1, y: 0 })
        return
      }

      gsap.from('.platform-reveal', {
        opacity: 0,
        y: 26,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.08,
      })
    }, rootRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  return (
    <div className="platform-home" ref={rootRef}>
      <section className="platform-home-hero platform-reveal">
        <div className="platform-home-copy">
          <h1>筑迹千年</h1>
          <div className="platform-home-actions">
            <Link to={PLATFORM_PAGES[0]?.route ?? '/platform/chapters'} className="platform-primary-link">
              进入首页
            </Link>
            <Link to="/platform/chapters" className="platform-secondary-link">
              六章目录
            </Link>
          </div>
        </div>

        <div className="platform-home-stage" aria-label="章节入口">
          <div className="platform-home-stage-aura" />
          <div className="platform-home-stage-grid">
            {PLATFORM_PAGES.map((page, index) => (
              <Link
                key={page.id}
                to={page.route}
                className="platform-home-entry-card"
                style={{ '--entry-accent': page.accent } as React.CSSProperties}
              >
                <span>{formatChapterNumber(index)}</span>
                <strong>{page.title}</strong>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="platform-metrics platform-reveal">
        {stats.map((stat, index) => (
          <HomeStatCard key={stat.id} stat={stat} index={index} />
        ))}
      </section>
    </div>
  )
}
