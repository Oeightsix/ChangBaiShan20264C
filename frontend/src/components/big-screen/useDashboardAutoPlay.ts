import { useEffect, useMemo, useRef, useState } from 'react'
import type { DashboardModelManifest } from './data/modelRegistry'

export function useDashboardAutoPlay(models: DashboardModelManifest[]) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isAutoPlay, setIsAutoPlay] = useState(true)
  const [lastInteractionAt, setLastInteractionAt] = useState(() => Date.now())
  const timeoutRef = useRef<number | null>(null)

  const activeModel = useMemo(() => models[activeIndex] ?? models[0], [activeIndex, models])

  const clearTimer = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  const markInteraction = () => {
    setIsAutoPlay(false)
    setLastInteractionAt(Date.now())
  }

  useEffect(() => {
    clearTimer()
    if (!isAutoPlay || !activeModel) return

    timeoutRef.current = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % models.length)
    }, activeModel.autoPlayMs)

    return clearTimer
  }, [activeModel, isAutoPlay, models.length])

  useEffect(() => {
    if (isAutoPlay) return
    const now = Date.now()
    const idleMs = now - lastInteractionAt
    const remains = Math.max(0, 30000 - idleMs)

    const handle = window.setTimeout(() => {
      setIsAutoPlay(true)
    }, remains)

    return () => window.clearTimeout(handle)
  }, [isAutoPlay, lastInteractionAt])

  return {
    activeIndex,
    activeModel,
    setActiveIndex,
    isAutoPlay,
    markInteraction,
    setIsAutoPlay,
  }
}
