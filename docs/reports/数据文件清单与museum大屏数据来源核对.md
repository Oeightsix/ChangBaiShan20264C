# 数据文件清单与 `platform/museum` 大屏数据来源核对

## 1. 盘点范围与结论口径
- 本次已递归检查两套数据目录：
- `data/`（原始/中间层/建模层/空间底图）
- `frontend/public/data/`（前端运行时实际读取数据）
- 二进制文件（如 `.shp/.dbf/.xlsx/.tif/.zip`）无法直接在文本层“读内容”，本报告给出其文件类型与用途归类；结构化文件（`.json/.geojson/.csv`）给出字段、记录量、内容主题。
- 重点结论：`http://localhost:5173/platform/museum` 入口的大屏组件**加载了大量真实数据文件**，但当前页面上主要图表多数使用了组件内硬编码样例数据（演示数据）。

## 2. `data/` 目录总览（已扫描）
- 扩展名统计：`.json` 415、`.csv` 27、`.geojson` 13、`.zip` 9、`.shp/.shx/.dbf/.prj` 各 7、`.tif` 3、`.xlsx` 2 等。
- 关键异常：`data/add/yamen_layout.json` 为**无效 JSON**（语法损坏），与前端实际使用的 `frontend/public/data/add/yamen_layout.json` 不同。

## 3. `data/` 结构化数据（按模块）

### 3.1 layer1 实体层（`data/layer1_entity/*.json`）
- `buildings.json`：433 条；字段含 `name/type/dynasty/province/material/climate_zone/year_start~year_end/elevation/temperature/precipitation/style_school/structural_system` 等。
- `bridges.json`：20 条；桥梁基础属性（跨径、材料、结构类型、年代、状态等）。
- `bridge_types.json`：4 条；桥型结构原理与典型跨径区间。
- `bridge_construction_steps.json`：8 条；桥梁施工步骤（顺序、描述、图像引用）。
- `palaces.json`：8 条；宫殿尺度与礼制字段（开间、台基层、高度等）。
- `global_palaces.json`：5 条；全球宫殿对比数据。
- `yamens.json`：32 条；衙署基础信息。
- `yamen_sites.json`：30 条；衙署站点（时段/状态/置信度）。
- `yamen_spaces.json`：7 条；衙署空间节点（功能、游览顺序）。
- `persons.json`：36 条；匠师人物与师承关系。
- `books.json`：91 条；营造典籍信息。
- `relations.json`：83 条；实体关系边（source/target/relation_type/weight）。
- `terms.json`：10 条；术语定义。
- `dougong_components.json`：21 条；斗栱构件。
- `roof_types.json`：8 条；屋顶类型与等级。

### 3.2 layer2 空间层（`data/layer2_spatial/*.geojson`）
- `building_points.geojson`：433 要素，建筑点位。
- `bridge_points.geojson`：20 要素，桥梁点位。
- `river_system.geojson`：河网线要素（与前端同类数据对应）。
- `annual_rainfall.geojson`：161353 要素，降水栅格矢量化结果。
- `ming_road.geojson`、`palace_zones.geojson`、`global_palace_footprints.geojson`、`yamen_points.geojson`、`yamen_time_points.geojson` 等用于专题叠加。
- `contour_lines.geojson` 当前 `features` 为空（0）。

### 3.3 layer3/layer4 与输出层
- `layer3_media/media_registry.json`：媒体索引注册表。
- `layer4_timeline/events.json`、`layer4_timeline/yamen_events.json`：时间事件流。
- `output/buildings_points.geojson`：建筑点导出结果。

### 3.4 ai_workbench 工作表（`data/ai_workbench/worksheets/*.csv`）
- 共 19 张核心表，桥梁/衙署/宫殿/术语/关系/媒体归属/第五章装置等。
- 样例记录量：`01_bridges_basic.csv` 50、`15_dwelling_style.csv` 274、`16_chapter5_node_media.csv` 119。
- 字段特征：大量 `AI置信度/AI依据/需人工复核` 字段，说明是“AI+人工校核”工作底表。

### 3.5 原始源资产（`data/source_assets`、`data/dataverse_files`、`data/全国省市县边界Geojson`）
- 行政区划全国边界：省级与地市级大量 GeoJSON（`map/province/*.json`、`map/city/*.json`）。
- CHGIS、河流、道路、DEM、降水、国保单位等源文件包括 `shp/dbf/prj/shx/cpg`、`xlsx/xls`、`tif`、`zip`。
- 用途：作为前处理输入，不直接给前端渲染。

