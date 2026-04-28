# 项目进展总记录（完整倒序）

> 生成时间：2026-04-23  
> 记录范围：仓库自初始提交（2026-04-11）至当前工作区状态  
> 记录原则：最新变更在前；覆盖 Git 拉取/合并、前端界面、数据、目录、方案与规则

---

## 最新追加（2026-04-28 · 博物馆入口大屏首屏完整性重构）

### 日期
- 2026-04-28

### 改动目标
- 修正 `/platform/museum` 入口大屏首屏仍然裁切的问题。
- 放弃“三列各三行”的挤压式布局，改为更适合首屏展示的六图结构。
- 确保关系弦图、力导星座、词云图在面板内部完整可见。

### 核心文件
- `frontend/src/components/big-screen/BigScreenDashboard.tsx`
- `frontend/src/styles/app-shell.css`
- `frontend/src/pages/PlatformMuseumPage.tsx`
- `frontend/src/styles/platform-shell.css`

### 实现内容
- 左列改为两图：`时空地形 Mesh`、`关系无向弦图`。
- 中列改为两图：`古建筑数据星球`、`全库语义词云图`。
- 右列改为两图：`极坐标完整度矩阵`、`知识力导星座`。
- 删除首屏中的第三行压缩面板，避免弦图和星座图被面板高度裁切。
- 中央星球 SVG 从裁切式 `slice` 改回 `meet`，防止节点被放大到溢出画面。
- 大屏在常规视口下保持 `100svh` 固定首屏；低高度视口保留最小高度与滚动兜底。

### 验证结果
- 大屏相关局部 TypeScript 检查通过。
- `frontend` 执行 `npm run build`：通过。
- 构建仍保留既有提示：`/images/hero/hero_mist.png` 运行时引用提示、chunk 体积提示、vendor/react circular chunk 提示。

---

## 最新追加（2026-04-28 · 博物馆入口大屏真实数据摘要与词云补强）

### 日期
- 2026-04-28

### 改动目标
- 将 `/platform/museum` 入口大屏从“图形拼接”进一步推进为有真实数据摘要的数据可视化大屏。
- 修复底部三块图表在视口底部被裁切、被 footer 压住的问题。
- 增加真正可读的词云图，并继续避免与后续章节主装置重复。

### 核心文件
- `frontend/src/components/big-screen/BigScreenDashboard.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 每个图表面板新增数据摘要条，直接读取本地 JSON/GeoJSON 数据仓的运行时数据：
  - Mesh：建筑样本数、平均海拔、平均降水、高频类型。
  - 弦图：关系边、著作、人物、术语。
  - 时间流 + 词云：时间段、累计记录、词云词元、高频词。
  - 桥梁散点：桥梁样本、最大跨径、平均长度。
  - 极坐标矩阵：字段数、章节数、档案完整率、Top 省域。
  - 力导星座：节点池、关系边、技术标签。
  - 雷达矩阵 + 素材环：建筑类型、素材就绪率、章节数。
- 词云从纯粒子云升级为可读文字词云，词元来自档案、术语、著作、关系等现有数据源。
- 大屏主区、面板、SVG、复合图容器统一增加 `min-height: 0` 与 `overflow: hidden`，压实底部裁切问题。
- 大屏布局压缩为更稳的 `74px / 1fr / 42px` 三段式，降低 footer 对底部图表的挤压。

### 验证结果
- 大屏相关局部 TypeScript 检查通过。
- `frontend` 执行 `npm run build`：通过。
- 构建仍保留既有提示：`/images/hero/hero_mist.png` 运行时引用提示、chunk 体积提示、vendor/react circular chunk 提示。

---

## 最新追加（2026-04-28 · 博物馆入口大屏标题与整屏适配修正）

### 日期
- 2026-04-28

### 改动目标
- 修复 `/platform/museum` 大屏底部显示不完整的问题。
- 去掉 museum 路由外层的 `Museum Catalog Interface · 2026 4C / 筑迹千年` 平台标题条和右下角浮动工具，保证入口页就是一个完整数据大屏。
- 在保留高级图表拼接的基础上，补回必要图表标题、顶部六模块说明与图表交互提示。

### 核心文件
- `frontend/src/components/big-screen/BigScreenDashboard.tsx`
- `frontend/src/components/platform/PlatformLayout.tsx`
- `frontend/src/pages/PlatformMuseumPage.tsx`
- `frontend/src/styles/app-shell.css`
- `frontend/src/styles/platform-shell.css`

### 实现内容
- museum 路由新增 `platform-shell--museum / platform-body--museum`，外层头部和浮动问答工具不再渲染。
- `PlatformMuseumPage` 改为真正 `100svh` 容器，移除按导航高度扣减造成的底部裁切。
- 大屏改为 `header / main / footer` 三段式 `100%` 布局，图表主区使用 `minmax(0, 1fr)`，避免底部图表被挤出。
- 顶部六个点击模块增加可见文字：数据总览、主样本、档案覆盖、语义索引、素材审阅、装配画像。
- 各图表面板增加标题、副标题、点击/自动轮播状态和简短交互提示。
- 底部模型坞增加可见标签，进入按钮改为可读的“进入 3D 博物馆”。
- 去掉大屏顶部/底部偏黄色底色，统一为浅蓝白数据大屏背景。

### 验证结果
- 大屏相关局部 TypeScript 检查通过。
- `frontend` 执行 `npm run build`：通过。
- 构建仍保留既有提示：`/images/hero/hero_mist.png` 运行时引用提示、chunk 体积提示、vendor/react circular chunk 提示。

---

## 最新追加（2026-04-28 · 博物馆入口高级多图表大屏增强）

### 日期
- 2026-04-28

### 改动目标
- 将 `/platform/museum` 进入 3D 博物馆之前的入口页，进一步改成浅色多图表数据可视化大屏。
- 页面可见层继续避免“证据 / 解释链 / 解释 / 说明”等口径，尽量保持无正文文字。
- 增强图表模型的高级感与多样性，避免只是普通统计卡片拼接。

### 核心文件
- `frontend/src/components/big-screen/BigScreenDashboard.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 新增无文字语义粒子云 `SemanticParticleCloud`：从档案、术语、著作、关系语料 token 生成 pack cloud 粒子群，用图形表达词云权重，不在画面上显示词语文字。
- 新增多维雷达小矩阵 `RadarGlyphMatrix`：按建筑类型聚合主样本，使用海拔、降水、温度、材料多样性、时间位置、空间离散度生成雷达 glyph。
- 入口大屏现在组合展示：3D Mesh 地形面、无向弦图、时序流图、无文字语义云、中心数据球、等距三维散点、极坐标矩阵、力导关系星座、雷达 glyph、状态环。
- 左下展板改为 `Stream + Cloud` 复合图；右下展板改为 `Radar + Rings` 复合图。
- 补充浅色大屏样式：复合图栅格、粒子云 hover、雷达 glyph 线框与轻投影。

### 验证结果
- 大屏局部 TypeScript 检查通过。
- 检索 `frontend/src/components/big-screen`：未发现“证据 / 解释链 / Evidence / 解释 / 说明”禁用口径。
- `frontend` 执行 `npm run build`：通过。
- 构建仍保留既有提示：`/images/hero/hero_mist.png` 运行时引用提示、chunk 体积提示、vendor/react circular chunk 提示。

---

## 最新追加（2026-04-28 · 博物馆入口数据图形大屏重构）

### 日期
- 2026-04-28

### 改动目标
- 修正 `/platform/museum` 入口大屏的项目定位与文案，不再出现旧地域口径。
- 避免入口页重复后续章节的等高线、矩阵、知识网络、3D Mesh、河流管线、雷达等章节主装置。
- 将入口页改为纯 Light 数据图形拼接大屏：中央球形数据装置、左右图形面板、底部模型坞、少量必要标题与数值标签。
- 修复入口大屏中看起来像按钮但缺少明确交互反馈的问题。

### 核心文件
- `frontend/src/components/big-screen/BigScreenDashboard.tsx`
- `frontend/src/components/big-screen/data/modelRegistry.ts`
- `frontend/src/components/big-screen/data/transforms.ts`
- `frontend/src/styles/app-shell.css`
- `frontend/package.json`
- `frontend/package-lock.json`
- `package-lock.json`
- `artwork-3D-museum/src/components/ui/PanoramaDashboard.tsx`
- `frontend/public/museum/index.html`
- `frontend/public/museum/assets/*`

### 实现内容
- 入口大屏标题统一为“筑迹千年 · 中国古建筑数字瞻览台”，副标题改为 `PRE-1911 CHINESE ARCHITECTURE DATA ATLAS`。
- 移除入口页所有“证据 / 解释链 / Evidence / 解释 / 说明”口径，删除大段文字焦点面板，只保留数据图形与少量标签。
- 顶部导航、底部模型坞、面板、自动轮播按钮全部改为可点击按钮或带明确点击反馈的交互区。
- 数据挖掘范围从主样本、档案、传章语料扩展到构造词典、斗拱构件、屋顶等级、衙署游览、宫殿事件、全球宫殿、宫殿对照、桥梁施工、桥型、藏品图像等现有 JSON 小库。
- 删除入口大屏目录中未挂载且会与章节内容重复的旧模型组件：弦图、力导网络、3D Mesh、河流管线、雷达、衙署时序、旧词云。
- 3D 博物馆子项目备用 `PanoramaDashboard` 改为 Light 模式与“数据总览”口径，避免直接打开 `/museum/index.html` 时出现暗黑假大屏。
- 更新前端包名与 lockfile 名称，移除包元数据中的旧仓库名口径。
- 清理并重新覆盖 `frontend/public/museum/assets`，避免旧构建产物残留错误文案。

### 验证结果
- `frontend` 执行 `npm run build`：通过（仍存在既有 `/images/hero/hero_mist.png` 运行时引用提示、chunk 体积提示与 circular chunk 提示）。
- `artwork-3D-museum` 执行 `npm run build`：通过（仍存在既有 `three-stdlib/lottie.js eval` 与 chunk 体积提示）。
- 新增读取的 10 个 JSON 数据文件均通过 `JSON.parse` 校验。
- 检索 `frontend/src/components/big-screen`、`artwork-3D-museum/src/components/ui/PanoramaDashboard.tsx` 与 `frontend/public/museum`：未发现“证据 / 解释链 / Evidence / 解释 / 说明”入口页禁用口径。

### 待补项
- 当前入口大屏已改为数据图形拼接风格，后续可继续按参考图微调面板比例、线条粗细与中央球形装置的 3D 质感。
- 若后续继续扩充数据，应优先补“装置就绪数据”，而不是在入口页增加更多图表。

---

## 最新追加（2026-04-24 · 传章知识图谱 v2 数据骨架）

### 日期
- 2026-04-24

### 改动目标
- 将传章知识网络从“平铺关系边”升级为可支撑历史切片、结构解剖与证据面板的 v2 数据骨架。
- 保留现有前端可读字段，新增需要人工复核与补证据的空字段。

### 核心文件
- `frontend/public/data/chapter5_relations.json`
- `frontend/public/data/scientists.json`
- `frontend/public/data/books.json`
- `frontend/src/types/data.ts`
- `frontend/src/components/visualizations/TraditionKnowledgeNetwork.tsx`
- `docs/reports/数据说明.md`
- `docs/reports/knowledge-network-data-requirements.md`

### 实现内容
- `chapter5_relations.json` 收敛为 Lite Schema，119 条关系保留 `id / source_id / source_type / target_id / target_type / relation_type / description`。
- `scientists.json` 36 位人物移除旧知识图谱空壳，只保留人物主表字段。
- `books.json` 91 部著作移除旧知识图谱空壳，只保留著作主表字段。
- TypeScript 数据类型同步收敛，图谱组件改为从基础关系文本推断分组。
- 数据补录要求文档同步改为 Lite Schema，不再要求视觉、图片、叙事、复核字段。

### 验证结果
- 三张运行时 JSON 已通过 `JSON.parse` 校验。
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

### 待补项
- 后续只需补充关系事实或主表缺漏；图片、卷目、视觉权重以后单独扩展，不塞回当前三张主表。

---

## 最新追加（2026-04-24 · 传章人工补录入口收拢）

### 日期
- 2026-04-24

### 改动目标
- 解决传章数据分散、人工不知道该补 CSV 还是 JSON 的问题。
- 将人工补录入口统一收拢到 `data/ai_workbench/worksheets/`，将前端运行数据统一指向 `frontend/public/data/chapter5/`。

### 核心文件
- `docs/reports/传章补录入口说明.md`
- `docs/reports/传章页面数据素材缺口.md`
- `data/ai_workbench/worksheets/16_chapter5_node_media.csv`
- `data/ai_workbench/worksheets/17_chapter5_structure_layers.csv`
- `data/ai_workbench/worksheets/18_chapter5_archive_artifacts.csv`
- `data/ai_workbench/worksheets/19_chapter5_hero_stats.csv`
- `frontend/src/utils/dataLoader.ts`

### 实现内容
- 新增四张传章展陈补录 CSV 模板：节点媒体、结构分层、档案藏品、首屏统计。
- 新增“传章人工补录入口说明”，明确人工只填 CSV，运行 JSON 后续同步。
- 将旧缺口文档中的 `chapter6/` 展陈数据路径统一改为当前 `chapter5/`。
- 修正前端加载口径：`scientists/books/chapter5_relations/science_knowledge` 均从 `/data/chapter5/` 读取。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · 传章 Hero 与节点媒体素材接入）

### 日期
- 2026-04-24

### 改动目标
- 将已补入 `frontend/public/data/chapter5` 与 `frontend/public/images/craft` 的展陈增强数据真正接入页面。

### 核心文件
- `frontend/public/data/chapter5/node_media.json`
- `frontend/src/types/data.ts`
- `frontend/src/utils/dataLoader.ts`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/components/visualizations/tradition/MonumentOverture.tsx`
- `frontend/src/components/visualizations/tradition/HistoricalStellarMap.tsx`
- `frontend/src/styles/tradition.css`

### 实现内容
- 为 `node_media.json` 自动回填 25 条图片路径，全部指向 `/images/craft/node-media/`。
- 新增 `ChapterHeroStatsData` 与 `ChapterNodeMediaData` 类型，并新增对应加载函数。
- 第一幕 `MonumentOverture` 接入 `hero_stats.json` 的统计说明，并加入纸纹、墨晕、印章素材层。
- 第二幕 `HistoricalStellarMap` 接入 `node_media.json`，选中节点时展示节点图像、展签身份、贡献说明、关联著作与关联建筑。

### 验证结果
- `node_media.json`：25 条图片路径均非空，且对应文件全部存在。
- `frontend/public/data/chapter5/archive_artifacts.json` 当前仍为空文件，第四幕档案藏品仍待补。
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · 传章结构分层补录表回填）

### 日期
- 2026-04-24

### 改动目标
- 将已有 `structure_layers.json` 的可确定结构数据反灌到人工补录 CSV，避免空表造成重复劳动。

### 核心文件
- `data/ai_workbench/worksheets/17_chapter5_structure_layers.csv`
- `frontend/public/data/chapter5/structure_layers.json`

### 实现内容
- `17_chapter5_structure_layers.csv` 从仅表头补齐为 37 行，覆盖 `architecture_terms.json` 全部 37 个术语。
- 将 `石拱券 / 石券桥 / 窑洞` 按可确定的拱券与土石结构逻辑补入 `foundation` 层。
- CSV 与运行 JSON 保持一致，所有 `detailImage` 均指向已存在的术语图片。

### 验证结果
- CSV 行数：37。
- `structure_layers.json` 术语数：37。
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · 传章第四幕档案藏品首批填充）

### 日期
- 2026-04-24

### 改动目标
- 明确第四幕“藏经残卷”的数据要求，并将现有 craft 素材转成可直接上屏的藏品档案。

### 核心文件
- `data/ai_workbench/worksheets/18_chapter5_archive_artifacts.csv`
- `frontend/public/data/chapter5/archive_artifacts.json`
- `frontend/src/types/data.ts`
- `frontend/src/utils/dataLoader.ts`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/components/visualizations/tradition/ArchiveScrolls.tsx`
- `frontend/src/styles/tradition.css`

