# 筑迹千年 — 工程进度

> 最后更新：2026-04-16

---

## 当前状态：🚀 阶段三 · 前端开发 · 第一版可运行

**里程碑**：本地 `npm run dev` 已成功启动，封面 + Chapter1 骨架 + 所有占位章节可运行。
**技术栈升级**：Scrollama → GSAP ScrollTrigger + Lenis（参考 NYT/Pudding/Reuters 一流工作流）。
**下一步**：上传 Figma → Google Stitch 精修设计 → 回传实现各章节可视化。

---

## 项目时间线（逆序）

### 2026-04-16 — 前端第一版骨架完成

| 事项 | 产出 |
|------|------|
| 安装 GSAP + Lenis，替代 Scrollama（关键质感跃升） | `package.json` 更新 |
| 创建 `index.html`（字体预加载 + Mapbox CSS） | `frontend/index.html` |
| 创建 `vite.config.ts`（路径别名 + 代码分割） | `frontend/vite.config.ts` |
| 创建 `tsconfig.json` / `tsconfig.node.json` | TypeScript 配置 |
| 创建 CSS 变量色板（全部 `古纸暖金` 配色） | `src/styles/variables.css` |
| 创建全局样式（纸纹理叠加、滚动条、排版、印章） | `src/styles/global.css` |
| 创建 `main.tsx`（GSAP 注册 + Lenis 集成） | `src/main.tsx` |
| 创建 `App.tsx`（懒加载各章节 + 进度条 + 导航） | `src/App.tsx` |
| 创建 ProgressBar 组件 | `src/components/ui/ProgressBar.tsx` |
| 创建 ChapterNav 组件 | `src/components/ui/ChapterNav.tsx` |
| 创建 LoadingScreen（逐字出现动画 + 淡出） | `src/components/ui/LoadingScreen.tsx` |
| **创建封面 Cover**（长卷展开 + 数字统计 + 建筑剪影） | `src/chapters/Cover.tsx` |
| **创建 Chapter1 骨架**（D3 柱状图 + GSAP ScrollTrigger sticky） | `src/chapters/Chapter1.tsx` |
| **实现 Chapter2**（Mapbox 河流层/热力/聚类/Hexbin）联动动画 | `src/chapters/Chapter2.tsx` |
| **实现 Chapter3**（D3 ECDF 曲线及交互 + 气候矩阵图） | `src/chapters/Chapter3.tsx` |
| 创建 Chapter4-5 占位 | 各章节占位组件 |
| 创建纸纹理 SVG | `public/assets/paper-noise.svg` |
| 创建建筑剪影 SVG | `public/assets/silhouette-bg.svg` |
| 复制分析数据到 `public/data/` | chapter1-5 JSON + GeoJSON |
| 生成 Chapter1 时序数据 + 朝代分组地图点集 | `data/output/chapter1/` |
| 补充 Chapter2 河流距离/高程分布统计 | `data/output/chapter2/spatial_summary.json` |
| 导出全量建筑 GeoJSON（前端地图用） | `data/output/buildings_points.geojson` |
| **构建成功**：0 错误，2.05s，代码分割完整 | `dist/` |
| **开发服务器启动**：http://localhost:5173 | 可运行 |

**战略研究完成**（scrollytelling + 地图可视化 + 竞赛策略）：
- 确认 GSAP ScrollTrigger > Scrollama（scrub 连续绑定 vs 离散触发）
- 确认 Lenis 平滑滚动一行代码提升体感
- 确认纸纹理 + 水墨 SVG filter + 印章动画为中国风三大点睛之笔
- 确认不换 Svelte（时间不够）、不做全 3D（与长卷美学不符）、不用 ECharts
- 确认 Mapbox 自定义浅色底图方案（`#EDE6D3` 底色 + 藏蓝水系）

### 2026-04-15 — 数据管线 + 统计分析基本完成