## 4. `frontend/public/data/`（前端实际运行数据）
- 统计：`json` 36、`geojson` 5。
- 根数据：
- `buildings_points.geojson`（433）
- `river_system.geojson`（5983）
- `china-provinces.json`（35）
- `shanxi.geojson`（1）
- 分章数据：
- `chapter1/timeline.json`、`chapter1/dynasty_points.json`
- `chapter2/chapter2_yamen_hierarchy.json`、`chapter2/spatial_summary.json`
- `chapter3/chapter3_palace_axis.json`、`chapter3/yamen_tour.json`、`chapter3/yamen_time_machine.json`、`chapter3/county_network_time_machine.json`
- `chapter4/chapter4_bridges_detail.json`、`chapter4/imperial_palaces_comparison.json`
- `chapter5/books.json`、`scientists.json`、`science_knowledge.json`、`chapter5_relations.json`、`node_media.json`、`archive_artifacts.json`、`structure_layers.json`、`bridge_*_v2.*`、`hero_stats.json`
- 补充数据：
- `add/*.json`（`architecture_terms`、`dougong_components`、`roof_types`、`global_palaces`、`forbidden_city_events`、`yamen_layout` 等）
- `archives/*.json`（`dwelling/governance/palace/bridge/tradition` 五章档案抽屉）

## 5. `http://localhost:5173/platform/museum` 大屏数据核对（按模块位置）

## 5.1 页面入口与组件链路
- 路由页：`frontend/src/pages/PlatformMuseumPage.tsx`
- 初始展示：`BigScreenDashboard`（`mode="museum-entry"`）
- 点击“进入3D博物馆”后：切换到 `/museum/index.html?skipDashboard=1...` iframe。

## 5.2 大屏加载的真实数据文件（已确认在 `loadDashboardData` 中读取）
- `buildings_points.geojson`
- `chapter1/timeline.json`
- `chapter5/books.json`
- `chapter5/scientists.json`
- `chapter5/chapter5_relations.json`
- `chapter5/science_knowledge.json`
- `add/architecture_terms.json`
- `chapter5/node_media.json`
- `chapter5/archive_artifacts.json`
- `chapter5/structure_layers.json`
- `archives/{dwelling,governance,palace,bridge,tradition}_archive.json`
- `chapter2/chapter2_yamen_hierarchy.json`
- `chapter3/yamen_tour.json`
- `chapter3/chapter3_palace_axis.json`
- `add/forbidden_city_events.json`
- `add/global_palaces.json`
- `chapter4/imperial_palaces_comparison.json`
- `chapter5/bridge_details_v2.json`
- `chapter5/bridge_construction_v2.json`
- `chapter5/bridge_types_v2.json`
- `add/dougong_components.json`
- `add/roof_types.json`

## 5.3 模块级真/假数据判定（当前实现）

### 中央区（Center）
- 模块：`CentralGlobe`
- 图表：中心总量球 + 四个节点气泡 + 下方四个指标条
- 真数据：
- 中心大数字 `totalValue` 来自 `loadDashboardData().telemetry` 汇总（真实文件计算）。
- 假数据/硬编码：
- 四个节点数值 `28/85/142/524` 写死。
- 下方指标 `433 / 8.2k / 12.5k / 90.4%` 写死（不是实时计算字段）。

### 左上（Left-Top）
- 模块：`RegionalCharacterMatrix`
- 图表：区域营造特征热力矩阵
- 判定：**假数据**
- 依据：数据来自组件内常量 `REGIONAL_STREAMS`（晋冀/苏浙等 5 行固定值）。

### 左下（Left-Bottom）
- 模块：`CraftsmanshipChord`
- 图表：营造技艺谱系关联（弦带/连线图）
- 判定：**假数据**
- 依据：数据来自常量 `CRAFT_RELATIONS`（6 条 source-target-value 固定值）。

### 右上（Right-Top）
- 模块：`HierarchyPolarRings`
- 图表：礼制等级规制模数环阵（极坐标环形）
- 判定：**假数据**
- 依据：数据来自常量 `HIERARCHY_LEVELS`（4 级固定频数）。

### 右下（Right-Bottom）
- 模块：`ArchitecturalEtymologyCloud`
- 图表：营造辞源术语词云
- 判定：**假数据（传入真实数据但未使用）**
- 依据：函数签名有 `data` 参数，但词条列表 `terms` 完全在组件内部硬编码。

