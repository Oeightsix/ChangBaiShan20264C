import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'

export default function LoadingScreen() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    // 逐字出现动画
    gsap.from('.loading-char', {
      opacity: 0,
      y: 20,
      stagger: 0.08,
      duration: 0.6,
      ease: 'power2.out',
      delay: 0.3,
    })
    // 1.6s 后整体淡出
    gsap.to(ref.current, {
      opacity: 0,
      duration: 0.4,
      delay: 1.6,
      ease: 'power2.in',
      onComplete: () => {
        if (ref.current) ref.current.style.display = 'none'
      },
    })
  }, [])

  const title = '筑迹千年'

  return (
    <div className="loading-overlay" ref={ref}>
      <h1 style={{ display: 'flex', gap: '0.1em', letterSpacing: '0.3em' }}>
        {title.split('').map((ch, i) => (
          <span key={i} className="loading-char" style={{ color: 'var(--title-gold)' }}>
            {ch}
          </span>
        ))}
      </h1>
      <p
        className="loading-char"
        style={{
          color: 'var(--text-muted)',
          fontSize: '0.875rem',
          letterSpacing: '0.2em',
          fontFamily: 'var(--font-sans)',
        }}
      >
        中国古建筑存亡密码
      </p>
      {/* 加载进度线 */}
      <div
        style={{
          width: '120px',
          height: '1px',
          background: 'var(--border)',
          marginTop: '1rem',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            background: 'linear-gradient(90deg, var(--accent-red), var(--accent-gold))',
            animation: 'loadingProgress 1.5s ease-out forwards',
          }}
        />
      </div>
      <style>{`
        @keyframes loadingProgress {
          from { width: 0; }
          to   { width: 100%; }
        }
      `}</style>
    </div>
  )
}
