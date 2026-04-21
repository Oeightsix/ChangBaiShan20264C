# Progress Log（完整对话变更纪要）

更新时间：2026-04-21  
执行人：Codex  
覆盖范围：本聊天线程内提出并已落地的变更（含后续重构、迁移、清理、规则化）

---

## 0. 说明

1. 本文档按“对话需求 -> 实际落地”记录，不写空泛总结。
2. 以当前仓库可核对到的文件为主，必要时补充历史路径/重命名关系。
3. 若某项在对话中要求过、但当前仓库仅保留了重构后结果，则记录最终落地形态。

---

## 1. 按对话时间线的详细变更

## 阶段 A：项目理解与数据审计（早期轮次）

### A1. 阅读项目关键文档与审计资料

- 动作：
1. 聚焦读取审计与规划相关内容，用于后续数据与前端改造基线。
2. 规划文档统一后，关键文件路径固定到 `docs/planning/`。
- 结果：
1. 形成以 `design.md + project-plan-v4.md` 为核心约束的执行路径。
2. 后续所有视觉、交互、章节结构均按该路径推进。

### A2. 输出图片采集需求（多轮细化）

- 动作：
1. 给出“需要搜哪些图、每张图做什么”的分章要求。
2. 将图片要求细化到内容粒度（主图/细节图/文献图/平面图）。
3. 明确质量门槛（分辨率、授权、水印、构图、色调）。
- 结果：
1. 图片采集标准进入后续执行。
2. 后续素材接入与筛选严格按该标准进行。

### A3. 扫描目录判断除图片外是否缺数据

- 动作：
1. 审核 `data/` 下核心章节数据是否满足规划。
2. 对“规划要求字段 vs 现有字段”进行缺口识别。
- 结果：
1. 锁定需优先修复的关键数据：官署等级、宫殿中轴、桥梁细节、传承关系。

---

## 阶段 B：数据规范化与 JSON 化

### B1. 修复 JSON 合法性

- 用户要求：修复 `scientists.json`、`books.json`。
- 落地文件：
1. `data/scientists.json`
2. `data/books.json`
- 当前验证（2026-04-21）：
1. 两文件均可被 `ConvertFrom-Json` 正常解析。

### B2. 第二/三/四章关键数据 CSV -> JSON

- 用户要求：三份关键数据按方案转为 JSON。
- 落地文件：
1. `data/chapter2_yamen_hierarchy.json`
2. `data/chapter3_palace_axis.json`
3. `data/chapter4_bridges_detail.json`
- 同步到前端静态数据目录：
1. `frontend/public/data/chapter2_yamen_hierarchy.json`
2. `frontend/public/data/chapter3_palace_axis.json`
3. `frontend/public/data/chapter4_bridges_detail.json`
- 当前验证（2026-04-21）：
1. 三文件均可被 `ConvertFrom-Json` 正常解析。

### B3. 规划适配审查

- 动作：
1. 对照 `project-plan-v4` 检查现有数据是否支撑章节主视觉。
2. 优先保证第 2/3/4 章核心可视化数据可直接读取。
- 结果：
1. 三份章节核心 JSON 已落地并可用于前端渲染。

---

## 阶段 C：目录治理与文件重命名

### C1. 清理与当前方案无关文件（按用户确认执行）

- 动作：
1. 先列清单，后按确认执行清理与归档。
2. 清理根目录散落文档，统一归档到 `docs/` 体系。

### C2. `数据` 与 `data` 融合

- 动作：
1. 统一仅保留 `data/`，避免双目录并行。
2. 相关规则写入 `.gitignore` 与文档说明。

### C3. 顶层文档结构重组（已落地）

- 新目录：
1. `docs/planning`
2. `docs/reports`
3. `docs/competition`

- 关键迁移/重命名：
1. `规划方案v4.md` -> `docs/planning/project-plan-v4.md`
2. `design.md` -> `docs/planning/design.md`
3. `progress.md` -> `docs/reports/progress.md`
4. `frontend/variant-c-museum-catalog.html` -> `frontend/references/variant-c-museum-catalog.html`
5. `frontend/dev-server.log` -> `frontend/audit/logs/dev-server.log`

- 竞赛资料目录标准化（原“文档”目录迁移）：
1. `01-project-summary-template-2026.docx`
2. `02-ai-tools-template-2026.docx`
3. `4c2026-national-notice.md/.pdf`
4. `4c2026-beijing-notice.md/.pdf`
5. `registration-form.pdf`
6. `copyright-declaration.pdf`

### C4. 脚本命名优化

- 变更：
1. `analysis/_dedup_recall.py` -> `analysis/dedup_recall.py`
2. `analysis/01b_cleanup.py` -> `analysis/01b_data_cleanup.py`

- 同步修改：
1. 脚本内部路径说明与调用注释。
2. `analysis/dedup_recall.py` 根路径解析改为相对仓库结构。

### C5. 根目录索引完善

- 新增：
1. `README.md`（目录结构、命名约定、关键文档入口）

---

## 阶段 D：前端整体重构（variant-c 视觉语言）

### D1. 设计 token 与字体系统接入

- 目标：全站套用 variant-c 语言与 `design.md` token。
- 主要落地：
1. `frontend/src/styles/variables.css`
2. `frontend/src/styles/global.css`
3. `frontend/index.html`（Google Fonts：Noto Serif SC / Noto Sans SC / Playfair Display）

### D2. 全局布局改造