### 中下（Center-Bottom）
- 模块：`ClimateRadarMatrix`
- 图表：建筑物理适应性雷达矩阵
- 判定：**假数据**
- 依据：`profiles`（北京官式/福建民居/山西大院）与各维度值完全硬编码。

## 5.4 结论（针对该入口大屏）
- “数据加载层”是真数据：确实从 `frontend/public/data/` 读取了完整数据仓。
- “可视化渲染层”大部分是演示数据：6 个主图里，只有中央总量球的 `totalValue` 使用真实汇总值，其余关键图形仍是硬编码样例。
- 如果要做到全真数据驱动，应改造上述 5 个图和中央节点/指标，改为读取 `PreparedDashboardData.derived/raw`。

## 6. 额外发现
- `data/add/yamen_layout.json` 语法损坏，建议删除或修复，以免与 `frontend/public/data/add/yamen_layout.json` 混淆。

---

## 7. 全项目网页模块总表（按路由顺序）
- 说明：以下顺序按 `frontend/src/App.tsx` 路由定义顺序整理。
- `present/*` 与 `platform/*` 基本同构，仅模式不同（演示模式 vs 普通模式），模块和数据一致。

### 7.1 `/platform`（首页，`PlatformHomePage`）
- 模块顺序：
- Hero 主视觉区（标题、年代、入展印章）
- Hero 指标卡（`HOME_HERO_STATS`）
- 六章胶片入口（`PLATFORM_PAGES`）
- 详细内容：
- Hero 图像：固定素材图与龙纹 SVG 动效。
- 指标卡：`433 / 1911 / 06` 为写死展示值。
- 六章入口根据 `PLATFORM_GROUPS.pages` 生成，chapter1/2 跳 `/platform/museum`，chapter3~6 跳各章节页。
- 用到的数据：
- 内容配置：`frontend/src/content/platformSite.ts`
- 图片素材：`/images/hero/*`、`/images/*`
- 无运行时 JSON 数据请求。

### 7.2 `/platform/glossary`（术语页，`PlatformGlossaryPage`）
- 模块顺序：
- 加载态
- `ArchitectureGlossaryAtlas`
- 详细内容：
- 术语卡片/词典图集（含术语、定义、拼音、分类、关联关系，展示逻辑在 `ArchitectureGlossaryAtlas`）。
- 用到的数据：
- `loadArchitectureTerms()` -> `/data/add/architecture_terms.json`
- 核心字段：`architecture_terms[]` 下术语项（术语名、定义、分类、关联建筑/术语等）。

### 7.3 `/platform/museum`（博物馆入口页，`PlatformMuseumPage`）
- 模块顺序：
- 首屏 `BigScreenDashboard`
- 点击按钮后进入 `/museum/index.html` iframe
- 详细内容：
- 首屏是数据大屏（上一节已做真伪判定）。
- 二段式体验：大屏入口 -> 3D 博物馆独立子应用。
- 用到的数据：
- 大屏数据：见本文件第 5.2 节。
- 3D 博物馆资源：`frontend/public/museum/*` 打包产物与纹理/模型文件。

### 7.4 `/platform/museum/density-topography`（`MuseumDensityTopographyPage`）
- 模块顺序：
- 标题区
- `AncientDensityContourMap`
- 详细内容：
- 展示古建点位的时空密度地形拓扑，带自动播放时间滑动。
- 用到的数据：
- `/data/buildings_points.geojson`（433 建筑点）
- `/data/china-provinces.json`（省界）
- `/data/river_system.geojson`（河网，可选）
- 关键字段：建筑点 `dynasty/province/bld_type/material/elevation/temperature/precipitation`；省界 `adcode/name`；河网 `ORDER_/NAME_CH` 等。

### 7.5 `/platform/museum/temporal-panorama`（`MuseumTemporalPanoramaPage`）
- 模块顺序：
- 标题区
- `TemporalPanorama3D`
- 详细内容：
- “时空长卷”三维场景装置。
- 用到的数据：
- 当前该页面调用 `TemporalPanorama3D data={null}`，不从页面层直接加载 JSON。
- 实际渲染依赖组件内部默认逻辑与静态资源。

### 7.6 `/platform/museum/ancient-catalog`（`MuseumAncientCatalogPage`）
- 模块顺序：
- 加载态
- `AncientCatalogWall`
- 详细内容：
- 全样本编目墙：建筑条目墙、图文索引。
- 用到的数据：
- `/data/buildings_points.geojson`
- 关键字段：`name/dynasty/province/bld_type/material/year_start~year_end`。

