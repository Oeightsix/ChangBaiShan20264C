import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

export interface StepInfo {
  id?: string
  label: string
  sublabel?: string
  summary?: string
  icon?: string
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

function normalizeSteps(input: StepInfo[]) {
  return input.map((step, index) => ({
    ...step,
    id: step.id ?? `step-${index + 1}`,
  }))
}

export function ChapterStepProvider({ children }: { children: React.ReactNode }) {
  const [steps, setSteps] = useState<StepInfo[]>([])
  const [activeStep, setActiveStep] = useState(0)
  const scrollFnRef = useRef<((n: number) => void) | null>(null)

  const registerSteps = useCallback((newSteps: StepInfo[], scrollFn: (n: number) => void) => {
    setSteps(normalizeSteps(newSteps))
    setActiveStep(0)
    scrollFnRef.current = scrollFn
  }, [])

  const scrollToStep = useCallback(
    (n: number) => {
      if (steps.length === 0) return
      const clamped = Math.min(Math.max(n, 0), steps.length - 1)
      scrollFnRef.current?.(clamped)
    },
    [steps.length],
  )

  return (
    <ChapterStepContext.Provider value={{ steps, activeStep, setActiveStep, registerSteps, scrollToStep }}>
      {children}
    </ChapterStepContext.Provider>
  )
}

export function useChapterStepContext() {
  return useContext(ChapterStepContext)
}