### 实现内容
- `18_chapter5_archive_artifacts.csv` 从仅表头补齐为 18 件藏品。
- 新增运行数据 `archive_artifacts.json`，字段包含 `title / dynasty / author / artifactType / shortLabel / summary / image / detailImage / keywords / relatedTerms / relatedBuildings / spotlightRank`。
- 第四幕优先读取 `archive_artifacts.json`；旧 `tradition_archive.json` 作为备用来源。
- `ArchiveScrolls` 从最多展示 6 件扩展到最多展示 18 件，并同步加高桌面舞台。

### 验证结果
- CSV 行数：18。
- `archive_artifacts.json` 条目数：18。
- 所有 `image / detailImage` 对应文件均存在。
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 展陈级 UI 精修）

### 日期
- 2026-04-24

### 改动目标
- 在 Installation 11 已完成展陈式重构的基础上，继续去除“产品后台占位感”，把词条浏览体验压到更克制、更精确的展柜语言。

### 核心文件
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 去除术语封面中的泛化占位英文与冗余提示文案，词头元信息只在真实字段存在时显示。
- 将封面事实卡的第三项从“章节入口数量”改为“拼音索引”，弱化统计面板味道，强化术语编目感。
- 术语卡副标题改为优先显示 `pinyin / english`，缺失时退回到 `dynastyRange / category`，避免出现低质占位词。
- 为封面图版与术语卡补充轻微放大动效、聚焦态描边、卡题阴影与图版角尺线，提高画面层次。
- 清理样式文件中遗留的旧版 glossary 响应式规则引用，避免新旧布局类名并存造成后续维护混乱。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 展陈级 UI 重构）

### 日期
- 2026-04-24

### 改动目标
- 将 Installation 11 重构为极致效率的“三栏 IDE 布局 (Explorer / List / Viewer)”。
- 解决信息层级单薄、术语图片与章节跳转弱化的问题，提供可拖拽分割线的专业沉浸式查阅体验。

### 核心文件
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- `ArchitectureGlossaryAtlas` 重构为三栏 IDE 布局：
  - 左栏 `Explorer` 提供门类索引过滤。
  - 中栏 `List` 提供拼音去调检索与核心数据流预览。
  - 右栏 `Viewer` 承担术语详情渲染、章节跳转与全屏/收藏动作。
- 新增 `category / relatedBuildings / sourceBook / description / chapters / tone` 等视图字段承接，详情不再丢失数据列。
- 术语卡片与封面使用真实图片，失败时回退 SVG 构件示意图。
- 相关术语仅在当前词库中存在时才可点击，否则渲染为静态标签，避免伪交互。
- 修复拼音首字母索引：对声调拼音先做 Unicode 去音标归一化，再生成 A-Z 索引。
- 传章中的 Installation 11 去掉通用 `ChartCard` 壳体，改为独立展陈容器。
- 平台独立术语页头部同步换成同一视觉系统。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 术语详情字段全量上屏）

### 日期
- 2026-04-24

### 改动目标
- 修复术语详情面板仅展示部分字段的问题，确保 `architecture_terms.json` 的关键列可见。

### 核心文件
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`

### 实现内容
- 术语详情新增展示：`术语分类(category)`、`关联建筑(relatedBuildingTypes)`、`出处典籍(sourceBook)`。
- 在 `usage` 之外增加 `description` 展示（当 description 与 usage 不同）。
- 扩展 `GlossaryEntry` 结构以承接上述字段，数据直接取自术语单源。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 术语详注去重显示修正）

### 日期
- 2026-04-24

### 改动目标
- 严格对齐术语详情展示规则：`description` 仅在与 `usage` 内容不同的情况下显示，避免重复文案堆叠。

### 核心文件
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`

### 实现内容
- 新增 `hasDistinctDescription(usage, description)` 判定函数，统一处理空值与去空格比较。
- 将详情面板“条目详注”渲染条件从“`description` 存在即展示”改为“`description` 与 `usage` 不同才展示”。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 术语补录 CSV 回写前端 + 图片落库）

### 日期
- 2026-04-24

### 改动目标
- 将人工补录的 `09_terms.csv` 字段完整同步到前端术语单源。
- 将术语图片批量接入前端可访问目录，并自动补全 `illustration` 字段。
- 修复 CSV 中部分行存在的列位右移问题，避免字段错写到图片路径。

### 核心文件
- `data/ai_workbench/worksheets/09_terms.csv`
- `frontend/public/data/add/architecture_terms.json`
- `frontend/public/images/terms/*`
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 从 `09_terms.csv` 读取并回写术语字段：`pinyin / english / usage / dynastyRange / category / relatedBuildingTypes / sourceBook / relatedTerms / description`。
- 自动识别并修复 8 行“待补列整体右移一格”的记录（原表现为典籍名写入插图路径）。
- 从 `data/ai_workbench/candidates/图片/术语词典` 批量复制 37 张图片到 `frontend/public/images/terms`。
- 为 37 条术语自动补全 `illustration` 为 `/images/terms/<文件名>`，无缺失。
- 术语详情组件改为优先渲染 `illustration` 图片，图片加载失败时回退原 SVG 示意图。

### 验证结果
- 数据验证：`architecture_terms.json` 共 37 条，`illustration` 覆盖 37/37。
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-24 · Installation 11 删除“斗拱/斗栱”双词条）

### 日期
- 2026-04-24

### 改动目标
- 按人工校对结果移除 `斗拱` 与 `斗栱` 两个术语词条，避免继续要求补图与补录。

### 核心文件
- `frontend/public/data/add/architecture_terms.json`
- `data/ai_workbench/worksheets/09_terms.csv`
- `data/ai_workbench/worksheets/09_terms_fill_template.csv`

### 实现内容
- 从 Installation 11 术语单源中删除 `斗拱`、`斗栱` 两条记录，并重排术语 id。
- 同步从两份术语补录表删除对应行，保证前端与人工补录清单一致。
- 术语总量由 39 条更新为 37 条。

---

## 最新追加（2026-04-23 · Installation 11 术语数据改为单源 + 人工补录模板）

### 日期
- 2026-04-23

### 改动目标
- 将 Installation 11 的术语数据整理为单一文件来源，避免前端同时依赖两份术语源。
- 按要求提供“待补字段留空”的人工补录文件，不自动代填待补列。

### 核心文件
- `frontend/public/data/add/architecture_terms.json`
- `data/ai_workbench/worksheets/09_terms.csv`
- `data/ai_workbench/worksheets/09_terms_fill_template.csv`
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/pages/PlatformGlossaryPage.tsx`
- `frontend/src/types/data.ts`

### 实现内容
- 将 `data/layer1_entity/terms.json`（10 条）与 `science_knowledge.json.glossary`（30 条）去重合并到 `architecture_terms.json`，得到 39 条术语单源。
- 合并后仅保留“已有字段”数据；`category / relatedBuildingTypes / relatedBuildingIds / sourceBook / illustration / relatedTerms / chapters` 等待补字段统一置空，交由人工补录。
- 生成并覆盖术语补录表 `09_terms.csv`，新增同结构备份模板 `09_terms_fill_template.csv`，待补列全部空白。
- `ArchitectureGlossaryAtlas` 改为只消费 `terms` 单源数据，不再接收 `scienceGlossary`。
- 章节页与独立术语页改为只加载 `loadArchitectureTerms()`，消除双源合并逻辑。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 序章装置视觉中轴修正）

### 日期
- 2026-04-23

### 改动目标
- 修正 `/platform/millennial-wood-stone` 中密度等高线地图、古建筑图鉴墙视觉上靠右、不居中的问题。
- 将装置布局从“左控件 / 右画面”的工程分栏，调整为更符合展陈阅读的中轴舞台。

### 核心文件
- `frontend/src/styles/app-shell.css`

### 实现内容
- 序章普通展项最大宽度由 `1480px` 收紧为 `1360px`，避免内容在宽屏上过度横向摊开。
- 密度等高线地图改为控件在上、地图在下的居中结构，主舞台固定同一视觉轴线。
- 密度地图舞台使用 `1180 / 680` 比例控制尺寸，SVG 填满舞台但不再被左右分栏挤偏。
- 古建筑图鉴墙外壳加入统一最大宽度与自动居中，网格右侧 padding 清零，修正滚动区域视觉偏移。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 序章密度地图与图鉴墙组件级优化）

### 日期
- 2026-04-23

### 改动目标
- 继续优化 `/platform/millennial-wood-stone` 中密度等高线地图和古建筑图鉴墙的实际装置表现。
- 解决密度地图视窗小、地图像孤岛方片，以及图鉴墙过于均质白卡阵列的问题。

### 核心文件
- `frontend/src/components/visualizations/AncientDensityContourMap.tsx`
- `frontend/src/components/visualizations/AncientCatalogWall.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 密度地图 SVG 从 `820×520` 扩展为 `1180×680`，投影 padding 与 density bandwidth / thresholds 重新调校。
- 密度地图新增纸面径向底色、弱水系笔触和底部元数据标注，增强“地形图”而非普通统计图的观感。
- 密度等高线颜色从浅黄到深赭重新设定，点位半径与等高线透明度重调。
- 图鉴墙组件新增 `is-featured / is-wide / is-tall` 卡片节奏类，支持重点卡、宽卡、高卡混排。
- 序章图鉴墙 CSS 改为 12 列 dense grid，首卡放大，周期性宽/高卡打破白卡阵列单调感。
- 移动端将图鉴墙降级为 2 列常规网格，避免 masonry 在小屏破坏可读性。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 序章页面展陈版式优化）

### 日期
- 2026-04-23

### 改动目标
- 优化 `/platform/millennial-wood-stone` 序章整页，而不是只调整单个长卷组件。
- 将序章首屏、三张线索图、密度等高线地图与图鉴墙重新组织为更像展览章节的节奏。

### 核心文件
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- `ThemeChapterFrame` 根节点新增章节级 class：`theme-story-page--chapter1`，各 section 新增 `theme-story-section--{section.id}`，各 data case 新增 `data-display-case--{section.id}`，方便序章专属版式，不污染其它章节。
- 序章 wall label 接入现有素材 `/images/hero/古建群横向长景.jpg`，从空白墙签升级为带实景背景的章节封面。
- 序章首屏重设为全宽封面：加大标题尺度、调整统计栏为侧向证据栏，增强“序章入口”的重量。
- 序章 Artifact Spotlight 收紧尺寸与间距，三张线索图更像章节线索而非普通图片卡。
- 密度等高线地图改为左右结构：左侧筛选控件，右侧大幅地图舞台，解决原先地图像小邮票居中的问题。
- 图鉴墙移除普通 `ChartCard` 外壳，新增 `prelude-atlas-shell` 独立展柜；卡片尺寸、密度、hover 与滚动高度全部重调。
- 增加 1024px 与 768px 以下的序章专属响应式规则，保证首屏、密度图和图鉴墙在窄屏不塌。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

### 素材备注
- 本轮继续使用现有素材完成。若后续要继续提升序章封面质感，可补一张横向古建筑群远景，要求：无水印、低游客干扰、最短边 `>= 2000px`。

---

## 最新追加（2026-04-23 · 首页六章索引一屏完整显示）

### 日期
- 2026-04-23

### 改动目标
- 去掉 `/platform` 首页六章索引下方无意义留白边。
- 桌面与平板端保证第六章无需横向滑动即可直接显示。

### 核心文件
- `frontend/src/styles/platform-shell.css`

### 实现内容
- 为包含 `.platform-home` 的首页主体清除底部 `padding-bottom`，避免六章索引之后继续露出空白纸边。
- 将桌面端 `filmstrip` 从横向 `flex + overflow-x` 改为 `grid-template-columns: repeat(6, minmax(0, 1fr))`，六章卡片固定一屏六等分。
- 桌面端关闭 filmstrip 横向滚动与 grab cursor，避免交互暗示与实际需求冲突。
- 平板端压缩章节索引左侧展签宽度、卡片 padding、图片高度与标题字号，继续保证六章可见。
- 移动端保留横向拖动降级，避免小屏强行六列导致内容不可读。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 首页封面与六章索引重构）

### 日期
- 2026-04-23

### 改动目标
- 从首页开始进行全站视觉优化，先将 `/platform` 首页从“雾化背景 + 普通章节列表”改为更有封面感的展览入口。
- 强化首屏层级：封面标题、展览证据、六章入口三层分离。

### 核心文件
- `frontend/src/pages/PlatformHomePage.tsx`
- `frontend/src/styles/platform-shell.css`

### 实现内容
- 首页新增 `HOME_HERO_STATS` 三组封面指标：`433 Samples`、`1911 Before`、`06 Chapters`，作为首屏右下证据牌。
- Hero 视觉重调：提高宫门照片对比与饱和，降低过度雾化；标题 `筑迹千年` 改为更大、更压低、更接近展览封面构图。
- 增加 `hero-scroll-cue` 细线动效，用极弱动态提示向下进入目录，不再依赖显眼按钮。
- 六章入口从普通横向 filmstrip 改为 `chapter-dock`：左侧固定“Exhibition Index / 六章入口”，右侧横向可拖动章节卡片。
- 章节卡片重新设定尺寸、图片高度、悬停上移、色条与编号层级，减少素材列表感。
- 补充桌面、平板、移动端响应式规则；移动端将证据牌压到首屏底部，章节索引头部改为横排。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

### 素材备注
- 本轮未要求新增素材，先基于现有 `frontend/public/images/` 资产优化版式与层级。
- 若继续深化首页，可补一张更高质量、横向、低游客干扰的古建筑群远景作为 hero 主图，建议最短边不低于 `2000px`。

---

## 最新追加（2026-04-23 · 时空长卷去黑框与纸墨色系优化）

### 日期
- 2026-04-23

### 改动目标
- 去掉时空长卷外部与内部的黑色背景框，回到纸本长卷的纸、墨、朱、淡金视觉体系。
- 优化长卷本身的字体与颜色，使其符合 `Noto Serif SC / Noto Sans SC / Playfair Display` 的项目字体规则。

