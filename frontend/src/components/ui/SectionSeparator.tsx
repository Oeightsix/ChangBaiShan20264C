import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface SectionSeparatorProps {
  chapterNum: string
  title: string
}

export default function SectionSeparator({ chapterNum, title }: SectionSeparatorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const ctx = gsap.context(() => {
      // Line expansion
      gsap.from(lineRef.current, {
        scaleX: 0,
        opacity: 0,
        transformOrigin: 'center',
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
        }
      })
      // Text fade in and slide up
      gsap.from(textRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.8,
        delay: 0.4,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
        }
      })
    }, containerRef)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={containerRef} style={{
      width: '100%', padding: 'var(--spacing-xl) 0',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{ padding: '0 10%', width: '100%' }}>
        <div ref={lineRef} style={{
          width: '100%', height: '1px', background: 'var(--border)'
        }} />
      </div>
      <div ref={textRef} style={{
        marginTop: '-12px', background: 'var(--bg-base)', padding: '0 1.5rem',
        display: 'inline-flex', alignItems: 'center', gap: '1rem',
        fontFamily: 'var(--font-serif)', color: 'var(--title-gold)'
      }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>{chapterNum}</span>
        <span style={{ fontSize: '1.4rem' }}>{title}</span>
      </div>
    </div>
  )
}
