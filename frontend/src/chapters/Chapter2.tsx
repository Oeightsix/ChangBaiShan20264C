// 其余章节：占位组件，后续填充
import React from 'react'

function ChapterPlaceholder({ num, title, color }: { num: string; title: string; color: string }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-base)',
        borderTop: '1px solid var(--border)',
        gap: '1rem',
        padding: '4rem',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          color,
          letterSpacing: '0.2em',
          borderLeft: `3px solid ${color}`,
          paddingLeft: '0.75rem',
        }}
      >
        {num}
      </span>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>
        {title}
      </h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
        可视化开发中…
      </p>
    </div>
  )
}

export function Chapter2() {
  return <ChapterPlaceholder num="第二章" title="山河的选择" color="var(--accent-blue)" />
}

export function Chapter3() {
  return <ChapterPlaceholder num="第三章" title="材料的博弈" color="var(--accent-brown)" />
}

export function Chapter4() {
  return <ChapterPlaceholder num="第四章" title="权力的印记" color="var(--accent-green)" />
}

export function Chapter5() {
  return <ChapterPlaceholder num="第五章" title="守护的未来" color="var(--accent-gold)" />
}

export function Epilogue() {
  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-base)',
        borderTop: '1px solid var(--border)',
        padding: '4rem 8%',
        textAlign: 'center',
        gap: '1.5rem',
      }}
    >
      <div className="seal">后记</div>
      <h3 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', maxWidth: '480px' }}>
        千年之后，我们如何守护这些幸存者
      </h3>
      <p style={{ maxWidth: '520px', color: 'var(--text-secondary)', fontFamily: 'var(--font-serif)', lineHeight: 1.9 }}>
        数据来源：国家文物局全国重点文物保护单位名录（1961–2019）。
        地理数据：CHGIS V6 / WorldClim 2.1 / ASTER GDEM V3。
        底图审图号：GS(2024)0650 · 制图数据来源：自然资源部。
      </p>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
        © 2026 · 筑迹千年 · 中国大学生计算机设计大赛参赛作品
      </p>
    </div>
  )
}

export default Chapter2