### 核心文件
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 将 `.temporal-showcase__stage` 从深黑舞台改为浅纸色展台，并把边缘呼吸渐变从黑色阴影改为低透明土色纸边。
- 将 `.temporal-showcase__reading` 从黑底白字改为浅纸底深墨字，四枚读图铭牌不再形成底部黑条。
- 将 `.tp3d-wrap` 与 `.tp3d-svg` 的背景从深色 `stage-bg/stage-fg` 改为暖纸色渐变，移除长卷外侧黑框感。
- 调整 `TemporalPanorama3D` 作用域变量：`--stage-*`、`--chrome-*`、`--ink-*` 全部改为低饱和纸墨体系；图例浮层从黑底白字改为半透明纸底深墨字。
- 将长卷元数据字体从 `JetBrains Mono` 改为 `Playfair Display` / `Noto Serif SC`，并收紧顶部 chrome 的字距、字号与文案。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 序章长卷文案瘦身与启卷动画）

### 日期
- 2026-04-23

### 改动目标
- 删除长卷展陈壳中过度解释性的策展文案与说明段落。
- 将长卷尺寸从压迫式全屏改为更克制的装裱式横卷。
- 为长卷增加克制的进入动画与边缘呼吸动画，提示“可拖动/可滚轮推进”。

### 核心文件
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 上方文案压缩为“时空长卷”与三枚硬指标：`433 样本`、`11 朝代`、`4 类型`。
- 下方说明从四段解释文字改为四枚短图例：`山势 / 民居`、`丘陵 / 官府`、`宫阙 / 皇宫`、`桥拱 / 桥梁`。
- 长卷舞台从 `100vw` 全屏压迫感改为 `min(1680px, calc(100vw - 72px))` 的居中装裱尺寸，并将高度收束为 `clamp(520px, 44vw, 760px)`。
- 新增 `temporal-stage-arrive` 入场动画：轻微上浮、裁切展开、透明度进入。
- 新增 `temporal-edge-breathe` 边缘呼吸动画，弱化黑框感并暗示卷轴边界。
- `TemporalPanorama3D` 新增 2.2 秒初始“启卷”推进：组件挂载后轻推到 `panProgress=0.055`；用户滚轮或拖拽后立即取消自动推进并交还控制。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

---

## 最新追加（2026-04-23 · 序章长卷展陈壳大幅优化）

### 日期
- 2026-04-23

### 改动目标
- 对四类建筑全样本时空平移长卷的上下文进行大幅优化，不再让签名装置套用普通 `data-display-case` 图表模板。
- 强化长卷作为序章核心装置的策展气质、信息层级和读法提示。

### 核心文件
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 在 `ThemeChapterFrame` 中为 `chapter1 / temporal-lanes` 增加专属渲染分支：上方改为全宽 `temporal-showcase__intro`，下方增加 `temporal-showcase__reading` 四段读法说明。
- 上方展陈壳加入策展导语、Cat 编号、433 全样本 / 11 朝代断面 / 4 类型泳道三组关键指标，避免普通标题重复堆叠。
- 下方读法明确解释山势、朝代尺、滚轮路径与后续证据屏的关系，让长卷不只是“好看”，而是可被理解。
- `TemporalPanorama3D` 图例改为可换行并占据左右安全边距，减少小屏或窄视口下溢出风险。
- 样式新增 `temporal-showcase` 专属视觉系统：全宽纸面导语、深色读法条、响应式指标网格，桌面与移动端均有降级。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。

### 待补项
- 重启本地 Vite dev server 后在 `/platform/millennial-wood-stone` 目测新展陈壳；如果用户实际指的是 `/platform` 首页，需要再将该长卷提炼为首页预览装置或入口模块。

---

## 最新追加（2026-04-23 · 序章长卷全屏响应式修复）

### 日期
- 2026-04-23

### 改动目标
- 修复 `/platform/millennial-wood-stone` 中 Installation 01 长卷被压缩在黑框中央的问题。
- 让长卷以全宽舞台呈现，去掉旧 iframe/canvas 固定高度与外层 `scale()` 缩放方案。
- 修复下方朝代更迭进度条与上方长卷视窗不同步的观感问题。

### 核心文件
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 将长卷主体改为单个响应式 SVG：使用 `viewBox="0 0 1920 1080"` 承载可视窗口，内部 `<g>` 按 `panProgress` 横向平移超宽长卷内容。
- 将 `RiverDefs` 放入同一个主 SVG 的 `<defs>` 中，避免跨 SVG / SVG 外部 defs 引用导致渐变、滤镜或主体不可见。
- 删除组件外层 1920×1080 画布的 `transform: scale(...)`、`ResizeObserver` 高度计算和缩放版拖拽换算，改为按容器宽度换算滚轮/拖拽进度。
- `DynastyRulerR` 新增同源 `panProgress` 进度填充条，并继续使用同一个视窗中心计算 active dynasty，保证底部标尺与长卷移动同步。
- `.tp3d` 破出章节内容宽度限制到 `100vw`，`.tp3d-wrap` 改为沉浸式全宽舞台高度 `clamp(620px, 56.25vw, 96vh)`，移除黑色 iframe 背景与固定 620px 框架。
- 将长卷专用 CSS 变量作用域从 `:root` 收敛到 `.tp3d`，避免该装置调色污染全站。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc && vite build`）。
- 当前访问 `http://localhost:5173/platform/millennial-wood-stone` 返回 `502 Bad Gateway`，无法在本轮直接浏览器目测；需重启本地 Vite dev server 后查看新实现。

### 待补项
- 重启开发服务器后进行一次页面实测，重点检查桌面 1440px / 1920px 下的舞台高度、底部标尺可读性与滚轮推进速度。

---

## 最新追加（2026-04-23 · 序章长卷装置改为 React TSX 内联渲染）

### 日期
- 2026-04-23

### 改动目标
- 将 Installation 01 · Temporal Lanes Panorama 从 iframe 方案彻底改为 React 内联渲染。
- 将 CBS-handoff.zip 中的 5 个 JSX 文件（animations/data/motifs/scroll/riverScene）完整移植为单个 TypeScript React 组件。

### 核心文件
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`（全量重写，1190 行）

### 实现内容
- `RiverScene` 山水长卷主体：11 朝代横向卷轴，山峦/官府/皇宫/桥梁分层 SVG 绘制，与样本密度成比例。
- `Stage` → RAF 循环（`requestAnimationFrame`），time 0→duration 自动循环，localStorage 持久化进度。
- `ResizeObserver` 动态计算 scale，内画布 1920×1080 按容器宽度等比缩小。
- `HeaderChromeR`（朝代 HUD）、`LegendR`（图例）、`DynastyRulerR`（标尺）、`PlaybackStrip`（进度条）均内联实现。
- CSS 变量（`--paper-0` / `--ink-minju` / `--stage-bg` 等）沿用宿主 CSS，无额外注入。
- 构建验证：`vite build` 零错误，1.90s，ThemeChapterPrelude chunk 31.96 kB。

### 验证结果
- `npx vite build` 通过，无 TypeScript / lint 报错。
- iframe 方案已废弃；`frontend/public/temporal-panorama-scroll.html` 及 JSX 文件仍保留但不再被引用。

### 待补项
- 在开发服务器下目测验证山水长卷动画与设计稿一致。

---

## 最新追加（2026-04-23 · 序章长卷从 CBS-handoff.zip 更新）

### 日期
- 2026-04-23

### 改动目标
- 将序章 Installation 01 · Temporal Lanes Panorama 替换为 CBS-handoff.zip 中的最新设计版本。
- 新版本将脚本拆分为 5 个独立 JSX 文件，内容与交互更完整。

### 核心文件
- `frontend/public/temporal-panorama-scroll.html`（更新，来自 `CBS-handoff.zip/cbs/project/长卷.html`）
- `frontend/public/animations.jsx`（新增）
- `frontend/public/data.jsx`（新增）
- `frontend/public/motifs.jsx`（新增）
- `frontend/public/scroll.jsx`（新增）
- `frontend/public/riverScene.jsx`（新增）

### 实现内容
- 用 handoff zip 中的 `长卷.html` 替换已有 `temporal-panorama-scroll.html`，保持 iframe 挂载方式不变。
- 将 handoff zip 中的 5 个 JSX 文件（animations/data/motifs/scroll/riverScene）复制到 `frontend/public/`，与 HTML 同目录，使相对路径引用生效。
- 关闭 tweaks 调试面板（`class="tweaks on"` → `class="tweaks"`）。
- `TemporalPanorama3D/index.tsx` 与 `app-shell.css` 无需改动，iframe 继续正常承载。

### 验证结果
- 所有 JSX 文件已就位于 `frontend/public/`，路径与 HTML 中 `src` 属性一致（`/animations.jsx` 等）。
- Babel Standalone 将在运行时转译，React 重新挂载渲染。

### 待补项
- 确认开发服务器运行后 `/temporal-panorama-scroll.html` iframe 正常加载所有 5 个 JSX 文件（无 404）。

---

## 最新追加（2026-04-23 · 序章长卷替换为用户提供版本）

### 日期
- 2026-04-23

### 改动目标
- 按用户提供的 `长卷.html` 替换序章当前 3D 长卷实现。
- 保留序章装置挂载位置不变，直接呈现用户指定视觉与交互。

### 核心文件
- `frontend/public/temporal-panorama-scroll.html`（新增，来自用户给定 HTML）
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 将 `e:/下载/长卷.html` 复制到前端静态目录，路径为 `/temporal-panorama-scroll.html`。
- 对复制文件做最小清洗：移除 5 个缺失的本地 `text/babel` 外链脚本标签，避免运行时 404 噪声；将 tweaks 面板默认状态由 `on` 改为关闭。
- `TemporalPanorama3D` 从 Three.js 场景改为 iframe 承载：
  - 直接加载 `/temporal-panorama-scroll.html`；
  - 序章调用点无需改动，继续使用同一组件入口。
- 样式层补充 `.tp3d-iframe` 并接入已有响应式高度策略（620/560/520）。

### 验证结果
- 前端构建通过：`frontend` 目录执行 `npm run build`（`tsc + vite build`）成功。
- 序章装置脚本体积显著下降（移除本地 three 依赖打包链路）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`。

### 待补项
- 若后续需要与站内状态深度联动（筛选、模式、埋点），建议将该长卷 HTML 逐步模块化迁回 React 组件树。

---

## 最新追加（2026-04-23 · 全站重复标题清理）

### 日期
- 2026-04-23

### 改动目标
- 清理章节页中“外层 section 标题 + 组件内 Installation 标题 + ChartCard 标题”的重复展示。
- 保留 `ThemeChapterFrame` 作为唯一章节级标题源，减少视觉冗余。

### 核心文件
- `frontend/src/components/visualizations/DenseCharts.tsx`
- `frontend/src/components/visualizations/AncientDensityContourMap.tsx`
- `frontend/src/components/visualizations/AncientCatalogWall.tsx`
- `frontend/src/components/visualizations/EnvLayerCompositeMap.tsx`
- `frontend/src/components/visualizations/YamenHierarchyAxis.tsx`
- `frontend/src/components/visualizations/ForbiddenCityTimeSandbox.tsx`
- `frontend/src/components/visualizations/TaiheHallLayerReveal.tsx`
- `frontend/src/components/visualizations/DougongAnatomyExplorer.tsx`
- `frontend/src/components/visualizations/BridgeSpanProfileAxis.tsx`
- `frontend/src/components/visualizations/BridgeConstructionAnimator.tsx`
- `frontend/src/components/visualizations/CraftChronologyRiver.tsx`
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`
- `frontend/src/components/visualizations/TemporalPanorama3D/index.tsx`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- `ChartCard` 改为“头部可选”：`eyebrow/title` 支持省略，未提供时不渲染卡片头。
- 批量移除已启用装置组件内部重复的 `Installation + 标题` 头部（保留组件功能区与交互区）。
- 序章/居章/极章/跨章/传章中，针对装置型单卡模块，去除 `ChartCard` 自身标题层，仅保留外层 section 标题。
- `TemporalPanorama3D` 顶部文案收敛为状态信息（样本数 + 当前朝代），移除重复主标题语句。

### 验证结果
- 前端构建通过：`frontend` 目录执行 `npm run build`（`tsc + vite build`）成功。
- 全仓检索复核：组件层已不再保留重复的 `Installation xx` 顶部标题（未挂载装置除外）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`。

### 待补项
- 若后续新增装置组件，默认遵循“section 外层统一标题、组件内不重复标题”的规范。

---

## 最新追加（2026-04-23 · 序章 TemporalPanorama3D 样式补全与接入）

### 日期
- 2026-04-23

### 改动目标
- 为新建的 `TemporalPanorama3D` 组件补全样式并接入序章装置位。
- 确保序章 Installation 01 可正常渲染 3D 时空长卷场景。

### 核心文件
- `frontend/src/components/visualizations/TemporalPanorama3D/useTemporalScene.ts`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- `useTemporalScene.ts`：补充 `RefObject` 类型导入，修复 canvasRef 类型声明。
- `ThemeChapterPrelude.tsx`：将序章 Installation 01 从 `TemporalPanorama` 切换为 `TemporalPanorama3D`。
- `app-shell.css`：新增 `.tp3d*` 样式组，覆盖 3D 场景容器、HUD、图例、控制器、进度条、朝代 ruler 与移动端响应式。

### 验证结果
- 前端构建通过：在 `frontend` 执行 `npm run build`（`tsc + vite build`）成功。
- 构建产物包含序章章节脚本与 three 依赖，说明 3D 装置已进入打包链路。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`。

### 待补项
- 建议后续按性能策略对 three 相关代码做按路由懒加载，降低非序章首屏 JS 体积。

---

## 最新追加（2026-04-23 · 序章地图唯一空间真源收敛）

### 日期
- 2026-04-23

### 改动目标
- 将序章地图相关空间数据口径收敛为单一真源：`frontend/public/data/buildings_points.geojson`。
- 消除 `dynasty_points.json` 与主样本 433 口径的潜在冲突风险。

### 核心文件
- `frontend/public/data/buildings_points.geojson`（唯一空间真源，未改）
- `frontend/public/data/chapter1/dynasty_points.json`（由真源重建）
- `docs/reports/progress.md`

### 实现内容
- 以 `buildings_points.geojson` 为唯一输入，重建 `chapter1/dynasty_points.json`：
  - 保持“按朝代分组”结构不变（兼容潜在旧读取逻辑）；
  - 条目字段统一为 `id/name/lng/lat/type/material`；
  - 样本总量从历史 861 收敛为 433，与前端主口径一致。
- 代码层复核：前端地图组件继续仅通过 `loadBuildingsGeoJson()` 读取 `/data/buildings_points.geojson`，无直接消费 `dynasty_points.json` 的现存调用。

### 验证结果
- 脚本验证：`dynasty_points.json` 重建后共 10 个朝代分组、433 条样本。
- 全仓检索：`frontend/src` 中无 `dynasty_points.json` 直接读取。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`。

### 待补项
- 建议后续将 `dynasty_points.json` 纳入构建脚本自动派生，避免人工维护造成再次分叉。

---

## 最新追加（2026-04-23 · data 目录清理）

### 日期
- 2026-04-23

### 改动目标
删除已迁移进四层结构的旧数据文件，保持 `data/` 目录干净。

### 删除文件
- `data/add/`（整个目录，9 个 JSON，内容已迁移进 `layer1_entity/`）
- `data/books.json`、`data/scientists.json`
- `data/chapter2_yamen_hierarchy.json/.csv`、`data/chapter2_yamen_levels.csv`
- `data/chapter3_palace_axis.json/.csv`
- `data/chapter4_bridges_detail.json/.csv`
- `data/chapter5_relations.csv`

