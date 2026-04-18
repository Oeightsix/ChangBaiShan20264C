import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import '../../styles/carousel3d.css'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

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
  onActiveChange?: (index: number) => void
  onEnterChapter?: (chapterRoute: string) => void
}

const WHEEL_COOLDOWN = 280
const WHEEL_TRIGGER_DELTA = 72
const WHEEL_IDLE_RESET_MS = 180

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

function getCardPose(index: number, activeIndex: number, total: number) {
  const delta = getCircularDelta(index, activeIndex, total)
  const distance = Math.abs(delta)
  const direction = delta === 0 ? 0 : delta > 0 ? 1 : -1

  return {
    x: delta * 228,
    y: delta === 0 ? 0 : direction * (18 + distance * 16),
    z: delta === 0 ? 180 : -distance * 220,
    rotateY: delta * -24,
    rotateX: delta === 0 ? 0 : direction * 5,
    scale: delta === 0 ? 1.04 : Math.max(0.72, 0.95 - distance * 0.12),
    opacity: delta === 0 ? 1 : Math.max(0.18, 0.74 - distance * 0.16),
    zIndex: delta === 0 ? 80 : Math.max(10, 55 - distance * 10),
    blur: delta === 0 ? 0 : Math.min(2.8, distance * 0.8),
  }
}

export default function Carousel3D({ chapters, onActiveChange, onEnterChapter }: Carousel3DProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wheelAccumulatorRef = useRef(0)
  const wheelResetTimerRef = useRef<number | null>(null)
  const lastStepAtRef = useRef(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const prefersReducedMotion = usePrefersReducedMotion()

  const animateToIndex = (nextIndex: number, immediate = false) => {
    const duration = immediate ? 0 : prefersReducedMotion ? 0.25 : 1.05

    cardRefs.current.forEach((card, index) => {
      if (!card) return
      const pose = getCardPose(index, nextIndex, chapters.length)

      gsap.to(card, {
        x: pose.x,
        y: pose.y,
        z: pose.z,
        rotateY: pose.rotateY,
        rotateX: pose.rotateX,
        scale: pose.scale,
        opacity: pose.opacity,
        filter: `blur(${pose.blur}px) saturate(${pose.z > 0 ? 1.04 : 0.86})`,
        zIndex: pose.zIndex,
        duration,
        ease: prefersReducedMotion ? 'power1.out' : 'power3.inOut',
        overwrite: true,
      })

      gsap.to(card.querySelector('.carousel3d-card-glow'), {
        opacity: pose.z > 0 ? 0.94 : Math.max(0.12, 0.35 - Math.abs(getCircularDelta(index, nextIndex, chapters.length)) * 0.06),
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
    const now = Date.now()
    if (now - lastStepAtRef.current < WHEEL_COOLDOWN) return
    lastStepAtRef.current = now
    setActiveIndex((current) => wrapIndex(current + direction, chapters.length))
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
      gsap.set(stageRef.current, {
        transformStyle: 'preserve-3d',
      })

      cardRefs.current.forEach((card, index) => {
        if (!card) return
        const pose = getCardPose(index, activeIndex, chapters.length)

        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          left: '50%',
          top: '50%',
          transformStyle: 'preserve-3d',
          x: pose.x,
          y: prefersReducedMotion ? pose.y : pose.y + 40,
          z: prefersReducedMotion ? pose.z : pose.z - 260,
          rotateY: pose.rotateY,
          rotateX: pose.rotateX,
          opacity: prefersReducedMotion ? pose.opacity : 0,
          scale: prefersReducedMotion ? pose.scale : 0.78,
          zIndex: pose.zIndex,
        })
      })

      if (prefersReducedMotion) {
        animateToIndex(activeIndex, true)
        return
      }

      gsap.to(cardRefs.current.filter(Boolean), {
        opacity: 1,
        scale: 0.92,
        duration: 1.35,
        ease: 'power3.out',
        stagger: 0.08,
        onComplete: () => animateToIndex(activeIndex, true),
      })
    }, rootRef)

    return () => ctx.revert()
  }, [activeIndex, chapters.length, prefersReducedMotion])

  useEffect(() => {
    animateToIndex(activeIndex)
  }, [activeIndex, prefersReducedMotion])

  useEffect(() => {
    onActiveChange?.(activeIndex)
  }, [activeIndex, onActiveChange])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      event.preventDefault()

      wheelAccumulatorRef.current += event.deltaY
      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current)
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumulatorRef.current = 0
      }, WHEEL_IDLE_RESET_MS)

      if (Math.abs(wheelAccumulatorRef.current) < WHEEL_TRIGGER_DELTA) return
      const direction: 1 | -1 = wheelAccumulatorRef.current > 0 ? 1 : -1
      wheelAccumulatorRef.current = 0
      goStep(direction)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()
        goStep(1)
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()
        goStep(-1)
      }

      if ((event.key === 'Enter' || event.key === ' ') && chapters[activeIndex]) {
        event.preventDefault()
        onEnterChapter?.(chapters[activeIndex].route)
      }
    }

    node.addEventListener('wheel', onWheel, { passive: false })
    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('wheel', onWheel)
      node.removeEventListener('keydown', onKeyDown)
      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current)
      }
    }
  }, [activeIndex, chapters, onEnterChapter])

  return (
    <div
      className="carousel3d-shell"
      ref={rootRef}
      aria-label={`${chapters.length}章主题入口`}
      tabIndex={0}
    >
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
                <div className="carousel3d-card-shadow" />
                <div className="carousel3d-card-inner">
                  <span className="carousel3d-card-roman">{chapter.roman}</span>
                  <h3>{chapter.title}</h3>
                  <div className="carousel3d-card-divider" style={{ background: chapter.accent }} />
                  <p>{chapter.summary}</p>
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

    </div>
  )
}
