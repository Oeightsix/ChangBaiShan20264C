import React from 'react'

export default function Epilogue() {
  return (
    <div style={{
      minHeight: '60vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', borderTop: '1px solid var(--border)',
      padding: '4rem 8%', textAlign: 'center', gap: '1.5rem',
    }}>
      <div className="seal">后记</div>
      <h3 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)', maxWidth: '480px' }}>
        千年之后，我们如何守护这些幸存者
      </h3>
      <p style={{ maxWidth: '520px', color: 'var(--text-secondary)', fontFamily: 'var(--font-serif)', lineHeight: 1.9 }}>
        数据来源：国家文物局全国重点文物保护单位名录（1961–2019）。<br />
        地理数据：CHGIS V6 / WorldClim 2.1 / ASTER GDEM V3。<br />
        底图审图号：GS(2024)0650 · 制图数据来源：自然资源部。
      </p>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
        © 2026 · 筑迹千年 · 中国大学生计算机设计大赛参赛作品
      </p>
    </div>
  )
}
