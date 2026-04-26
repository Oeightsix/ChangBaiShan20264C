import { CHAPTER_DEFINITIONS } from './chapters'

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
  pageSlug: string,
  chapterId: string,
  title: string,
  summary: string,
  description: string,
): PlatformPageDefinition {
  const chapter = CHAPTER_DEFINITIONS.find((item) => item.id === chapterId)

  if (!chapter) {
    throw new Error(`Unknown chapter id: ${chapterId}`)
  }

  return {
    id: chapterId,
    title,
    summary,
    description,
    groupId: 'chapters',
    groupSlug: 'chapters',
    pageSlug,
    route: (chapterId === 'chapter1' || chapterId === 'chapter2') ? '/platform/museum' : `/platform/${pageSlug}`,
    chapterId,
    accent: chapter.accent,
  }
}

export const PLATFORM_GROUPS: PlatformGroupDefinition[] = [
  {
    id: 'chapters',
    slug: 'chapters',
    title: '六章',
    navTitle: '目录',
    summary: '六章入口',
    description: '章节目录',
    accent: 'var(--accent-red)',
    pages: [
      createPage(
        'millennial-wood-stone',
        'chapter1',
        '千年木石',
        '时间与样本',
        '时间样本',
      ),
      createPage(
        'dwelling-wisdom',
        'chapter2',
        '居·栖居之智',
        '民居分布',
        '民居矩阵',
      ),
      createPage(
        'governance-order',
        'chapter3',
        '政·治理之序',
        '官府秩序',
        '衙署等级',
      ),
      createPage(
        'ritual-apex',
        'chapter4',
        '极·礼制之巅',
        '皇宫格局',
        '中轴礼序',
      ),
      createPage(
        'engineering-ingenuity',
        'chapter5',
        '跨·工程之巧',
        '桥梁工程',
        '结构跨径',
      ),
      createPage(
        'craft-tradition',
        'chapter6',
        '传·营造之道',
        '知识传承',
        '知识传承',
      ),
    ],
  },
]

export const PLATFORM_PAGES = PLATFORM_GROUPS.flatMap((group) => group.pages)

const LEGACY_ORDER_ALIAS: Record<number, string> = {
  1: 'chapter1',
  2: 'chapter1',
  3: 'chapter2',
  4: 'chapter3',
  5: 'chapter4',
  6: 'chapter5',
  7: 'chapter6',
  8: 'chapter6',
  9: 'chapter6',
  10: 'chapter6',
}

export function getPlatformGroupBySlug(groupSlug?: string) {
  return PLATFORM_GROUPS.find((group) => group.slug === groupSlug) ?? null
}

export function getPlatformPageBySlug(pageSlug?: string) {
  return PLATFORM_PAGES.find((page) => page.pageSlug === pageSlug) ?? null
}

export function getPlatformPageByChapterId(chapterId?: string) {
  if (!chapterId) return null
  return PLATFORM_PAGES.find((page) => page.chapterId === chapterId) ?? null
}

export function getPlatformPageByChapterOrder(order?: number) {
  if (!order || !Number.isFinite(order)) return null
  const chapterId = LEGACY_ORDER_ALIAS[order]
  return getPlatformPageByChapterId(chapterId)
}
