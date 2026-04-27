import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import App from './App'
import './styles/global.css'
import 'katex/dist/katex.min.css'

gsap.registerPlugin(ScrollTrigger)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)

const revealPaperTexture = () => {
  document.body.classList.add('has-paper-texture')
}

const windowWithIdle = window as Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
}

if (typeof windowWithIdle.requestIdleCallback === 'function') {
  windowWithIdle.requestIdleCallback(revealPaperTexture, { timeout: 1200 })
} else {
  globalThis.setTimeout(revealPaperTexture, 900)
}
