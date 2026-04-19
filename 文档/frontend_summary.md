# 项目前端网页框架与内容总结

本项目采用了现代化的前端技术栈，通过多维度的地理与数据可视化，展示了中国古代建筑的历史、空间与工程成就。以下为项目的整体框架结构及各页面的信息与图表总结：

## 1. 核心网页框架与技术栈

- **基础框架**：基于 **React (18.2)** 与 **Vite** 的单页面应用 (SPA)，使用 TypeScript 作为主要语言。
- **路由管理**：使用 **React Router (6.30)** 进行多端页面和章节路由的控制。
- **地理与地图可视化**：采用 **Mapbox GL (3.2.0)** 作为底图和空间数据的渲染引擎。
- **数据可视化体系**：使用 **D3.js (7.9) / D3-Sankey** 驱动底层的复杂数据可视化，并将其封装为一系列高密度的 React 图表组件（位于 `DenseCharts` 中）。
- **动效与交互控制**：结合 **Framer Motion**, **GSAP** 以及 **Scrollama**（滚动监听），实现复杂的卷轴化和章节式数据叙事交互。

## 2. 网页架构与导航体系

总体的应用程序采用“平台 + 文章页面”和“主题章节导航”的双重架构：
- **公共层级布局 (`PlatformLayout`)**：包括平台主页 (`PlatformHomePage`)、专题栏目页 (`PlatformSectionPage`) 和主题文章页 (`PlatformArticlePage`)。
- **内容导航侧边栏 (`ChapterSidebar`)**：提供了章节式深层链接跟踪，能在页面滚动时实时同步展示章节信息。

## 3. 全局封装的数据可视化图表库 (`DenseCharts`)

在本项目中，图表不仅是插图，而是被抽象封装成一系列能够复用的自定义 React 组件，支撑各章节的数据与信息表达：
- **ChartCard**：所有图表的统一信息面板，自带标题与数据说明。
- **Mapbox**：提供时空互动与地理分布可视化。
- **HeatmapChart (热力图)**：展示随着时间、朝代以及地域之间的分布频次关系。
- **HorizontalBarRankChart (水平条形/排行图)**：展示各类建筑类型、材料排行以及各省份数据分布对比。
- **LollipopChart (棒棒糖图/分类统计)**：提供清晰的不同细分分类的数据占比等。
- **ScatterPlotChart (散点分布图)**：显示特定参数之间的空间集群与关联。
- **StackedBarChart (堆叠条形图)**：显示总量和随时间/朝代变化的不同构成成分。
- **MultiLineChart (趋势对比图)**：用于展现时间序列发展与趋势信息。
- **ViolinLiteChart (小提琴图)**：展示特定数据群的分布密度和离散情况。
- **RidgelineChart (山脊图)**：纵向展示建筑类别随着时间的叠进发展波峰波谷。
- **DataTable (灵活数据表格)**：结构化列举特定细分知识。

## 4. 各页面的章节内容与配备的图表信息

项目共划分为 10 个主要叙事章节，其中前面章节开发最为密集，采用了大量的图表可视化：

### Chapter I. 题界与方法 (Chapter1)
- **展示信息**：定义项目的总体范围——包括民居、官府、皇宫、桥梁四类建筑，确定1911年之前的时间边界与分析的样本底座。论证了研究“什么”以及本作品核心切入视角。
- **使用图表**：`MapboxGL `(地图空间分布)、`HeatmapChart` (时间朝代热力)、`HorizontalBarRankChart`、`LollipopChart`、`MultiLineChart`、`ScatterPlotChart`、`StackedBarChart`。

### Chapter II. 四类建筑总览 (Chapter2)
- **展示信息**：梳理四类建筑的社会功能分工、地域城市的节点化表现以及总体格局图谱。建立整套全景信息导览体系。
- **使用图表**：`MapboxGL`、`DataTable`、`HeatmapChart`、`HorizontalBarRankChart`、`LollipopChart`、`RidgelineChart` (类型波浪发展)、`ScatterPlotChart`、`StackedBarChart`。

### Chapter III. 民居 (Chapter3)
- **展示信息**：切入到最接近日常生活的聚落环境。阐述地方生活、居住智慧与地域营造（如院落、地方材料应对气候）的长期积累成就。
- **使用图表**：`DataTable`、`HeatmapChart`、`HorizontalBarRankChart`、`LollipopChart`、`MultiLineChart`、`RidgelineChart`、`ScatterPlotChart`、`ViolinLiteChart` (分布密度)。

### Chapter IV. 官府 (Chapter4)
- **展示信息**：介绍行政秩序、地方治理工具与礼制等级的空间实体化，涵盖衙署的职能分区与行政治理的各级节点。
- **使用图表**：`MapboxGL`、`HeatmapChart`、`HorizontalBarRankChart`、`LollipopChart`、`MultiLineChart`、`RidgelineChart`、`StackedBarChart`、`ViolinLiteChart`。

### Chapter5. 皇宫 (Chapter5)
- **展示信息**：集中展示权力中枢、礼序轴线、总体工程规范及极致审美的综合呈现。
- **使用图表**：`MapboxGL`、`DataTable`、`HorizontalBarRankChart`、`LollipopChart`、`MultiLineChart`、`ScatterPlotChart`、`StackedBarChart`。

### Chapter VI - X (后五章叙事与理论归纳)
- **Chapter VI (桥梁)**：讲解跨径、结构形制、交通与水系相关的桥梁工程适应性。
- **Chapter VII (营造科学)**：抽象总结结构受力、材料应用、气候适应与尺度特征技术逻辑。
- **Chapter VIII (人物与匠作)**：描摹杰出匠师人物谱系与工匠家族群体网络。
- **Chapter IX (著作与传播)**：梳理建筑知识与经典的文本传播和公众文化记忆。
- **Chapter X (存续与守护)**：从脆弱性和不可替代性分析，给出保护判断优先级的结论。
