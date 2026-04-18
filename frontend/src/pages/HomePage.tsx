import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import Carousel3D from '../components/ui/Carousel3D'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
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
      duration: 1.2 + index * 0.12,
      delay: 0.2 + index * 0.06,
      ease: 'power3.out',
      onUpdate: () => {
        setDisplayValue(formatHomeStatValue(stat, proxy.value))
      },
    })

    return () => {
      tween.kill()
    }
  }, [index, prefersReducedMotion, stat])

  return (
    <article className="home-stat-card" style={{ '--stat-accent': stat.accent } as React.CSSProperties}>
      <strong>{displayValue}</strong>
      <span>{stat.label}</span>
      <p>{stat.description}</p>
    </article>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const rootRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [stats, setStats] = useState<HomeStat[]>(FALLBACK_HOME_STATS)

  const activeChapter = CHAPTER_DEFINITIONS[activeIndex] ?? CHAPTER_DEFINITIONS[0]

  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow
    const previousBodyOverflow = document.body.style.overflow

    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    document.body.dataset.route = 'home'

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow
      document.body.style.overflow = previousBodyOverflow
      delete document.body.dataset.route
    }
  }, [])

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
        gsap.set('.home-hero-block', { opacity: 1, y: 0 })
        return
      }

      gsap.from('.home-hero-block', {
        opacity: 0,
        y: 24,
        duration: 1.15,
        ease: 'power3.out',
        stagger: 0.12,
      })

      gsap.to('.home-breathing', {
        y: 8,
        opacity: 0.92,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
    }, rootRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  return (
    <main className="home-layout" ref={rootRef}>
      <section className="home-info-pane">
        <div className="home-info-inner">
          <span className="home-kicker home-hero-block">2026 COMPETITION THEME</span>
          <h1 className="home-title home-hero-block home-breathing">中国古代建筑成就</h1>
          <p className="home-subtitle home-hero-block">民居 · 官府 · 皇宫 · 桥梁</p>
          <p className="home-description home-hero-block">
            项目主体现在围绕 2026 年大赛主题重新展开，并把内容细分为 10 个专题章节。
            我们会先建立主题边界和总体图谱，再分别进入民居、官府、皇宫、桥梁四类建筑，
            然后上升到营造科学、人物匠作、著作传播，最后才回到“存续与守护”这一终章升华。
            这样的结构更适合后续继续插入高密度图表、案例卡片和专题分析。
          </p>

          <div className="home-stats-grid home-hero-block">
            {stats.map((stat, index) => (
              <HomeStatCard key={stat.id} stat={stat} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="home-stage-pane">
        <div
          className="home-stage-label home-hero-block"
          style={{ '--stage-accent': activeChapter.accent } as React.CSSProperties}
        >
          <span>当前章节 · {activeChapter.roman}</span>
          <strong>{activeChapter.title}</strong>
          <p>{activeChapter.question}</p>
        </div>

        <Carousel3D
          chapters={CHAPTER_DEFINITIONS}
          onActiveChange={setActiveIndex}
          onEnterChapter={(chapterRoute) => {
            navigate(chapterRoute)
          }}
        />
      </section>
    </main>
  )
}
