import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

interface GlobalAudioContextType {
  isMuted: boolean
  toggleMute: () => void
}

const GlobalAudioContext = createContext<GlobalAudioContextType | undefined>(undefined)

export function GlobalAudioProvider({ children }: { children: React.ReactNode }) {
  const [isMuted, setIsMuted] = useState(true)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const location = useLocation()
  const isMuseumPage = location.pathname.includes('/museum')

  useEffect(() => {
    // We'll use the museum's bgmusic.mp3
    const audio = new Audio('/museum/bgmusic.mp3')
    audio.loop = true
    audio.volume = isMuted ? 0 : 0.1
    audioRef.current = audio

    const playAudio = () => {
      if (audioRef.current && isMuseumPage) {
        audioRef.current.play().catch(() => {
          // Ignore autopay errors
        })
      }
    }

    if (isMuseumPage) {
      playAudio()
    }

    const handleUserInteraction = () => {
      if (isMuseumPage) playAudio()
      document.removeEventListener('click', handleUserInteraction)
    }

    document.addEventListener('click', handleUserInteraction)

    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      document.removeEventListener('click', handleUserInteraction)
    }
  }, [isMuseumPage]) // Only reload when entering/leaving museum page

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : 0.1
    }
  }, [isMuted])

  const toggleMute = () => {
    setIsMuted(prev => !prev)
  }

  return (
    <GlobalAudioContext.Provider value={{ isMuted, toggleMute }}>
      {children}
    </GlobalAudioContext.Provider>
  )
}

export function useGlobalAudio() {
  const context = useContext(GlobalAudioContext)
  if (!context) {
    throw new Error('useGlobalAudio must be used within a GlobalAudioProvider')
  }
  return context
}
