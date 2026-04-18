# 筑迹千年 —— 中国古建筑存亡密码

> 2026 中国大学生计算机设计大赛（4C）作品 · 文化记忆与保护决策证据系统

这不是一个“只展示图表”的可视化页面，而是一套面向公共解释与保护决策的证据系统。  
项目以 861 座国家重点文物保护古建筑为样本，围绕同一个主命题展开：

**今天被看见的古建筑，是文明记忆被筛选后的幸存者。**

五章叙事依次回答：谁被留下、为什么在这里留下、材料与气候如何共同塑造命运、权力如何制造可存续性、以及资源有限时我们该先保护谁。

## 预览

```
npm run dev    # 开发模式 http://localhost:5173
npm run build  # 生产构建
```

## 五章叙事

| 章 | 标题 | 内容 | 核心可视化 |
|----|------|------|-----------|
| 1 | 时间筛选 | 明清占比、早期样本稀缺与“现代命名样本”三层证据 | 动态时间轴 + 留存结构对比 |
| 2 | 山河的选择 | 建筑分布与地理环境的空间相关性 | 核密度热力图、Moran's I |
| 3 | 命运的材候耦合 | 材料耐久性与气候压力的耦合关系 | ECDF 曲线 + 气候交叉矩阵 + 命运样本 |
| 4 | 权力制造留存 | 权力等级、营造规格与维护资源如何形成制度筛选 | 类型聚焦地图 + 关系流向图 |
| 5 | 先保护谁 | 风险识别升级为保护决策框架 | 风险地图 + 不可替代性指数 + 优先级矩阵 + 记忆收缩 |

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
python analysis/03_spatial_analysis.py
python analysis/04_survival_analysis.py
python analysis/05_irreplaceability.py
python analysis/06_memory_loss_simulation.py
python analysis/07_case_study_builder.py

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
│       └── chapter5/
│           ├── risk_map.geojson + risk_summary.json
│           ├── irreplaceability_index.json
│           ├── priority_matrix.json
│           ├── memory_loss_simulation.json
│           └── case_studies.json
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
