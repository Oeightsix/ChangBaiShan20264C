# DESIGN.md · 筑迹千年

> 本文件是项目 UI、动效与可视化装置的唯一视觉真理来源。  
> 与本文件冲突的实现视为待修正实现。

## 1. Brand Essence

- 定位：关于 1911 年前中国民居 / 官府 / 皇宫 / 桥梁成就的数字卷轴展
- 气质：museum catalog × editorial feature × digital installation
- 观感目标：安静、纪念性、可截图、能停 2 秒
- 关键词：证物感 / 纸面感 / 结构揭示 / 过程呈现 / 高密度但克制
- 禁止气质：SaaS dashboard / 商业模板 / 国潮大红大金 / 游戏大厅 / AI 流水线拼贴

## 2. Design North Stars

1. 主视觉优先做“装置”，不是普通图表。
2. 第一眼先抓构图，第二眼再抓数据，第三眼才是文字。
3. 每个章节首屏都要像答辩 PPT 的封面，而不是说明页。
4. 真实照片、线稿、解剖图、时间沙盘、等高线地图、图鉴墙优先于柱状图。
5. 一切视觉服务“看见结构”，不服务“图表种类丰富”。

## 3. Token System

### 3.1 UI Chrome

```css
--ink-900: #1A1612;
--ink-700: #3D3329;
--ink-500: #6B5D4F;
--ink-300: #9C9183;
--paper-100: #F7F1E1;
--paper-200: #ECE3C9;
--paper-300: #D9CBA5;
--paper-400: #C8B68A;
--rule: rgba(26, 22, 18, 0.08);
```

- `--paper-100`：主背景
- `--paper-200`：抽屉、卡片底、museum label 底
- `--paper-300`：分隔条、次级底
- `--rule`：所有细线、网格、轴线统一使用

### 3.2 Data Visuals

```css
--viz-1: #C14B3A;
--viz-2: #D4A84B;
--viz-3: #2E5266;
--viz-4: #6B8E6B;
--viz-5: #8B7355;
--viz-6: #3D3329;
```

- `--viz-*` 只用于数据层，不反向污染 UI 外壳。
- 大面积数据图优先低饱和，小面积强调点再使用高对比。

### 3.3 Content Visuals

- 建筑本体颜色从实物抽取，不强行套 `--viz-*`
- 紫禁城：朱红 / 黄瓦 / 深褐柱
- 民居：黛瓦 / 粉墙 / 木构 / 土色
- 桥梁：石灰 / 青苔 / 水色
- 官府：灰砖 / 深木 / 旧纸绿

### 3.4 Chapter Accents

```css
--ch-0: #C14B3A; /* 序 */
--ch-1: #8B7355; /* 居 */
--ch-2: #6B8E6B; /* 政 */
--ch-3: #B08D4C; /* 极 */
--ch-4: #2E5266; /* 跨 */
--ch-5: #3D3329; /* 传 */
```

### 3.5 Compatibility Accents

```css
--accent-red: var(--viz-1);
--accent-gold: var(--viz-2);
--accent-blue: var(--viz-3);
--accent-green: var(--viz-4);
--accent-brown: var(--viz-5);
```

## 4. Typography

### 4.1 Font Stack

- 中文标题：`Noto Serif SC`
- 中文正文：`Noto Sans SC`
- 西文标题 / 编号 / 年代 / Cat.：`Playfair Display`

禁止：

- `Inter`
- `LXGW WenKai`
- 任何未在项目中显式引入的替代字体作为主字体

### 4.2 Type Scale

- Display: `96px / 1.08 / 700`
- H1: `64px / 1.16 / 700`
- H2: `40px / 1.24 / 700`
- H3: `24px / 1.4 / 600`
- Body: `16px / 1.85 / 400`
- Caption: `13px / 1.6 / 400`
- Overline: `11px / 1.45 / 600 / tracking 0.12em`

### 4.3 Rules

- 中文正文 `letter-spacing: 0.02em`
- 正文行宽 `<= 680px`
- 英文 overline、编号、Cat.、朝代英文可使用 `Playfair Display`
- 禁用斜体中文
- 阶段性说明文字能删则删，优先用标题、标签、图注替代

## 5. Spacing

8px 栅格：

```text
4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 / 128 / 192
```

- 组件内边距：`16 / 24`
- 组件间距：`32 / 48`
- 章节留白：`128 / 192`
- 内容容器：`1280px max`
- 正文栏：`680px max`
- 沉浸装置：`100vw`

## 6. Elevation & Shape

- 默认不用阴影
- 唯一允许阴影：

```css
0 24px 48px -16px rgba(26, 22, 18, 0.12)
```

- 默认圆角：`0`
- 轻卡片 / 抽屉 / picture frame：`2px`
- 图片默认不圆角
- 避免胶囊按钮满屏乱飞；导航元素优先做矩形小标或极简边框件

## 7. Motion

### 7.1 Principle

