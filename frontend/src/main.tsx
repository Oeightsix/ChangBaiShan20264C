import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/global.css'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// GSAP 插件注册
gsap.registerPlugin(ScrollTrigger)

// Lenis 平滑滚动（与 GSAP ScrollTrigger 集成）
const lenis = new Lenis({
  duration: 1.2,
  easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  smoothWheel: true,
})

// 将 Lenis 的 requestAnimationFrame 接入 GSAP ticker
gsap.ticker.add((time: number) => {
  lenis.raf(time * 1000)
})
gsap.ticker.lagSmoothing(0)

// ScrollTrigger 监听 Lenis 滚动
lenis.on('scroll', ScrollTrigger.update)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