### 7.7 `/platform/museum/residence-matrix`（`MuseumResidenceMatrixPage`）
- 模块顺序：
- 标题区
- `ResidenceClimateMatrix`
- 详细内容：
- 从建筑总样本中过滤 `bld_type=民居`，做 5×5 气候形制矩阵。
- 用到的数据：
- `/data/buildings_points.geojson`
- 关键字段：`bld_type/climate_zone/temperature/precipitation/elevation/material`。

### 7.8 `/platform/museum/env-layer-map`（`MuseumEnvLayerMapPage`）
- 模块顺序：
- 标题区（说明文字 + 分类号）
- `EnvLayerCompositeMap`
- 详细内容：
- 环境因子叠加：地形/河网/建筑点/省界等图层组合。
- 用到的数据：
- `/data/buildings_points.geojson`
- `/data/china-provinces.json`
- `/data/river_system.geojson`
- 关键字段与 7.4 类似，初始类型 `initialType="民居"`。

### 7.9 `/platform/museum/habitat-parallel-evolution`（`MuseumHabitatParallelEvolutionPage`）
- 模块顺序：
- 标题区
- `ResidenceHabitatFlow`
- 详细内容：
- 民居多维平行演变图，支持省份选择联动。
- 用到的数据：
- `/data/buildings_points.geojson`（先过滤 `bld_type=民居`）
- 关键字段：`province/climate_zone/material/elevation/precipitation/year`。

### 7.10 `/platform/data-screen`（`PlatformDataScreenPage`）
- 模块顺序：
- `BigScreenDashboard`（独立大屏页）
- 详细内容：
- 与 museum 入口前置大屏同一组件。
- 用到的数据：
- 同第 5.2 节；图表真伪同第 5.3 节。

### 7.11 `/platform/governance-order/governor-office-model`（`GovernorOfficeModelPage`）
- 模块顺序：
- 页头（标题 + 返回链接）
- `GovernorOfficeModelViewer`
- 详细内容：
- 直隶总督署 GLB 三维模型查看（旋转/缩放/平移）。
- 用到的数据：
- 模型静态文件：`/model/直隶总督属.glb`
- 非 JSON 结构化数据页。

### 7.12 `/platform/:pageSlug` 六章正文页（`PlatformArticlePage` + 懒加载章节组件）

#### chapter1 `millennial-wood-stone`（`ThemeChapterPrelude`）
- 模块顺序：
- `HeroEaves3D`
- ThemeChapterFrame Stats
- 装置 1 `TemporalPanorama3D`
- 装置 7 `AncientDensityContourMap`
- 装置 3 `AncientCatalogWall`
- 模块/图表详细说明：
- `HeroEaves3D`：章节沉浸式开场动画，负责建立“木石营造”视觉语境，不承担数据分析。
- Stats：展示全样本规模、时间层级、主导类型、省域高地，作用是给后续装置提供阅读锚点。
- `TemporalPanorama3D`（时空总览泳道图）：把建筑样本按时间推进与类型分层，核心回答“哪些朝代、哪些类型在什么时候集中出现”。
- `AncientDensityContourMap`（密度等高线图）：把离散点转成密度地形，颜色/等值层体现聚集强度，回答“古建热点在哪里、沿什么地理格局分布”。
- `AncientCatalogWall`（编目墙）：把样本转成可检索卡片阵列，回答“每个样本是什么、来自哪里、基本属性如何”。
- 用到的数据：
- `/data/buildings_points.geojson`
- `/data/chapter1/timeline.json`
- `/data/china-provinces.json`
- `/data/river_system.geojson`（可选）

#### chapter2 `dwelling-wisdom`（`ThemeResidencePage`）
- 模块顺序：
- `ResidenceRibbonHero`
- Stats
- `ResidenceClimateMatrix`（主视觉）
- `ResidenceHabitatFlow`
- `EnvLayerCompositeMap`
- 模块/图表详细说明：
- `ResidenceRibbonHero`：章节头图与气候焦点交互入口，用于驱动后续矩阵焦点行（external focus）。
- Stats：民居样本数、覆盖省份数、环境带数量、空间热点、当前筛选状态，提供全局上下文。
- `ResidenceClimateMatrix`（5×5 气候形制矩阵）：
- 横纵维度用于表达“气候条件 × 形制策略”组合。
- 单元格强度表示该组合的样本密度或代表性，回答“什么气候下更常见何种营造策略”。
- `ResidenceHabitatFlow`（平行演变谱）：
- 将民居在多维属性（省份/气候/材料/形制等）间做并行流转展示。
- 通过筛选联动观察“同省内部与跨省之间的形制路径差异”。
- `EnvLayerCompositeMap`（环境因子叠加）：
- 分层叠加建筑点、省界、河网等环境底图。
- 回答“民居分布与水系/地形/区域边界是否存在耦合”。
- 用到的数据：
- `/data/buildings_points.geojson`（筛民居）
- `/data/china-provinces.json`
- `/data/river_system.geojson`
- `/data/chapter2/spatial_summary.json`（`active_hubs_count`）

