import React, { Suspense, useState, useEffect } from 'react'
import ProgressBar from './components/ui/ProgressBar'
import ChapterNav from './components/ui/ChapterNav'
import LoadingScreen from './components/ui/LoadingScreen'

// 懒加载各章节（代码分割）
const Cover   = React.lazy(() => import('./chapters/Cover'))
const Chapter1 = React.lazy(() => import('./chapters/Chapter1'))
const Chapter2 = React.lazy(() => import('./chapters/Chapter2'))
const Chapter3 = React.lazy(() => import('./chapters/Chapter3'))
const Chapter4 = React.lazy(() => import('./chapters/Chapter4'))
const Chapter5 = React.lazy(() => import('./chapters/Chapter5'))
const Epilogue = React.lazy(() => import('./chapters/Epilogue'))

const CHAPTERS = [
  { id: 'cover',    label: '序章' },
  { id: 'chapter1', label: '时间的沉淀' },
  { id: 'chapter2', label: '山河的选择' },
  { id: 'chapter3', label: '材料的博弈' },
  { id: 'chapter4', label: '权力的印记' },
  { id: 'chapter5', label: '守护的未来' },
  { id: 'epilogue', label: '后记' },
]

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0)
  const [activeChapter, setActiveChapter] = useState('cover')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // 2 秒后隐藏加载屏
    const timer = setTimeout(() => setLoaded(true), 2000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement
      const progress = el.scrollTop / (el.scrollHeight - el.clientHeight)
      setScrollProgress(Math.min(1, Math.max(0, progress)))

      // 检测当前激活章节
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= 0) {
          setActiveChapter(ch.id)
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      {!loaded && <LoadingScreen />}
      <ProgressBar progress={scrollProgress} />
      <ChapterNav chapters={CHAPTERS} activeId={activeChapter} />

      <Suspense fallback={null}>
        <main>
          <section id="cover">    <Cover />     </section>
          <section id="chapter1"> <Chapter1 />  </section>
          <section id="chapter2"> <Chapter2 />  </section>
          <section id="chapter3"> <Chapter3 />  </section>
          <section id="chapter4"> <Chapter4 />  </section>
          <section id="chapter5"> <Chapter5 />  </section>
          <section id="epilogue"> <Epilogue />   </section>
        </main>
      </Suspense>
    </>
  )
}
