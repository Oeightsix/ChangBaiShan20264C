import { ImageMetadata } from "../types/museum";

export const drawingImages: ImageMetadata[] = [
  // 左侧展墙：序章 · 溯源 (1.png, 2.png, 3.png)
  {
    url: `${import.meta.env.BASE_URL}1.png`,
    title: "溯源 · 空间脉动",
    artist: "序章 · 等高线密度图",
    date: "A.D. 2026",
    link: "",
    description: "展示433例建筑在华夏大地上的降水与海拔分布脉络，呈现文明分布的宏观地理背景。"
  },
  {
    url: `${import.meta.env.BASE_URL}2.png`,
    title: "溯源 · 时空长卷",
    artist: "序章 · 时间维度",
    date: "10th - 20th Century",
    link: "",
    description: "横跨千年的时间长河，通过433个样本记录中国古建筑形制的演变、演进与历史延续。",
  },
  {
    url: `${import.meta.env.BASE_URL}3.png`,
    title: "溯源 · 古建万象",
    artist: "序章 · 形态维度",
    date: "全样本图谱",
    link: "",
    description: "433例样本的形态全集，呈现中国古建筑在不同等级、功用下的宏观多样性。",
  },

  // 正前方 C 位：核心匾额 (4.png)
  {
    url: `${import.meta.env.BASE_URL}4.png`,
    alphaUrl: `${import.meta.env.BASE_URL}4_mask.png`, // 新增：透明遮罩
    title: "木石章",
    artist: "筑迹千年 · 核心逻辑",
    date: "木石之盟",
    link: "",
    description: "四百三十三例建筑，跨越十个世纪，于山川之间，留存木石之章。整个项目的灵魂所在。",
  },

  // 右侧展墙：民居 · 栖居 (5.png, 6.png, 7.png)
  {
    url: `${import.meta.env.BASE_URL}6.png`,
    title: "栖居 · 形制矩阵",
    artist: "民居 · 5×5 矩阵",
    date: "地域智慧",
    link: "",
    description: "基于五大气候带与五类形制的交叉研究，系统展示中国传统民居的地域性生存智慧。",
  },
  {
    url: `${import.meta.env.BASE_URL}5.png`,
    title: "栖居 · 平行演变",
    artist: "民居 · 丝带图",
    date: "环境顺应",
    link: "",
    description: "建筑形制随降水与海拔波动的视觉抽象，体现民居建筑对自然环境的灵动适应。",
  },
  {
    url: `${import.meta.env.BASE_URL}7.png`,
    title: "栖居 · 大地融合",
    artist: "民居 · 叠加地图",
    date: "山川筑迹",
    link: "",
    description: "将建筑点位回置于山川河流之间，呈现人造建构与自然大地最终的和谐统一。",
  },
];
