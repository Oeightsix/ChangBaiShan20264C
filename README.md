# 筑迹千年 —— 中国古建筑存亡密码

> 2026 中国大学生计算机设计大赛（4C）· 信息可视化赛道

交互式 scrollytelling 长卷网站，用数据讲述中国古建筑千年存亡的故事。

## 五章叙事

1. **时间的沉淀** — 朝代建造与留存全景
2. **山河的选择** — 地理环境与空间相关性
3. **材料的博弈** — 建材与生存率对比
4. **权力的印记** — 建筑等级与空间分布
5. **守护的未来** — 保护现状与风险优先级

## 技术栈

- **分析**：Python · GeoPandas · PySAL · lifelines · mgwr
- **前端**：React · TypeScript · Scrollama · Mapbox GL · D3.js · Framer Motion
- **后端**：FastAPI
- **部署**：Docker · Nginx

## 数据来源

- 全国重点文物保护单位名录（八批，5058 处）
- CHGIS V6 历史行政边界 + 河流水系
- ASTER GDEM V3 30m DEM
- WorldClim 2.1 气候栅格
- GS(2024)0650 合规底图

## 目录结构

```text
ChangBaiShan20264C/
├── CLAUDE.md                     # 项目指南与开发规范
├── PROGRESS.md                   # 项目工程进度追踪
├── README.md                     # 项目简介
├── .gitignore                    # Git 忽略配置
│
├── analysis/                     # Python 数据分析模块
│   ├── 01_data_cleaning.py       # 数据清洗、坐标验证与分类脚本
│   ├── requirements.txt          # Python 依赖清单
│   └── utils/                    # 公共工具函数
│       ├── constants.py          # 全局常量（朝代、分类权重等）
│       ├── dynasty.py            # 朝代标准化映射
│       └── __init__.py
│
├── backend/                      # FastAPI 后端模块
│   └── routers/                  # 路由配置
│
├── data/                         # 分析过程及产出数据
│   ├── output/                   # 各章节分析图表输出（JSON + PNG）
│   │   ├── chapter1/
│   │   ├── chapter2/
│   │   ├── chapter3/
│   │   ├── chapter4/
│   │   └── chapter5/
│   └── processed/                # 清洗及处理后的中间数据
│       ├── raw_heritage.csv               # 提取的基础标准结构化数据
│       ├── filtered_buildings.csv         # 筛选后的古建筑核心数据
│       ├── classified_buildings.csv       # 系统自动分类结果
│       ├── manual_review.csv              # 待人工审核的数据
│       ├── classified_manual_review.csv   # 人工分类或二次校验数据
│       └── data_quality_report.json       # 数据质量统计报告
│
├── frontend/                     # React 前端可视化展示模块
│   ├── public/                   # 公共静态资源 (字体, SVG剪影等)
│   │   └── assets/
│   └── src/                      # 前端源码
│       ├── chapters/             # 各章长卷界面核心组件 (Chapter1~5)
│       ├── components/           # 页面复用组件
│       │   ├── charts/           # D3 定制数据图表
│       │   ├── MapView/          # Mapbox GL 地图封装组件
│       │   ├── ScrollySection/   # Scrollama 滚动监听封装
│       │   └── ui/               # 基础 UI 元素组件
│       ├── data/                 # 前端直调 JSON 静态数据
│       ├── hooks/                # 专属自定义 React Hooks
│       └── styles/               # CSS 变量规范、暗金中国风主题样式
│
├── 数据/                         # 原始采集数据（只读不修改）
│   ├── 01_国保单位/              # 历批国保单位名录 XLS/SHP
│   ├── 02_历史行政区划_CHGIS_V6/ # CHGIS 历史政区边界数据
│   ├── 03_现代底图/              # GS(2024)0650 合规底图
│   ├── 04_河流水系SHP/           # CHGIS 1820 历史河流水系
│   ├── 05_明代驿道路网/          # 历史驿道与站点矢量数据
│   ├── 06_DEM数字地形图/         # ASTER GDEM 高程数据
│   └── 07_年均降水量/            # WorldClim 生物气候栅格数据
│
└── 文档/                         # 相关参评材料与项目说明文档
    ├── 项目总体方案.md
    ├── 数据采集步骤1/2.md
    ├── 赛事章程与通知文件
    └── 配色方案预览.html
```
