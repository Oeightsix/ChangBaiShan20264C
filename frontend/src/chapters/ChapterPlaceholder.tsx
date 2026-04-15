import React from 'react'

interface Props { num: string; title: string; color: string }

export default function ChapterPlaceholder({ num, title, color }: Props) {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', borderTop: '1px solid var(--border)',
      gap: '1rem', padding: '4rem',
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color,
        letterSpacing: '0.2em', borderLeft: `3px solid ${color}`, paddingLeft: '0.75rem',
      }}>{num}</span>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--title-gold)' }}>{title}</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>可视化开发中…</p>
    </div>
  )
}
