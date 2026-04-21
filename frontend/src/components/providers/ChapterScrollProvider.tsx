import React, { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface ChapterScrollProviderProps {
  children: React.ReactNode
}

export default function ChapterScrollProvider({ children }: ChapterScrollProviderProps) {
  useEffect(() => {
    window.scrollTo(0, 0)
    window.requestAnimationFrame(() => ScrollTrigger.refresh())

    return () => {
      window.scrollTo(0, 0)
    }
  }, [])

  return <>{children}</>
}
