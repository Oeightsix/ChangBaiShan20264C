import React, { useEffect, useRef, useState } from 'react'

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
 * Act I · 碑文浮现 — 垂直墨斗线作为章节脊梁,
 * 大号 Playfair 数字如碑文悬浮其两侧，滚动时向上剥离。
 */
export default function MonumentOverture({ stats, dynastySpan }: MonumentOvertureProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    let ticking = false

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect()
        const vh = window.innerHeight || 1
        // progress: 0 when bottom of hero = bottom of viewport, 1 when fully scrolled past
        const p = Math.min(1, Math.max(0, (0 - rect.top) / (rect.height * 0.9)))
        setProgress(p)
        ticking = false
      })
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const [s0, s1, s2, s3] = stats

  return (
    <section className="t-overture" ref={rootRef}>
      <div className="t-overture__spine" aria-hidden="true">
        <span className="t-overture__spine-cap" />
        <span className="t-overture__spine-line" style={{ transform: `scaleY(${0.08 + progress * 0.92})` }} />
        <span className="t-overture__spine-weight" style={{ transform: `translateY(${progress * 18}vh)` }} />
      </div>

      <header className="t-overture__head">
        <p className="t-overture__kicker">Chapter V · Craft Tradition</p>
        <h1 className="t-overture__title">
          <span className="t-overture__title-roman">伍</span>
          <span className="t-overture__title-main">传·营造之道</span>
        </h1>
        <p className="t-overture__subtitle">
          自鲁班墨绳而下，经《考工》礼制、《营造法式》材分、《工程做法》则例，至样式雷烫样与梁林测绘
          —— 两千余年的营造知识，从口耳相传沉淀为可检索的文本与谱系。
        </p>
        <p className="t-overture__dynasty">{dynastySpan}</p>
      </header>

      <div
        className="t-overture__stats"
        style={{ transform: `translateY(${-progress * 32}vh)`, opacity: 1 - progress * 0.65 }}
      >
        <article className="t-overture__stat t-overture__stat--tl" data-side="left">
          <span className="t-overture__stat-num">{s0?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s0?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s0?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s0?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--tr" data-side="right">
          <span className="t-overture__stat-num">{s1?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s1?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s1?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s1?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--bl" data-side="left">
          <span className="t-overture__stat-num">{s2?.num ?? '—'}</span>
          <span className="t-overture__stat-latin">{s2?.latin ?? ''}</span>
          <span className="t-overture__stat-label">{s2?.label ?? ''}</span>
          <span className="t-overture__stat-note">{s2?.note ?? ''}</span>
        </article>
        <article className="t-overture__stat t-overture__stat--br" data-side="right">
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
        </div>
      </footer>
    </section>
  )
}
