# CLAUDE.md — 筑迹千年 项目指南

## 项目概述

「筑迹千年 —— 中国古建筑存亡密码」是 2026 年中国大学生计算机设计大赛（4C）信息可视化赛道参赛作品。

**形式**：交互式 scrollytelling 长卷网站。用户滚动页面，数据故事分五章展开，地图、图表、动画随叙事自然出现。借鉴中国传统长卷画的横向展开叙事。

**核心问题**：中国历史上建造了无数建筑，为什么有些留存至今，有些消失了？是什么因素决定了一座古建筑能否穿越千年？

**主题约束**：中国古代建筑成就。内容限于民居、官府、皇宫、桥梁，**不含庙宇、宝塔、祠堂**，时间限 1911 年以前。

---

## 五章叙事结构

| 章 | 标题 | 内容 | 核心可视化 |
|----|------|------|-----------|
| 1 | 时间的沉淀 | 各朝代建筑的建造与留存全景 | 动态时间轴 + 地图点亮/熄灭动画 |
| 2 | 山河的选择 | 建筑分布与地理环境的空间相关性 | 核密度热力图、Moran's I、缓冲区 |
| 3 | 材料的博弈 | 木/石/砖构建筑的年龄分布对比 | Kaplan-Meier 风格曲线 + 气候交叉 |
| 4 | 权力的印记 | 四类建筑的空间分布与留存率差异 | 桑基图 + 分类地图 |
| 5 | 守护的未来 | 保护现状分析与风险优先级建议 | 风险指数地图 + 保护建议 |

---

## 技术栈

| 层 | 技术 |
|----|------|
| 数据分析 | Python 3.11+, GeoPandas, PySAL, lifelines, mgwr, scikit-learn, rasterio, shapely |
| 前端 | React 18 + TypeScript, Scrollama, Mapbox GL JS, D3.js v7, Framer Motion |
| 构建 | Vite |
| 后端 | FastAPI, uvicorn |
| 部署 | Docker + Nginx |

---

## 项目目录结构

```
ChangBaiShan20264C/
├── CLAUDE.md                     # 本文件（项目指南）
├── PROGRESS.md                   # 进度追踪
├── .gitignore
│
├── 数据/                          # 原始数据（只读，不修改）
│   ├── 01_国保单位/               # 八批国保单位名录
│   ├── 02_历史行政区划_CHGIS_V6/  # 历史行政边界
│   ├── 03_现代底图/               # GS(2024)0650 合规底图
│   ├── 04_河流水系SHP/            # CHGIS 1820 河流矢量
│   ├── 05_明代驿道路网/           # Ming Routes（可选）
│   ├── 06_DEM数字地形图/          # ASTER GDEM V3 30m（.gitignore）
│   └── 07_年均降水量/             # WorldClim Bio1/Bio12（.gitignore）
│
├── 文档/                          # 项目文档
│   ├── 项目总体方案.md
│   ├── 数据采集步骤1.md
│   └── 数据采集步骤2_修订版.md
│
├── analysis/                     # Python 数据分析
│   ├── requirements.txt          # Python 依赖
│   ├── 01_data_cleaning.py       # 数据清洗 + 朝代标准化 + 坐标验证
│   ├── 02_data_enrichment.py     # 栅格值提取 + 气候分区 + 建材推断
│   ├── 03_spatial_analysis.py    # 核密度/Moran's I/DBSCAN/缓冲区
│   ├── 04_survival_analysis.py   # 年龄分布 + Kaplan-Meier 风格分析
│   ├── 05_gwr_regression.py      # 地理加权回归
│   ├── 06_risk_model.py          # 风险指数 + 保护优先级
│   ├── 07_export_frontend.py     # 导出前端所需 JSON/GeoJSON
│   └── utils/                    # 公共工具函数
│       ├── __init__.py
│       ├── dynasty.py            # 朝代标准化映射
│       ├── geo.py                # 地理处理工具
│       └── constants.py          # 全局常量
│
├── data/                         # 分析产出数据
│   ├── processed/                # 清洗后的中间数据
│   │   ├── buildings.csv         # 核心建筑数据集
│   │   └── buildings.geojson     # GeoJSON 版本
│   └── output/                   # 各章分析结果（JSON + PNG）
│       ├── chapter1/
│       ├── chapter2/
│       ├── chapter3/
│       ├── chapter4/
│       └── chapter5/
│
├── frontend/                     # React 前端
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── public/
│   │   └── assets/               # SVG 建筑剪影、字体等静态资源
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── styles/
│       │   ├── variables.css     # CSS 变量色板
│       │   └── global.css
│       ├── components/
│       │   ├── ScrollySection/   # Scrollama 封装
│       │   ├── MapView/          # Mapbox GL 地图组件
│       │   ├── charts/           # D3 自定义图表
│       │   └── ui/               # 通用 UI 组件
│       ├── chapters/
│       │   ├── Chapter1.tsx
│       │   ├── Chapter2.tsx
│       │   ├── Chapter3.tsx
│       │   ├── Chapter4.tsx
│       │   └── Chapter5.tsx
│       ├── data/                 # 前端静态 JSON 数据
│       └── hooks/                # 自定义 React Hooks
│
├── backend/                      # FastAPI 后端
│   ├── main.py
│   ├── routers/
│   └── requirements.txt
│
├── docker-compose.yml
└── nginx.conf
```

