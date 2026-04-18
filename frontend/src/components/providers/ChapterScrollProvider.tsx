import React, { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

gsap.registerPlugin(ScrollTrigger)

interface ChapterScrollProviderProps {
  children: React.ReactNode
}

export default function ChapterScrollProvider({ children }: ChapterScrollProviderProps) {
  const prefersReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (prefersReducedMotion) {
      window.scrollTo(0, 0)
      window.requestAnimationFrame(() => ScrollTrigger.refresh())

      return () => {
        window.scrollTo(0, 0)
      }
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
    })

    const tick = (time: number) => {
      lenis.raf(time * 1000)
    }

    const onScroll = () => ScrollTrigger.update()

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    lenis.on('scroll', onScroll)

    window.scrollTo(0, 0)
    window.requestAnimationFrame(() => ScrollTrigger.refresh())

    return () => {
      lenis.off('scroll', onScroll)
      gsap.ticker.remove(tick)
      lenis.destroy()
      window.scrollTo(0, 0)
    }
  }, [prefersReducedMotion])

  return <>{children}</>
}
