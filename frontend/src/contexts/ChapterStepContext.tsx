import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

export interface StepInfo {
  label: string
  sublabel?: string
}

interface ChapterStepContextValue {
  steps: StepInfo[]
  activeStep: number
  setActiveStep: (n: number) => void
  registerSteps: (steps: StepInfo[], scrollFn: (n: number) => void) => void
  scrollToStep: (n: number) => void
}

const ChapterStepContext = createContext<ChapterStepContextValue>({
  steps: [],
  activeStep: 0,
  setActiveStep: () => {},
  registerSteps: () => {},
  scrollToStep: () => {},
})

export function ChapterStepProvider({ children }: { children: React.ReactNode }) {
  const [steps, setSteps] = useState<StepInfo[]>([])
  const [activeStep, setActiveStep] = useState(0)
  const scrollFnRef = useRef<((n: number) => void) | null>(null)

  const registerSteps = useCallback((newSteps: StepInfo[], scrollFn: (n: number) => void) => {
    setSteps(newSteps)
    setActiveStep(0)
    scrollFnRef.current = scrollFn
  }, [])

  const scrollToStep = useCallback((n: number) => {
    scrollFnRef.current?.(n)
  }, [])

  return (
    <ChapterStepContext.Provider value={{ steps, activeStep, setActiveStep, registerSteps, scrollToStep }}>
      {children}
    </ChapterStepContext.Provider>
  )
}

export function useChapterStepContext() {
  return useContext(ChapterStepContext)
}