---

## 四阶段执行计划

项目分为四个阶段，严格顺序执行。每个阶段内部按编号顺序推进，完成后更新 PROGRESS.md 并自动进入下一阶段。

### 阶段一：数据工程（Data Pipeline）

**目标**：从原始国保名录出发，产出干净的、带坐标和增强字段的核心数据集。

| 步骤 | 任务 | 输入 | 输出 | 依赖 |
|------|------|------|------|------|
| 1.1 | 解析国保名录 XLS → 结构化 CSV | `数据/01_国保单位/CulRelPro_China_1961-2019.xls` | `data/processed/raw_heritage.csv` | 无 |
| 1.2 | 朝代标准化编码 | raw_heritage.csv | 朝代字段标准化 | 1.1 |
| 1.3 | 坐标验证与清洗 | raw_heritage.csv（含坐标列） | 坐标异常标记 | 1.1 |
| 1.4 | 筛选古建筑 + 排除庙宇/宝塔/祠堂 | 清洗后 CSV | 仅四类建筑 | 1.2 |
| 1.5 | 建筑类型自动分类（皇宫/官府/民居/桥梁） | 筛选后 CSV | 带类型标签的 CSV | 1.4 |
| 1.6 | 建材推断（规则引擎） | 带类型 CSV | 增加 material 字段 | 1.5 |
| 1.7 | 栅格值提取（DEM海拔 + WorldClim温度/降水） | 建筑坐标 + TIF栅格 | 增加 elevation/temp/precip 字段 | 1.5 |
| 1.8 | 气候分区（K-means 聚类） | 温度+降水值 | climate_zone 字段 | 1.7 |
| 1.9 | 导出最终数据集 | 全部增强字段 | `data/processed/buildings.csv` + `.geojson` | 1.8 |

**产出物**：
- `data/processed/buildings.csv` — 核心数据集，约 1200-1800 条，含：名称、坐标、省份、市县、朝代编码、建造世纪、批次、建筑类型、建材、海拔、温度、降水、气候区
- `data/processed/buildings.geojson` — 同上 GeoJSON 版本
- `data/processed/data_quality_report.json` — 数据质量报告

### 阶段二：统计分析（Analysis）

**目标**：完成五章所需的全部统计分析，输出前端可用的 JSON 和文档用的 PNG。

| 步骤 | 任务 | 分析方法 | 服务章节 | 依赖 |
|------|------|---------|---------|------|
| 2.1 | 朝代时序统计 | 按朝代分组计数、留存率 | 第1章 | 阶段一 |
| 2.2 | 核密度估计 | KDE 按朝代/全局 | 第1章+第2章 | 阶段一 |
| 2.3 | 空间自相关 | 全局 + 局部 Moran's I | 第2章 | 阶段一 |
| 2.4 | 空间聚类 | DBSCAN，输出聚类标签 | 第2章 | 阶段一 |
| 2.5 | 缓冲区分析 | 建筑到河流/驿道距离 | 第2章 | 阶段一 |
| 2.6 | GWR 地理加权回归 | 海拔/距河流/降水 → 留存密度 | 第2章 | 2.5 |
| 2.7 | 年龄分布分析 | 按材质/气候/类型分组的 Kaplan-Meier 风格 | 第3章 | 阶段一 |
| 2.8 | 建筑类型对比 | 四类空间分布+留存率对比、桑基图数据 | 第4章 | 阶段一 |
| 2.9 | 风险指数模型 | 多因子综合评分 | 第5章 | 2.6, 2.7 |
| 2.10 | 导出前端 JSON | 所有分析结果 → JSON | 全部 | 2.1-2.9 |

**产出物**：
- `data/output/chapter{1-5}/` — 每章的 JSON 数据 + PNG 图表
- 每个分析脚本同时输出 JSON（前端用）和 PNG（调试/文档用）

### 阶段三：前端开发（Frontend）

**目标**：实现完整的 scrollytelling 交互网站，五章全部可滚动浏览。