| 事项 | 产出 |
|------|------|
| 重写 `02_data_enrichment.py`（合并人工审核 + 建材推断 + SHP 坐标匹配 + 栅格采样 + 气候分区） | `analysis/02_data_enrichment.py` |
| 合并 `classified_manual_review.csv`（380 条人工审核结果） | 排除 83 条 → 874→861 座最终数据 |
| SHP 坐标匹配：871/872 完全匹配（99.9%） | `data/processed/buildings.csv` |
| 建材推断（规则引擎）：砖木构 587、木构 145、石构 114、土构 15 | `material` 字段 |
| 栅格采样：DEM 海拔 + WorldClim Bio1 温度 + Bio12 降水 | `elevation/temperature/precipitation` 字段 |
| 气候分区（K-means K=5）：湿热 410、温带季风 342、干旱半干旱 71、温润 38 | `climate_zone` 字段 |
| 导出最终数据集：`buildings.csv`（861 条 26 列）+ `buildings.geojson` | `data/processed/` |
| 空间分析（Hexbin + Moran's I + GWR）已有基础 | `data/output/chapter2/` |
| ECDF 生存概率（按材质×气候分组） | `data/output/chapter3/ecdf_analysis.json` |
| 桑基图数据（朝代→类型→建材→气候） | `data/output/chapter4/sankey_data.json` |
| 风险指数 + 风险地图 | `data/output/chapter5/risk_map.geojson` |

### 2026-04-15 — 排除逻辑修复 + 权重分类器合并

| 事项 | 产出 |
|------|------|
| 白名单升级为元组格式（词, 预分类类型） | `constants.py` |
| 文庙/武庙/岳庙/城隍庙→官府，观星台/观象台→官府 | 133 条白名单救回 |
| TYPE_RULES 升级为权重字典（桥梁10/皇宫8/官府6/民居5） | 权重评分分类器 |
| 扩充民居关键词（第/庄/堡/寨/里/巷/坊/街等） | 从「权重版本1」合并 |
| 冲突检测（top1-top2≤2 → 待审核） | `01_data_cleaning.py` |
| 保留 957 条（原 824 条），待审核 380 条 | 人工审核后 → 874→861 |
| 使用 `fully_classified` 宽松口径（保留古建筑群/园林归民居） | 审核指导 |

### 2026-04-15 — 项目规划修正

| 事项 | 产出 |
|------|------|
| 补充赛事时间节点（北京市赛 4/30 截止） | `CLAUDE.md` |
| 排除范围扩充帝王陵寝 | `CLAUDE.md` |
| 配色确定方案二「古纸暖金」 | `CLAUDE.md 视觉规范` |
| 修正生存分析说明（年龄分布替代 KM） | `CLAUDE.md` |
| 补充交付物清单 | `CLAUDE.md` |

### 2026-04-13 — 项目初始化

| 事项 | 产出 |
|------|------|
| 重写 CLAUDE.md 项目指南 | `CLAUDE.md` |
| 创建目录骨架 | 各目录 `.gitkeep` |
| 创建 analysis/requirements.txt | Python 依赖 |
| 创建 frontend/package.json | Node 依赖 |

---

## 最终数据概览

```
核心数据集: 861 座古建筑
├── 类型: 民居 408 (47.4%) | 官府 308 (35.8%) | 桥梁 115 (13.4%) | 皇宫 30 (3.5%)
├── 建材: 砖木构 587 (68.2%) | 木构 145 (16.8%) | 石构 114 (13.2%) | 土构 15 (1.7%)
├── 气候: 湿热 410 (47.6%) | 温带季风 342 (39.7%) | 干旱半干旱 71 (8.2%) | 温润 38 (4.4%)
├── 朝代: 明 365 | 清 345 | 元 47 | 宋 37 | 金 14 | 唐 9 | ...
├── 坐标: SHP精确 871 (99.9%) | 省份近似 1
├── 海拔: 均值 ~300m
├── 温度: 均值 ~15℃
└── 降水: 均值 ~1100mm
```

---

## 前端架构

```
frontend/
├── index.html                  — 入口（字体预加载 + Mapbox CSS）
├── vite.config.ts              — Vite 配置（代码分割: react/d3/gsap/mapbox 独立 chunk）
├── tsconfig.json
├── package.json                — React 18 + GSAP 3 + Lenis + Mapbox GL 3 + D3 v7
├── public/
│   ├── assets/
│   │   ├── paper-noise.svg     — 纸纹理（CSS noise overlay）
│   │   └── silhouette-bg.svg   — 建筑剪影（封面背景）
│   └── data/                   — 分析输出 JSON（chapter1-5 + GeoJSON）
└── src/
    ├── main.tsx                — GSAP 注册 + Lenis 平滑滚动集成
    ├── App.tsx                 — 懒加载各章节 + 进度条 + 章节导航
    ├── styles/
    │   ├── variables.css       — 古纸暖金配色变量（60+ 变量）
    │   └── global.css          — 全局样式 + 纸纹理 + 印章 + 动画
    ├── components/
    │   └── ui/
    │       ├── ProgressBar.tsx — 顶部渐变进度条
    │       ├── ChapterNav.tsx  — 右侧浮层章节导航点
    │       └── LoadingScreen.tsx— 加载屏（逐字动画 + 淡出）
    └── chapters/
        ├── Cover.tsx           — ✅ 封面（长卷展开 + 数字 + 剪影 + 审图号）
        ├── Chapter1.tsx        — ✅ 时间的沉淀（D3 柱状图 + GSAP sticky scroll）
        ├── Chapter2.tsx        — ✅ 山河的选择（Mapbox 热力图/Hexbin/聚类+缓冲区解析）
        ├── Chapter3.tsx        — ✅ 材料的博弈（D3 ECDF 曲线动画 + 气候建材热力矩阵）
        ├── Chapter4.tsx        — ✅ 权力的印记（Mapbox 类型聚焦飞行动画 + D3 桑基图）
        ├── Chapter5.tsx        — ✅ 守护的未来（交互式风险气泡地图 + 统计面板）
        ├── ChapterPlaceholder.tsx
        └── Epilogue.tsx        — ✅ 后记 + 数据来源 + 审图号
```

