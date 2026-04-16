import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function Cover() {
  const containerRef = useRef<HTMLDivElement>(null)
  
  const cnt0 = useRef<HTMLSpanElement>(null)
  const cnt1 = useRef<HTMLSpanElement>(null)
  const cnt2 = useRef<HTMLSpanElement>(null)
  const cnt3 = useRef<HTMLSpanElement>(null)

  const STATS = [
    { ref: cnt0, target: -206, label: '始建年份' },
    { ref: cnt1, target: 22,   label: '跨越朝代数' },
    { ref: cnt2, target: 28,   label: '分布省份' },
    { ref: cnt3, target: 1900, label: '最长寿命(年)' },
  ]

  useEffect(() => {
    if (!containerRef.current) return
    const ctx = gsap.context(() => {
      
      const tl = gsap.timeline({ delay: 1.5 })

      // Title fade in up
      tl.from('.cv-title-group', {
        opacity: 0, y: 30, duration: 1.2, ease: 'power3.out',
      })
      .from('.cv-stats', {
        opacity: 0, y: 20, duration: 1, ease: 'power2.out',
      }, '-=0.6')
      .from('.cv-arrow', { opacity: 0, duration: 0.8 }, '-=0.4')

      // Number counter animation
      STATS.forEach(({ ref, target }, i) => {
        const obj = { v: 0 }
        gsap.to(obj, {
          v: target,
          duration: 2,
          ease: 'power2.out',
          delay: 1.8 + i * 0.1,
          onUpdate() {
            if (ref.current) ref.current.textContent = Math.round(obj.v).toString()
          },
        })
      })

      // Scrub animation
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress
          gsap.set('.cv-content', { y: -p * 150, opacity: 1 - p * 1.5 })
          gsap.set('.cv-silhouette', { opacity: 0.08 + p * 0.22 }) // 0.08 -> 0.30
        },
      })
    }, containerRef)

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        background: 'var(--bg-base)',
      }}
    >
      {/* Paper Noise Background */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'url(/assets/paper-noise.svg)',
        backgroundSize: '200px',
        mixBlendMode: 'multiply',
        opacity: 0.04,
        pointerEvents: 'none',
      }} />

      {/* Silhouette Skyline */}
      <div
        className="cv-silhouette"
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: '60vh',
          backgroundImage: 'url(/assets/silhouette-bg.svg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          opacity: 0.08,
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Main Content */}
      <div
        className="cv-content"
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          zIndex: 1, position: 'relative'
        }}
      >
        <div className="cv-title-group" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '4rem' }}>
          {/* Vertical Title */}
          <h1 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 'clamp(3rem, 8vw, 6rem)',
            color: 'var(--title-gold)',
            writingMode: 'vertical-rl',
            letterSpacing: '0.4em',
            margin: 0,
            lineHeight: 1
          }}>
            筑迹千年
          </h1>
          
          <p style={{
            fontFamily: 'var(--font-serif)',
            color: 'var(--text-secondary)',
            fontSize: 'clamp(0.85rem, 1.2vw, 1.1rem)',
            letterSpacing: '0.3em',
            marginTop: '3rem',
            textAlign: 'center'
          }}>
            861 座古建筑的存亡密码
          </p>
        </div>

        {/* Stats Grid */}
        <div className="cv-stats" style={{
          display: 'flex', gap: '4rem', marginTop: '1rem',
          fontFamily: 'var(--font-mono)'
        }}>
          {STATS.map((s, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span ref={s.ref} className="data-red-gradient" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.2rem)', fontWeight: 300, marginBottom: '0.5rem' }}>
                0
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Down Arrow */}
      <div
        className="cv-arrow"
        style={{
          position: 'absolute', bottom: '3rem', left: '50%', transform: 'translateX(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem',
          color: 'var(--text-muted)', fontSize: '0.7rem', opacity: 0.6,
          animation: 'floatUpDown 2s ease-in-out infinite'
        }}
      >
        <span style={{ letterSpacing: '0.1em' }}>SCROLL</span>
        <svg width="12" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <polyline points="19 12 12 19 5 12"></polyline>
        </svg>
      </div>

      {/* Mapbox Credit */}
      <div style={{
        position: 'absolute', bottom: '1rem', right: '1.5rem',
        fontSize: '0.65rem', color: 'var(--text-muted)', opacity: 0.5
      }}>
        审图号：GS(2024)0650
      </div>

      <style>{`
        @keyframes floatUpDown {
          0%, 100% { transform: translate(-50%, 0); }
          50% { transform: translate(-50%, 8px); }
        }
      `}</style>
    </div>
  )
}
