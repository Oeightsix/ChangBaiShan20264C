# 筑迹千年（ChangBaiShan20264C）

「筑迹千年」是一个面向 1911 年前中国古建筑成就的数字叙事项目，当前以 React 前端为主，围绕六章内容进行可视化表达：

- 序：千年木石
- 居：栖居之智
- 政：治理之序
- 极：礼制之巅
- 跨：工程之巧
- 传：营造之道

---

## 1. 项目现状（快速了解）

- 前端主入口：`/platform`
- 演示模式入口：`/present`
- 当前无独立后端服务（`backend/` 仅保留占位目录）
- 核心数据分两层：
  - 原始与加工数据：`data/`
  - 前端运行时数据：`frontend/public/data/`

---

## 2. 目录结构

```text
.
├─ analysis/                  # 数据清洗、增强、空间分析脚本（Python）
├─ archive/                   # 历史归档
├─ backend/                   # 后端预留（当前仅占位）
├─ data/                      # 数据总仓（source_assets / processed / output / chapter*.json）
├─ docs/
│  ├─ competition/            # 赛事通知与申报材料
│  ├─ planning/               # 方案、设计规范、项目规则
│  └─ reports/                # 进展报告
├─ frontend/                  # React + Vite 前端
│  ├─ public/
│  │  ├─ data/                # 前端读取的数据（/data/*）
│  │  └─ images/              # 章节图片素材
│  ├─ src/
│  │  ├─ chapters/            # 六章页面装配
│  │  ├─ components/          # 布局、UI、可视化组件
│  │  ├─ pages/               # 路由页面
│  │  ├─ styles/              # 样式系统
│  │  └─ utils/               # 数据加载与工具函数
│  └─ references/             # 视觉参考原型（HTML）
├─ .gitignore
└─ README.md
```

---

## 3. 技术栈

### 前端

- React 18
- React Router 6
- Vite 5
- TypeScript 5
- D3 / Scrollama / GSAP / Lenis / Mapbox GL（按章节使用）

### 数据分析

- Python（见 `analysis/requirements.txt`）
- pandas / geopandas / rasterio / pysal / mgwr / lifelines 等

---

## 4. 本地运行（前端）

### 4.1 环境要求

- Node.js 18+（建议 20+）
- npm 9+

### 4.2 安装与启动

```powershell
cd frontend
npm install
npm run dev
```

默认访问：

- `http://localhost:5173/platform`（主站入口）
- `http://localhost:5173/present`（演示模式）

### 4.3 构建与预览

```powershell
cd frontend
npm run build
npm run preview
```

---

## 5. 路由说明（当前实现）

- `/`、`/home` 会重定向到 `/platform`
- `/platform`：首页
- `/platform/:pageSlug`：章节文章页
- `/platform/chapters`：重定向到 `/platform`（目录页已移除）
- `/present`：全屏演示模式（隐藏部分全局 UI）

六章 `pageSlug`：

- `millennial-wood-stone`
- `dwelling-wisdom`
- `governance-order`
- `ritual-apex`
- `engineering-ingenuity`
- `craft-tradition`

---

## 6. 数据说明

### 6.1 关键章节数据（仓库主数据）

- `data/chapter2_yamen_hierarchy.json`
- `data/chapter3_palace_axis.json`
- `data/chapter4_bridges_detail.json`
- `data/books.json`
- `data/scientists.json`

### 6.2 前端运行时数据位置

前端通过 `fetch('/data/...')` 读取，实际文件位于：

- `frontend/public/data/`

例如：

- `/data/buildings_points.geojson` -> `frontend/public/data/buildings_points.geojson`
- `/data/chapter3_palace_axis.json` -> `frontend/public/data/chapter3_palace_axis.json`

### 6.3 数据同步（手动）

当你更新 `data/` 下关键 JSON 后，请同步到 `frontend/public/data/`。

PowerShell 示例：

```powershell
Copy-Item ..\data\chapter2_yamen_hierarchy.json .\frontend\public\data\chapter2_yamen_hierarchy.json -Force
Copy-Item ..\data\chapter3_palace_axis.json .\frontend\public\data\chapter3_palace_axis.json -Force
Copy-Item ..\data\chapter4_bridges_detail.json .\frontend\public\data\chapter4_bridges_detail.json -Force
Copy-Item ..\data\books.json .\frontend\public\data\chapter9\books.json -Force
Copy-Item ..\data\scientists.json .\frontend\public\data\chapter8\scientists.json -Force
```

---

## 7. 可视化组件地图（核心）

位于 `frontend/src/components/visualizations/`：

- `TemporalPanorama.tsx`：序章时空泳道
- `ResidenceClimateMatrix.tsx`：居章节矩阵主视觉
- `ResidenceAuxCharts.tsx`：居章节辅助图
- `YamenHierarchyAxis.tsx`：政章节衙署等级轴
- `PalaceAxisScroll.tsx`：极章节中轴长卷
- `PalaceAxisAdvancedCharts.tsx`：极章节辅助图组
- `BridgeEvolutionLinked.tsx`：跨章节联动图
- `TraditionKnowledgeNetwork.tsx`：传章节知识网络

---

## 8. 规范文档（开发前必读）

- 项目方案：[docs/planning/project-plan-v4.md](docs/planning/project-plan-v4.md)
- 视觉规范：[docs/planning/design.md](docs/planning/design.md)
- 项目规则：[docs/planning/project-rules.md](docs/planning/project-rules.md)
- 项目进展：[docs/reports/progress.md](docs/reports/progress.md)

---

## 9. 常见问题

### 9.1 页面打开空白或数据不显示

- 先确认 `frontend/public/data/` 下对应文件是否存在。
- 再确认 `dataLoader.ts` 中路径与文件名一致。

### 9.2 链接显示可跳转但点击不跳

- 首页 filmstrip 采用拖拽与点击共存逻辑；
- 若发生“拖拽误判”，检查 pointer 事件阈值与 `preventDefault` 逻辑。

### 9.3 修改了 `data/*.json` 但页面没变化

- 前端读取的是 `frontend/public/data/`，不是根目录 `data/`；
- 同步文件后刷新页面（必要时清缓存）再验证。

---

## 10. 协作约定（简版）

- 文档统一放在 `docs/` 三层：
  - `planning` / `reports` / `competition`
- 提交前至少检查：
  - 路由可达
  - 关键数据可加载
  - 六章入口可跳转
- 进展与大改动写入：
  - `docs/reports/progress.md`

---

## 11. License

当前仓库未单独声明开源许可证。若用于公开发布，请补充 `LICENSE` 文件并统一素材版权说明。
