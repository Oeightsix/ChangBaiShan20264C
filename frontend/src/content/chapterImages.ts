export interface ChapterArtifactImage {
  src: string
  alt: string
}

export const CHAPTER_ARTIFACT_IMAGES: Record<string, ChapterArtifactImage[]> = {
  chapter1: [
    {
      src: '/images/hero/宫城整体远景.jpg',
      alt: '古建群整体远景',
    },
    {
      src: '/images/hero/古建群横向长景.jpg',
      alt: '古建群横向长景',
    },
    {
      src: '/images/hero/中轴线.jpg',
      alt: '古建中轴线视角',
    },
  ],
  chapter2: [
    {
      src: '/images/dwelling/福建承启楼.jpg',
      alt: '福建承启楼圆形土楼',
    },
    {
      src: '/images/dwelling/四合院.jpg',
      alt: '四合院聚落样本',
    },
    {
      src: '/images/dwelling/徽派天井（四水归堂）.jpg',
      alt: '徽派天井四水归堂',
    },
  ],
  chapter3: [
    {
      src: '/images/government/保定直隶总督署大堂.jpg',
      alt: '直隶总督署大堂',
    },
    {
      src: '/images/government/保定直隶总督署仪门.jpg',
      alt: '直隶总督署仪门',
    },
    {
      src: '/images/government/河南内乡县衙-前院.png',
      alt: '内乡县衙前院',
    },
  ],
  chapter4: [
    {
      src: '/images/palace/大清门.jpg',
      alt: '大清门实景',
    },
    {
      src: '/images/palace/天安门.jpg',
      alt: '天安门实景',
    },
    {
      src: '/images/palace/午门.jpg',
      alt: '午门实景',
    },
  ],
  chapter5: [
    {
      src: '/images/bridge/安平桥桥梁标准照.jpg',
      alt: '安平桥长桥视角',
    },
    {
      src: '/images/bridge/梁桥-洛阳桥.jpg',
      alt: '洛阳桥梁桥视角',
    },
    {
      src: '/images/bridge/索桥-都江堰安澜索桥.jpg',
      alt: '都江堰安澜索桥',
    },
  ],
  chapter6: [
    {
      src: '/images/craft/《工程作法》九檩楼房.jpg',
      alt: '工程作法九檩楼房',
    },
    {
      src: '/images/craft/营造法式-华拱，慢拱，瓜子拱.jpg',
      alt: '营造法式斗拱图样',
    },
    {
      src: '/images/craft/御窑金砖（古法）・制坯场景.jpg',
      alt: '御窑金砖古法制坯',
    },
  ],
}

export function getChapterCoverImage(chapterId: string) {
  const images = CHAPTER_ARTIFACT_IMAGES[chapterId]
  return images?.[0] ?? null
}

