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
        经过对全国五十余年来八批国保名录中五千余条遗迹数据的清洗筛查，<br/>
        我们最终构建了基于 <strong style={{color: 'var(--accent-red)'}}>861</strong> 座典型古建筑的多维属性空间数据集。<br/><br/>
        数据来源：国家文物局全国重点文物保护单位名录（1961–2019）。<br />
        地理生态：CHGIS V6 / WorldClim 2.1 / ASTER GDEM V3。<br />
        空间底图：Mapbox / 底图审图号 GS(2024)0650（自然资源部）。
      </p>
      <div style={{ margin: '2rem 0', width: '40px', height: '1px', background: 'var(--accent-gold)', opacity: 0.5 }} />
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
        © 2026 · 筑迹千年 · 计算机设计大赛(11大类)参赛作品 · 创作者：zhangkairu
      </p>
    </div>
  )
}
