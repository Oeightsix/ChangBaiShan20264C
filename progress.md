# Progress Log（图片筛选与接入）

更新时间：2026-04-20  
执行人：Codex

## 1. 任务目标

用户要求：
1. 扫描 `frontend/public/images` 现有图片；
2. 判断哪些图片在“功能性 + 美观度”上适合插入当前站点；
3. 将可用图片直接接入现有 React 页面；
4. 对不佳图片给出详细修改意见。

---

## 2. 扫描与评估过程

### 2.1 全量扫描

已完成对以下目录图片的全量扫描与分组检查：
- `images/hero`
- `images/palace`
- `images/government`
- `images/bridge`
- `images/dwelling`
- `images/craft`
- `images/source-assets`

扫描项包括：
- 文件路径与扩展名
- 分辨率（宽高）
- 文件体积（KB）
- 可读性（能否被图像解码器正常读取）
- 抽样视觉检查（构图、色彩、信息干扰、是否水印）

### 2.2 实际预览抽检

已逐张抽检关键候选图（hero/章节图/文献图），重点判断：
- 是否适合作为视觉主图或小卡图
- 是否存在水印、过曝、低清、主体不明确
- 是否与当前 variant-c 风格兼容（策展、图录、Museum Label 语境）

### 2.3 质量判断规则（本次执行）

- 首页/章节重点图优先：横向构图、主体清晰、细节足够
- Artifact 卡片图允许“文献图/线描图”，但需保证可辨识
- 明显水印图不接入
- 扩展名与真实编码不一致的图暂不作为优先素材
- 低分辨率图仅在小尺寸且无更好替代时考虑

---

## 3. 已完成代码接入

## 3.1 首页（Home）

### A. Hero 区新增实景底图叠层

- 保留现有 SVG 结构轮廓；
- 增加实景图叠层（柔化透明处理），增强沉浸感；
- 使用图片：`/images/hero/宫门.jpg`。

改动文件：
- `frontend/src/pages/PlatformHomePage.tsx`
- `frontend/src/styles/platform-shell.css`

### B. Filmstrip 六章入口加入缩略图

为 6 章入口增加缩略图并保持真实路由跳转，拖拽滚动交互不变。

缩略图映射：
- chapter1：`/images/hero/宫门.jpg`
- chapter2：`/images/dwelling/福建承启楼.jpg`
- chapter3：`/images/government/保定直隶总督署二堂.jpg`
- chapter4：`/images/palace/太和殿.jpg`
- chapter5：`/images/bridge/安平桥桥梁标准照.jpg`
- chapter6：`/images/craft/营造法式-华拱，慢拱，瓜子拱.jpg`

改动文件：
- `frontend/src/pages/PlatformHomePage.tsx`
- `frontend/src/styles/platform-shell.css`

---

## 3.2 章节页（Artifact Spotlight）

将原先纯 SVG glyph 的 Artifact 区改为“优先实图，缺失时回退 SVG”的机制。

实现方式：
- 在 `ThemeChapterFrame` 中新增每章图片映射；
- `artifact-card` 支持 `cover/contain` 两种模式；
- 图片统一 `loading="lazy"`、`decoding="async"`。

改动文件：
- `frontend/src/chapters/ThemeChapterFrame.tsx`
- `frontend/src/styles/app-shell.css`

章节接入图如下：

### chapter1
- `/images/hero/宫门.jpg`
- `/images/government/河南南阳府衙-前院.png`
- `/images/bridge/安平桥桥梁标准照.jpg`

### chapter2
- `/images/dwelling/福建承启楼.jpg`
- `/images/dwelling/四合院.jpg`
- `/images/dwelling/徽派民居平面（轴测）.png`（contain）

### chapter3
- `/images/government/保定直隶总督署二堂.jpg`
- `/images/government/河南内乡县衙-大门.png`
- `/images/government/内乡县衙平面图.png`（contain）

### chapter4
- `/images/palace/太和殿.jpg`
- `/images/palace/午门门楼.jpg`
- `/images/palace/北平故宫太和门下檐屋顶平面图.jpg`（contain）

### chapter5
- `/images/bridge/安平桥桥梁标准照.jpg`
- `/images/bridge/索桥-都江堰安澜索桥.jpg`
- `/images/bridge/浮桥-广济桥.jpg`

### chapter6
- `/images/craft/营造法式-华拱，慢拱，瓜子拱.jpg`（contain）
- `/images/craft/清工部工程做法内页.jpg`（contain）
- `/images/craft/佛光寺大殿斗拱与柱枋手稿.jpg`（contain）

---

## 4. 已发现的问题（需后续治理）

## 4.1 扩展名与真实编码不一致

检测结果（实测文件头）：
- `images/bridge/赵州桥桥梁标准照.png`：实际为 `jpeg`
- `images/craft/宋应星.png`：实际为 `webp`
- `images/dwelling/晋派：青砖实墙.jpg`：实际为 `webp`
- `images/hero/屋顶.jpg`：实际为 `avif`
- `images/hero/中轴线.jpg`：实际为 `avif`

影响：
- 图像处理链（压缩/CDN/构建插件）可能误判
- 某些工具读取失败或“黑屏”

建议：
- 批量转码并统一真实扩展名
- 输出 `webp/avif + jpeg` 双格式策略

## 4.2 水印风险素材

以下素材含明显水印，不建议前台使用：
- `images/bridge/长桥横向长景-安平桥.jpg`
- `images/bridge/赵州桥桥梁标准照.png`
- `images/craft/天工开物.jpg`

建议：
- 换无水印授权图
- 建立“可商用状态”字段（licensed / pending / forbidden）

## 4.3 低分辨率问题

大量素材为 `512x384`、`400x300`、`232x333` 等低清规格。  
此类图不适合 Hero/大卡片，放大会糊。

建议阈值：
- Hero 主图：宽度 ≥ 2400px
- 章节主图：宽度 ≥ 1600px
- 卡片图：宽度 ≥ 1200px（最低 800px）

## 4.4 构图与色调问题（部分）

典型问题：
- HDR 过重、过曝、对比过硬
- 人物/游客干扰主建筑叙事
- 主体偏离中轴，信息表达不稳定

建议：
- 统一轻度调色：降高光、降饱和、微提阴影
- 尽量选择“主轴明确 + 干扰少”的版本

---

## 5. 验证结果

已执行：
- `npm run build`（frontend）

结果：
- 构建通过，产物成功输出
- 本次改动未引入编译错误

未执行：
- 逐页面人工截图复核（可下一步补）
- Lighthouse 性能复测（可下一步补）

---

## 6. 当前结论

1. 图片库可用素材充足，已能支撑首页 + 六章 Artifact 的“图录感”增强。  
2. 已完成首轮安全接入：避开明显水印，优先高可读图片。  
3. 仍需开展“素材标准化治理”（格式、分辨率、授权）来保证最终交付质量。

---

## 7. 建议下一步（可直接执行）

1. 批量修正扩展名与真实编码不一致文件。  
2. 产出统一 web 版本（`avif/webp/jpeg` 多尺寸）。  
3. 建立 `images_manifest.json`（alt、版权、章节归属、推荐使用位）。  
4. 对首页和六章首屏做一次截图巡检并微调裁切参数。  
