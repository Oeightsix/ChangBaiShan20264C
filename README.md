# 筑迹千年 —— 中国古建筑存亡密码

> 2026 中国大学生计算机设计大赛（4C）· 信息可视化设计 · 数据可视化

交互式 scrollytelling 长卷网站。用户滚动页面，数据故事分五章展开，地图、图表、动画随叙事自然出现。借鉴中国传统长卷画的横向展开叙事，以 861 座国家重点文物保护古建筑为数据基础，探索中国古建筑千年存亡的密码。

**核心问题**：中国历史上建造了无数建筑，为什么有些留存至今，有些消失了？是什么因素决定了一座古建筑能否穿越千年？

## 预览

```
npm run dev    # 开发模式 http://localhost:5173
npm run build  # 生产构建
```

## 五章叙事

| 章 | 标题 | 内容 | 核心可视化 |
|----|------|------|-----------|
| 1 | 时间的沉淀 | 各朝代建筑的建造与留存全景 | 动态时间轴 + 地图点亮/熄灭动画 |
| 2 | 山河的选择 | 建筑分布与地理环境的空间相关性 | 核密度热力图、Moran's I |
| 3 | 材料的博弈 | 木/石/砖构建筑的年龄分布对比 | ECDF 曲线 + 气候交叉 |
| 4 | 权力的印记 | 四类建筑的空间分布与留存率差异 | 桑基图 + 分类地图 |
| 5 | 守护的未来 | 保护现状分析与风险优先级建议 | 风险指数地图 + 保护建议 |

## 技术栈

| 层 | 技术 |
|----|------|
| 前端框架 | React 18 + TypeScript + Vite |
| 滚动引擎 | **GSAP 3 + ScrollTrigger**（替代 Scrollama，scrub 连续绑定） |
| 平滑滚动 | **Lenis** |
| 地图 | Mapbox GL JS 3（自定义古纸风格底图） |
| 图表 | D3.js v7（全部手写，不用 ECharts） |
| 数据分析 | Python 3.10 · GeoPandas · rasterio · scikit-learn |
| 后端 | FastAPI |
| 部署 | Docker · Nginx |

## 视觉规范 — 古纸暖金

```css
--bg-base:      #F5EFE0;   /* 古纸黄底 */
--title-gold:   #8B6914;   /* 暗金标题 */
--accent-red:   #B8472A;   /* 朱红 · 时间 */
--accent-blue:  #2D5F8A;   /* 藏蓝 · 地理 */
--accent-brown: #9C7A4F;   /* 赭石 · 材料 */
--accent-green: #6B8E6B;   /* 苍绿 · 权力 */
--accent-gold:  #C9A84C;   /* 金色 · 保护 */
```

- 标题：思源宋体 (Noto Serif SC)
- 正文：思源黑体 (Noto Sans SC)
- 数据：DIN / Tabular Nums

## 数据来源

| 数据 | 来源 | 说明 |
|------|------|------|
| 古建筑名录 | 国家文物局全国重点文物保护单位（1-8 批） | 5066 处，筛选后 861 座 |
| 建筑坐标 | CulRelPro_China_1961-2019.shp | EPSG:4326，匹配率 99.9% |
| 河流水系 | CHGIS V6 (1820) | `v6_1820_coded_rvr_lin` |
| DEM 地形 | ASTER GDEM V3 30m | 海拔提取 |
| 气候栅格 | WorldClim 2.1 Bio1 + Bio12 | 温度 + 降水 |
| 底图 | 自然资源部 GS(2024)0650 | 合规中国地图 |

## 快速开始

```bash
# 1. Python 环境（数据分析）
conda activate oeightone
pip install -r analysis/requirements.txt
python analysis/01_data_cleaning.py
python analysis/02_data_enrichment.py

# 2. 前端
cd frontend
npm install
npm run dev
```

## 目录结构

```
ChangBaiShan20264C/
├── CLAUDE.md                     # 项目指南与开发规范
├── PROGRESS.md                   # 工程进度（逆序时间线）
├── README.md                     # 本文件
├── .gitignore
│
├── analysis/                     # Python 数据分析
│   ├── 01_data_cleaning.py       # 步骤 1.1-1.5（清洗+分类）
│   ├── 02_data_enrichment.py     # 步骤 1.5b-1.9（建材+坐标+气候）
│   ├── requirements.txt
│   └── utils/
│       ├── constants.py          # 朝代映射、排除词、权重分类规则
│       ├── dynasty.py            # 朝代标准化函数
│       └── __init__.py
│
├── data/
│   ├── processed/                # 核心数据集
│   │   ├── buildings.csv         # 861 条 26 列最终数据
│   │   └── buildings.geojson
│   └── output/                   # 各章分析结果 JSON
│       ├── chapter1/timeline.json + dynasty_points.json
│       ├── chapter2/spatial_summary.json + hexbin_gwr.geojson
│       ├── chapter3/ecdf_analysis.json
│       ├── chapter4/sankey_data.json
│       └── chapter5/risk_map.geojson + risk_summary.json
│
├── frontend/                     # React + GSAP + Mapbox + D3
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── public/
│   │   ├── assets/               # SVG 纸纹理、建筑剪影
│   │   └── data/                 # 分析输出 JSON
│   └── src/
│       ├── main.tsx              # GSAP + Lenis 集成
│       ├── App.tsx               # 懒加载 + 进度条 + 导航
│       ├── styles/               # 古纸暖金配色 CSS 变量
│       ├── components/ui/        # ProgressBar, ChapterNav, LoadingScreen
│       └── chapters/             # Cover, Chapter1-5, Epilogue
│
├── 数据/                          # 原始数据（只读）
└── 文档/                          # 参赛文档
```

## 地图合规

- 所有中国地图使用审图号 GS(2024)0650 底图
- 南海诸岛和台湾完整显示
- 地图标注审图号和数据来源（自然资源部）

---

© 2026 · 筑迹千年 · 计算机设计大赛(11大类)参赛作品 · 创作者：zhangkairu
