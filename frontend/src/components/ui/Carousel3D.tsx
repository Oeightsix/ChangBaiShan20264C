import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import '../../styles/carousel3d.css'

interface ChapterEntry {
  id: string
  route: string
  title: string
  subtitle: string
  roman: string
  accent: string
  summary: string
}

interface Carousel3DProps {
  chapters: ChapterEntry[]
  onEnterChapter?: (chapterRoute: string) => void
}

const WHEEL_COOLDOWN = 760

// All cards at z=0 — spread in x/y only so z-index controls stacking & hit-testing
const NODE_POSITIONS = [
  { x: 0, y: 0 },
  { x: 360, y: -100 },
  { x: -380, y: 100 },
  { x: 460, y: 160 },
  { x: -480, y: -140 },
]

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
  const wheelLockRef = useRef(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const animateToIndex = (nextIndex: number, immediate = false) => {
    const duration = immediate ? 0 : 1.2
    const target = NODE_POSITIONS[nextIndex] ?? NODE_POSITIONS[0]

    // Move the stage so the active card is centered
    gsap.to(stageRef.current, {
      x: -target.x,
      y: -target.y,
      duration,
      ease: 'power3.inOut',
      overwrite: true,
    })

    cardRefs.current.forEach((card, index) => {
      if (!card) return
      const isActive = index === nextIndex
      const distance = Math.abs(getCircularDelta(index, nextIndex, chapters.length))
      // Active card always on top; closer cards have higher z-index
      const zOrder = isActive ? 50 : Math.max(5, 40 - distance * 10)

      gsap.to(card, {
        scale: isActive ? 1.12 : Math.max(0.78, 0.92 - distance * 0.08),
        opacity: isActive ? 1 : Math.max(0.32, 0.7 - distance * 0.12),
        filter: `blur(${isActive ? 0 : Math.min(6, 1.5 + distance * 1.4)}px) saturate(${isActive ? 1.08 : 0.84})`,
        zIndex: zOrder,
        duration,
        ease: 'power3.inOut',
        overwrite: true,
      })

      gsap.to(card.querySelector('.carousel3d-card-glow'), {
        opacity: isActive ? 0.94 : 0.18,
        duration,
        ease: 'power2.out',
        overwrite: true,
      })
    })
  }

  const goToIndex = (nextIndex: number) => {
    setActiveIndex(wrapIndex(nextIndex, chapters.length))
  }

  const goStep = (direction: 1 | -1) => {
    if (wheelLockRef.current) return
    wheelLockRef.current = true
    goToIndex(activeIndex + direction)
    window.setTimeout(() => {
      wheelLockRef.current = false
    }, WHEEL_COOLDOWN)
  }

  const handleCardClick = (index: number) => {
    const chapter = chapters[index]
    if (!chapter) return
    if (index === activeIndex) {
      onEnterChapter?.(chapter.route)
    } else {
      goToIndex(index)
    }
  }

  useEffect(() => {
    if (!rootRef.current) return

    const ctx = gsap.context(() => {
      // Initial card placement — start off-screen (scaled down, transparent)
      cardRefs.current.forEach((card, index) => {
        if (!card) return
        const position = NODE_POSITIONS[index] ?? NODE_POSITIONS[0]

        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          left: '50%',
          top: '50%',
          x: position.x,
          y: position.y,
          rotateY: position.x * 0.02,
          rotateX: position.y * -0.008,
          opacity: 0,
          scale: 0.7,
          zIndex: 10,
        })
      })

      // Entrance animation
      gsap.to(cardRefs.current.filter(Boolean), {
        opacity: 1,
        scale: 0.9,
        duration: 1.5,
        ease: 'power3.out',
        stagger: 0.08,
        onComplete: () => animateToIndex(activeIndex, true),
      })
    }, rootRef)

    return () => ctx.revert()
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
  }, [activeIndex])

  const activeChapter = chapters[activeIndex]

  return (
    <div className="carousel3d-shell" ref={rootRef} aria-label="五章叙事入口">
      <div className="carousel3d-viewport">
        <div className="carousel3d-stage" ref={stageRef}>
          {chapters.map((chapter, index) => (
            <button
              key={chapter.id}
              ref={(node) => {
                cardRefs.current[index] = node
              }}
              className={`carousel3d-card ${index === activeIndex ? 'is-active' : ''}`}
              type="button"
              onClick={() => handleCardClick(index)}
              aria-label={`${chapter.title}${index === activeIndex ? '，进入章节' : '，聚焦章节'}`}
            >
              <div className="carousel3d-card-plane">
                <div className="carousel3d-card-frame" />
                <div className="carousel3d-card-glow" />
                <div className="carousel3d-card-inner">
                  <span className="carousel3d-card-roman">{chapter.roman}</span>
                  <h3>{chapter.title}</h3>
                  <div className="carousel3d-card-divider" style={{ background: chapter.accent }} />
                  <p>{chapter.subtitle}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <nav className="carousel3d-dots" aria-label="章节切换">
        {chapters.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            className={`carousel3d-dot ${index === activeIndex ? 'is-active' : ''}`}
            onClick={() => goToIndex(index)}
            aria-label={`切换到 ${chapter.title}`}
            style={{ '--dot-accent': chapter.accent } as React.CSSProperties}
          />
        ))}
      </nav>

      <div className="carousel3d-meta">
        <span className="carousel3d-meta-kicker">{activeChapter.roman}</span>
        <strong>{activeChapter.title}</strong>
        <p>{activeChapter.summary}</p>
      </div>
    </div>
  )
}
