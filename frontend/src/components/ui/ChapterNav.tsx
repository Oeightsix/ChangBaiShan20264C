import React from 'react'

interface ChapterItem {
  id: string
  label: string
}

interface ChapterNavProps {
  chapters: ChapterItem[]
  activeId: string
}

export default function ChapterNav({ chapters, activeId }: ChapterNavProps) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <nav className="chapter-nav" aria-label="章节导航">
      {chapters.map((ch) => (
        <button
          key={ch.id}
          className={`chapter-nav-dot ${activeId === ch.id ? 'active' : ''}`}
          onClick={() => scrollTo(ch.id)}
          title={ch.label}
          aria-label={ch.label}
          aria-current={activeId === ch.id ? 'true' : undefined}
        />
      ))}
    </nav>
  )
}
