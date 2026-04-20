# DESIGN.md · 筑迹千年

> 本文件是 Claude Code 生成本项目 UI 的唯一视觉真理来源。
> 任何与本文件冲突的代码都是错的。

## 1. Brand Essence

- 定位：关于 1911 年前中国民居 / 官府 / 皇宫 / 桥梁四类建筑成就的数字卷轴纪录片
- 气质：editorial × cinematic × museum-catalog
- 类比锚点：NYT Interactive Features / Apple Vision Pro Product Page / MoMA Exhibition Site / Pudding.cool
- 禁止气质：SaaS dashboard / 商业模板 / 国潮大红大金 / 游戏化 / AI 流水线

## 2. Three-Layer Color Strategy

本项目色彩分三个独立作用域，互不干扰。

### L1 · UI Chrome（界面外壳）
--ink-900: #1A1612    松烟墨，标题/正文
--ink-700: #3D3329    深墨，副标题
--ink-500: #6B5D4F    中墨
--ink-300: #9C9183    浅墨
--paper-100: #F7F1E1  宣纸，主背景
--paper-200: #ECE3C9  熟宣，次级面
--paper-300: #D9CBA5  绢，分隔条
--rule: rgba(26, 22, 18, 0.08)   分割线

### L2 · Content Visuals（建筑可视化）
色彩从建筑本身提取，不受 L1 约束。
- 紫禁城：#B03A2E 红墙 / #D4A84B 黄瓦 / #7A4E1F 柱
- 徽派民居：#2B2B2B 黛瓦 / #E8E3D5 粉墙 / #8B7355 木柱
- 四合院：#8C6B48 青砖 / #5A3D2B 木饰
- 桥梁：#7E8C87 石色 / #5A6762 青苔
- 法则：配色跟随实物，不强行套 L1

### L3 · Data Visuals（数据图表）
--viz-1: #C14B3A    朱
--viz-2: #D4A84B    金
--viz-3: #2E5266    青
--viz-4: #6B8E6B    松
--viz-5: #8B7355    木
--viz-6: #3D3329    墨

独立现代数据色，不与 L1/L2 冲突，互相间色相距离充足。

### 章节强调色
- 序·千年木石：#C14B3A
- 一·居：#8B7355
- 二·政：#6B8E6B
- 三·极：#B08D4C
- 四·跨：#2E5266
- 五·传：#3D3329

## 3. Typography

- 中文标题：思源宋体 Heavy (Source Han Serif SC Heavy)
- 中文正文：思源黑体 Regular (Source Han Sans SC)
- 诗意引用：霞鹜文楷 (LXGW WenKai)
- 西文正文：Inter
- 西文元数据/数字：Playfair Display

### 字号阶梯
- Display: 120px / lh 1.1 / w 900 — 仅 hero
- H1: 64px / lh 1.2 / w 800 — 章节标题
- H2: 36px / lh 1.3 / w 700 — 小节标题
- H3: 22px / lh 1.5 / w 600 — 卡片标题
- Body: 16px / lh 1.85 / w 400 — 正文
- Caption: 13px / lh 1.6 / w 400 — 图注
- Overline: 11px / lh 1.4 / w 600 / tracking 0.12em — 小标

### 规则
- 正文段落间距 = 1 × line-height
- 中文正文 letter-spacing: 0.02em
- 禁用斜体中文
- 行宽永远 ≤ 680px（可读性第一）

## 4. Spacing

8px 栅格：4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 / 128 / 192

- 组件内边距：16 / 24
- 组件间距：32 / 48
- 章节间距：128 / 192
- 内容容器：1280px max
- 正文栏：680px max
- 沉浸画面：100vw

## 5. Elevation & Shadow

- 尽量不用阴影，用边框或底色分层
- 唯一允许：0 24px 48px -16px rgba(26,22,18,0.12)（仅悬浮时）

## 6. Radius & Shape

