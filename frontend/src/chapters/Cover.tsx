import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function Cover() {
  const containerRef = useRef<HTMLDivElement>(null)
  const titleRef     = useRef<HTMLHeadingElement>(null)
  const subtitleRef  = useRef<HTMLParagraphElement>(null)
  const statsRef     = useRef<HTMLDivElement>(null)
  const scrollHintRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const ctx = gsap.context(() => {
      // 封面入场：长卷展开
      const tl = gsap.timeline({ delay: 2.0 }) // 加载动画后

      tl.from(containerRef.current, {
        clipPath: 'inset(0 40% 0 40%)',
        duration: 1.6,
        ease: 'power3.inOut',
      })
        .from(titleRef.current, {
          opacity: 0,
          y: 30,
          duration: 0.8,
          ease: 'power2.out',
        }, '-=0.6')
        .from(subtitleRef.current, {
          opacity: 0,
          y: 20,
          duration: 0.6,
          ease: 'power2.out',
        }, '-=0.4')
        .from('.cover-stat', {
          opacity: 0,
          y: 15,
          stagger: 0.12,
          duration: 0.5,
          ease: 'power2.out',
        }, '-=0.2')
        .from(scrollHintRef.current, {
          opacity: 0,
          duration: 0.5,
        }, '-=0.1')

      // 滚动离开时封面淡出
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => {
          gsap.set(containerRef.current, {
            opacity: 1 - self.progress * 1.5,
          })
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
      {/* 背景装饰：水墨建筑剪影 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/assets/silhouette-bg.svg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          opacity: 0.08,
          pointerEvents: 'none',
        }}
      />

      {/* 卷轴边框装饰 */}
      <div
        style={{
          position: 'absolute',
          top: 0, bottom: 0,
          left: '4%', right: '4%',
          border: '1px solid var(--border)',
          borderTop: 'none', borderBottom: 'none',
          pointerEvents: 'none',
        }}
      />

      {/* 主内容 */}
      <div style={{ textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 2rem' }}>
        {/* 朝代标注 */}
        <p
          style={{
            fontFamily: 'var(--font-serif)',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
            letterSpacing: '0.4em',
            marginBottom: '1.5rem',
          }}
        >
          公元前 770 年 · 至 · 公元 1911 年
        </p>

        {/* 主标题 */}
        <h1
          ref={titleRef}
          style={{
            fontSize: 'clamp(3rem, 6vw, 5.5rem)',
            letterSpacing: '0.25em',
            color: 'var(--title-gold)',
            marginBottom: '0.5rem',
            textShadow: '0 2px 8px rgba(139, 105, 20, 0.15)',
          }}
        >
          筑迹千年
        </h1>

        {/* 副标题 */}
        <p
          ref={subtitleRef}
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.25rem',
            color: 'var(--text-secondary)',
            letterSpacing: '0.15em',
            marginBottom: '3rem',
          }}
        >
          中国古建筑存亡密码
        </p>

        {/* 核心数字展示 */}
        <div
          ref={statsRef}
          style={{
            display: 'flex',
            gap: '3rem',
            justifyContent: 'center',
            marginBottom: '3rem',
            flexWrap: 'wrap',
          }}
        >
          {[
            { num: '861',  unit: '座',   label: '现存古建筑' },
            { num: '1250', unit: '年',   label: '最长建筑年龄' },
            { num: '18',   unit: '个',   label: '历史时期' },
            { num: '31',   unit: '省份', label: '地理分布' },
          ].map((s) => (
            <div key={s.label} className="cover-stat" style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '2.5rem',
                  fontWeight: '700',
                  color: 'var(--accent-red)',
                  lineHeight: 1,
                }}
              >
                {s.num}
                <span style={{ fontSize: '1rem', marginLeft: '2px', color: 'var(--text-muted)' }}>
                  {s.unit}
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                  marginTop: '0.25rem',
                  letterSpacing: '0.1em',
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* 导语 */}
        <p
          style={{
            maxWidth: '520px',
            margin: '0 auto 2rem',
            color: 'var(--text-secondary)',
            fontSize: '0.95rem',
            lineHeight: 1.9,
            fontFamily: 'var(--font-serif)',
          }}
        >
          中国历史上建造了无数建筑，为何有些跨越千年留存至今，有些湮没于岁月？
          是地理的庇护、材料的韧性，还是权力的加持？
        </p>
      </div>

      {/* 向下滚动提示 */}
      <div
        ref={scrollHintRef}
        style={{
          position: 'absolute',
          bottom: '2.5rem',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--text-muted)',
          fontSize: '0.75rem',
          letterSpacing: '0.2em',
        }}
      >
        <span>滚动探索</span>
        <div
          style={{
            width: '1px',
            height: '40px',
            background: 'linear-gradient(to bottom, var(--text-muted), transparent)',
            animation: 'scrollHintPulse 1.8s ease-in-out infinite',
          }}
        />
        <style>{`
          @keyframes scrollHintPulse {
            0%, 100% { opacity: 0.3; transform: scaleY(0.8); }
            50% { opacity: 1; transform: scaleY(1); }
          }
        `}</style>
      </div>

      {/* 审图号 */}
      <div
        style={{
          position: 'absolute',
          bottom: '2.5rem',
          right: '2rem',
          fontSize: '0.65rem',
          color: 'var(--text-muted)',
          opacity: 0.6,
        }}
      >
        底图审图号：GS(2024)0650
      </div>
    </div>
  )
}
