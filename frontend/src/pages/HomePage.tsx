import React, { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import Carousel3D from '../components/ui/Carousel3D'
import { CHAPTER_DEFINITIONS } from '../content/chapters'

export default function HomePage() {
  const navigate = useNavigate()
  const rootRef = useRef<HTMLDivElement>(null)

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
    if (!rootRef.current) return

    const ctx = gsap.context(() => {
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
  }, [])

  return (
    <main className="home-layout" ref={rootRef}>
      <section className="home-info-pane">
        <div className="home-info-inner">
          <span className="home-kicker home-hero-block">DATA STORY EXPERIENCE</span>
          <h1 className="home-title home-hero-block home-breathing">筑迹千年</h1>
          <p className="home-subtitle home-hero-block">Ancient Architecture Data Story</p>
          <p className="home-description home-hero-block">
            以 861 座国家重点文物保护古建筑为样本，追索它们如何跨越朝代、气候与材料的长期博弈，
            并在今天的地图与数据中重新显形。
          </p>

          <div className="home-stats-grid home-hero-block">
            <article className="home-stat-card">
              <strong>861</strong>
              <span>古建筑数量</span>
              <p>覆盖全国多个省份，构成完整遗存样本。</p>
            </article>
            <article className="home-stat-card">
              <strong>22+</strong>
              <span>朝代分布</span>
              <p>从秦汉至明清，时间跨度超过两千年。</p>
            </article>
            <article className="home-stat-card">
              <strong>4 类</strong>
              <span>建材分布</span>
              <p>木、砖木、石、土构的留存轨迹彼此分化。</p>
            </article>
            <article className="home-stat-card">
              <strong>4 区</strong>
              <span>气候分布</span>
              <p>湿热与温带季风区构成最主要的保存背景。</p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-stage-pane">
        <div className="home-stage-label home-hero-block">
          <span>五章叙事入口</span>
          <p>滚轮驱动镜头飞行，点击卡片进入章节。</p>
        </div>

        <Carousel3D
          chapters={CHAPTER_DEFINITIONS}
          onEnterChapter={(chapterId) => {
            const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === chapterId)
            if (chapter) navigate(chapter.route)
          }}
        />
      </section>
    </main>
  )
}
