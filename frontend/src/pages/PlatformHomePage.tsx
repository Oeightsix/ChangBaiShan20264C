import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import { PlatformHomeEvidence } from '../components/platform/PlatformDataPanels'
import { PLATFORM_GROUPS, PLATFORM_PAGES } from '../content/platformSite'
import { loadBuildingsGeoJson, loadRiskSummary, loadTimelineData } from '../utils/dataLoader'
import { FALLBACK_HOME_STATS, buildHomeStats, formatHomeStatValue, type HomeStat } from '../utils/homeStats'

interface HomeStatCardProps {
  stat: HomeStat
  index: number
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
      <p>{stat.description}</p>
    </article>
  )
}

export default function PlatformHomePage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [stats, setStats] = useState<HomeStat[]>(FALLBACK_HOME_STATS)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadBuildingsGeoJson(), loadTimelineData(), loadRiskSummary()])
      .then(([buildings, timeline, riskSummary]) => {
        if (!isMounted) return
        setStats(buildHomeStats(buildings, timeline, riskSummary))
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
          <span className="platform-home-kicker">Platform Home</span>
          <h1>先进入主站，再按地图、类型和知识库逐层浏览整个项目</h1>
          <p>
            这个版本不再要求观众顺着章节往下阅读，而是先进入平台首页，再从地图总览、建筑类型库、营造知识库和守护决策等栏目进入更深层的页面。
            每个栏目页都可以继续嵌套到具体专题页，整体体验更接近一个可浏览、可跳转、可持续扩展的网站平台。
          </p>
          <div className="platform-home-actions">
            <Link to="/platform/overview" className="platform-primary-link">
              进入地图总览
            </Link>
            <Link to="/platform/typologies" className="platform-secondary-link">
              浏览建筑类型库
            </Link>
          </div>
        </div>

        <div className="platform-home-panel">
          <span>Platform Structure</span>
          <strong>{PLATFORM_GROUPS.length} 个栏目 / {PLATFORM_PAGES.length} 个专题页面</strong>
          <p>主站负责入口和总览，栏目页负责承接导航，专题页负责容纳真正的图表、叙事和数据分析。</p>
        </div>
      </section>

      <section className="platform-metrics platform-reveal">
        {stats.map((stat, index) => (
          <HomeStatCard key={stat.id} stat={stat} index={index} />
        ))}
      </section>

      <PlatformHomeEvidence />

      <section className="platform-group-grid platform-reveal">
        {PLATFORM_GROUPS.map((group) => (
          <article key={group.id} className="platform-group-card">
            <span className="platform-card-kicker" style={{ color: group.accent }}>
              {group.navTitle}
            </span>
            <h2>{group.title}</h2>
            <p>{group.description}</p>
            <div className="platform-card-meta">
              <strong>{group.pages.length} 个专题入口</strong>
              <span>{group.summary}</span>
            </div>
            <div className="platform-card-links">
              <Link to={`/platform/${group.slug}`} className="platform-inline-link">
                打开栏目
              </Link>
              <Link to={group.pages[0]?.route ?? `/platform/${group.slug}`} className="platform-inline-link platform-inline-link--muted">
                直接进入第一个专题
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="platform-feature-grid platform-reveal">
        {PLATFORM_PAGES.slice(0, 6).map((page) => (
          <Link key={page.id} to={page.route} className="platform-feature-card">
            <span style={{ color: page.accent }}>{page.title}</span>
            <strong>{page.description}</strong>
            <p>{page.summary}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}
