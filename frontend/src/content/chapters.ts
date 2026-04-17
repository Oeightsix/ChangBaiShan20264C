import React from 'react'

const Chapter1 = React.lazy(() => import('../chapters/Chapter1'))
const Chapter2 = React.lazy(() => import('../chapters/Chapter2'))
const Chapter3 = React.lazy(() => import('../chapters/Chapter3'))
const Chapter4 = React.lazy(() => import('../chapters/Chapter4'))
const Chapter5 = React.lazy(() => import('../chapters/Chapter5'))

export interface ChapterDefinition {
  id: string
  order: number
  route: string
  roman: string
  title: string
  subtitle: string
  accent: string
  summary: string
  component: React.LazyExoticComponent<React.ComponentType>
}

export const CHAPTER_DEFINITIONS: ChapterDefinition[] = [
  {
    id: 'chapter1',
    order: 1,
    route: '/chapter/1',
    roman: 'Chapter I',
    title: '时间的沉淀',
    subtitle: '从断代分布走入千年留存的第一层波纹',
    accent: 'var(--accent-red)',
    summary: '朝代更迭、建造高峰与消逝轨迹，在地图和时间轴上同时显影。',
    component: Chapter1,
  },
  {
    id: 'chapter2',
    order: 2,
    route: '/chapter/2',
    roman: 'Chapter II',
    title: '山河的选择',
    subtitle: '河流、聚落与地形共同塑造古建筑的落点',
    accent: 'var(--accent-blue)',
    summary: '空间聚类、热力与缓冲区分析，把“为何在这里”这件事讲清楚。',
    component: Chapter2,
  },
  {
    id: 'chapter3',
    order: 3,
    route: '/chapter/3',
    roman: 'Chapter III',
    title: '材料的博弈',
    subtitle: '材质与气候之间，始终存在一场漫长对抗',
    accent: 'var(--accent-brown)',
    summary: '木、砖、石、土在不同气候带中的寿命差异，决定了遗存概率。',
    component: Chapter3,
  },
  {
    id: 'chapter4',
    order: 4,
    route: '/chapter/4',
    roman: 'Chapter IV',
    title: '权力的印记',
    subtitle: '类型分布背后，是政治秩序与区域权力的投影',
    accent: 'var(--accent-green)',
    summary: '从官府到民居，不同建筑类型在空间中的扩散路径各不相同。',
    component: Chapter4,
  },
  {
    id: 'chapter5',
    order: 5,
    route: '/chapter/5',
    roman: 'Chapter V',
    title: '守护的未来',
    subtitle: '风险不只关乎消亡，也关乎今天如何优先保护',
    accent: 'var(--accent-gold)',
    summary: '风险指数地图把最脆弱、最值得被先看见的古迹推到前景。',
    component: Chapter5,
  },
]

export function getChapterByOrder(order: number) {
  return CHAPTER_DEFINITIONS.find((chapter) => chapter.order === order) ?? null
}
