# 筑迹千年：中国古代建筑成就平台

> 2026 中国大学生计算机设计大赛 4C 方向项目  
> 主题聚焦：中国古代建筑成就

## 项目简介

这是一个围绕中国古代建筑成就构建的交互叙事与可视化平台。项目以 **1911 年以前** 的四类古代建筑为核心样本范围：

- 民居
- 官府
- 皇宫
- 桥梁

平台将空间分布、时间结构、建筑类型、材料环境、营造技术、人物匠作与著作传播组织成一条连续的六章阅读路径，用于展示中国古代建筑的整体格局与知识体系。

## 当前章节结构

| 顺序 | 标题 | 核心内容 |
|---|---|---|
| 序章 | 千年木石 | 建立题界、样本边界、时间坐标与整体图谱 |
| 一 | 居·栖居之智 | 民居、聚落、地域环境与日常生活空间 |
| 二 | 政·治理之序 | 官府、制度层级、治理节点与礼序空间 |
| 三 | 极·礼制之巅 | 皇宫、权力中心、礼制秩序与总体工程 |
| 四 | 跨·工程之巧 | 桥梁、结构参数、交通网络与工程智慧 |
| 五 | 传·营造之道 | 营造科学、人物匠作、著作系统与知识传播 |

## 平台结构

- 平台首页：六章总览与核心统计信息
- 章节目录：统一展示六章入口
- 章节正文：每章采用分段滚动叙事与图表卡片组织内容
- 路由结构：
  ` /platform `
  ` /platform/chapters `
  ` /platform/chapters/:pageSlug `

## 运行方式

前端项目位于 `frontend/`。

```bash
cd frontend
npm install
npm run dev
```

生产构建：

```bash
cd frontend
npm run build
```

本地预览构建结果：

```bash
cd frontend
npm run preview
```

## 目录说明

```text
frontend/
  public/data/              前端直接读取的数据文件
  src/
    chapters/               六章页面与专题内容组件
    components/             通用 UI、平台外壳与可视化组件
    content/                章节配置与平台目录配置
    pages/                  平台首页、章节目录、文章页与兼容跳转页
    styles/                 全局样式与平台样式
    utils/                  数据加载与通用工具

data/                       分析与处理后的数据产物
数据/                        原始与专题资料
analysis/                   数据生成与处理脚本
```

## 关键文件

- `frontend/src/content/chapters.ts`：六章元数据与章节顺序
- `frontend/src/content/platformSite.ts`：平台目录、页面 slug 与跳转映射
- `frontend/src/chapters/ThemeChapterPrelude.tsx`：序章页面
- `frontend/src/chapters/ThemeDataPages.tsx`：民居、官府、皇宫、桥梁章节内容
- `frontend/src/chapters/ThemeKnowledgePages.tsx`：营造科学、人物、著作专题内容
- `frontend/src/chapters/ThemeChapterTradition.tsx`：第五章“传·营造之道”

## 数据内容

当前前端主要使用以下数据方向：

- 建筑点位与基础属性
- 朝代时间线与类型分布
- 空间统计摘要与地理分布信息
- 桥梁结构流向与类型关系数据
- 营造技术知识条目
- 建筑人物与匠作资料
- 古代建筑著作与传播目录

## 技术栈

- React 18
- TypeScript
- Vite
- React Router
- GSAP
- Mapbox GL JS
- D3

## 项目目标

项目目标是把中国古代建筑成就组织成一套可阅读、可展示、可继续扩展的数据叙事平台：

1. 以四类古代建筑为主线建立清晰的研究边界。
2. 用六章结构串联空间、类型、工程与知识传统。
3. 让可视化页面既能服务展示，也能继续承载后续专题扩展。
