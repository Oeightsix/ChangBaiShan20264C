import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

export default function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia(QUERY)
    const legacyMediaQuery = mediaQuery as MediaQueryList & {
      addListener?: (listener: (event: MediaQueryListEvent) => void) => void
      removeListener?: (listener: (event: MediaQueryListEvent) => void) => void
    }
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)

    updatePreference()

    if ('addEventListener' in mediaQuery) {
      mediaQuery.addEventListener('change', updatePreference)
      return () => mediaQuery.removeEventListener('change', updatePreference)
    }

    legacyMediaQuery.addListener?.(updatePreference)
    return () => legacyMediaQuery.removeListener?.(updatePreference)
  }, [])

  return prefersReducedMotion
}
