import React from 'react'

const Chapter1 = React.lazy(() => import('../chapters/ThemeChapter1'))
const Chapter2 = React.lazy(() => import('../chapters/ThemeChapter2'))
const Chapter3 = React.lazy(() => import('../chapters/ThemeChapter3'))
const Chapter4 = React.lazy(() => import('../chapters/ThemeChapter4'))
const Chapter5 = React.lazy(() => import('../chapters/ThemeChapter5'))
const Chapter6 = React.lazy(() => import('../chapters/ThemeChapter6'))
const Chapter7 = React.lazy(() => import('../chapters/ThemeChapter7'))
const Chapter8 = React.lazy(() => import('../chapters/ThemeChapter8'))
const Chapter9 = React.lazy(() => import('../chapters/ThemeChapter9'))
const Chapter10 = React.lazy(() => import('../chapters/ThemeChapter10'))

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
    title: '题界与方法',
    subtitle: '先定义四类建筑、时间边界与样本底座',
    accent: 'var(--accent-red)',
    summary: '先把主题边界画准，后面的所有图表与论证才不会跑题。',
    question: '这次作品到底研究什么，为什么必须先把题界讲清楚？',
    conclusion: '只有先明确“民居、官府、皇宫、桥梁”和 1911 年前的边界，项目主体才能真正落在比赛主题上。',
    handoff: '边界厘清之后，下一章先建立总览图谱：四类建筑如何共同构成中国古代建筑文明？',
    evidenceLines: ['四类建筑范围', '1911 年前时间上限', '样本与制度基座'],
    readMinutes: 3,
    navMode: 'dot',
    component: Chapter1,
  },
  {
    id: 'chapter2',
    order: 2,
    route: '/chapter/2',
    roman: 'Chapter II',
    title: '四类建筑总览',
    subtitle: '从社会功能、空间格局与地域分布建立总体图谱',
    accent: 'var(--accent-blue)',
    summary: '先搭出全景地图，再进入更细的类型章节与专题章节。',
    question: '四类建筑各自服务于谁，它们一起构成了怎样的文明空间？',
    conclusion: '四类建筑不是四个并列目录，而是日常生活、行政治理、皇权礼制与交通工程的四种空间表达。',
    handoff: '总览建立后，先从最贴近日常生活的民居切入，看地方生活如何沉淀进建筑。',
    evidenceLines: ['社会功能分工', '地域与城市节点', '类型总体格局'],
    readMinutes: 4,
    navMode: 'dot',
    component: Chapter2,
  },
  {
    id: 'chapter3',
    order: 3,
    route: '/chapter/3',
    roman: 'Chapter III',
    title: '民居',
    subtitle: '地方生活、居住智慧与地域营造的长期积累',
    accent: 'var(--accent-brown)',
    summary: '从院落、街巷和聚落进入最广阔也最接近日常生活的建筑世界。',
    question: '普通人的居住空间，如何成为最庞大也最能体现地方智慧的建筑体系？',
    conclusion: '民居把气候、材料、宗族与生活方式沉淀成最广泛的中国建筑日常，是理解建筑文明底色的入口。',
    handoff: '从民间居住转向制度空间，下一章看官府如何把治理写进建筑。',
    evidenceLines: ['院落与聚落结构', '地方材料与气候', '礼俗与日常秩序'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter3,
  },
  {
    id: 'chapter4',
    order: 4,
    route: '/chapter/4',
    roman: 'Chapter IV',
    title: '官府',
    subtitle: '行政秩序、地方治理与礼制等级的空间化',
    accent: 'var(--accent-green)',
    summary: '衙署、行宫与地方公署把制度程序转译成可见、可执行的空间秩序。',
    question: '官府建筑为什么既是治理工具，也是制度权力的可见界面？',
    conclusion: '从职能分区到轴线礼序，官府建筑把行政组织和权力等级固定在日常治理场景中。',
    handoff: '地方治理之后，下一章进入国家权力的中心尺度：皇宫。',
    evidenceLines: ['衙署职能分区', '礼制等级', '治理节点网络'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter4,
  },
  {
    id: 'chapter5',
    order: 5,
    route: '/chapter/5',
    roman: 'Chapter V',
    title: '皇宫',
    subtitle: '权力中枢、礼制秩序与审美极致的集中体现',
    accent: 'var(--accent-gold)',
    summary: '皇宫章节承接制度空间，展示中国古代建筑成就被推向极致的总体工程。',
    question: '皇宫为何是中国古代建筑成就中最集中的制度、工艺与审美综合体？',
    conclusion: '皇宫不是单一建筑，而是把权力、礼制、营造规格与艺术表达推到极致的国家级工程系统。',
    handoff: '从权力中心转向基础工程网络，下一章看桥梁如何连接河流、城市与国家交通。',
    evidenceLines: ['中轴与礼序', '宫城总体工程', '皇家园林与审美'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter5,
  },
  {
    id: 'chapter6',
    order: 6,
    route: '/chapter/6',
    roman: 'Chapter VI',
    title: '桥梁',
    subtitle: '工程技术、交通网络与跨水文明的结构成就',
    accent: 'var(--accent-blue)',
    summary: '桥梁把古代建筑从“可看”推进到“可计算”的工程维度。',
    question: '桥梁为何最能直接证明古代建筑不仅是美学，也是硬核工程？',
    conclusion: '跨径、选址、结构与材料的综合优化，让桥梁成为古代科学、交通与公共生活的交汇点。',
    handoff: '四类建筑分章展开之后，下一章回到更抽象的营造科学体系。',
    evidenceLines: ['跨径与结构形式', '交通与水系', '工程适应性'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter6,
  },
  {
    id: 'chapter7',
    order: 7,
    route: '/chapter/7',
    roman: 'Chapter VII',
    title: '营造科学',
    subtitle: '结构、材料、尺度体系与气候适应的技术逻辑',
    accent: 'var(--accent-brown)',
    summary: '把四类建筑背后的共同技术逻辑抽出来，形成真正的“成就”章节。',
    question: '中国古代建筑为什么可以被称为自然科学与工程智慧的成就？',
    conclusion: '真正的成就在于形成了一套能跨材料、跨地域、跨功能运作的营造技术系统，而非零散技艺集合。',
    handoff: '技术体系讲清楚之后，接下来要回答：是谁在创造、总结和传承这些知识？',
    evidenceLines: ['结构受力与尺度', '材料与环境适配', '系统化工程经验'],
    readMinutes: 4,
    navMode: 'dot',
    component: Chapter7,
  },
  {
    id: 'chapter8',
    order: 8,
    route: '/chapter/8',
    roman: 'Chapter VIII',
    title: '人物与匠作',
    subtitle: '科学家、工匠家族与营造群体如何生产知识',
    accent: 'var(--accent-green)',
    summary: '不再只看建筑物本身，而是转向那些真正生产建筑知识的人。',
    question: '这些成就背后是谁，他们如何把经验转化成可以继承的技术传统？',
    conclusion: '古代建筑成就不是匿名发生的，它依赖人物、工匠网络与制度机构共同生产。',
    handoff: '人物与群体之后，下一章看这些知识如何被写下来、传播开，并进入文化记忆。',
    evidenceLines: ['杰出人物谱系', '匠作群体网络', '作品与贡献映射'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter8,
  },
  {
    id: 'chapter9',
    order: 9,
    route: '/chapter/9',
    roman: 'Chapter IX',
    title: '著作与传播',
    subtitle: '文本、制度与文化叙事如何让建筑知识延续千年',
    accent: 'var(--accent-gold)',
    summary: '把建筑知识从实物层推进到文本层和传播层，形成文明延续的解释框架。',
    question: '为什么这些建筑知识没有随着个体工匠消失，而能成为文明记忆的一部分？',
    conclusion: '著作、制度文本与地方传播链把经验固化成知识，再把知识转化成文化传承。',
    handoff: '最后一章回到今天：在理解成就之后，我们应当如何判断并守护它们？',
    evidenceLines: ['经典著作谱系', '知识传播路径', '文化表达与公众记忆'],
    readMinutes: 4,
    navMode: 'curated-left',
    component: Chapter9,
  },
  {
    id: 'chapter10',
    order: 10,
    route: '/chapter/10',
    roman: 'Chapter X',
    title: '存续与守护',
    subtitle: '把古代建筑成就转化为今天的保护判断与行动顺序',
    accent: 'var(--accent-red)',
    summary: '把原项目最强的风险分析能力收束为主题项目的终章升华。',
    question: '在重新理解古代建筑成就之后，我们今天到底应该先保护谁、为什么？',
    conclusion: '保护不是对遗存的被动缅怀，而是对整套建筑文明记忆的主动排序与守护。',
    handoff: '全片在此收束：从成就的认识，走向当代的责任。',
    evidenceLines: ['风险与脆弱性', '不可替代性', '优先保护对象'],
    readMinutes: 5,
    navMode: 'curated-left',
    component: Chapter10,
  },
]

export function getChapterByOrder(order: number) {
  return CHAPTER_DEFINITIONS.find((chapter) => chapter.order === order) ?? null
}
