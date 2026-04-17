import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import '../../styles/carousel3d.css'

interface ChapterEntry {
  id: string
  title: string
  subtitle: string
  roman: string
  accent: string
  summary: string
}

interface Carousel3DProps {
  chapters: ChapterEntry[]
  onEnterChapter?: (chapterId: string) => void
}

const WHEEL_COOLDOWN = 720

function wrapIndex(index: number, total: number) {
  return (index + total) % total
}

function getCircularDelta(index: number, activeIndex: number, total: number) {
  const raw = index - activeIndex
  const half = Math.floor(total / 2)
  if (raw > half) return raw - total
  if (raw < -half) return raw + total
  return raw
}

export default function Carousel3D({ chapters, onEnterChapter }: Carousel3DProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const floatingTweenRef = useRef<gsap.core.Tween | null>(null)
  const wheelLockRef = useRef(false)
  const [activeIndex, setActiveIndex] = useState(2)
  const [isEntering, setIsEntering] = useState(false)

  const animateToIndex = (nextIndex: number, immediate = false) => {
    const stage = stageRef.current
    if (!stage) return

    gsap.to(stage, {
      rotateY: nextIndex * -14,
      rotateX: 7,
      duration: immediate ? 0 : 1.1,
      ease: 'power3.out',
      transformPerspective: 1600,
      transformOrigin: '50% 50%',
    })

    cardRefs.current.forEach((card, index) => {
      if (!card) return
      const delta = getCircularDelta(index, nextIndex, chapters.length)
      const distance = Math.abs(delta)
      const direction = Math.sign(delta) || 1
      const isActive = distance === 0
      const x = delta * 220
      const y = isActive ? -6 : distance * 58 - (delta < 0 ? 28 : -10)
      const z = isActive ? 340 : 180 - distance * 145
      const rotateY = isActive ? 0 : delta * -20
      const rotateX = isActive ? 0 : 8 - distance * 1.5
      const scale = isActive ? 1.06 : Math.max(0.68, 0.92 - distance * 0.12)
      const opacity = isActive ? 1 : Math.max(0.34, 0.78 - distance * 0.18)
      const blur = isActive ? 0 : Math.min(6, distance * 2)
      const shadowAlpha = isActive ? 0.24 : 0.1 + distance * 0.03

      gsap.to(card, {
        x,
        y,
        z,
        rotateY,
        rotateX,
        scale,
        opacity,
        filter: `blur(${blur}px) saturate(${isActive ? 1.06 : 0.88})`,
        boxShadow: `0 ${18 + distance * 8}px ${44 + distance * 8}px rgba(61, 43, 31, ${shadowAlpha})`,
        duration: immediate ? 0 : 1.05,
        ease: 'power3.out',
        overwrite: true,
      })

      gsap.to(card.querySelector('.carousel3d-card-glow'), {
        opacity: isActive ? 0.9 : 0.28,
        x: direction * distance * 8,
        duration: immediate ? 0 : 1,
        ease: 'power2.out',
      })
    })

    floatingTweenRef.current?.kill()
    const activeCard = cardRefs.current[nextIndex]
    if (activeCard) {
      floatingTweenRef.current = gsap.to(activeCard, {
        y: '+=10',
        duration: 2.8,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      })
    }
  }

  const goToIndex = (nextIndex: number) => {
    if (isEntering) return
    const wrapped = wrapIndex(nextIndex, chapters.length)
    setActiveIndex(wrapped)
  }

  const goStep = (direction: 1 | -1) => {
    if (wheelLockRef.current || isEntering) return
    wheelLockRef.current = true
    goToIndex(activeIndex + direction)
    window.setTimeout(() => {
      wheelLockRef.current = false
    }, WHEEL_COOLDOWN)
  }

  const handleEnter = (index: number) => {
    if (isEntering) return

    if (index !== activeIndex) {
      goToIndex(index)
      return
    }

    const card = cardRefs.current[index]
    const others = cardRefs.current.filter(Boolean).filter((node) => node !== card)
    if (!card) return

    setIsEntering(true)
    floatingTweenRef.current?.kill()

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        onEnterChapter?.(chapters[index].id)
        window.setTimeout(() => setIsEntering(false), 300)
      },
    })

    tl.to(others, {
      opacity: 0,
      scale: 0.74,
      z: -240,
      duration: 0.5,
      stagger: 0.03,
    })
      .to(stageRef.current, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.8,
      }, 0)
      .to(card, {
        rotateY: 0,
        rotateX: 0,
        scale: 1.18,
        z: 540,
        y: -18,
        duration: 0.95,
      }, 0.08)
      .to(card.querySelector('.carousel3d-card-frame'), {
        borderColor: 'rgba(201, 168, 76, 0.9)',
        duration: 0.6,
      }, 0.2)
  }

  useEffect(() => {
    if (!rootRef.current) return

    const ctx = gsap.context(() => {
      gsap.set(stageRef.current, {
        transformStyle: 'preserve-3d',
        transformPerspective: 1600,
        rotateX: 7,
      })

      cardRefs.current.forEach((card, index) => {
        if (!card) return
        gsap.set(card, {
          x: 0,
          y: 80,
          z: -800,
          rotateY: (index - 2) * 10,
          rotateX: 12,
          opacity: 0,
          scale: 0.88,
        })
      })

      gsap.to(cardRefs.current.filter(Boolean), {
        y: 0,
        z: 0,
        rotateY: 0,
        rotateX: 0,
        opacity: 1,
        duration: 1.4,
        ease: 'power3.out',
        stagger: 0.08,
        onComplete: () => animateToIndex(activeIndex, true),
      })

      gsap.to('.carousel3d-ink', {
        opacity: 0.75,
        duration: 1.8,
        ease: 'power2.out',
      })
    }, rootRef)

    return () => {
      floatingTweenRef.current?.kill()
      ctx.revert()
    }
  }, [])

  useEffect(() => {
    animateToIndex(activeIndex)
  }, [activeIndex])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 10) return
      event.preventDefault()
      goStep(event.deltaY > 0 ? 1 : -1)
    }

    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [activeIndex, isEntering])

  const activeChapter = chapters[activeIndex]

  return (
    <section className="carousel3d-shell" ref={rootRef} aria-label="五章节 3D 主界面">
      <div className="carousel3d-backdrop">
        <div className="carousel3d-radial" />
        <div className="carousel3d-ink" />
      </div>

      <div className="carousel3d-copy">
        <span className="carousel3d-eyebrow">Chapter Gateway</span>
        <h2>五章叙事入口</h2>
        <p>
          以一座倾斜展台承载五段历史路径。滚轮切换焦点，点击卡片即可进入对应章节。
        </p>
      </div>

      <div className="carousel3d-stage-wrap">
        <div className="carousel3d-stage" ref={stageRef}>
          {chapters.map((chapter, index) => (
            <button
              key={chapter.id}
              ref={(node) => {
                cardRefs.current[index] = node
              }}
              className={`carousel3d-card ${index === activeIndex ? 'is-active' : ''}`}
              type="button"
              onClick={() => handleEnter(index)}
              aria-label={`${chapter.title}，${index === activeIndex ? '进入章节' : '聚焦章节'}`}
            >
              <div className="carousel3d-card-frame" />
              <div className="carousel3d-card-glow" />
              <div className="carousel3d-card-inner">
                <span className="carousel3d-card-roman">{chapter.roman}</span>
                <h3>{chapter.title}</h3>
                <div className="carousel3d-card-divider" style={{ background: chapter.accent }} />
                <p>{chapter.subtitle}</p>
                <small>{chapter.summary}</small>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="carousel3d-meta">
        <div className="carousel3d-meta-card">
          <span className="carousel3d-meta-kicker">{activeChapter.roman}</span>
          <strong>{activeChapter.title}</strong>
          <p>{activeChapter.summary}</p>
        </div>
        <div className="carousel3d-controls">
          <button type="button" onClick={() => goStep(-1)} aria-label="上一章">上一章</button>
          <button type="button" className="primary" onClick={() => handleEnter(activeIndex)} aria-label="进入当前章节">
            进入当前章节
          </button>
          <button type="button" onClick={() => goStep(1)} aria-label="下一章">下一章</button>
        </div>
      </div>
    </section>
  )
}