### 保留文件
- `data/processed/`、`data/output/`、`data/source_assets/`（原始素材与中间产物，不动）
- `data/audit.md`

### 验证结果
- `data/` 根目录现只剩四层目录、`scripts/`、`ai_workbench/`、`processed/`、`output/`、`source_assets/`、`DATA_ARCHITECTURE.md`、`audit.md`，结构清晰。

---

## 最新追加（2026-04-23 · 四层数据架构建立 + AI 补全工作表生成）

### 日期
- 2026-04-23

### 改动目标
按项目执行说明建立正式四层生产数据结构（实体/空间/媒体/时间），从现有数据迁移并补齐空缺字段骨架。同时生成 15 张 AI 补全工作表（CSV），供网页版 AI 按任务逐张填写。

### 核心文件

**四层正式数据**
- `data/layer1_entity/`：14 个 JSON（buildings 433、bridges 20、yamens 4、palaces 8、global_palaces 5、persons 36、books 91、terms 10、dougong 21、roof_types 8、bridge_types 4、yamen_spaces 7、bridge_construction_steps 8、relations 83）
- `data/layer2_spatial/`：8 个 GeoJSON（building_points 433、bridge_points 20、yamen_points 4、palace_zones 8、global_palace_footprints 5、rivers/roads/contour 待转换）
- `data/layer3_media/`：media_registry.json（96 张图片注册表）
- `data/layer4_timeline/`：events.json（103 条事件）

**AI 补全工作台**
- `data/ai_workbench/worksheets/`：15 张 CSV 工作表
- `data/ai_workbench/candidates/`：候选结果目录（空，等 AI 输出）

**构建脚本**
- `data/scripts/build_layer1.py`
- `data/scripts/build_layer2.py`
- `data/scripts/build_layer3.py`
- `data/scripts/build_layer4.py`
- `data/scripts/build_worksheets.py`

**架构文档**
- `data/DATA_ARCHITECTURE.md`

### 实现内容

**分层原则**
- Layer 1 实体层：每个对象有唯一 id，业务属性集中管理
- Layer 2 空间层：只存 entity_id + 几何坐标，不重复业务属性
- Layer 3 媒体层：图片注册表，每张图通过 entity_id 关联到对象，区分用途（cover/detail/section/plan/diagram/portrait 等）
- Layer 4 时间层：统一事件模型（建造/重建/灾害/成书/在世等），通过 entity_id 关联

**AI 工作表设计**
- 按对象摊平，同一对象的已有信息和待补字段集中到一行
- 一张表只做一种补全任务
- 每行带 AI置信度/AI依据/需人工复核 三列
- CSV 格式（非 JSON），方便网页版 AI 直接读写

**工作表清单（15 张）**
01 桥梁基础信息、02 桥梁坐标、03 衙署基础信息、04 县衙空间节点、05 紫禁城建筑、06 紫禁城事件关联、07 世界宫殿对比、08 斗拱构件、09 术语、10 图片归属、11 赵州桥施工步骤、12 桥梁类型、13 屋顶类型、14 人物师承、15 民居流派

### 验证结果
- 5 个构建脚本全部运行成功
- Layer 1 共 14 个文件，覆盖全部实体类型
- Layer 2 共 8 个 GeoJSON，building_points 已有完整坐标，其余待补
- Layer 3 扫描到 96 张图片并注册
- Layer 4 汇总 103 条事件（palace 45、person 36、book 22）
- 15 张工作表共覆盖 556 行待补数据

### 档案来源记录
- 本轮未新增外部数据，全部从现有文件迁移

### 待补项
- 15 张工作表需逐张交给 AI 补全，补完后存入 candidates/ 人工复核
- Layer 2 中 bridge_points/yamen_points/palace_zones/global_palace_footprints 坐标待补
- Layer 2 中 rivers/historical_roads/contour_lines 需从 source_assets SHP/TIF 转换
- Layer 3 media_registry 中 96 张图片的 entity_id 归属待补（对应工作表 10）
- terms.json 当前仅 10 条，目标 120+ 条，需大量扩充

---

## 最新追加（2026-04-23 · 极章背景图移除 + 政章省域图删除 + 传章 Artifact 隐藏 + 数据缺口整理 + 861 口径统一）

### 日期
- 2026-04-23

### 改动目标
1. 极章首部栏目移除背景图，与其他章节样式统一。
2. 政章删除"省域分布 / Province Filter"section 及相关状态逻辑。
3. 传章隐藏"Artifact Spotlight · 章节线索"图片卡片区域（夹在数字统计与正文装置之间）。
4. 将项目文档中残留的"861 个样本"口径全部修正为 433。
5. 整理全项目数据缺口报告（按章节顺序）。

### 核心文件
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `docs/planning/改进方案-v6.md`

### 实现内容

**极章背景图移除**
- `ThemeDataPages.tsx`：`ThemePalacePage` 的 `ThemeChapterFrame` 调用中删除 `wallLabelBackgroundImage="/images/palace/紫禁城俯瞰.png"` prop。
- 极章首部栏目现在与居、政、跨、传章样式完全一致（纯 `--paper-100` 底色 + 墨色文字）。

**政章省域分布删除**
- `ThemeDataPages.tsx`：`ThemeGovernmentPage` 中删除：
  - `useState<string | null>` 的 `selectedProvince` 状态
  - `buildProvinceValues` 调用及 `provinceValues` 变量
  - `filteredItems` / `dominantDynasty` 计算
  - "当前筛选"stat 条目
  - `government-support` section（含 `ProvinceCartogramMap` 组件）
  - `useMemo` 依赖数组中的 `selectedProvince`
- stats 从 4 条精简为 3 条（官府样本 / 展开层级 / 尺度跨度）。

**传章 Artifact Spotlight 隐藏**
- `ThemeChapterFrame.tsx`：
  - `ThemeChapterFrameProps` 新增可选 prop `showArtifacts?: boolean`（默认 `true`）。
  - 函数参数解构加入 `showArtifacts = true`。
  - `theme-story-artifacts` section 用 `{showArtifacts ? (...) : null}` 包裹。
- `ThemeChapterTradition.tsx`：`ThemeChapterFrame` 调用加入 `showArtifacts={false}`。

**861 口径统一**
- `docs/planning/改进方案-v6.md` 中 8 处"861"全部替换为 433，涉及：
  - 装置族 A 命运点阵描述
  - 序章"命运之河"描述
  - 评委记忆点结语
  - 装置 7 等高线地图数据说明
  - 装置 9 图鉴墙数据说明（2 处）
  - 河流图描述

### 数据现状确认
- `buildings_points.geojson` 实际有效样本：**433 条**（民居 88 / 官府 51 / 皇宫 20 / 桥梁 274）。
- 433 条对于等高线地图和图鉴墙装置已足够，桥梁 274 条密度充分，民居 88 条在南方聚集区可形成有效等高线。
- 旧版"861"为数据未筛干净时的口径，已废弃。

### 验证结果
- 代码修改均为结构性删减，无新增逻辑，TypeScript 类型安全（新增 prop 有默认值，不影响其他章节）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项（数据缺口，按章节顺序）

**序章**
- `buildings_points.geojson` 无建筑缩略图字段，图鉴墙目前只能显示文字卡片。
- `timeline.json` 仅 10 个时间节点，时光回放粒度粗。

**居章**
- 河流水系 / DEM / 降水 / 驿道均为 SHP/TIF，未转 GeoJSON，叠层地图装置无法加载任何环境图层。
- 民居构造分层数据（装置 01）完全缺失，无剖面 SVG 素材。

**政章**
- `chapter2_yamen_hierarchy.json` 仅 4 条，缺各级衙署院落平面 SVG 轮廓。
- `yamen_layout.json` 7 个节点仅有 name + function，缺图片、叙事文字、坐标、游览顺序。
- 官府时光机所需时序数据完全缺失（CHGIS SHP 未解压转换）。

**极章**
- `taihe_hall.json` 为单对象，缺分层结构数组，无各层剖面插图。
- `forbidden_city_events.json` 缺建筑群 ID 和区域坐标，时间沙盘无法在平面图上定位。
- `global_palaces.json` 仅 5 条且无 footprint polygon，世界宫殿擂台只能显示面积数字。
- `dougong_components.json` 缺受力方向、构件坐标、插图路径，爆炸分解动画无法驱动。

**跨章**
- `bridge_construction.json` 步骤为字符串数组，缺 SVG 关键帧和插图路径。
- 桥梁剖面 SVG 完全缺失（装置 06 需要 20 张剖面小图）。
- 结构受力可视化数据完全缺失。
- 桥梁版叠层地图依赖河流 GeoJSON（同居章问题）。

**传章**
- `architecture_terms.json` 仅 10 条，合并 science glossary 后共 39 条，远低于目标 120–150 条。
- 术语缺拼音、插图、出处、关联建筑 ID、相关术语字段。
- 《营造法式》卷目沙盘数据完全缺失。
- 人物时间带尚未作为独立 section 挂载。

---



### 日期
- 2026-04-23

### 改动目标
- 将「政·治理之序」的衙署 footprint 轴从顶部 hero 区移到 `Artifact Spotlight · 章节线索` 下方，解除对主视觉区的结构依赖。
- 对 footprint 装置做一轮 UI 强化，提升信息层级与可读性。

### 核心文件
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/components/visualizations/YamenHierarchyAxis.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 章节结构调整（政章）：
  - `ThemeGovernmentPage` 新增首个 section：`hierarchy-axis`（Installation 11）。
  - 移除政章 `heroContent` 中的 `YamenHierarchyAxis`。
  - 设置 `showSignatureVisual={false}`，避免抽象占位图干扰阅读主线。
- 文案口径修正：
  - 统计注释中“主视觉保留衙署等级展开轴”改为“核心装置为衙署等级展开轴”。
- footprint 装置 UI 重构：
  - 新增顶部装置头（编号 + 标题）。
  - 新增「图面 + 右侧检视面板 + 底部层级切换 chip」布局。
  - 增加层级聚焦态：非当前层降透明，当前层强调线宽与分区高亮。
  - 悬停功能分区时，右侧检视面板同步显示当前分区信息。
  - 过渡时长统一用 `680ms var(--ease-out)`，符合动效规范。
  - 增加平板/移动端响应式降级（检视面板与层级 chip 自动换列）。

### 验证结果
- 本地构建通过：
  - `frontend` 执行 `npm run build`（`tsc + vite build`）成功。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 建议你在浏览器实测政章两项交互：
  - 悬停分区时是否能快速理解功能分区与尺度关系；
  - 底部层级 chip 的焦点切换是否符合你的演示节奏。

---

## 最新追加（2026-04-23 · 序章泳道图去主视觉化 + 自由平移拖拽修复）

### 日期
- 2026-04-23

### 改动目标
- 去掉序章“主视觉区”对泳道图的结构绑定：泳道图改为独立章节装置，不再挂在 Signature Visual 容器内。
- 修复“泳道图拖不动/拖拽体验差”的问题，改为纯横向自由平移，不再强制朝代吸附回弹。
- 保证泳道图具备明确标题与编号（沿用章节装置编号体系）。

### 核心文件
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/components/visualizations/TemporalPanorama.tsx`

### 实现内容
- 序章结构调整：
  - 关闭序章默认 Signature Visual：`showSignatureVisual={false}`。
  - 将 `TemporalPanorama` 改为序章正文中的独立装置 section（带编号、标题、副标题）。
  - 位置决策：放在 `Artifact Spotlight · 章节线索` 下方，作为编号化数据装置阅读入口。
- 交互修复（TemporalPanorama）：
  - 移除 `scheduleSnap` / `clearSnapTimer` / `snapTimerRef` 相关“朝代吸附”逻辑。
  - 拖拽、滚轮、键盘横移均改为自由平移，不再在松手后强制吸附回段。
  - 交互提示由“朝代吸附”改为“自由平移”。

### 验证结果
- 本地构建通过：
  - `frontend` 执行 `npm run build`（`tsc + vite build`）成功。
- 代码层行为确认：
  - 序章已不再渲染默认抽象 Signature Visual；
  - 泳道图不再受 hero 区容器语义约束；
  - 拖拽结束不再自动回弹吸附。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 浏览器人工复核（桌面 + 触控）：
  - 拖拽方向与手感是否符合你的直觉；
  - 若仍需更“惯性滑动”手感，可再加轻量动量滚动（不做 bounce）。

---

## 最新追加（2026-04-23 · 序/政主视觉上移 + 极章顶部背景替换 + Signature Visual 清理）

### 日期
- 2026-04-23

### 改动目标
- 修正“序章与政章主视觉被折线/占位图替代”的问题：将真实主视觉放回 Artifact Spotlight 上方区域。
- 将极章顶部统计栏改为实景背景图，并按要求删除极章 Signature Visual 区块。
- 继续执行 v6 提到的删除项，清理极章中轴模块里的弱辅助内容。

### 核心文件
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/styles/app-shell.css`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/components/visualizations/PalaceAxisScroll.tsx`

### 实现内容
- 通用章节框架能力增强：
  - `ThemeChapterFrame` 新增 `showSignatureVisual` 开关；
  - 新增 `wallLabelBackgroundImage` 顶部背景图能力（用于章节标题 + 统计栏区域）。
- 序章修正：
  - 将 `TemporalPanorama` 从章节正文区上移到顶部主视觉区（Artifact Spotlight 上方）。
  - 移除序章正文中的重复“时空泳道”段落。
- 政章修正：
  - 将 `YamenHierarchyAxis` 从正文区上移到顶部主视觉区。
  - 删除正文里的重复“四级衙署等级轴”段落，避免同页重复展示。
- 极章修正：
  - 顶部统计栏区域启用 `/images/palace/紫禁城俯瞰.png` 作为背景图；
  - 极章 `Signature Visual` 区块不再渲染（`showSignatureVisual=false`）。
- 按 v6 删除项继续清理：
  - 在 `PalaceAxisScroll` 中删除“屋顶等级色谱条”；
  - 删除“开间数 × 礼制等级对照表”。

### 验证结果
- 本地构建通过：
  - `frontend` 执行 `npm run build`（`tsc + vite build`）成功。
- 章节主视觉链路确认：
  - 序章顶部已由时空泳道承担；
  - 政章顶部已由四级等级轴承担；
  - 极章顶部为背景统计栏，Signature Visual 已关闭。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 继续对照 `改进方案-v6.md` 清点其余“应删除图片/弱视觉”残留项，并逐章清理。

---

## 最新追加（2026-04-23 · v6 对照文档按原章节与装置顺序重排）

### 日期
- 2026-04-23

### 改动目标
- 将 `docs/reports/v6章节装置原构思与当前实现对照.md` 调整为“原先章节顺序 + 原先装置顺序”结构。
- 解决原文中“原顺序与当前实现顺序混排”导致的阅读困难。

### 核心文件
- `docs/reports/v6章节装置原构思与当前实现对照.md`

### 实现内容
- 文档结构重排为固定章节顺序：`序 → 居 → 政 → 极 → 跨 → 传`。
- 每章统一改为两段：
  - `v6 原先装置顺序`
  - `当前实现对应位置（代码顺序）`
- 新增“装置编号顺序对照（01-12）”，统一编号映射、章节归属与当前状态。
- 保留并明确“未实现项/已下线项/已删除弱图”在对应章节中的位置说明。

### 验证结果
- 人工核对通过：
  - 文档章节顺序与 v6 叙事顺序一致；
  - 每章均先写原顺序再写当前位置；
  - 装置编号对照表与当前实现状态一致。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 若后续章节装配顺序再次调整，需同步更新本对照文档与 `progress.md`，避免文档与页面顺序脱节。

---

## 最新追加（2026-04-23 · 首页留白收紧 + 章节模块重排与图表瘦身）

### 日期
- 2026-04-23

### 改动目标
- 修复首页底部“仍有明显空白尾部”的问题。
- 按 `改进方案-v6` 与当前实现状态，重排章节装置顺序并删除弱信息图，提升“装置优先”比例。

### 核心文件
- `frontend/src/styles/platform-shell.css`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`