#### chapter3 `governance-order`（`ThemeGovernmentPage`）
- 模块顺序：
- `ImmersivePhotoHero`（总督署航拍）
- Stats
- `YamenAxisSandTable3D`
- `YamenHierarchyAxis`
- `YamenTimeMachine` + `GovernanceEventStrip`
- `GovernanceStructureCharts`
- 模块/图表详细说明：
- `ImmersivePhotoHero`：官署章节视觉开场，强调典型案例（总督署）并建立尺度感。
- Stats：官府样本数、层级数、时光机节点数、尺度跨度、建档数量，定义“数据覆盖边界”。
- `YamenAxisSandTable3D`（3D 中轴沙盘）：
- 以衙署中轴空间序列展示大门/仪门/大堂等节点功能关系。
- 回答“官署内部秩序如何在空间上被组织”。
- `YamenHierarchyAxis`（等级展开轴）：
- 将县/府/省/督抚四级置于同一尺度轴比较。
- 图形重点是“等级差异如何映射为空间长度/体量差异”。
- `YamenTimeMachine`（县治网络）+ `GovernanceEventStrip`（事件条）：
- 前者给全国网络与站点时序，后者给单站点事件序列。
- 联动回答“宏观迁治网络如何影响单一官署生命周期”。
- `GovernanceStructureCharts`（制度剖面图）：
- 用热力/流变视图展示朝代-层级结构变化。
- 回答“制度结构在时间维度如何变化、哪里最稳定或最剧烈”。
- 用到的数据：
- `/data/buildings_points.geojson`（筛官府）
- `/data/chapter2/chapter2_yamen_hierarchy.json`
- `/data/chapter3/county_network_time_machine.json`（或 `/api/yamen-time-machine`、`/data/chapter3/yamen_time_machine.json`）
- `/data/archives/governance_archive.json`
- `/data/chapter3/yamen_tour.json`
- `/data/add/yamen_layout.json`
- `/data/china-provinces.json`

#### chapter4 `ritual-apex`（`ThemePalacePage`）
- 模块顺序：
- `ImmersivePhotoHero`（紫禁城俯瞰）
- Stats
- `ImperialPalaceCompass`
- `PalaceAxisScroll`
- `PalaceHierarchyBubbleMatrix`
- `PalaceSectionProfile`
- `ForbiddenCityEventTimeline`
- `PalaceGlobalScaleArena`
- 模块/图表详细说明：
- `ImmersivePhotoHero`：礼制章节开场，聚焦紫禁城整体格局。
- Stats：中轴节点、礼制顶点、年代跨度、全球尺度比值，强调“礼制+尺度+时间”三主线。
- `ImperialPalaceCompass`（六朝皇宫格局对照）：
- 跨朝皇宫的平面格局对照，回答“不同历史阶段皇宫组织逻辑如何变迁”。
- `PalaceAxisScroll`（中轴长卷）：
- 沿中轴逐节点叙事，建立空间阅读顺序与礼序层级。
- `PalaceHierarchyBubbleMatrix`（等级体量矩阵）：
- 用气泡大小/位置表达体量与等级关系。
- 回答“礼制等级与建筑体量是否一致、异常点在哪里”。
- `PalaceSectionProfile`（层台殿影）：
- 剖面/三维联动展示台基、殿体、构件比例。
- 回答“宫殿形制参数如何共同构成礼制视觉中心”。
- `ForbiddenCityEventTimeline`（岁月回响）：
- 时间轴编码建造、重建、灾毁等事件。
- 回答“建筑形制如何被历史事件持续塑造”。
- `PalaceGlobalScaleArena`（全球尺度擂台）：
- 同尺度比较中外宫殿体量与占地。
- 回答“紫禁城在全球宫殿体系中的相对尺度位置”。
- 用到的数据：
- `/data/chapter3/chapter3_palace_axis.json`
- `/data/add/global_palaces.json`
- `/data/add/taihe_hall.json`
- `/data/add/forbidden_city_events.json`
- `/data/add/dougong_components.json`
- `/data/add/architecture_terms.json`
- `/data/chapter4/imperial_palaces_comparison.json`
- `/data/archives/palace_archive.json`

