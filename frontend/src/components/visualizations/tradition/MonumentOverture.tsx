import React, { useEffect, useMemo, useRef, useState } from 'react'

interface MonumentStat {
  num: string
  latin: string
  label: string
  note: string
}

interface MonumentOvertureProps {
  stats: MonumentStat[]
  dynastySpan: string
}

/**
 * Act I · 碑文浮现
 *
 * 设计意图：墨斗线作为 "开场仪式" —— 线条自顶端的墨斗 reel 缓缓抽出，
 * 抽到底部坠着墨锭；四组统计数字像碑文般浮现；纸面上有粒子缓缓下落。
 * 关键节奏：
 *   - enter (0-1800ms)   纸面浮现 → reel 显露 → 墨线抽出到底 → 墨锭下坠定位
 *   - idle (ongoing)     粒子下落、墨锭轻摆、印章呼吸
 *   - exit (scroll)      数字跟随滚动向上剥离
 */
export default function MonumentOverture({ stats, dynastySpan }: MonumentOvertureProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [entered, setEntered] = useState(false)

  // 粒子：一次性生成固定粒子配置，避免每次 render 重排
  const particles = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, i) => ({
        id: i,
        left: 8 + (i * 37) % 84, // 0-92%
        delay: (i * 0.47) % 6,
        duration: 9 + (i % 5) * 2.2,
        size: 1 + (i % 4) * 0.6,
      })),
    [],
  )

  // 印章 / 辅文案粒子：flutter spots
  const chips = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        id: i,
        top: 18 + (i * 13) % 68,
        left: i % 2 === 0 ? 6 + (i * 7) % 28 : 72 + (i * 5) % 22,
        delay: (i * 0.7) % 5,
      })),
    [],
  )

  useEffect(() => {
    // trigger entry animation on mount
    const t = window.setTimeout(() => setEntered(true), 60)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect()
        // progress: 0 when section top at viewport top; 1 when scrolled 80% of section height
        const p = Math.min(1, Math.max(0, -rect.top / (rect.height * 0.72)))
        setScrollProgress(p)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const [s0, s1, s2, s3] = stats

  return (
    <section
      ref={rootRef}
      className={`t-overture ${entered ? 'is-entered' : ''}`}
      data-progress={scrollProgress.toFixed(2)}
    >
      {/* 纸面与印章图层 */}
      <div className="t-overture__material" aria-hidden="true">
        <img className="t-overture__paper" src="/images/craft/hero/paper_texture.png" alt="" loading="eager" decoding="async" />
        <img className="t-overture__fiber" src="/images/craft/hero/paper_fiber_overlay.png" alt="" loading="lazy" />
        <img className="t-overture__ink t-overture__ink--bleed" src="/images/craft/hero/ink_bleed.png" alt="" loading="lazy" />
        <img className="t-overture__dust" src="/images/craft/hero/dust_grain.png" alt="" loading="lazy" />
        <img className="t-overture__seal" src="/images/craft/hero/seal_red.png" alt="" loading="lazy" />
      </div>

      {/* 空气粒子：墨尘/银箔缓缓下落 */}
      <div className="t-overture__particles" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              width: `${p.size}px`,
              height: `${p.size}px`,
            }}
          />
        ))}
      </div>

      {/* 墨斗装置：reel + 抽出中的线 + 末端墨锭 */}
      <div
        className="t-overture__spine"
        aria-hidden="true"
        style={{ ['--scroll-p' as string]: scrollProgress.toFixed(3) }}
      >
        <img
          className="t-overture__reel"
          src="/images/craft/hero/inkline_reel.png"
          alt=""
          loading="eager"
          decoding="async"
        />
        {/* 抽出的墨线：一条固定 CSS 线 + 叠加的纹理 img，靠 scaleY 展开 */}
        <span className="t-overture__spine-line" />
        <span className="t-overture__spine-line t-overture__spine-line--texture">
          <img src="/images/craft/hero/inkline_texture.png" alt="" loading="lazy" />
        </span>
        {/* 线尾的墨锭（weight）；用真实素材显示 */}
        <span className="t-overture__spine-weight">
          <img src="/images/craft/hero/inkline_weight.png" alt="" loading="eager" decoding="async" />
        </span>
        {/* 墨滴：周期性从 reel 滴下 */}
        <span className="t-overture__drop" />
        <span className="t-overture__drop t-overture__drop--b" />
      </div>

      {/* chip / overline 飞蝶：小型副文案点缀 */}
      <div className="t-overture__chips" aria-hidden="true">
        {chips.map((c) => (
          <span
            key={c.id}
            className="t-overture__chip"
            style={{ top: `${c.top}%`, left: `${c.left}%`, animationDelay: `${c.delay}s` }}
          />
        ))}
      </div>

      <header className="t-overture__head">
        <p className="t-overture__kicker">Chapter V · Craft Tradition</p>
        <h1 className="t-overture__title">
          <span className="t-overture__title-roman">伍</span>
          <span className="t-overture__title-main">
            <span className="t-overture__title-ch">传</span>
            <span className="t-overture__title-sep">·</span>
            <span className="t-overture__title-sub">营造之道</span>
          </span>
        </h1>
        <p className="t-overture__subtitle">
          自鲁班墨绳而下，经《考工》礼制、《营造法式》材分、《工程做法》则例，至样式雷烫样与梁林测绘
          —— 两千余年的营造知识，沉淀为可检索的文本与谱系。
        </p>
        <p className="t-overture__dynasty">{dynastySpan}</p>
      </header>

      <div
        className="t-overture__stats"
        style={{
          transform: `translateY(${-scrollProgress * 24}vh)`,
          opacity: 1 - scrollProgress * 0.5,
        }}
      >
        <article className="t-overture__stat t-overture__stat--tl" data-side="left">
          <span className="t-overture__stat-corner">↖</span>
          <span className="t-overture__stat-num">{s0?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s0?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s0?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s0?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--tr" data-side="right">
          <span className="t-overture__stat-corner">↗</span>
          <span className="t-overture__stat-num">{s1?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s1?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s1?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s1?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--bl" data-side="left">
          <span className="t-overture__stat-corner">↙</span>
          <span className="t-overture__stat-num">{s2?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s2?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s2?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s2?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--br" data-side="right">
          <span className="t-overture__stat-corner">↘</span>
          <span className="t-overture__stat-num">{s3?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s3?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s3?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s3?.note ?? ''}</span>
        </article>
      </div>

      <footer className="t-overture__footer">
        <div className="t-overture__rule-row">
          <span className="t-overture__ruler" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, i) => (
              <i key={i} className={i % 5 === 0 ? 'is-major' : ''} />
            ))}
          </span>
          <span className="t-overture__cue">继续向下 · 坠入历史星晷</span>
          <span className="t-overture__arrow" aria-hidden="true">▼</span>
        </div>
      </footer>
    </section>
  )
}
