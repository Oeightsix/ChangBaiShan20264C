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
          <span className="home-kicker home-hero-block">CORE THESIS</span>
          <h1 className="home-title home-hero-block home-breathing">被看见的幸存者</h1>
          <p className="home-subtitle home-hero-block">Seen Heritage, Filtered Memory</p>
          <p className="home-description home-hero-block">
            今天被看见的古建筑，并不等于历史全貌。它们是经历战乱、气候、材料老化与制度分配后仍被留下的样本。
            本项目以 861 座国家重点保护古建筑为证据库，回答谁被留下、为什么被留下，以及我们现在该先保护谁。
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
          <span>当前论证 · {activeChapter.roman}</span>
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