### 实现内容
- 首页留白收紧：
  - `.platform-body` 底部留白由 `128px` 调整为 `40px`（桌面）。
  - 移动端 `.platform-body` 底部留白由 `104px` 调整为 `32px`。
  - 章节页专用 `platform-body--article` 小留白策略继续保留（桌面 `24px` / 移动 `16px`）。
- 序章（chapter1）重排与删减：
  - 顺序调整为：`时空泳道` → `密度等高线地图` → `古建筑图鉴墙`。
  - 删除普通图表模块：`结构总览（朝代热度矩阵 + 类型堆叠）`。
- 政章（chapter3）瘦身：
  - 保留 `衙署等级展开轴` 主视觉。
  - 将辅助区从“省域地图 + 功能分区矩阵”精简为“仅省域地图”。
  - 删除 `衙署功能分区矩阵`（弱辅助图）。
- 极章（chapter4）重排与删减：
  - 新顺序：`中轴长卷` → `太和殿剥层` → `营建时间沙盘` → `斗拱解剖仪` → `世界宫殿同尺度擂台`。
  - 删除 `屋顶等级排序游戏`，集中高价值装置。
- 跨章（chapter5）重排与瘦身：
  - 新顺序：`结构演化联动图`（主视觉） → `跨径坐标剖面图` → `赵州桥架设动画`。
  - 删除 `省域地图 + 传播路径` 辅助区，避免弱图抢占阅读节奏。
- 传章（chapter6）瘦身：
  - 保留三件核心装置：`知识网络`、`匠作编年河`、`术语宝典`。
  - 删除普通统计图模块：`技术结构`、`文本传播`。

### 验证结果
- 本地构建通过：
  - `frontend` 执行 `npm run build`（`tsc + vite build`）成功。
- 构建产物体积变化符合预期（章节脚本体积下降，弱图组件依赖减少）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 需在浏览器做人工复核：
  - 首页底部空白是否已达到“无明显尾巴”；
  - 6 章阅读节奏是否更聚焦主装置；
  - 若首页仍有观感冗余，可将桌面底部留白继续压到 `24px-32px`。

---

## 最新追加（2026-04-23 · 修复章节页末尾空白滚动）

### 日期
- 2026-04-23

### 改动目标
- 修复 `/platform/:chapter-slug` 章节页在最后可见模块后仍可继续下滑的冗余空白问题。
- 将章节页尾部留白收敛为“极小留白”策略（桌面约 `24px`，移动约 `16px`），并保持首页与非章节页布局不变。

### 核心文件
- `frontend/src/components/platform/PlatformLayout.tsx`
- `frontend/src/styles/platform-shell.css`

### 实现内容
- 在 `PlatformLayout` 增加章节页态判断：
  - 基于 `getPlatformPageBySlug` 命中结果，新增 `isChapterArticle` 布尔状态。
  - 命中六章真实 slug 时，为壳层容器追加 `platform-body--article` class。
- 在 `platform-shell.css` 实施分层留白策略：
  - 保持默认 `.platform-body` 的原有大留白（首页/非章节页继续沿用）。
  - 新增 `.platform-body--article`：桌面端 `padding-bottom: 24px`。
  - 移动端（`<=768px`）新增 `.platform-body--article`：`padding-bottom: 16px`。
- 收紧章节内部末段冗余间距（仅章节页作用域）：
  - 新增 `.platform-body--article .platform-article-main .theme-story-page { padding-bottom: 24px; }`
  - 移动端对应覆盖为 `16px`，避免与壳层底部留白叠加造成“空白尾巴”。
- 保持 `ChapterFlowNav` 结构、交互、路由逻辑不变。

### 验证结果
- 本地构建通过：
  - `frontend` 执行 `npm run build`（`tsc + vite build`）成功，无编译报错。
- 变更影响范围受控：
  - 仅修改章节页容器 class 与局部样式覆盖；
  - 未改动公共 API、React Router slug、第三方依赖。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 需要在浏览器中补做人工观感复核（桌面与移动）：
  - 6 章末尾滚动应仅剩极小留白；
  - 右下目录入口不遮挡章节过渡区关键信息；
  - `/present` 模式章节页不出现额外底部占位。

---

## 最新追加（2026-04-23 · 放开技术边界：允许 3D/WebGL 与组件库）

### 日期
- 2026-04-23

### 改动目标
- 根据最新口头决策，取消“技术栈硬限制”：
  - 允许重型 3D / WebGL 作为主实现
  - 允许 Material UI / Ant Design 组件库
- 将“技术选型由 AI 判断是否更优”写入规则层，避免后续被旧禁令阻断。

### 核心文件
- `docs/planning/project-rules.md`
- `docs/planning/design.md`
- `docs/planning/改进方案-v6.md`

### 实现内容
- 更新 `project-rules.md`：
  - 版本从 `v1.3` 升至 `v1.4`
  - 第 3 章改为“技术边界（开放策略）”
  - 明确允许 3D/WebGL、WebGPU、Three.js
  - 明确允许 Material UI / Ant Design（需主题化）
  - 增加“技术选型不受白名单限制，由 AI 基于效果/性能/效率/维护成本综合判断”
- 更新 `design.md`：
  - `Non-Negotiables` 中将“禁用重型 3D/WebGL 主实现”改为“允许，但不得炫技”
  - 将“禁用 Material Design 风格组件”改为“允许组件体系，但不得裸用默认样式”
- 更新 `改进方案-v6.md`：
  - 将“没有任何 3D/WebGL 硬骨头”改为“默认 2D 路线，若 3D/WebGL 更优也允许采用”

### 验证结果
- 关键词复查通过：
  - `project-rules.md` 中已不存在“禁止使用重型 3D / WebGL 作为主实现”
  - `project-rules.md` 中已不存在“禁止引入 Material UI / Ant Design 组件库”
  - `design.md` 的 Non-Negotiables 已与开放策略一致
- 三份文件在技术边界表述上已统一，不再相互冲突。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 若后续确实引入 3D/WebGL 或组件库，需在首个落地 PR 中补充：
  - 性能预算（LCP/FPS/包体影响）
  - 主题化映射方案（与 museum catalog 视觉一致）

---

## 最新追加（2026-04-23 · 生成 v6 原构思与当前实现的章节装置对照文档）

### 日期
- 2026-04-23

### 改动目标
- 阅读 `docs/planning/改进方案-v6.md`，不再只停留在规则层，而是把“原本构思”与“当前真实实现”逐章逐装置对齐。
- 形成一份能直接用于评审、补漏、排优先级的详细对照文档。