| 步骤 | 任务 | 关键技术点 |
|------|------|-----------|
| 3.1 | 项目脚手架 | React + TS + Vite + Scrollama + Mapbox + D3 + Framer Motion |
| 3.2 | 视觉系统 | CSS 变量色板、全局样式、中国风暗色主题 |
| 3.3 | ScrollySection 核心组件 | Scrollama 封装，scroll trigger 事件分发 |
| 3.4 | MapView 地图组件 | Mapbox GL 封装，支持状态切换、图层控制 |
| 3.5 | 第一章「时间的沉淀」 | 时间轴动画 + 地图建筑点亮灭 |
| 3.6 | 第二章「山河的选择」 | 地形叠加 + 河流图层 + 核密度热力 |
| 3.7 | 第三章「材料的博弈」 | Kaplan-Meier 曲线 + 材质对比 |
| 3.8 | 第四章「权力的印记」 | 桑基图 + 分类地图 |
| 3.9 | 第五章「守护的未来」 | 风险地图 + 保护优先级 |
| 3.10 | 全局打磨 | 章节导航、进度条、过渡动画、响应式、加载优化 |

### 阶段四：部署与收尾（Deploy & Wrap-up）

| 步骤 | 任务 |
|------|------|
| 4.1 | FastAPI 后端 API（数据查询 + GeoJSON 接口） |
| 4.2 | Docker 容器化（前端 + 后端 + Nginx） |
| 4.3 | 部署脚本 + HTTPS 配置 |
| 4.4 | 性能优化（懒加载、数据分片、缓存） |
| 4.5 | 最终测试 + Bug 修复 |

---

## 数据说明

### 核心数据集：国保单位

全国重点文物保护单位八批（1961-2019），合计约 5058 处。"古建筑"类约 2500 处，筛除庙宇/宝塔/祠堂后预计 1200-1800 处。

**原始字段**：名称、省份、市县、时代、类别、批次
**增强字段**：经纬度、朝代编码、建造世纪、建筑类型（皇宫/官府/民居/桥梁）、建材推断、DEM海拔、年均温度、年均降水量、气候分区

### 辅助数据

| 数据 | 来源 | 用途 |
|------|------|------|
| 河流水系 | CHGIS V6 1820 `v6_1820_coded_rvr_lin` | 第2章空间分析 |
| DEM 地形 | ASTER GDEM V3 30m | 海拔提取 + GWR |
| 历史行政 | CHGIS V6 Time Series | 朝代边界叠加 |
| 气候栅格 | WorldClim 2.1 Bio1 + Bio12 | 气候分区 + GWR |
| 底图 | GS(2024)0650 | 合规中国地图 |
| 驿道路网 | Ming_Routes_2016 | 第2章（可选） |

### 生存分析的局限性

国保名录只记录**现存建筑**，没有"已毁建筑"数据。因此不做经典 Kaplan-Meier，而是对现存建筑的**年龄分布分析**——所有现存建筑视为右截尾数据，通过不同分组的年龄分布差异推断影响因素。图表风格借鉴 KM 曲线，叙事中诚实说明局限。

### 建材推断规则

原始数据不含建材字段，规则推断：
- 名称含"石桥""石塔" → 石构
- 福建土楼、西北窑洞 → 土/砖
- 江南民居、北方官式 → 木构为主
- 明清以后砖构比例上升
- 无法判断 → "混合/未知"

---

## 视觉规范

| 项目 | 规范 |
|------|------|
| 背景色 | 墨色 `#1a1a2e` |
| 色板 | 黛色、赭石、月白、缃色、靛蓝、朱红、金色 |
| 标题字体 | 思源宋体 |
| 正文字体 | 思源黑体 |
| 数字字体 | DIN |
| 动画时长 | 300ms / 500ms ease-in-out |
| 地图风格 | Mapbox 自定义 dark style |
| 图表 | D3 自定义，不用 ECharts/Chart.js |
| 最低适配 | 1280px 宽度 |

---

## 工作规范

### 代码质量
- Python：类型注解、docstring、logging、random seed 固定
- TypeScript：严格模式、props 类型定义
- 每个分析脚本同时输出 JSON + PNG

### 提交规范
commit message 格式：`[阶段] 简述`
- `[数据] 完成国保单位数据清洗和朝代标准化`
- `[分析] 完成第二章空间自相关分析`
- `[前端] 实现 Chapter1 scrollytelling 组件`

### 进度追踪
每个有意义的工作单元完成后更新 `PROGRESS.md`。

### 地图合规
- 所有中国地图使用审图号 GS(2024)0650 底图
- 南海诸岛和台湾必须完整显示（可用小窗）
- 标注审图号和数据来源
