import { CHAPTER_DEFINITIONS, getChapterByOrder } from './chapters'

export interface PlatformPageDefinition {
  id: string
  title: string
  summary: string
  description: string
  groupId: string
  groupSlug: string
  pageSlug: string
  route: string
  chapterId: string
  accent: string
}

export interface PlatformGroupDefinition {
  id: string
  slug: string
  title: string
  navTitle: string
  summary: string
  description: string
  accent: string
  pages: PlatformPageDefinition[]
}

function createPage(
  groupId: string,
  groupSlug: string,
  pageSlug: string,
  chapterId: string,
  description: string,
): PlatformPageDefinition {
  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === chapterId)

  if (!chapter) {
    throw new Error(`Unknown chapter id: ${chapterId}`)
  }

  return {
    id: chapterId,
    title: chapter.title,
    summary: chapter.summary,
    description,
    groupId,
    groupSlug,
    pageSlug,
    route: `/platform/${groupSlug}/${pageSlug}`,
    chapterId,
    accent: chapter.accent,
  }
}

export const PLATFORM_GROUPS: PlatformGroupDefinition[] = [
  {
    id: 'overview',
    slug: 'overview',
    title: '地图总览',
    navTitle: '总览',
    summary: '先从全国地图和总体数据入口进入，再向省域和专题页继续下钻。',
    description:
      '这一栏是整个平台的主入口。用户先在全国尺度上理解四类建筑的空间分布、样本结构和省域差异，然后再继续进入具体专题页面。',
    accent: 'var(--accent-red)',
    pages: [
      createPage('overview', 'overview', 'scope', 'chapter1', '明确题界、时间边界、样本口径与研究方法。'),
      createPage('overview', 'overview', 'atlas', 'chapter2', '从总体层面建立四类建筑的功能、空间和地域图谱。'),
    ],
  },
  {
    id: 'typologies',
    slug: 'typologies',
    title: '建筑类型库',
    navTitle: '类型库',
    summary: '把民居、官府、皇宫、桥梁拆成可独立访问的专题页面。',
    description:
      '这一栏更像平台的专题资料库。四类建筑不再只是线性章节中的一部分，而是成为可以单独浏览、继续扩写和反复调用的数据专题页。',
    accent: 'var(--accent-blue)',
    pages: [
      createPage('typologies', 'typologies', 'residences', 'chapter3', '围绕居住、聚落、地方材料和日常生活组织民居专题。'),
      createPage('typologies', 'typologies', 'government', 'chapter4', '围绕治理空间、礼制秩序和地方权力组织官府专题。'),
      createPage('typologies', 'typologies', 'palaces', 'chapter5', '围绕礼制、权力和总体工程组织皇宫专题。'),
      createPage('typologies', 'typologies', 'bridges', 'chapter6', '围绕工程参数、交通网络和结构创新组织桥梁专题。'),
    ],
  },
  {
    id: 'knowledge',
    slug: 'knowledge',
    title: '营造知识库',
    navTitle: '知识库',
    summary: '把技术系统、人物网络和著作传播组织成独立的知识栏目。',
    description:
      '这一栏承接建筑本体之外的知识体系，把营造科学、人物匠作和著作传播整理成可以独立浏览的研究模块。',
    accent: 'var(--accent-brown)',
    pages: [
      createPage('knowledge', 'knowledge', 'science', 'chapter7', '抽象出结构、材料、尺度体系与环境适应的技术逻辑。'),
      createPage('knowledge', 'knowledge', 'figures', 'chapter8', '整理建筑科学家、工匠群体和代表性知识生产者。'),
      createPage('knowledge', 'knowledge', 'texts', 'chapter9', '整理古建筑著作、制度文本与文化传播路径。'),
    ],
  },
  {
    id: 'conservation',
    slug: 'conservation',
    title: '守护决策',
    navTitle: '守护',
    summary: '把风险、不可替代性和优先保护逻辑收束成平台终章。',
    description:
      '这一栏保留了项目原本最强的分析能力，但角色从开篇主线转成平台终章：在理解建筑成就之后，我们今天应当如何判断并守护它们。',
    accent: 'var(--accent-gold)',
    pages: [
      createPage('conservation', 'conservation', 'priority', 'chapter10', '综合风险、不可替代性和制度响应，形成优先保护逻辑。'),
    ],
  },
]

export const PLATFORM_PAGES = PLATFORM_GROUPS.flatMap((group) => group.pages)

export function getPlatformGroupBySlug(groupSlug?: string) {
  return PLATFORM_GROUPS.find((group) => group.slug === groupSlug) ?? null
}

export function getPlatformPageBySlugs(groupSlug?: string, pageSlug?: string) {
  return PLATFORM_PAGES.find((page) => page.groupSlug === groupSlug && page.pageSlug === pageSlug) ?? null
}

export function getPlatformPageByChapterOrder(order?: number) {
  if (!order || !Number.isFinite(order)) return null
  const chapter = getChapterByOrder(order)
  if (!chapter) return null
  return PLATFORM_PAGES.find((page) => page.chapterId === chapter.id) ?? null
}