- 默认 0（纪念性）
- 卡片 2px（极轻微）
- 图片 0，除非语义要求
- 按钮：项目内只允许一种形态——9999px 胶囊，或 0 矩形，二选一

## 7. Motion（本项目最重要章节）

### 哲学
- 少而精。每个动效必须有叙事理由
- 慢 > 快。最小 400ms，默认 600-900ms
- 禁用：bounce / spring overshoot / 旋转 / 弹跳 / 闪烁 / glass morphism

### 允许类型
- Fade in（透明度）
- Slow push（视差，最大 10% 位移）
- Cross-dissolve（章节过渡）
- Reveal（遮罩揭开）
- Scroll-driven camera（3D 场景专用）

### 缓动
--ease-out: cubic-bezier(0.16, 1, 0.3, 1)
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
全项目只用这两条。

### 时长
- Micro: 200ms（hover）
- Standard: 600ms（卡片进入）
- Emphasis: 1200ms（hero 推镜）
- Cinematic: 2400ms（章节过渡）

## 8. Component Patterns

### Navigation
- 禁用顶部固定 navbar 和左侧常驻 sidebar
- 采用 Cmd+K 命令面板式章节跳转器（右下浮动按钮触发）
- 首页 hero 上完全无 nav，保持沉浸；向下滚动时才显露

### Hero
- 全屏 100vh
- 背景为 full-bleed 图或 3D 场景
- 文字极大字号居左下或居中
- 禁止 CTA 按钮挤屏幕

### Chapter Article
- 单栏阅读 680px
- 签名视觉可跳出 680 到 100vw
- 小节间 192px 留白分隔
- 无装饰线，留白即分隔

### Cards
- 禁止使用。走散文+图+引用的编辑语言
- 唯一例外：辅助数据图表，外观是"画框"风格（细边框 + 标题 + 图注），不是 SaaS 卡

### Annotations
- 悬停样本点显示博物馆展签式注释
- 13px，底色 --paper-200，无阴影

## 9. Responsive Behavior

### Breakpoints
- Mobile <768 / Tablet 768-1024 / Desktop >1024 / Cinema >1440

### 降级
- 3D 场景 → 静态图片序列
- 横向长卷 → 纵向分步
- Display 120 → 64
- 正文 16px 不缩小

## 10. Signature Visualization Rules

### 主视觉 Primary Visual
- 每章独有，不跨章复用
- 使用 L2 色域
- 支持点击交互
- ≥ 720px 高，可扩至 100vw

### 辅助图表 Supporting Chart
- 使用 L3 色域
- 标准 280px 高
- 每章 ≤ 4 个
- 位于主视觉之后

### 禁用清单
- 3D 饼图 / 3D 柱状图
- 雷达图
- 默认 D3 配色（schemeCategory10 等）
- 带灰色网格底的图
- 堆叠饼图（sunburst 除外）

### 鼓励语言
- Small multiples
- Force-directed network
- 3D isometric
- 地图 + 数据点叠加
- 水平卷轴时间线
- 交互式剖面图

## 11. Content Image Rules

- 装饰底材（纸纹、墨迹）：PNG，multiply 混合，opacity ≤ 30%
- 建筑实景：JPG，≥ 4K，保留原色
- 剖面/平面图：SVG，线稿风，可交互
- 禁止：HDR 过曝 / 带水印 / 明显 AI 痕迹 / 过度饱和

## 12. Non-Negotiables

1. 禁用 bouncy / spring overshoot
2. 禁用 ≥3 色渐变
3. 禁用 emoji 作为界面元素
4. 禁用 Material Design 组件
5. 禁用带阴影 card/button（除唯一例外）
6. 禁用斜体中文
7. 禁用 D3 默认配色
8. 禁用"图标+标题+文字"咨询 PPT 三段式
9. 禁用 glass morphism
10. 禁用 sticky 顶栏（沉浸优先）