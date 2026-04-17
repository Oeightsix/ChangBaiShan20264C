import React, { Suspense, useEffect, useState } from 'react'
import ProgressBar from './components/ui/ProgressBar'
import ChapterNav from './components/ui/ChapterNav'
import LoadingScreen from './components/ui/LoadingScreen'
import SectionSeparator from './components/ui/SectionSeparator'
import Carousel3D from './components/ui/Carousel3D'

const Cover = React.lazy(() => import('./chapters/Cover'))
const Chapter1 = React.lazy(() => import('./chapters/Chapter1'))
const Chapter2 = React.lazy(() => import('./chapters/Chapter2'))
const Chapter3 = React.lazy(() => import('./chapters/Chapter3'))
const Chapter4 = React.lazy(() => import('./chapters/Chapter4'))
const Chapter5 = React.lazy(() => import('./chapters/Chapter5'))
const Epilogue = React.lazy(() => import('./chapters/Epilogue'))

const CHAPTERS = [
  { id: 'cover', label: '序章' },
  { id: 'chapter1', label: '时间的沉淀' },
  { id: 'chapter2', label: '山河的选择' },
  { id: 'chapter3', label: '材料的博弈' },
  { id: 'chapter4', label: '权力的印记' },
  { id: 'chapter5', label: '守护的未来' },
  { id: 'epilogue', label: '后记' },
]

const CHAPTER_GATEWAY = [
  {
    id: 'chapter1',
    roman: 'Chapter I',
    title: '时间的沉淀',
    subtitle: '从断代分布走入千年留存的第一层波纹',
    accent: 'var(--accent-red)',
    summary: '朝代更迭、建造高峰与消逝轨迹，在地图和时间轴上同时显影。',
  },
  {
    id: 'chapter2',
    roman: 'Chapter II',
    title: '山河的选择',
    subtitle: '河流、聚落与地形共同塑造古建筑的落点',
    accent: 'var(--accent-blue)',
    summary: '空间聚类、热力与缓冲区分析，把“为何在这里”这件事讲清楚。',
  },
  {
    id: 'chapter3',
    roman: 'Chapter III',
    title: '材料的博弈',
    subtitle: '材质与气候之间，始终存在一场漫长对抗',
    accent: 'var(--accent-brown)',
    summary: '木、砖、石、土在不同气候带中的寿命差异，决定了遗存概率。',
  },
  {
    id: 'chapter4',
    roman: 'Chapter IV',
    title: '权力的印记',
    subtitle: '类型分布背后，是政治秩序与区域权力的投影',
    accent: 'var(--accent-green)',
    summary: '从官府到民居，不同建筑类型在空间中的扩散路径各不相同。',
  },
  {
    id: 'chapter5',
    roman: 'Chapter V',
    title: '守护的未来',
    subtitle: '风险不只关乎消亡，也关乎今天如何优先保护',
    accent: 'var(--accent-gold)',
    summary: '风险指数地图把最脆弱、最值得被先看见的古迹推到前景。',
  },
]

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0)
  const [activeChapter, setActiveChapter] = useState('cover')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 2200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement
      const progress = el.scrollTop / (el.scrollHeight - el.clientHeight)
      setScrollProgress(Math.min(1, Math.max(0, progress)))

      for (const ch of CHAPTERS) {
        const node = document.getElementById(ch.id)
        if (!node) continue
        const rect = node.getBoundingClientRect()
        if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= 0) {
          setActiveChapter(ch.id)
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const enterChapter = (chapterId: string) => {
    window.setTimeout(() => {
      document.getElementById(chapterId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 120)
  }

  return (
    <>
      {!loaded && <LoadingScreen />}
      <ProgressBar progress={scrollProgress} />
      <ChapterNav chapters={CHAPTERS} activeId={activeChapter} />

      <Suspense fallback={null}>
        <main>
          <section id="cover">
            <Cover />
          </section>

          <Carousel3D chapters={CHAPTER_GATEWAY} onEnterChapter={enterChapter} />

          <SectionSeparator chapterNum="CHAPTER I" title="时间的沉淀" />
          <section id="chapter1">
            <Chapter1 />
          </section>

          <SectionSeparator chapterNum="CHAPTER II" title="山河的选择" />
          <section id="chapter2">
            <Chapter2 />
          </section>

          <SectionSeparator chapterNum="CHAPTER III" title="材料的博弈" />
          <section id="chapter3">
            <Chapter3 />
          </section>

          <SectionSeparator chapterNum="CHAPTER IV" title="权力的印记" />
          <section id="chapter4">
            <Chapter4 />
          </section>

          <SectionSeparator chapterNum="CHAPTER V" title="守护的未来" />
          <section id="chapter5">
            <Chapter5 />
          </section>

          <SectionSeparator chapterNum="EPILOGUE" title="后记" />
          <section id="epilogue">
            <Epilogue />
          </section>
        </main>
      </Suspense>
    </>
  )
}
