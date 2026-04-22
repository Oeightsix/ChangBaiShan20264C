# 项目进展总记录（完整倒序）

> 生成时间：2026-04-22  
> 记录范围：仓库自初始提交（2026-04-11）至当前工作区状态  
> 记录原则：最新变更在前；覆盖 Git 拉取/合并、前端界面、数据、目录、方案与规则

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
4. `463afec` | 2026-04-21 16:42:42 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
5. `d18bfc8` | 2026-04-21 16:31:07 +0800 | Oeight | 再次优化
6. `c75dd2b` | 2026-04-20 23:46:24 +0800 | Oeight | 粗略的插入了图片
7. `662b076` | 2026-04-20 23:36:07 +0800 | Oeight | ReSTART (移除超大源数据文件)
8. `6c146c1` | 2026-04-20 20:01:00 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
9. `78dcce2` | 2026-04-20 09:45:30 +0800 | Oeight | 前端设计完毕，重新开始数据清理和数据收集
10. `e528463` | 2026-04-19 17:23:04 +0800 | jjt | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
11. `c425597` | 2026-04-19 16:26:53 +0800 | Oeight | 简化整合
12. `83d93f7` | 2026-04-19 15:42:31 +0800 | Fang Jinyi | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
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
40. `58e4ac6` | 2026-04-13 11:39:28 +0800 | Oeight | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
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
57. `804dc14` | 2026-04-11 16:25:05 +0800 | Oeight | Merge branch 'master' of https://github.com/Oeightsix/ChangBaiShan20264C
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