- 少而精，每个动效都必须有叙事理由
- 慢于互联网产品，快于纯艺术装置
- 默认呈现“推近、展开、揭开、重排、剥离”

### 7.2 Easing

```css
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
```

全项目统一只使用这一条。

### 7.3 Duration

- Hover: `600ms`
- Standard: `800ms`
- Emphasis: `1200ms`
- Cinematic: `2400ms`
- Hero slow push: `6000ms`

### 7.4 Approved Motion Vocabulary

- `stagger fade up`
- `mask reveal`
- `draw-on`
- `cross-dissolve`
- `scroll-driven zoom`
- `pinned scrollytelling`
- `FLIP relayout`
- `explode view`
- `drill down`
- `morph between states`

### 7.5 Forbidden Motion

- bounce
- spring overshoot
- 旋转炫技
- 闪烁
- 光晕爆闪
- 小红点跳动提醒

## 8. Layout Grammar

### 8.1 Museum Header

- 常规模式显示
- 低存在感，不抢首屏
- 与内容保持一条细规则线关系

### 8.2 Hero

- 高度不低于 `80vh`
- 可用 full-bleed 实景图、SVG 装置、Canvas 装置
- 文案优先左下 / 左中 / 中央，不堆满按钮
- 首屏必须形成“海报感”

### 8.3 Signature Visual

- 本质是装置区，不是图表容器
- 高度建议 `>= 720px`
- 可跳出正文栏至 `100vw`
- 优先级高于正文与辅助图

### 8.4 Supporting Charts

- 每章建议 `<= 2`
- 使用 `--viz-*`
- 外观是“画框”或“展签式插页”，不是 SaaS 卡片
- 用于补充证据，不用于撑场面

### 8.5 Archive Drawer

- 底色：`--paper-200`
- 文字克制
- 图集优先照片，次之线稿
- 底部信息与出处保持博物馆目录语气

## 9. Installation Grammar

当前项目优先的装置语言：

1. 解剖型：剥层、爆炸分解、热点标注
2. 过程型：施工步骤、营建时间沙盘、路径重演
3. 尺度型：同尺度轮廓叠合、剖面对比
4. 地形型：等高线、密度云、环境叠层
5. 百科型：图鉴墙、术语宝典、卷目沙盘
6. 网络型：知识谱系、师承与引用关系
7. 游戏型：排序、拼装、判断

普通图表不应伪装成装置。装置必须具备至少一项：

- 可交互
- 可滚动推进
- 可层层揭示
- 可切换结构维度
- 可作为独立展品存在

## 10. Chapter Visual Direction

### 序

- 主方向：长卷 / 等高线 / 图鉴墙
- 气质：总览、密度、时间铺陈
- 禁止：普通朝代统计图占主舞台

### 居

- 主方向：矩阵 + 构造拆解 + 环境叠层
- 气质：环境塑形、居住逻辑、材料响应
- 禁止：只剩散点和省份统计

### 政

- 主方向：等级轴 + 县衙游览 + 拓扑
- 气质：秩序、层级、院落推进
- 禁止：花哨信息图和弱矩阵

### 极

- 主方向：皇家解剖 + 时间沙盘 + 同尺度比较
- 气质：高压、纪念性、礼制机械感
- 禁止：抽象三角、弱表格、低冲击条带

### 跨

- 主方向：演化树 + 施工过程 + 受力 / 水系
- 气质：工程、逻辑、跨越、结构说服力
- 禁止：普通散点点点点和装饰性大蓝拱

### 传

- 主方向：知识网络 + 编年河 + 术语工具
- 气质：流动、连接、可检索、工具化
- 禁止：柱状图堆叠成 PPT

## 11. Image Rules

- 建筑 hero 优先真实照片
- Artifact Spotlight 使用真实照片，`object-fit: cover`
- 卡片底部叠加 museum label 条：黑半透明底 + 白字
- 线稿、剖面、平面尽量用 SVG
- 禁止 HDR、过饱和、水印、明显 AI 痕迹、伪古纹理大面积铺底

## 12. Responsive Behavior

- Mobile `<768`
- Tablet `768-1024`
- Desktop `>1024`
- Cinema `>1440`

降级原则：

- 横向长卷 → 纵向分步
- 图鉴墙 → 可筛选列表
- 复杂地图 → 静态关键帧 + 筛选器
- 大号 Display → 缩至 `64px`
- 正文字号不缩小到 `16px` 以下

## 13. Non-Negotiables

1. 允许重型 3D / WebGL 主实现，但必须服务叙事，不得为炫技而炫技
2. 禁用 bounce / spring overshoot
3. 允许 Material UI / Ant Design 等组件体系，但必须完成主题化改造，不得直接裸用默认样式
4. 禁用默认 D3 配色
5. 禁用厚阴影卡片
6. 禁用玻璃拟态
7. 禁用斜体中文
8. 禁用普通图表霸占章节首屏
9. 禁用“图标 + 标题 + 大段说明”的咨询 PPT 三段式
10. 禁用为了“看起来复杂”而堆图表
