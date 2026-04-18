import React from 'react'

const Chapter1 = React.lazy(() => import('../chapters/Chapter1'))
const Chapter2 = React.lazy(() => import('../chapters/Chapter2'))
const Chapter3 = React.lazy(() => import('../chapters/Chapter3'))
const Chapter4 = React.lazy(() => import('../chapters/Chapter4'))
const Chapter5 = React.lazy(() => import('../chapters/Chapter5'))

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
  question: string
  conclusion: string
  handoff: string
  evidenceLines: string[]
  readMinutes: number
  navMode: ChapterNavMode
  component: React.LazyExoticComponent<React.ComponentType>
}

export const CHAPTER_DEFINITIONS: ChapterDefinition[] = [
  {
    id: 'chapter1',
    order: 1,
    route: '/chapter/1',
    roman: 'Chapter I',
    title: '时间筛选',
    subtitle: '今天被看见的古建筑，是文明记忆被筛选后的幸存者',
    accent: 'var(--accent-red)',
    summary: '先识别“谁留下来了”，再追问“谁没能被留下”。',
    question: '我们今天看见的，究竟是历史全貌，还是幸存切片？',
    conclusion: '现存样本是时间筛选后的幸存者：明清占比高、早期样本稀缺，历史记忆存在结构性缺席。',
    handoff: '既然样本被筛选过，它们为什么集中在某些地方？',
    evidenceLines: ['明清占比', '早期样本稀缺', '861 座现代命名样本'],
    readMinutes: 4,
    navMode: 'dot',
    component: Chapter1,
  },
  {
    id: 'chapter2',
    order: 2,
    route: '/chapter/2',
    roman: 'Chapter II',
    title: '山河的选择',
    subtitle: '幸存样本为何集中在特定地理区域？',
    accent: 'var(--accent-blue)',
    summary: '地理可达性塑造修缮机会，进而塑造留存格局。',
    question: '为什么它们集中在这些地方？',
    conclusion: '地理可达性和水系网络显著影响留存分布，样本并非随机散点。',
    handoff: '地理之外，材料与气候如何共同改变建筑命运？',
    evidenceLines: ['空间自相关', '热力与聚类', 'GWR 局部解释力'],
    readMinutes: 3,
    navMode: 'dot',
    component: Chapter2,
  },
  {
    id: 'chapter3',
    order: 3,
    route: '/chapter/3',
    roman: 'Chapter III',
    title: '命运的材候耦合',
    subtitle: '材料与气候共同决定留存轨迹',
    accent: 'var(--accent-brown)',
    summary: '“更耐久的材料”只是起点，真正决定命运的是材料与气候的耦合。',
    question: '材料会单独决定古建筑命运吗？',
    conclusion: '材料耐久性与气候压力共同作用，且会被修缮资源进一步放大或抵消。',
    handoff: '是谁在长期主导修缮资源的分配？',
    evidenceLines: ['ECDF 留存曲线', '气候-材料矩阵', '跨章命运样本'],
    readMinutes: 4,
    navMode: 'dot',
    component: Chapter3,
  },
  {
    id: 'chapter4',
    order: 4,
    route: '/chapter/4',
    roman: 'Chapter IV',
    title: '权力制造留存',
    subtitle: '营造规格与制度维护决定谁更能活下来',
    accent: 'var(--accent-green)',
    summary: '留存不是自然中性过程，而是制度资源长期分配的结果。',
    question: '是谁在主导“谁被持续维护、谁被逐步失修”？',
    conclusion: '高权力等级建筑系统性获得更高规格营造与持续维护，形成结构性存续优势。',
    handoff: '那么今天最脆弱、最该先保护的对象是谁？',
    evidenceLines: ['类型空间分布', '规制网络关系图', '维护资源流向'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter4,
  },
  {
    id: 'chapter5',
    order: 5,
    route: '/chapter/5',
    roman: 'Chapter V',
    title: '先保护谁',
    subtitle: '用风险 × 不可替代性确定保护优先级',
    accent: 'var(--accent-gold)',
    summary: '风险地图不是终点，保护决策才是终点。',
    question: '下一批可能消失的是谁，我们该把资源先投向谁？',
    conclusion: '只有把风险与不可替代性联合评估，才能得到可执行、可辩护的保护次序。',
    handoff: '—',
    evidenceLines: ['不可替代性指数', '保护优先级矩阵', '记忆收缩结果'],
    readMinutes: 5,
    navMode: 'curated-left',
    component: Chapter5,
  },
]

export function getChapterByOrder(order: number) {
  return CHAPTER_DEFINITIONS.find((chapter) => chapter.order === order) ?? null
}
