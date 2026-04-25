import React, { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface TransitionContextType {
  startMuseumTransition: (callback: () => void) => void
}

const TransitionContext = createContext<TransitionContextType | undefined>(undefined)

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const [isTransitioning, setIsTransitioning] = useState(false)

  const startMuseumTransition = useCallback((callback: () => void) => {
    setIsTransitioning(true)
    // The delay here matches the transition duration in CSS + some buffer for navigation
    // 4.5 seconds seems like a good balance
    setTimeout(() => {
      callback()
    }, 4500)

    // Reset transition state after it's definitely over (e.g. 7 seconds total)
    setTimeout(() => {
      setIsTransitioning(false)
    }, 7000)
  }, [])

  return (
    <TransitionContext.Provider value={{ startMuseumTransition }}>
      {children}
      <AnimatePresence>
        {isTransitioning && (
          <motion.div
            className="museum-transition-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="transition-blueprint" />
            <div className="transition-mist-thick" />
            {/* Optional: Add a loading spinner or some text to replace black screen */}
            <motion.div
              className="transition-loading-text"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: 2, delay: 3 }}
              style={{
                position: 'absolute',
                bottom: '15%',
                color: '#e6c17a',
                fontFamily: 'serif',
                letterSpacing: '0.2em',
                fontSize: '25px'
              }}
            >
              正在开启数字博物馆...
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  )
}

export function useTransition() {
  const context = useContext(TransitionContext)
  if (!context) {
    throw new Error('useTransition must be used within a TransitionProvider')
  }
  return context
}
