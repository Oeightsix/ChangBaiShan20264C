export interface AncientArchKnowledgeChunk {
  id: string
  chapterId: string
  title: string
  route: string
  accent: string
  summary: string
  detail: string
  keywords: string[]
}

export interface AncientArchReferenceLink {
  chapterId: string
  title: string
  route: string
  accent: string
  summary: string
}

export const ANCIENT_ARCH_KNOWLEDGE_BASE: AncientArchKnowledgeChunk[] = [
  {
    id: 'chapter1-chronology',
    chapterId: 'chapter1',
    title: '第一章 · 千年木石',
    route: '/platform/millennial-wood-stone',
    accent: 'var(--accent-red)',
    summary: '从汉代到清末建立中国古代建筑的时间坐标，强调木构与石构并行发展的长时段演化。',
    detail:
      '本章通过长卷式时间视图梳理四类建筑样本，帮助回答“某类形制何时成熟”“哪些技术跨朝延续”“木石材料怎样分布”这类问题，适合提供整体历史框架。',
    keywords: ['时间', '朝代', '演化', '木构', '石构', '样本', '历史', '汉代', '清代'],
  },
  {
    id: 'chapter2-dwelling',
    chapterId: 'chapter2',
    title: '第二章 · 栖居之境',
    route: '/platform/dwelling-wisdom',
    accent: 'var(--accent-brown)',
    summary: '讨论民居如何根据气候、材料、降水与地理环境调整形制，强调“环境适应”而非单一审美。',
    detail:
      '本章适合回答民居为什么会出现坡屋顶、厚墙、院落或楼居等差异，也能解释不同地区住宅如何在材料取得、降水压力与日常生活方式之间寻找平衡。',
    keywords: ['民居', '气候', '环境', '降水', '材料', '院落', '楼居', '住宅', '适应'],
  },
  {
    id: 'chapter3-governance',
    chapterId: 'chapter3',
    title: '第三章 · 治理之序',
    route: '/platform/governance-order',
    accent: 'var(--accent-green)',
    summary: '从衙署尺度与空间等级切入，说明治理建筑如何用体量、院落和轴线表达行政秩序。',
    detail:
      '本章重点是“权力如何被建筑化”。县、府、省、督抚等层级并不是简单换大院子，而是通过门厅、厅堂、院落深度和尺度层级来传达治理结构与礼法秩序。',
    keywords: ['衙署', '治理', '等级', '秩序', '院落', '厅堂', '行政', '尺度', '官署'],
  },
  {
    id: 'chapter4-palace',
    chapterId: 'chapter4',
    title: '第四章 · 礼制之巅',
    route: '/platform/ritual-apex',
    accent: 'var(--accent-gold)',
    summary: '围绕紫禁城中轴节点展开，说明宫殿建筑如何以台基、开间、屋顶与轴线共同组织礼制等级。',
    detail:
      '本章最适合回答太和殿、太和门、午门、天安门等宫殿节点的礼制意义，也能解释为什么中轴线、台基层数、屋顶等级和空间递进共同构成皇家建筑的压迫感与仪式感。',
    keywords: ['宫殿', '中轴', '礼制', '太和殿', '紫禁城', '台基', '屋顶', '开间', '皇权'],
  },
  {
    id: 'chapter5-bridge',
    chapterId: 'chapter5',
    title: '第五章 · 工程之智',
    route: '/platform/engineering-ingenuity',
    accent: 'var(--accent-blue)',
    summary: '通过桥梁树谱与跨径散点图讨论中国古桥的结构类型、跨越能力与工程智慧。',
    detail:
      '本章适合解释赵州桥、梁桥、拱桥、索桥等为何能跨越更大尺度，以及材料、拱券受力、施工经验如何影响桥梁寿命与稳定性，是回答“为什么能保存这么久”最直接的知识来源之一。',
    keywords: ['桥梁', '赵州桥', '拱桥', '梁桥', '跨径', '结构', '受力', '工程', '寿命'],
  },
  {
    id: 'chapter6-craft',
    chapterId: 'chapter6',
    title: '第六章 · 营造之道',
    route: '/platform/craft-tradition',
    accent: 'var(--accent-ink)',
    summary: '通过人物、著作与代表建筑之间的知识网络，说明古建筑技术如何被记录、传授和再生产。',
    detail:
      '本章强调技术传承不是抽象口号，而是通过工匠经验、规范文献和具体项目持续积累，因此非常适合回答“某种做法为什么长期稳定存在”“知识如何跨代延续”这类问题。',
    keywords: ['营造法式', '知识传承', '工匠', '著作', '规范', '传授', '技术', '文献'],
  },
]

function normalizeQuestion(question: string) {
  return question.trim().toLowerCase()
}

function scoreChunk(question: string, chunk: AncientArchKnowledgeChunk) {
  const normalizedQuestion = normalizeQuestion(question)
  if (!normalizedQuestion) return 0

  let score = 0
  const haystack = `${chunk.title} ${chunk.summary} ${chunk.detail} ${chunk.keywords.join(' ')}`.toLowerCase()

  chunk.keywords.forEach((keyword) => {
    if (normalizedQuestion.includes(keyword.toLowerCase())) {
      score += 6
    }
  })

  if (normalizedQuestion.includes(chunk.title.toLowerCase())) {
    score += 4
  }

  const questionChars = Array.from(new Set(normalizedQuestion.replace(/\s+/g, '')))
  questionChars.forEach((char) => {
    if (char.length > 0 && haystack.includes(char)) {
      score += 0.18
    }
  })

  return score
}

export function retrieveAncientArchContext(question: string, limit = 3) {
  const ranked = ANCIENT_ARCH_KNOWLEDGE_BASE.map((chunk) => ({
    chunk,
    score: scoreChunk(question, chunk),
  })).sort((left, right) => right.score - left.score)

  const topChunks = ranked.slice(0, limit).map((item) => item.chunk)
  const fallbackLinks = ranked.slice(limit).map((item) => item.chunk)
  const references = [...topChunks, ...fallbackLinks]
    .slice(0, 3)
    .map<AncientArchReferenceLink>((chunk) => ({
      chapterId: chunk.chapterId,
      title: chunk.title,
      route: chunk.route,
      accent: chunk.accent,
      summary: chunk.summary,
    }))

  const context = topChunks
    .map(
      (chunk, index) =>
        `【参考章节 ${index + 1}】${chunk.title}\n摘要：${chunk.summary}\n补充：${chunk.detail}\n关键词：${chunk.keywords.join('、')}`,
    )
    .join('\n\n')

  return {
    chunks: topChunks,
    references,
    context,
  }
}

export function buildLocalMuseumAnswer(question: string, contextChunks: AncientArchKnowledgeChunk[]) {
  if (contextChunks.length === 0) {
    return `馆内资料暂时没有直接匹配“${question}”的摘要，我建议先从相关章节入口继续追问。`
  }

  const lead = contextChunks[0]
  const support = contextChunks.slice(1)

  const supportText =
    support.length > 0
      ? `同时可结合${support.map((item) => `《${item.title}》`).join('、')}补充阅读。`
      : '这条回答主要依据当前最相关章节摘要整理。'

  return `${lead.title}提示我们：${lead.summary}${lead.detail}${supportText}`
}