- 已实现：
1. `museum-header` 作为全局 Layout（常规模式）。
2. 移除左侧常驻 sidebar 的运行时依赖（旧文件保留但不作为主入口）。
3. `⌘K / Ctrl+K` 命令面板替代常驻导航。
- 关键文件：
1. `frontend/src/components/platform/PlatformLayout.tsx`
2. `frontend/src/components/platform/CommandPalette.tsx`

### D3. 路由与模式

- 保留并扩展路由结构：
1. `/platform`（常规模式）
2. `/present`（答辩模式）
3. `/platform/chapters/:pageSlug`（六章 slug 路由）
- 关键文件：
1. `frontend/src/App.tsx`
2. `frontend/src/content/platformSite.ts`
3. `frontend/src/utils/routeMode.ts`

### D4. 六章 slug 固化（未变）

1. `millennial-wood-stone`
2. `dwelling-wisdom`
3. `governance-order`
4. `ritual-apex`
5. `engineering-ingenuity`
6. `craft-tradition`

---

## 阶段 E：首页与章节主视觉实现

### E1. 首页（Hero + Filmstrip）

- 已落地能力：
1. Hero 区主视觉（含紫禁城语义表达与入场动画）。
2. Filmstrip 六章入口接入真实路由。
3. Filmstrip 支持横向拖拽与 hover 轻微变色。
4. 首页不放图表，不加弹窗/加载动画/滚动提示箭头/社交按钮。
- 关键文件：
1. `frontend/src/pages/PlatformHomePage.tsx`
2. `frontend/src/styles/platform-shell.css`

### E2. 章节结构统一

- 已采用四段式结构：
1. museum wall label
2. signature visual
3. essay
4. artifact spotlight
- 关键文件：
1. `frontend/src/chapters/ThemeChapterFrame.tsx`
2. `frontend/src/pages/PlatformArticlePage.tsx`

### E3. 六章主视觉组件（按规划落地）

1. 序章时空长卷：`frontend/src/components/visualizations/TemporalPanorama.tsx`
2. 居·5x5 矩阵：`frontend/src/components/visualizations/ResidenceClimateMatrix.tsx`
3. 居·辅助图：`frontend/src/components/visualizations/ResidenceAuxCharts.tsx`
4. 政·等级展开轴：`frontend/src/components/visualizations/YamenHierarchyAxis.tsx`
5. 极·中轴长卷：`frontend/src/components/visualizations/PalaceAxisScroll.tsx`
6. 跨·双联动图：`frontend/src/components/visualizations/BridgeEvolutionLinked.tsx`
7. 传·知识网络：`frontend/src/components/visualizations/TraditionKnowledgeNetwork.tsx`

---

## 阶段 F：图片资产筛选与接入

### F1. 图片库建立与分类

- 目录：
1. `frontend/public/images/hero`
2. `frontend/public/images/dwelling`
3. `frontend/public/images/government`
4. `frontend/public/images/palace`
5. `frontend/public/images/bridge`
6. `frontend/public/images/craft`
7. `frontend/public/images/source-assets`

### F2. 接入策略

- 首页：
1. Hero 增加实景底图叠层。
2. Filmstrip 六章入口加入对应缩略图。
- 章节页：
1. Artifact 区改为“优先图片 + 缺失回退 SVG”。
2. 图片统一使用懒加载参数（`loading="lazy"`、`decoding="async"`）。

### F3. 质量问题识别与整改建议（已记录）

1. 部分文件扩展名与真实编码不一致。
2. 部分素材存在水印风险。
3. 部分素材分辨率偏低，不适合大幅展示。
4. 已在进展记录中给出替换与统一转码建议。

---

## 阶段 G：规则化与治理文件

### G1. 新建项目统一规则文件（本轮新增）

- 新增文件：
1. `docs/planning/project-rules.md`

- 内容覆盖：
1. 项目范围与主题边界
2. 技术与组件禁用项
3. 视觉 token 与字体规范
4. 动画时长与交互硬约束
5. 路由、布局与 `/present` 规则
6. 六章主视觉硬约束
7. 数据、图片、性能、验收清单

### G2. README 同步

- 更新文件：
1. `README.md`
- 新增关键文档入口：
1. `docs/planning/project-rules.md`

---

## 2. 执行验证记录

### 2.1 JSON 合法性验证（2026-04-21）

已通过解析：

1. `data/scientists.json`
2. `data/books.json`
3. `data/chapter2_yamen_hierarchy.json`
4. `data/chapter3_palace_axis.json`
5. `data/chapter4_bridges_detail.json`

### 2.2 前端构建验证（2026-04-21）

- 命令：`npm run build`（目录：`frontend/`）
- 结果：构建成功（TypeScript + Vite 通过，产物输出至 `frontend/dist/`）

---

## 3. 当前仓库关键状态（截至本次更新）

1. 目录结构已统一为 `docs/ + data/ + frontend/ + analysis/` 主干。
2. 规划、设计、规则三份核心文档已齐：
3. `docs/planning/project-plan-v4.md`
4. `docs/planning/design.md`
5. `docs/planning/project-rules.md`
6. 前端已具备 `/platform` 与 `/present` 两种入口模式。
7. 六章主视觉组件和关键 JSON 数据均已在仓库可见。

---

## 4. 后续建议（非本次强制）

1. 增加自动化规则检查（动画时长、色值来源、禁用组件）。
2. 建立 `images_manifest.json`（版权、来源、章节位、可商用状态）。
3. 对首页与六章首屏做固定机位截图归档，便于最终答辩材料统一。