### 核心文件
- `docs/planning/改进方案-v6.md`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/components/visualizations/*.tsx`（本轮逐个核对核心装置）
- `frontend/public/data/**`
- `docs/reports/v6章节装置原构思与当前实现对照.md`（新增）

### 实现内容
- 新建 `docs/reports/v6章节装置原构思与当前实现对照.md`，按“章节顺序 + 装置顺序”整理对照结果。
- 文档内容覆盖：
  - `v6` 中 12 个装置的总状态表
  - 序 / 居 / 政 / 极 / 跨 / 传 六章逐章分析
  - 每章的 `v6` 原意、当前页面实际挂载顺序、当前数据规模、已实现交互、偏差与缺口
  - 反向残留项：哪些普通图表是 `v6` 说应删掉但当前仍保留
  - 一个全局优先级顺序，便于下一轮直接进入补缀
- 本轮核读并写入了多个核心组件的真实实现细节，包括：
  - `AncientDensityContourMap`
  - `AncientCatalogWall`
  - `TemporalPanorama`
  - `ResidenceClimateMatrix`
  - `ResidenceRibbonHero`
  - `EnvLayerCompositeMap`
  - `YamenHierarchyAxis`
  - `PalaceAxisScroll`
  - `PalaceGlobalScaleArena`
  - `TaiheHallLayerReveal`
  - `ForbiddenCityTimeSandbox`
  - `DougongAnatomyExplorer`
  - `RoofRankGame`
  - `BridgeSpanProfileAxis`
  - `BridgeConstructionAnimator`
  - `BridgeEvolutionLinked`
  - `TraditionKnowledgeNetwork`
  - `CraftChronologyRiver`
  - `ArchitectureGlossaryAtlas`
- 在对照文档里额外明确了当前数据快照口径，包括：
  - 建筑样本 `433`
  - 中轴节点 `8`
  - 世界宫殿 `5`
  - 紫禁城事件 `30`
  - 斗拱构件 `21`
  - 实测桥例 `20`
  - 人物 `36`
  - 著作 `91`

### 验证结果
- 代码核对：已人工对照章节装配文件与装置组件源码，确认文档中的“当前实现位置”与真实挂载一致。
- 数据核对：已读取 `frontend/public/data/**` 当前文件规模，文档中所写条数来自实际 JSON / GeoJSON，而非旧方案口径。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 下一轮若继续沿本文件推进，建议优先补 `政章` 与 `居章` 的缺失装置，因为这两章与 `v6` 的差距最大。

---

## 最新追加（2026-04-23 · 依据改进方案 v6 重写规则与设计规范）

### 日期
- 2026-04-23

### 改动目标
- 阅读 `docs/planning/改进方案-v6.md`，把其中已经明确的“装置优先”方向沉淀进规范层。
- 修复 `project-rules.md` 与 `design.md` 之间原有的冲突项。
- 为后续章节改造提供统一的规则基线与 token 语言。

### 核心文件
- `docs/planning/改进方案-v6.md`（作为本轮对照来源）
- `docs/planning/project-rules.md`（重写）
- `docs/planning/design.md`（重写）

### 实现内容
- 重写 `project-rules.md`，把规则重点从“章节里放什么图表”调整为“每章至少一件签名装置”。
- 新增“核心方法论”与“图表瘦身规则”：
  - 明确数据可视化不等于图表绘制
  - 普通柱状图/棒棒糖/弱散点不得主导章节
  - 每章辅助图表原则上不超过 `2` 个
- 更新六章装置规则：
  - 序章强调长卷 / 等高线 / 图鉴墙
  - 居章强调矩阵之外的构造拆解与环境叠层
  - 政章强调等级轴之外的县衙游览与官府时光机
  - 极章明确引入太和殿剥层 / 时间沙盘 / 世界宫殿同尺度比较
  - 跨章强调施工过程、受力与水系叠层
  - 传章强调编年河 / 术语宝典 / 卷目沙盘
- 重写 `design.md`，统一以下冲突项：
  - 字体仅保留 `Noto Serif SC` / `Noto Sans SC` / `Playfair Display`
  - 动效时长最低值改为 `600ms`
  - 缓动收敛为唯一 `--ease-out`
  - Hero 规则改为 `>= 80vh`
  - 移除旧版对 3D 场景、`Inter`、`LXGW WenKai`、多套 easing 的兼容表述
- 在 `design.md` 中新增：
  - Design North Stars
  - Installation Grammar
  - Chapter Visual Direction
  - Compatibility accents 与更清晰的 token 结构

### 验证结果
- 文本自检：已人工核对 `project-rules.md` 与 `design.md` 的字体、动效、hero、3D 禁止项保持一致。
- 关键词扫描：未发现旧版 `400ms`、`ease-in-out`、`3D isometric`、`100vh` 等仍作为有效规则存在的残留表述；`Inter`、`LXGW WenKai` 已明确转入禁用名单。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- 后续若继续以 `改进方案-v6.md` 作为现行路线文档，建议把其中历史讨论式段落进一步整理为正式版方案，以减少“构思稿”与“执行规范”之间的语气落差。

---

## 最新追加（2026-04-23 · 全站样本口径统一为 433 并完成一致性修缮）

### 日期
- 2026-04-23

### 改动目标
- 修复“前端渲染与数据说明仍显示 861”的核心问题。
- 把前端运行数据、审计文档、统计文案统一到同一口径（433）。
- 同步清理显性硬编码数字，减少后续再次漂移风险。

### 核心文件
- `data/processed/buildings.csv`（作为本轮重生成上游）
- `frontend/public/data/buildings_points.geojson`（重生成）
- `frontend/public/data/chapter1/timeline.json`（重生成）
- `data/output/buildings_points.geojson`（重生成）
- `frontend/public/data/add/yamen_layout.json`（修复非法 JSON）
- `data/add/yamen_layout.json`（修复非法 JSON）
- `data/audit.md`（重写为单口径）
- `docs/reports/数据说明.md`（口径与不匹配项更新）
- `frontend/index.html`（meta 描述去除固定 861）
- `frontend/src/utils/homeStats.ts`（fallback 统计修正）
- `frontend/src/chapters/ThemeChapterPrelude.tsx`（去除“861 图鉴”硬编码）
- `docs/planning/改进方案-v5.md`（口径描述更新）

### 实现内容
- 从 `data/processed/buildings.csv` 重新生成并覆盖：
  - `frontend/public/data/buildings_points.geojson`
  - `data/output/buildings_points.geojson`
  - `frontend/public/data/chapter1/timeline.json`
- 新口径结果：
  - 样本总量：`433`
  - 类型分布：民居 `274`、官府 `51`、皇宫 `20`、桥梁 `88`
  - 朝代段：`10`
- 重写 `data/audit.md`，取消“前端 861 / 离线 433”双口径叙述，改为单口径说明。
- 更新 `docs/reports/数据说明.md`：
  - 建筑主样本、序章 timeline 规模改为 433 口径
  - 将 `chapter2/spatial_summary` 标记为已接入
  - 将“relations 未接入”旧结论移除
  - 统一口径章节改为当前执行状态
- 清理前端硬编码：
  - 首页 `meta description` 去除固定 861
  - `homeStats` fallback 改为 `433 / 10`
  - 序章“861 图鉴重组墙”改为无数字标题
- 自动体检补充修复：
  - 扫描前端 `"/data/**"` 引用路径，确认引用文件全部存在（0 缺失）。
  - 全量 JSON 解析检查中发现 2 处非法 JSON（双份 `yamen_layout.json`），已全部修复。

### 验证结果
- 结构校验：`buildings_points.geojson` features = `433`；`timeline.total = 433`；`type_total` 合计 = `433`。
- JSON 校验：`frontend/public/data` 与 `data` 目录 JSON 解析全部通过（0 非法文件）。
- 前端构建：`frontend` 目录执行 `npm.cmd run build`，通过（`tsc + vite build`）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无新增档案来源登记项。

### 待补项
- `docs/planning/改进方案-v6.md` 仍保留历史阶段的“861”叙事表述，若后续作为现行执行方案使用，建议另起一版统一口径。

---

## 最新追加（2026-04-22 · 装置 10/11/3/8 落地与词典独立路由）

### 日期
- 2026-04-22

### 改动目标
- 按 `docs/planning/project-rules.md` 与 `docs/planning/改进方案-v6.md` 继续推进后续装置。
- 完成装置 10（匠作营建编年河）、11（术语宝典）、3（紫禁城营建时间沙盘）、8（环境因子叠加地图）。
- 新增独立术语工具路由 `/platform/glossary`（兼容 `/present/glossary`）。
- 汇总本次对话阶段性成果：累计完成装置 `1/2/3/4/6/7/8/9/10/11/12`。

### 核心文件
- `frontend/src/components/visualizations/ForbiddenCityTimeSandbox.tsx`（新增）
- `frontend/src/components/visualizations/EnvLayerCompositeMap.tsx`（新增）
- `frontend/src/components/visualizations/CraftChronologyRiver.tsx`（新增）
- `frontend/src/components/visualizations/ArchitectureGlossaryAtlas.tsx`（新增）
- `frontend/src/pages/PlatformGlossaryPage.tsx`（新增）
- `frontend/src/chapters/ThemeDataPages.tsx`（接入装置 3/8）
- `frontend/src/chapters/ThemeChapterTradition.tsx`（接入装置 10/11）
- `frontend/src/App.tsx`（新增 glossary 路由）
- `frontend/src/styles/app-shell.css`（新增装置 3/8/10/11 与 glossary 页样式）
- `frontend/src/types/data.ts`（沿用并扩展装置相关类型）
- `frontend/src/utils/dataLoader.ts`（沿用并扩展装置相关加载函数）
- `frontend/src/components/visualizations/AncientCatalogWall.tsx`（本轮对话既有新增）
- `frontend/src/components/visualizations/BridgeConstructionAnimator.tsx`（本轮对话既有新增）
- `frontend/src/components/visualizations/BridgeSpanProfileAxis.tsx`（本轮对话既有新增）
- `frontend/src/components/visualizations/DougongAnatomyExplorer.tsx`（本轮对话既有新增）
- `frontend/src/chapters/ThemeChapterPrelude.tsx`（本轮对话既有接入装置 9）

### 实现内容
- 装置 3（极章）：
  - 新增“紫禁城营建时间沙盘”组件，支持 `1406-1911` 年份拖动与播放。
  - 建筑按建成/重修年份渐显，事件年份触发事件卡与建筑脉冲标记。
  - 接入 `ThemePalacePage`，与既有中轴叙事并行。
- 装置 8（居章）：
  - 新增环境叠层地图组件，支持 5 层开关：地形/河流/降水/驿道/建筑点。
  - 支持四类建筑点位筛选，叠层组合可用于展示“环境-分布”关系。
  - 接入 `ThemeResidencePage` 的独立 section。
- 装置 10（传章）：
  - 新增“匠作营建编年河”组件，以纵向时间河展示人物/著作/事件节点。
  - 支持分时段过滤、节点点击详情，替代原弱表达时间带 section。
- 装置 11（传章 + 独立工具）：
  - 新增交互式术语宝典组件，支持搜索、拼音索引、词条详情与关联术语。
  - 接入 `ThemeChapterTradition`。
  - 新增 `PlatformGlossaryPage` 并开通独立路由：
    - `/platform/glossary`
    - `/present/glossary`
    - `/glossary` 重定向到 `/platform/glossary`
- 规则执行说明：
  - 本轮开始前已阅读 `docs/planning/project-rules.md`（v1.2）。
  - 按 `改进方案-v6` 装置定义完成对应实现，不引入 3D/WebGL。

### 验证结果
- `frontend` 目录执行 `npm.cmd run build`：通过（`tsc + vite build`）。

### 档案来源记录
- 本轮未新增或修改 `frontend/public/data/archives/*.json`，无需新增档案条目来源登记。

### 待补项
- 装置 8 当前河流/驿道层为演示层路径，待接入项目原始地理资产后替换为真实矢量数据。
- 装置 11 当前词条规模受现有数据限制，后续按 v6 目标继续扩充到更高词条量级。
- 独立 glossary 路由已可用，若需要 `⌘K` 直接检索该路由，可在命令面板入口再补一条工具项。

---

## 最新追加（2026-04-22 · 数据口径统一与档案规则强化）

### 日期
- 2026-04-22

### 改动目标
- 一次性修复“前端文案与数据口径不一致”的主要问题。
- 统一 books/scientists 数据路径与数据内容。
- 清理序章档案遗留分支与冗余数据。
- 把“新增档案必须记录来源”写入项目强制规则。

### 核心文件
- `frontend/src/utils/dataLoader.ts`
- `frontend/src/components/platform/ChapterArchiveBlock.tsx`
- `frontend/public/data/archives/prologue_archive.json`（删除）
- `frontend/public/data/scientists.json`（新增）
- `frontend/public/data/books.json`（新增）
- `frontend/public/data/chapter8/scientists.json`（删除）
- `frontend/public/data/chapter9/books.json`（删除）
- `data/scientists.json`（同步为 36 条）
- `data/books.json`（同步为 91 条）
- `data/audit.md`（重写）
- `docs/planning/project-rules.md`
- `docs/reports/数据说明.md`
- `docs/reports/页面模块说明.md`
- `docs/planning/改进方案-v5.md`
- `README.md`

### 实现内容
- 前端知识网络数据路径改为统一读取：
  - `/data/scientists.json`
  - `/data/books.json`
- 新增并同步上述两份前端数据文件，同时删除旧路径 `chapter8/chapter9` 副本，避免双口径。
- 根目录 `data/scientists.json`、`data/books.json` 与前端版本同步，消除“根目录 20 条 vs 前端 36/91 条”冲突。
- 序章档案冗余彻底清理：
  - 删除 `prologue_archive.json`
  - 删除 `ChapterArchiveBlock` 中 chapter1 全样本表分支，仅保留 chapter2~6 档案网格与抽屉
  - 同步移除 `dataLoader` 的 chapter1 档案路径映射
- 重写 `data/audit.md` 为“前端 861 + 离线 433”双口径说明。
- 更新 `README.md` 数据同步命令，改为新统一路径。
- 在 `project-rules.md` 增加硬性规则：
  - 每次新增/修改档案数据，必须在 `progress.md` 记录条目与来源（含站点/文献/URL 或上游文件路径）。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过。

### 档案来源记录
- 本轮**未新增**档案条目，仅执行序章档案删除与路径清理，无新增来源条目需要登记。

### 待补项
- `chapter2/spatial_summary.json` 与 `data/chapter5_relations.csv` 仍未接入前端渲染，后续可按章节需求决定接入或归档。

---

## 最新追加（2026-04-22 · 数据说明与页面模块文档）

### 日期
- 2026-04-22

### 改动目标
- 输出一份完整的数据说明文档（规模、种类、字段、口径）。
- 输出一份页面模块文档（逐页模块与图表清单）。
- 明确“前端文案/逻辑与数据不匹配”问题点。

### 核心文件
- `docs/reports/数据说明.md`
- `docs/reports/页面模块说明.md`

### 实现内容
- 盘点前端运行时数据 `frontend/public/data/**` 的真实规模与字段结构。
- 盘点仓库 `data/**` 的离线/原始数据规模，并标注与前端口径差异。
- 新增“前端文案/逻辑与数据不匹配清单”，覆盖：
  - `audit.md` 的 433 口径与前端 861 口径冲突
  - `data/books.json`、`data/scientists.json` 与前端 chapter8/9 数据集不一致
  - 序章档案已隐藏但数据与分支仍保留
  - 档案目标数量与当前实际数量差距
- 逐页整理首页、六章、present 模式及全局壳层模块，重点拆解图表组件、交互和数据来源。

### 验证结果
- 本次为文档补充，不涉及运行时代码逻辑变更。

### 待补项
- 如需落地修复，可按文档中的“不匹配清单”逐项改代码/改数据口径。

---

## 最新追加（2026-04-22 · 序章档案模块移除）

### 日期
- 2026-04-22

### 改动目标
- 去掉“序·千年木石”页面末尾的档案模块。
- 保留其余五章的档案模块不变。

### 核心文件
- `frontend/src/chapters/ThemeChapterFrame.tsx`

### 实现内容
- 在章节框架中增加 `showArchive` 条件：
  - `chapter1` 不渲染 `Collection Archive · 典藏档案` 区块
  - `chapter2` 到 `chapter6` 继续渲染原有档案区块
- 未改动档案数据、抽屉组件、五章档案交互逻辑。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过。

### 待补项
- 如后续要完全隐藏序章档案数据入口，可再同步调整与序章相关的档案 JSON 维护策略。

---

## 最新追加（2026-04-22 · 全站说明文案压缩）

### 日期
- 2026-04-22

### 改动目标
- 删除章节页和可视化组件中的阐述型说明文字。
- 将说明句改为短标题/短标签，保证页面只保留必要信息层。

### 核心文件
- `frontend/src/components/visualizations/YamenHierarchyAxis.tsx`
- `frontend/src/components/visualizations/PalaceAxisAdvancedCharts.tsx`
- `frontend/src/components/visualizations/ResidenceClimateMatrix.tsx`
- `frontend/src/components/visualizations/TraditionKnowledgeNetwork.tsx`
- `frontend/src/components/visualizations/BridgeEvolutionLinked.tsx`
- `frontend/src/components/visualizations/BridgeRelayMap.tsx`
- `frontend/src/components/visualizations/ScientistTimelineBands.tsx`
- `frontend/src/components/visualizations/ProvinceCartogramMap.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/content/chapters.ts`
- `frontend/src/content/platformSite.ts`

### 实现内容
- 移除政/极/跨/传等主视觉底部长段说明文案（说明、交互提示、方法解释）。
- 居章矩阵详情区改为纯数据字段（指数、触发、均值、省份、样本），删除解释型句子与引导句。
- 极章、跨章实景 hero 副标题改为短标签，去掉叙述性表述。
- 章节摘要与目录摘要统一压缩为短词（如“中轴礼序”“结构跨径”），不再使用完整阐述句。
- 省域地图默认提示改为“省域筛选”。

### 验证结果
- `frontend` 目录执行 `npm run build`：通过（`tsc + vite build`）。

### 待补项
- 若后续继续精简，可再统一检查 `Ask` 问答模块中的提示文案是否也需要同级压缩。

---

## 最新追加（2026-04-22 · 省域 GeoJSON 绕向修复）

### 日期
- 2026-04-22

### 改动目标
- 修复全国省域地图局部空洞、错位轮廓与边界叠压问题。
- 在不改动其他正常区域渲染逻辑的前提下，纠正省级 GeoJSON 的多边形绕向。

### 核心文件
- `frontend/src/components/visualizations/ProvinceCartogramMap.tsx`

### 实现内容
- 排查发现问题根因不是 `projection` 参数本身，而是 `china-provinces.json` 中若干省份的 Polygon / MultiPolygon 外环方向与 D3 球面几何预期相反。
- 原始数据送入 `d3.geoPath` 后，江苏、浙江、山东、广东等 feature 会被解释为“全球补面”，从而导致右侧偏中区域出现空白、错位或异常轮廓。
- 在 `ProvinceCartogramMap` 内新增 `normalizeProvinceFeature()`：
  仅当 `d3.geoArea(feature) > 2π` 时，判定该 feature 被错误解释为半球以上的大面，再按 ring 级别反转坐标顺序后参与投影与渲染。
- 该修复为按 feature 自动纠偏，不会影响原本已正常渲染的区域。

### 验证结果
- `frontend` 目录执行 `npx tsc --noEmit`：通过。
- 脚本验证显示：
  修复前江苏 / 浙江 / 山东 / 广东的 `geoBounds` 均异常为 `[-180,-90] ~ [180,90]`；
  修复后恢复为各自正常省域经纬度边界。

### 待补项
- 若后续继续接入市级 / 县级边界，同样建议复用这一层绕向归一化逻辑，避免更细粒度地图出现同类问题。

---

## 最新追加（2026-04-22 · 省域地图显示与尺寸修正）

### 日期
- 2026-04-22

### 改动目标
- 修正真实省界地图在章节图表中的显示问题，解决“地图可见性弱、视觉尺寸过小”的体验问题。
- 将省域图从宽扁画幅改为更聚焦的方形展示，提升地图主体占比与交互可读性。

### 核心文件
- `frontend/src/components/visualizations/ProvinceCartogramMap.tsx`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 重写 `ProvinceCartogramMap`，将投影区域从宽扁 `viewBox` 调整为更适合中国省界展示的方形画布。
- 保留真实 GeoJSON 省界数据与 hover / click 筛选逻辑，同时让地图主体在卡片内实际占据约 `420 × 420` 的可视范围。
- 提升省界描边、无值底色、激活态阴影与图例对比，避免地图“像没有显示出来”的视觉问题。
- 为地图容器补充 `aspect-ratio: 1 / 1`、渐变底面与圆角外框，让图表在不同卡片宽度下仍保持稳定尺寸。

### 验证结果
- `frontend` 目录执行 `npx tsc --noEmit`：通过。
- 通过脚本校验新投影包围盒，地图主体范围为 `420 × 420`，显著大于旧版 `344 × 344`。

### 待补项
- 若后续仍希望进一步强化空间信息层次，可在当前省级总览稳定后继续加入“省内城市细看”联动。

---

## 最新追加（2026-04-22 · Ask Ancient Architecture 补充修正）

### 日期
- 2026-04-22

### 改动目标
- 将用户提供的 DeepSeek API key 接入本地环境变量文件。
- 修正问答抽屉发送后的滚动定位，从“直接跳到底部”改为“定位到提问消息上沿”。

### 核心文件
- `.env.local`
- `frontend/src/components/platform/AskAncientArch.tsx`
- `frontend/vite.config.ts`

### 实现内容
- 在仓库根目录新增 `.env.local`，写入 `DEEPSEEK_API_KEY` 与默认 `DEEPSEEK_MODEL`，继续通过服务端 `process.env` 读取，不改前端密钥暴露方式。
- 由于 `.gitignore` 已忽略 `.env.local`，本次 key 接入仅用于本地/部署环境，不进入版本控制。
- `frontend/vite.config.ts` 增加本地 dev API 中间件，并把 `envDir` 指向仓库根目录，使 `vite dev` 也能直接复用 `api/ask-ancient-arch.ts` 与根目录 `.env.local`。
- 问答发送后不再自动滚动到底部，而是以当前“用户问题”消息块为滚动锚点，停在问题上沿；回答和延伸阅读保留在其下方，由用户自行下滑查看。

### 验证结果
- `frontend` 目录执行 `npx tsc --noEmit`：通过。
- `frontend` 目录执行 `npm run build`：通过。

### 待补项
- 部署环境继续使用同一套 `DEEPSEEK_API_KEY` 配置即可；若改为 Vercel 控制台环境变量，可保留本地 `.env.local` 仅做开发用途。

---

## 最新追加（2026-04-22 · Ask Ancient Architecture）

### 日期
- 2026-04-22

### 改动目标
- 新增右下角浮动入口「问古建·Ask」，以抽屉式问答模块承接 AI 导览能力。
- 使用 DeepSeek API 代理 + 六章摘要检索增强（轻量 RAG）回答古建问题。
- 保留 museum catalog 语气与版式，不做 ChatGPT 灰底对话框，不打断现有首页与章节结构。

### 核心文件
- `frontend/src/components/platform/AskAncientArch.tsx`
- `frontend/src/components/platform/PlatformLayout.tsx`
- `frontend/src/content/askAncientArchKnowledge.ts`
- `frontend/src/styles/platform-shell.css`
- `api/ask-ancient-arch.ts`

### 实现内容
- 前端新增「问古建·Ask」按钮，与现有 `⌘K` 目录入口并列，打开后显示 `480×600` 级别的右下角抽屉式问答面板。
- 对话历史持久化到 `localStorage`，支持示例提问、回车发送、Esc 关闭、清空记录。
- 每次提问先执行六章摘要检索，向服务端传入 `question + context + history + references`。
- 服务端新增 `api/ask-ancient-arch.ts`，从 `DEEPSEEK_API_KEY` 读取密钥，代理调用 DeepSeek `chat/completions`，避免前端泄露 key。
- 每条回答都带 3 个“延伸阅读”章节入口，点击后沿用现有 `toModeRoute(...)` 跳转章节。
- 当服务端环境变量尚未配置或 API 不可用时，前端自动回退到本地“馆内摘要问答”模式，不阻塞演示。

### 合规备注
- 已核对 `docs/planning/project-rules.md`：本轮更新已同步写入 `docs/reports/progress.md`，符合流程要求。
- 已核对 `docs/competition/4c2026-national-notice.md` 与 `docs/planning/改进方案-v5.md`：DeepSeek 在赛事允许使用的国产 AI 工具名单内。
- 比赛报名表的“AI 使用记录”栏需补充填写：`DeepSeek API`、用途（古建问答/RAG）、实现方式（Vercel Functions 或同类服务端代理 + 前端抽屉问答）。

### 验证结果
- `frontend` 目录执行 `npx tsc --noEmit`：通过。
- `frontend` 目录执行 `npm run build`：通过。
- `frontend` 目录执行 `npx tsc ../api/ask-ancient-arch.ts --module NodeNext --moduleResolution NodeNext --target ES2022 --noEmit --types node`：通过。
- `frontend` 目录执行 `npm run lint`：未通过，但均为既有仓库遗留问题，未新增本轮 Ask 模块报错。

### 待补项
- 在部署平台配置 `DEEPSEEK_API_KEY`，可选补充 `DEEPSEEK_MODEL`、`DEEPSEEK_BASE_URL`。
- 如正式采用 Vercel Functions 发布，需在部署控制台验证 `/api/ask-ancient-arch` 可直接被前端同源访问。
- 若后续需要更强 RAG，可继续把六章正文拆成更细颗粒摘要块，而不只是章节级摘要。

---

## 最新追加（2026-04-22 · hero 三章重做）

### A. 规则同步（先读规则后改造）
- 已按流程先阅读 `docs/planning/project-rules.md` 再执行代码改造。
- 规则升级至 `v1.2`，新增 hero 震撼度约束：
  - 每章 hero 需具备“停留 2 秒”吸引力
  - hero 默认高度不低于 `80vh`
  - 居/极/跨三章禁止抽象几何占位符替代实景主视觉

### B. 居章 hero 改造（白房子占位符删除）
- 新增 `ResidenceRibbonHero`：
  - 文件：`frontend/src/components/visualizations/ResidenceRibbonHero.tsx`
  - 6 张民居实景横向 ribbon，可横向滚动浏览
  - hover 某张后向下联动矩阵气候带高亮
- `ResidenceClimateMatrix` 增加外部联动高亮能力：
  - 文件：`frontend/src/components/visualizations/ResidenceClimateMatrix.tsx`
  - 新增 `externalFocusRow` 传参，支持整行高亮
- `ThemeResidencePage` 接入联动：
  - 文件：`frontend/src/chapters/ThemeDataPages.tsx`
  - hero hover -> matrix 对应气候带高亮

### C. 极章 hero 改造（三角形删除）
- 删除抽象三角形首屏表达，改为实景图 hero：
  - 图片：`/images/palace/紫禁城俯瞰.png`
  - 文案叠加：`极·礼制之巅`
  - 动画：`scale(1.0 -> 1.05)`，`6000ms`，`--ease-out`

### D. 跨章 hero 改造（抽象拱形删除）
- 删除大蓝色抽象拱形 SVG，改为实景图 hero：
  - 图片：`/images/bridge/卢沟桥远景.png`
  - 中部标题压字：`跨·工程之巧`
  - 同步使用 6 秒慢推镜头动画

### E. 框架与样式层改动
- `ThemeChapterFrame` 新增 `heroContent` 插槽，支持章节级定制 hero：
  - 文件：`frontend/src/chapters/ThemeChapterFrame.tsx`
- 样式更新：
  - 文件：`frontend/src/styles/app-shell.css`
  - 新增 `sig-vis--custom`（80vh）
  - 新增 photo hero / ribbon hero / 矩阵联动高亮样式

### F. 验证
- 前端构建通过：`npm run build`（frontend）

### G. 待补项
- 若后续补充更多民居 ribbon 图片，建议按 6-8 张控制并保持气候带覆盖均衡。
- 章节截图审阅可继续检查：极/跨 hero 文案在不同分辨率下是否需要再微调排版。

---

## 最新追加（2026-04-22）

### A. 规则文档修订
- 已更新 `docs/planning/project-rules.md` 到 `v1.1`（日期 2026-04-22）。
- 新增强制流程规则：
  - 每次更新前先阅读 `project-rules.md`
  - 每次更新后必须同步写入 `docs/reports/progress.md`
  - 进展记录需含日期、目标、核心文件、验证结果、待补项

### B. 章节过渡与导航（本轮延续）
- 已落地章节页底部「上一章 / 下一章」整屏过渡区（`ChapterFlowNav`）。
- 保留 `⌘K` 命令面板，右下角入口文案调整为更克制的“目录”。

### C. 新增典藏档案系统（本轮核心）
- 新增组件：
  - `frontend/src/components/platform/ArchiveDrawer.tsx`
  - `frontend/src/components/platform/ChapterArchiveBlock.tsx`
- 在 `ThemeChapterFrame` 末尾统一插入「Collection Archive · 典藏档案」区块，覆盖六章页面。
- 抽屉能力：
  - 右侧滑出，宽度 480px（移动端全宽）
  - 四区结构：图集 / 介绍 / 故事 / 出处与延伸
- 序章档案区：
  - 改为全样本检索表（支持类型 / 省份 / 朝代筛选 + 关键词搜索）
  - 支持行点击打开档案抽屉

### D. 档案数据结构与首批数据
- 新增目录：`frontend/public/data/archives/`
- 已创建 6 个章节档案 JSON：
  - `prologue_archive.json`
  - `dwelling_archive.json`
  - `governance_archive.json`
  - `palace_archive.json`
  - `bridge_archive.json`
  - `tradition_archive.json`
- 每条条目字段遵循：
  - `id / name / dynasty / province / type / intro_short / intro_long / images[] / story / coords / refs`

### E. 类型与加载层同步
- `frontend/src/types/data.ts`：新增 `ArchiveItem / ChapterArchiveData` 等类型。
- `frontend/src/utils/dataLoader.ts`：新增 `loadChapterArchive(chapterId)` 与章节档案路径映射。

### F. 样式层更新
- `frontend/src/styles/app-shell.css`：
  - 新增档案网格卡片样式
  - 新增 `ArchiveDrawer` 抽屉样式
  - 新增序章全样本表筛选与表格样式

### G. 验证
- 前端构建验证：`frontend` 目录执行 `npm run build` 成功通过。

### H. 待补项（人工）
- 当前六个档案 JSON 为首批样例数据，尚未达到“每章 12-15 条，共 60-80 条”目标。
- 后续需按章节批量补录并人工核对来源与文案长度。

---

## 0. 当前状态快照（最新）

- 分支状态：`master...origin/master`
- 历史提交总数：`60`
- 当前未提交改动（本地工作区）：
  - `D VISUAL/chapter3_palace_axis.json`
  - `D VISUAL/palace-axis-scrollytelling.html`
  - `D VISUAL/variant-a-minimal-editorial.html`
  - `D VISUAL/variant-b-cinematic-light.html`
  - `D VISUAL/variant-c-museum-catalog.html`
  - `D docs/reports/progress.md`（本文件正在重建）

---

## 1. 最新变更（重点，按时间倒序）

### 1.1 2026-04-22 00:19（`b0f2cb7`）
- 主题可视化强化：
  - 「居」章节矩阵由 `3×5` 调整为 `5×5`
  - 「传」章节增加关系强度筛选
  - 「政」「跨」章节区分“实测”与“参照/补点”表达
- 主要改动文件：
  - `frontend/src/components/visualizations/ResidenceClimateMatrix.tsx`
  - `frontend/src/components/visualizations/ResidenceAuxCharts.tsx`
  - `frontend/src/components/visualizations/TraditionKnowledgeNetwork.tsx`
  - `frontend/src/components/visualizations/YamenHierarchyAxis.tsx`
  - `frontend/src/components/visualizations/BridgeEvolutionLinked.tsx`
  - `frontend/src/chapters/ThemeDataPages.tsx`

### 1.2 2026-04-21 23:50（`b8942e4`）
- 「极·礼制之巅」章节补充高级可视化图组。
- 新增：
  - `frontend/src/components/visualizations/PalaceAxisAdvancedCharts.tsx`
- 同步更新章节挂载与样式：
  - `frontend/src/chapters/ThemeDataPages.tsx`
  - `frontend/src/styles/app-shell.css`

### 1.3 2026-04-21 21:02（`4e65ddf`，rebase 后）
- 删除“说教型文字”、删除章节目录页入口 `/platform/chapters` 的页面承载。
- 首页与序章交互修订（泳道图/长卷相关交互入口调整）。
- 关键路由与页面变化：
  - `frontend/src/App.tsx`：`/platform/chapters` 重定向到 `/platform`
  - `frontend/src/pages/PlatformSectionPage.tsx`：删除
  - `frontend/src/pages/PlatformHomePage.tsx`：首页 filmstrip 跳转、拖拽逻辑
  - `frontend/src/components/visualizations/TemporalPanorama.tsx`
  - `frontend/src/components/visualizations/PalaceAxisScroll.tsx`

---

## 2. 前端界面变更总览（从头到尾）

### 2.1 架构与路由
- 初期（2026-04-16）完成 React + 多章节骨架（Cover/Chapter/Epilogue）。
- 中期（2026-04-18 ~ 2026-04-20）转向平台化：
  - 引入 `PlatformLayout`、`PlatformHomePage`、`PlatformSectionPage`
  - 首页/章节页分离
- 后期（2026-04-21）统一入口：
  - `/platform` 作为首页与导航中枢
  - `/platform/chapters` 被重定向并最终移除对应页面文件
  - 新增 `/present` 全屏答辩模式（保留路由壳，供演示使用）

### 2.2 视觉系统迁移（variant-c 语言）
- 视觉 token 文档化并落地至样式层：
  - `docs/planning/design.md`
  - `frontend/src/styles/app-shell.css`
  - `frontend/src/styles/platform-shell.css`
- 全站趋向 museum-catalog 风格：
  - 宣纸底色、墨色层级、章节强调色
  - museum header / museum label / filmstrip 入口
  - 命令面板（`CommandPalette.tsx`）承担跳转能力

### 2.3 首页（Hero + Filmstrip）
- Hero 改为紫禁城语义主视觉（SVG + 照片层叠）。
- Filmstrip 六章入口接入真实路由（按 `platformSite.ts`）。
- 交互历史：
  - 首屏错峰淡入
  - 横向拖拽（pointer 事件）
  - hover 轻微变色
  - 图片懒加载（`loading="lazy"`）

### 2.4 六章可视化主线（现状）
- 序：`TemporalPanorama.tsx`（千年木石时间泳道）
- 居：`ResidenceClimateMatrix.tsx` + `ResidenceAuxCharts.tsx`
- 政：`YamenHierarchyAxis.tsx`
- 极：`PalaceAxisScroll.tsx` + `PalaceAxisAdvancedCharts.tsx`
- 跨：`BridgeEvolutionLinked.tsx`
- 传：`TraditionKnowledgeNetwork.tsx`

### 2.5 与“精简文案”相关改动
- 2026-04-21 提交明确删除大量阐述性文本，并删目录页入口。
- 章节文本结构被压缩，主视觉优先级提升。

---

## 3. 数据变更总览（从头到尾）

### 3.1 原始数据接入期（2026-04-11 ~ 2026-04-13）
- 首批导入竞赛通知、国保/行政区划/河流水系等源数据。
- 多次增删 zip/shp 过程后，形成较稳定 `source_assets` 基础。

### 3.2 数据清洗与分类期（2026-04-13 ~ 2026-04-16）
- 完成古建筛选、朝代标准化、自动分类、人工复核流程。
- 代表提交：
  - `2f01a85`：步骤 1.1~1.5
  - `41af748`：权重分类器与白名单逻辑
  - `f52876e`：数据工程完成（多章输出）

### 3.3 章节数据标准化期（2026-04-20）
- `ReSTART` 后核心章节数据集中到 `data/`：
  - `data/chapter2_yamen_hierarchy.json`
  - `data/chapter3_palace_axis.json`
  - `data/chapter4_bridges_detail.json`
  - `data/books.json`
  - `data/scientists.json`
- 同步保留 CSV：
  - `chapter2_yamen_hierarchy.csv`
  - `chapter3_palace_axis.csv`
  - `chapter4_bridges_detail.csv`
  - `chapter5_relations.csv`

### 3.4 当前数据目录结果
- 主数据：
  - `data/processed/buildings.csv`
  - `data/processed/buildings.geojson`
  - `data/output/buildings_points.geojson`
- 章节/人物书籍：
  - 见 `data/chapter*.json`、`data/books.json`、`data/scientists.json`
- 审计文档：
  - `data/audit.md`

---

## 4. 目录结构与命名演化

### 4.1 历史重构节点
- `39b6aae`（2026-04-11）：首次大规模目录重组与命名清晰化。
- `662b076`（2026-04-20）：`ReSTART`，移除超大源数据文件，重建轻量可交付结构。
- `d18bfc8`（2026-04-21）：规划文档迁入 `docs/planning`、进展迁入 `docs/reports`。

### 4.2 当前根目录（结果）
- `.agents/`
- `analysis/`
- `archive/`
- `backend/`
- `data/`
- `docs/`
- `frontend/`
- `README.md`
- `variant-c-museum-catalog.html`

### 4.3 当前文档分层（结果）
- `docs/competition/`：赛事通知、模板、报名相关材料
- `docs/planning/`：`design.md`、`project-plan-v4.md`、`project-rules.md`
- `docs/reports/`：项目进展文档（本文件）

---

## 5. 项目方案与规则变更（从头到尾）

### 5.1 方案主线
- 初期：`[项目] 初始化项目结构与任务规划`（`83d5e30`）
- 修订：`[项目] 修正方案`（`db25624`）
- 定稿化：
  - `docs/planning/project-plan-v4.md`
  - `docs/planning/design.md`
  - `docs/planning/project-rules.md`

### 5.2 当前方案文档状态
- `project-plan-v4.md`：12 步路线图，覆盖六章主视觉、交互硬约束、答辩准备。
- `project-rules.md`：统一规则（技术边界、视觉约束、路由与动画规范）。
- `design.md`：token 与视觉系统唯一来源（颜色、字体、间距、动效）。

---

## 6. Git 拉取记录（reflog，最新在前）

| 时间 | 记录 |
|---|---|
| 2026-04-22 00:19:55 | `b0f2cb7` `pull: Fast-forward` |
| 2026-04-21 21:02:47 | `4e65ddf` `pull --rebase origin master (finish)` |
| 2026-04-21 21:02:47 | `4e65ddf` `pull --rebase origin master (pick): 删去说教文字，目录页，泳道图修改` |
| 2026-04-21 16:42:42 | `463afec` `pull --rebase origin master (start)` |
| 2026-04-19 16:30:29 | `9dedd89` `pull origin master: Merge made by the 'ort' strategy.` |
| 2026-04-19 13:08:05 | `ca12a03` `pull: Fast-forward` |
| 2026-04-18 21:23:33 | `1a0ccf1` `pull: Fast-forward` |
| 2026-04-18 21:17:07 | `c5407c1` `pull: Fast-forward` |
| 2026-04-18 20:01:48 | `401f14c` `pull: Fast-forward` |
| 2026-04-17 17:11:05 | `73ce56b` `pull: Fast-forward` |
| 2026-04-13 11:39:28 | `58e4ac6` `pull: Merge made by the 'ort' strategy.` |
| 2026-04-12 21:23:57 | `6527b40` `pull: Fast-forward` |
| 2026-04-11 16:27:06 | `b5abc61` `pull: Fast-forward` |
| 2026-04-11 16:25:05 | `804dc14` `pull origin master: Merge made by the 'ort' strategy.` |

---

## 7. 合并记录（merge commits，最新在前）

| 时间 | 提交 | 作者 | 说明 |
|---|---|---|---|
| 2026-04-21 16:42:42 | `463afec` | jjt | Merge branch 'master' |
| 2026-04-20 20:01:00 | `6c146c1` | jjt | Merge branch 'master' |
| 2026-04-19 17:23:04 | `e528463` | jjt | Merge branch 'master' |
| 2026-04-19 15:42:31 | `83d93f7` | Fang Jinyi | Merge branch 'master' |
| 2026-04-13 11:39:28 | `58e4ac6` | Oeight | Merge branch 'master' |
| 2026-04-11 16:25:05 | `804dc14` | Oeight | Merge branch 'master' |

---

## 8. 关键 Git 操作补充（非 pull）

- 分支重命名轨迹（reflog）：
  - `master -> main -> master`（2026-04-20）
- 历史回退与重建：
  - 存在 `reset HEAD~1`、`revert`、`ReSTART` 等操作，用于清理大文件与重整结构。
- 与你本地报错相关的关键事实：
  - 本地曾产生 `7db11e4`，随后通过 `pull --rebase` 重放为 `4e65ddf`，属于正常 rebase 结果。

---

## 9. 全量提交清单（60 条，最新在前）

1. `b0f2cb7` | 2026-04-22 00:19:55 +0800 | jjt | 居章节从 3×5 升到了 5×5，传 章节加了关系强度筛选，政 和 跨 章节把“实测”和“参照/补点”分开表达了
2. `b8942e4` | 2026-04-21 23:50:35 +0800 | jjt | 极·礼制之巅部分加可视化
3. `4e65ddf` | 2026-04-21 21:02:47 +0800 | Oeight | 删去说教文字，目录页，泳道图修改
4. `463afec` | 2026-04-21 16:42:42 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
5. `d18bfc8` | 2026-04-21 16:31:07 +0800 | Oeight | 再次优化
6. `c75dd2b` | 2026-04-20 23:46:24 +0800 | Oeight | 粗略的插入了图片
7. `662b076` | 2026-04-20 23:36:07 +0800 | Oeight | ReSTART (移除超大源数据文件)
8. `6c146c1` | 2026-04-20 20:01:00 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
9. `78dcce2` | 2026-04-20 09:45:30 +0800 | Oeight | 前端设计完毕，重新开始数据清理和数据收集
10. `e528463` | 2026-04-19 17:23:04 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
11. `c425597` | 2026-04-19 16:26:53 +0800 | Oeight | 简化整合
12. `83d93f7` | 2026-04-19 15:42:31 +0800 | Fang Jinyi | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
13. `c152fd4` | 2026-04-19 15:39:34 +0800 | Fang Jinyi | sunday完全简化但运行有错
14. `2d43ed0` | 2026-04-19 13:17:27 +0800 | Oeight | zkr汇集本地文件与当前
15. `ca12a03` | 2026-04-19 13:08:05 +0800 | Fang Jinyi | 早上最新
16. `3b39394` | 2026-04-18 22:06:51 +0800 | Oeight | 数据收集DONE
17. `1a0ccf1` | 2026-04-18 21:23:33 +0800 | jjt | 更新数据-科学家/专著csv版本
18. `c5407c1` | 2026-04-18 21:17:07 +0800 | jjt | 更新数据-科学家和专著
19. `d58e701` | 2026-04-18 21:14:34 +0800 | Fang Jinyi | 新主题带地图
20. `401f14c` | 2026-04-18 20:01:48 +0800 | Fang Jinyi | 改主题前最后一版
21. `7a38829` | 2026-04-18 15:59:02 +0800 | Fang Jinyi | 新增内容
22. `51348f8` | 2026-04-18 14:33:27 +0800 | Fang Jinyi | 山西
23. `ee8b052` | 2026-04-18 14:01:02 +0800 | Fang Jinyi | 导引栏设计 内容分栏设计
24. `3b551ab` | 2026-04-18 12:24:26 +0800 | Oeight | 260418前端改版
25. `46664fb` | 2026-04-17 21:47:02 +0800 | Oeight | 解决前端问题“
26. `73ce56b` | 2026-04-17 17:11:05 +0800 | jjt | 第二版本pro
27. `60e5458` | 2026-04-17 16:54:41 +0800 | jjt | 第二版本：拆开了主页面和五个模块
28. `62a5b2a` | 2026-04-17 16:00:31 +0800 | jjt | 第一版本：带卡片旋转，整体还是一个滑动
29. `f9ec0da` | 2026-04-17 15:39:20 +0800 | jjt | 地图底色更改
30. `3d6e9d4` | 2026-04-16 17:02:32 +0800 | jjt | jjt-run
31. `25f0c92` | 2026-04-16 08:55:21 +0800 | Oeight | 20260416初版v1DONE
32. `30dd36d` | 2026-04-16 08:54:47 +0800 | Oeight | 20260416初版v1DONE
33. `40cada0` | 2026-04-16 05:24:08 +0800 | Oeight | [前端] 完成五章 scrollytelling 骨架（GSAP+Lenis+Mapbox+D3）
34. `3854c68` | 2026-04-16 01:30:08 +0800 | Oeight | 阶段二分析（2.1-2.9） │ ✅ Hexbin GWR、ECDF、桑基图、风险指数
35. `f52876e` | 2026-04-16 01:09:25 +0800 | Oeight | 数据工程完成
36. `41af748` | 2026-04-15 21:21:34 +0800 | Oeight | [数据] 合并权重分类器+白名单优先排除逻辑，保留957条古建筑
37. `2f01a85` | 2026-04-13 19:09:34 +0800 | Oeight | [数据] 完成步骤1.1-1.5：解析国保名录、朝代标准化、筛选古建筑、自动分类
38. `db25624` | 2026-04-13 19:01:41 +0800 | Oeight | [项目] 修正方案：赛事时间节点、排除范围、配色方案二、生存分析说明、交付物清单
39. `83d5e30` | 2026-04-13 18:16:36 +0800 | Oeight | [项目] 初始化项目结构与任务规划
40. `58e4ac6` | 2026-04-13 11:39:28 +0800 | Oeight | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
41. `331a877` | 2026-04-13 11:34:50 +0800 | Oeight | 5058
42. `9ad4380` | 2026-04-12 22:44:21 +0800 | jjt | 四个完成
43. `fcc49c8` | 2026-04-12 22:04:15 +0800 | jjt | DEM
44. `038f0eb` | 2026-04-12 21:51:43 +0800 | jjt | 添加明代驿道路网
45. `12ad6f1` | 2026-04-12 21:44:32 +0800 | jjt | 添加数据，河流水系 SHP
46. `ad03740` | 2026-04-12 21:27:20 +0800 | Weslie | Delete 数据/04_河流水系/v6_1820_coded_rvr_lin_utf.zip
47. `5f70c20` | 2026-04-12 21:25:53 +0800 | Weslie | Delete 数据/04_河流水系/test
48. `ce33ac7` | 2026-04-12 21:25:34 +0800 | Weslie | 河流水系 SHP - 1820
49. `a877669` | 2026-04-12 21:25:03 +0800 | Weslie | Delete 数据/v6_1820_coded_rvr_lin_utf.zip
50. `6527b40` | 2026-04-12 21:23:57 +0800 | Weslie | test
51. `4574e35` | 2026-04-12 21:21:37 +0800 | Weslie | 河流水系 SHP
52. `271654e` | 2026-04-12 21:15:52 +0800 | Weslie | Delete 数据/v6_1820_coded_rvr_lin_utf.zip
53. `b8cac3e` | 2026-04-12 21:11:03 +0800 | Weslie | 河流水系 SHP
54. `ae95787` | 2026-04-11 17:31:18 +0800 | Oeight | 重写 README：补充数据目录详细说明
55. `39b6aae` | 2026-04-11 17:27:53 +0800 | Oeight | 重组项目目录结构，清晰化文件命名
56. `b5abc61` | 2026-04-11 16:27:06 +0800 | Oeight | Create README.md
57. `804dc14` | 2026-04-11 16:25:05 +0800 | Oeight | Merge branch 'master' of https://github.com/Oeightsix/<legacy-repo-name>
58. `b021406` | 2026-04-11 16:22:45 +0800 | Oeight | 补全数据
59. `b489a35` | 2026-04-11 15:55:35 +0800 | Weslie | Add files via upload
60. `ace4c67` | 2026-04-11 15:46:50 +0800 | Oeight | Initial commit: 上传比赛通知和数据步骤

---

## 10. 当前目录结果（用于后续协作核对）

### 10.1 docs
- `docs/competition/`：赛事通知、模板、报名与版权材料
- `docs/planning/`：
  - `design.md`
  - `project-plan-v4.md`
  - `project-rules.md`
- `docs/reports/`：
  - `progress.md`（本文件）

### 10.2 data
- 关键章节数据：
  - `chapter2_yamen_hierarchy.{csv,json}`
  - `chapter3_palace_axis.{csv,json}`
  - `chapter4_bridges_detail.{csv,json}`
- 关联数据：
  - `books.json`
  - `scientists.json`
  - `chapter5_relations.csv`
- 工程输出：
  - `processed/`（buildings、quality report、review）
  - `output/`（buildings_points 等）
  - `source_assets/`（12 类原始资产）

### 10.3 frontend/src
- 页面层：`PlatformHomePage.tsx`、`PlatformArticlePage.tsx`、redirect 页
- 可视化层：7 个主视觉组件 + 章节装配页
- 样式层：`app-shell.css`、`platform-shell.css`、`variables.css`

---

## 11. 备注

- 本文由仓库内 `git log / git reflog / 当前目录与关键源码` 复盘生成，已覆盖你要求的：
  - Git 拉取记录
  - 前端界面改动
  - 数据改动
  - 目录结构结果
  - 方案与规则文档演进
- 后续若继续迭代，建议每次提交后在本文件顶部追加“`新增记录块`”，并保持倒序。
## 最新追加（2026-04-22 · 真实省界 GeoJSON 图表升级）
### 日期
- 2026-04-22

### 改动目标
- 将“居 / 政 / 跨”三章的省域分布图，从简化省域示意图升级为基于真实省界 GeoJSON 的 choropleth 地图。
- 借助新增全国省市县边界数据，进一步兑现“减少同质化图表、提高信息密度与视觉层次”的章节结构优化目标。
- 同步收紧序章与传章的图表数量与结构，保持每章 3–5 个高价值图表。

### 核心文件
- `frontend/public/data/china-provinces.json`
- `frontend/src/components/visualizations/ProvinceCartogramMap.tsx`
- `frontend/src/components/visualizations/BridgeRelayMap.tsx`
- `frontend/src/components/visualizations/ScientistTimelineBands.tsx`
- `frontend/src/components/visualizations/TemporalPanorama.tsx`
- `frontend/src/chapters/ThemeChapterPrelude.tsx`
- `frontend/src/chapters/ThemeDataPages.tsx`
- `frontend/src/chapters/ThemeChapterTradition.tsx`
- `frontend/src/utils/dataLoader.ts`
- `frontend/src/utils/provinceUtils.ts`
- `frontend/src/types/data.ts`
- `frontend/src/styles/app-shell.css`

### 实现内容
- 将 `data/全国省市县边界GEOJson数据(不含乡镇街道)(边界数据已压缩)/map/china-aliyun.json` 复制到前端静态目录，新增 `frontend/public/data/china-provinces.json` 作为真实省级边界底图。
- 新增 `loadChinaProvinceGeoJson()`，并补充 `ChinaProvinceFeatureProperties` 类型，使前端地图组件直接读取标准 GeoJSON 省界。
- 重写 `ProvinceCartogramMap`：保留原有筛选接口，但内部从“省域简图 fallback”切换为真实省界渲染；支持 hover、点击筛选、Top 5 排名联动。
- 序章精简为 3 图结构：保留 `TemporalPanorama` 主视觉，删除重复省份/类型图，只保留朝代热度矩阵与类型堆叠图；同时提升时空泳道点密度与层叠彩点效果。
- 居章改为 3 图结构：保留 5×5 气候形制矩阵主图，新增真实省界地图筛选，散点图与筛选省域联动。
- 政章改为 3 图结构：保留衙署等级展开轴，新增真实省界地图与“衙署功能分区矩阵”，删除低效重复统计。
- 跨章改为 3 图结构：保留双联动主视觉，新增真实省界地图与桥梁结构传播空间图，增强“空间 + 连接”层次。
- 传章改为 5 图结构：保留知识网络主图，以 `ScientistTimelineBands` 替代人物朝代柱状图，并收束为技术结构与著作分类两组辅助图。
- 样式层补充真实地图、时间带、传播图与空态的 museum catalog 视觉语言。

### 验证结果
- `frontend` 目录执行 `npx tsc --noEmit`：通过。
- `frontend` 目录执行 `npm run build`：通过。

### 待补项
- 当前已接入省级真实边界；若下一轮继续深化，可基于同一批 `city/`、`county/` 数据做省内 drilldown 或 city/county 级联筛选。
- `china.json` / `china-old.json` 属于压缩编码坐标版本，暂未用于前端；当前采用的是标准 GeoJSON 的 `china-aliyun.json`。

---