#### chapter5 `engineering-ingenuity`（`ThemeBridgePage`）
- 模块顺序：
- `ImmersivePhotoHero`（卢沟桥）
- Stats
- `BridgeStructureAtlas`
- `BridgeConstructionAnimator`
- `BridgeProvincePoster` + `BridgeSpatialPoster`
- `BridgeDataInsightCharts`
- `BridgeSpanProfileAxis` + 环境散点 `ScatterPlotChart`
- 档案区 `BridgeArchiveAtlas`
- 模块/图表详细说明：
- `ImmersivePhotoHero`：桥梁章节开场，突出典型桥体的工程形象。
- Stats：桥例规模、国保目录、跨径范围、施工步骤覆盖，定义分析范围。
- `BridgeStructureAtlas`（桥型结构总谱）：
- 对桥型剖面和受力路径做并列展示。
- 回答“不同桥型核心受力机制与构造差异是什么”。
- `BridgeConstructionAnimator`（施工重演）：
- 按步骤动画化还原施工流程。
- 回答“同一桥型从选址到合龙的关键工序如何衔接”。
- `BridgeProvincePoster` + `BridgeSpatialPoster`（空间格局联动）：
- 前者省域分布，后者桥型接力轴（时间/结构传播）。
- 联动回答“桥型如何在地理空间扩散并形成区域偏好”。
- `BridgeDataInsightCharts`（多维关系图组）：
- 组合展示桥型-材料-年代等变量关系。
- 回答“结构选择与时代、材料、功能之间的耦合模式”。
- `BridgeSpanProfileAxis`（尺度剖面轴）+ `ScatterPlotChart`（环境散点）：
- 剖面轴看几何尺度梯度；散点看降水/海拔环境匹配。
- 回答“桥梁尺度和环境压力之间是否存在模式化对应”。
- `BridgeArchiveAtlas`（档案抽屉）：
- 归档桥例图像、故事、细节，承担证据回查与叙事补充。
- 用到的数据：
- `/data/chapter5/bridge_details_v2.json`
- `/data/chapter5/bridge_construction_v2.json`
- `/data/chapter5/bridge_types_v2.json`
- `/data/buildings_points.geojson`（桥梁目录、环境匹配）
- `/data/china-provinces.json`

#### chapter6 `craft-tradition`（`ThemeChapterTradition`）
- 模块顺序：
- Act I `MonumentOverture`
- Act II `HistoricalStellarMap`
- Act III `AbstractPatternAtlas`
- Act IV `ArchiveScrolls`
- 模块/图表详细说明：
- Act I `MonumentOverture`（碑文浮现）：
- 汇总人物、著作、关系、术语的核心量化指标。
- 回答“传承网络总体规模与构成是什么”。
- Act II `HistoricalStellarMap`（历史星晷）：
- 将人物、著作、关系映射为时序星图/网络。
- 回答“谁与谁、书与人、术与学派如何在时间中连接”。
- Act III `AbstractPatternAtlas`（抽象粉本）：
- 术语与结构层图谱联读。
- 回答“术语体系如何落到具体结构层、构件层和空间层”。
- Act IV `ArchiveScrolls`（藏经残卷）：
- 以卷轴方式呈现文献/藏品条目与图像证据。
- 回答“关键史料的出处、内容摘要与关联对象是什么”。
- 用到的数据：
- `/data/chapter5/scientists.json`
- `/data/chapter5/books.json`
- `/data/chapter5/chapter5_relations.json`
- `/data/add/architecture_terms.json`
- `/data/chapter5/archive_artifacts.json`
- `/data/chapter5/hero_stats.json`
- `/data/chapter5/node_media.json`
- `/data/chapter5/structure_layers.json`

### 7.13 `/present/*` 对应页面
- 模块顺序与 `/platform/*` 同步，只是外层 `PlatformLayout presentMode=true`，会隐藏部分普通模式外壳元素（如悬浮工具等）。
- 数据来源与对应 `/platform/*` 一致。

### 7.14 历史重定向页
- `/chapter/:id` -> `LegacyChapterRedirect`
- `/platform/{chapters|overview|typologies|knowledge|conservation}/...` -> `LegacyPlatformRedirect`
- 模块内容：
- 无可视化模块，仅做路由映射跳转。
- 数据来源：
- 本地映射表常量（非 JSON 数据文件）。
