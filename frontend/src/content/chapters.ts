import React from 'react'

const PrologueChapter = React.lazy(() => import('../chapters/ThemeChapterPrelude'))
const ResidenceChapter = React.lazy(() =>
  import('../chapters/ThemeDataPages').then((m) => ({ default: m.ThemeResidencePage })),
)
const GovernmentChapter = React.lazy(() =>
  import('../chapters/ThemeDataPages').then((m) => ({ default: m.ThemeGovernmentPage })),
)
const PalaceChapter = React.lazy(() =>
  import('../chapters/ThemeDataPages').then((m) => ({ default: m.ThemePalacePage })),
)
const BridgeChapter = React.lazy(() =>
  import('../chapters/ThemeDataPages').then((m) => ({ default: m.ThemeBridgePage })),
)
const TraditionChapter = React.lazy(() => import('../chapters/ThemeChapterTradition'))

export type ChapterNavMode = 'dot' | 'curated-left'

export interface ChapterDefinition {
  id: string
  order: number
  route: string
  roman: string
  title: string
  subtitle: string
  accent: string
  summary: string
  navMode: ChapterNavMode
  component: React.LazyExoticComponent<React.ComponentType>
}

export const CHAPTER_DEFINITIONS: ChapterDefinition[] = [
  {
    id: 'chapter1',
    order: 1,
    route: '/chapter/1',
    roman: '序',
    title: '千年木石',
    subtitle: '时间与空间总览',
    accent: 'var(--accent-red)',
    summary: '建立时间坐标与样本范围。',
    navMode: 'dot',
    component: PrologueChapter,
  },
  {
    id: 'chapter2',
    order: 2,
    route: '/chapter/2',
    roman: '一',
    title: '居·栖居之智',
    subtitle: '民居样本',
    accent: 'var(--accent-brown)',
    summary: '聚焦民居分布与环境适应。',
    navMode: 'dot',
    component: ResidenceChapter,
  },
  {
    id: 'chapter3',
    order: 3,
    route: '/chapter/3',
    roman: '二',
    title: '政·治理之序',
    subtitle: '官府样本',
    accent: 'var(--accent-green)',
    summary: '聚焦治理建筑与空间秩序。',
    navMode: 'dot',
    component: GovernmentChapter,
  },
  {
    id: 'chapter4',
    order: 4,
    route: '/chapter/4',
    roman: '三',
    title: '极·礼制之巅',
    subtitle: '皇宫样本',
    accent: 'var(--accent-gold)',
    summary: '聚焦礼制中心与总体格局。',
    navMode: 'dot',
    component: PalaceChapter,
  },
  {
    id: 'chapter5',
    order: 5,
    route: '/chapter/5',
    roman: '四',
    title: '跨·工程之巧',
    subtitle: '桥梁样本',
    accent: 'var(--accent-blue)',
    summary: '聚焦结构跨越与工程能力。',
    navMode: 'dot',
    component: BridgeChapter,
  },
  {
    id: 'chapter6',
    order: 6,
    route: '/chapter/6',
    roman: '五',
    title: '传·营造之道',
    subtitle: '知识传承',
    accent: 'var(--accent-red)',
    summary: '聚焦技术体系与知识传播。',
    navMode: 'dot',
    component: TraditionChapter,
  },
]

export function getChapterByOrder(order: number) {
  return CHAPTER_DEFINITIONS.find((chapter) => chapter.order === order) ?? null
}
