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
  onEnterChapter?: (chapterOrder: number) => void
}

const WHEEL_COOLDOWN = 760
const NODE_POSITIONS = [
  { x: 0, y: 0, z: 0 },
  { x: 320, y: -120, z: -220 },
  { x: -340, y: 120, z: -300 },
  { x: 440, y: 180, z: -420 },
  { x: -470, y: -180, z: -520 },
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
  const cameraRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wheelLockRef = useRef(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isEntering, setIsEntering] = useState(false)

  const animateToIndex = (nextIndex: number, immediate = false) => {
    const duration = immediate ? 0 : 1.2
    const target = NODE_POSITIONS[nextIndex] ?? NODE_POSITIONS[0]

    gsap.to(cameraRef.current, {
      x: -target.x,
      y: -target.y,
      z: 240 - target.z,
      duration,
      ease: 'power3.inOut',
      overwrite: true,
    })

    gsap.to(stageRef.current, {
      rotateX: 6,
      rotateY: target.x * -0.012,
      duration,
      ease: 'power3.inOut',
      overwrite: true,
    })

    cardRefs.current.forEach((card, index) => {
      if (!card) return
      const isActive = index === nextIndex
      const distance = Math.abs(getCircularDelta(index, nextIndex, chapters.length))
      const zOrder = isActive ? 40 : Math.max(10, 30 - distance * 6)

      gsap.to(card, {
        scale: isActive ? 1.1 : Math.max(0.8, 0.94 - distance * 0.08),
        opacity: isActive ? 1 : Math.max(0.28, 0.72 - distance * 0.14),
        filter: `blur(${isActive ? 0 : Math.min(8, 2 + distance * 1.8)}px) saturate(${isActive ? 1.08 : 0.82})`,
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
    if (isEntering) return
    setActiveIndex(wrapIndex(nextIndex, chapters.length))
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

    const target = NODE_POSITIONS[index] ?? NODE_POSITIONS[0]
    const card = cardRefs.current[index]
    const others = cardRefs.current.filter(Boolean).filter((node) => node !== card)
    if (!card) return

    setIsEntering(true)
    setActiveIndex(index)

    const tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: () => {
        onEnterChapter?.(index + 1)
        window.setTimeout(() => setIsEntering(false), 240)
      },
    })

    tl.to(others, {
      opacity: 0,
      filter: 'blur(12px)',
      duration: 0.35,
      stagger: 0.03,
    })
      .set(card, {
        zIndex: 50,
      }, 0)
      .to(cameraRef.current, {
        x: -target.x,
        y: -target.y,
        z: 560 - target.z,
        duration: 0.95,
      }, 0)
      .to(card, {
        scale: 1.22,
        duration: 0.92,
      }, 0.08)
      .to(card, {
        opacity: 0,
        duration: 0.2,
      }, 0.74)
  }

  useEffect(() => {
    if (!rootRef.current) return

    const ctx = gsap.context(() => {
      gsap.set(stageRef.current, {
        transformStyle: 'preserve-3d',
        rotateX: 6,
      })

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
          z: position.z - 1000,
          rotateY: position.x * 0.03,
          rotateX: position.y * -0.01,
          opacity: 0,
          scale: 0.82,
          zIndex: 10,
        })
      })

      gsap.set(cameraRef.current, {
        z: 820,
      })

      gsap.to(cardRefs.current.filter(Boolean), {
        z: (_index: number, target: Element) => {
          const idx = cardRefs.current.findIndex((card) => card === target)
          const position = NODE_POSITIONS[idx] ?? NODE_POSITIONS[0]
          return position.z
        },
        opacity: 1,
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
  }, [activeIndex, isEntering])

  const activeChapter = chapters[activeIndex]

  return (
    <div className="carousel3d-shell" ref={rootRef} aria-label="五章叙事入口">
      <div className="carousel3d-camera-rig">
        <div className="carousel3d-camera" ref={cameraRef}>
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
      </div>

      <div className="carousel3d-meta">
        <span className="carousel3d-meta-kicker">{activeChapter.roman}</span>
        <strong>{activeChapter.title}</strong>
        <p>{activeChapter.summary}</p>
      </div>
    </div>
  )
}