---

## 下一步计划（按国奖评分维度优先级）

### P0 · 艺术性 + 流畅性（最高权重）
- [x] Chapter1：Mapbox 地图原生滤镜应用 + 建筑点按朝代点亮/消失/灭绝动画
- [x] Chapter2：Mapbox 本地水系叠加 + Hexbin 热力图/聚类中心地图联动
- [ ] 封面增强：Midjourney 水墨背景视频 / 建筑剪影粒子分解动画
- [x] 章节过渡：独立横向分割组件 + 章节号浮现动画 (GSAP)
- [ ] 上传 Figma → Google Stitch 精修 → 回传实现

### P1 · 科学性（中权重）
- [x] Chapter3：D3 ECDF 曲线逐线绘制（木构/石构/砖木构）与建筑名称悬浮提示
- [x] Chapter3：气候区 × 建材交叉分析色块矩阵（样本量与预估年龄）

### P2 · 完整性（中权重）
- [x] Chapter4：D3 桑基图 + 流动动画
- [x] Chapter5：Mapbox 风险气泡地图 + 保护建议卡片
- [x] 全局打磨：响应式字体缩放、章节过渡动画、统一样式与间距

### P3 · 部署
- [ ] Docker 容器化
- [ ] Nginx + HTTPS
- [ ] 演示视频录制（≤10 分钟）

---

## 当前产出文件清单

```
data/processed/
├── raw_heritage.csv              # 5066 条，八批国保全量
├── filtered_buildings.csv        # 957 条，已筛选古建筑（含白名单保护）
├── classified_buildings.csv      # 957 条，含自动分类结果
├── classified_manual_review.csv  # 380 条，已人工填写审核结果
├── manual_review.csv             # 380 条，原始待审核文件
├── buildings.csv                 # 861 条 26 列，最终核心数据集
├── buildings.geojson             # GeoJSON 版本
└── data_quality_report.json      # 数据质量报告

data/output/
├── buildings_points.geojson      # 前端地图用 GeoJSON
├── chapter1/
│   ├── timeline.json             # 朝代时序统计
│   └── dynasty_points.json       # 按朝代分组的建筑点集
├── chapter2/
│   ├── hexbin_gwr.geojson        # Hexbin + GWR 结果
│   └── spatial_summary.json      # 空间分析汇总（Moran's I + 河流距离 + 高程分布）
├── chapter3/
│   └── ecdf_analysis.json        # ECDF 生存概率（按材质×气候分组）
├── chapter4/
│   └── sankey_data.json          # 桑基图数据（朝代→类型→建材→气候）
└── chapter5/
    ├── risk_map.geojson          # 风险指数地图
    └── risk_summary.json         # 风险汇总统计

analysis/
├── 01_data_cleaning.py           # 步骤 1.1-1.5（权重评分版）
├── 02_data_enrichment.py         # 步骤 1.5b-1.9（合并审核+建材+坐标+气候）
└── utils/
    ├── __init__.py
    ├── constants.py              # 朝代映射、排除词、白名单、权重分类规则
    └── dynasty.py                # 朝代标准化函数

frontend/
├── package.json                  # React 18 + GSAP 3 + Lenis + Mapbox GL 3 + D3 v7
├── vite.config.ts
├── index.html
├── tsconfig.json
├── public/assets/                # SVG 纸纹理、建筑剪影
├── public/data/                  # 分析输出 JSON
└── src/                          # 源码（见前端架构图）
```
