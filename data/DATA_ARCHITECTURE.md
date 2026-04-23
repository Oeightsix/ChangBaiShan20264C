# 四层数据架构说明

> 生成日期：2026-04-23
> 适用范围：`data/layer1_entity` ~ `data/layer4_timeline` + `data/ai_workbench`

---

## 目录结构

```
data/
├── layer1_entity/          ← 实体层：这个对象是谁
│   ├── buildings.json         433 条主建筑样本
│   ├── bridges.json           20 座重点桥梁
│   ├── yamens.json            4 座衙署
│   ├── palaces.json           8 座紫禁城建筑
│   ├── global_palaces.json    5 座世界宫殿
│   ├── persons.json           36 位匠人/学者
│   ├── books.json             91 部著作
│   ├── terms.json             10 条术语（目标 120+）
│   ├── dougong_components.json  21 个斗拱构件
│   ├── roof_types.json        8 种屋顶类型
│   ├── bridge_types.json      4 种桥梁类型
│   ├── yamen_spaces.json      7 个县衙空间节点
│   ├── bridge_construction_steps.json  8 个赵州桥施工步骤
│   └── relations.json         83 条知识网络关系
│
├── layer2_spatial/         ← 空间层：它在哪里、什么几何
│   ├── building_points.geojson      433 个建筑点位
│   ├── bridge_points.geojson        20 个桥梁点位（坐标待补）
│   ├── yamen_points.geojson         4 个衙署点位（坐标待补）
│   ├── palace_zones.geojson         8 个宫城区块（多边形待补）
│   ├── global_palace_footprints.geojson  5 个世界宫殿轮廓（待补）
│   ├── rivers_system.geojson        河流
│   ├── ming_roads.geojson           驿道
│   ├── annual_rainfall.geojson      年均降水量
│   └── contour_lines.geojson        等高线（待补）
│
├── layer3_media/           ← 媒体层：它有哪些图
│   └── media_registry.json    96 张图片注册表
│
├── layer4_timeline/        ← 时间层：它什么时候发生了什么
│   └── events.json            103 条事件
│
├── ai_workbench/           ← AI 补全工作台
│   ├── worksheets/            15 张 CSV 工作表（给 AI 用）
│   └── candidates/            AI 输出候选结果（人工复核后回写）
│
└── scripts/                ← 构建脚本
    ├── build_layer1.py
    ├── build_layer2.py
    ├── build_layer3.py
    ├── build_layer4.py
    └── build_worksheets.py
```

---

## 分层原则

| 层 | 解决什么 | 关联方式 |
|---|---|---|
| Layer 1 实体 | 这个对象是谁、有什么属性 | 每个对象有唯一 `id` |
| Layer 2 空间 | 它在哪里、什么几何类型 | `entity_id` 指向 Layer 1 |
| Layer 3 媒体 | 它有哪些图、哪张是主图 | `entity_id` 指向 Layer 1 |
| Layer 4 时间 | 它什么时候发生了什么 | `entity_id` 指向 Layer 1 |

前端读取时：拿到对象 → 用 `id` 去关联空间、媒体、时间。不同页面复用同一套底层数据。

---

## AI 补全工作流

```
正式分层数据（不动）
       ↓ 抽取
AI 工作表（CSV，按对象摊平，一次一种任务）
       ↓ AI 填写
候选层（ai_workbench/candidates/）
       ↓ 人工复核
回写正式分层数据
```

### 工作表清单

| 编号 | 文件名 | 任务 | 行数 |
|---|---|---|---|
| 01 | bridges_basic.csv | 桥梁基础信息补全 | 20 |
| 02 | bridges_coords.csv | 桥梁坐标补全 | 20 |
| 03 | yamens_basic.csv | 衙署基础信息补全 | 4 |
| 04 | yamen_spaces.csv | 县衙空间节点补全 | 7 |
| 05 | palaces_basic.csv | 紫禁城建筑补全 | 8 |
| 06 | forbidden_city_events.csv | 紫禁城事件→区域关联 | 45 |
| 07 | global_palaces.csv | 世界宫殿对比补全 | 5 |
| 08 | dougong_components.csv | 斗拱构件补全 | 21 |
| 09 | terms.csv | 术语补全 | 10 |
| 10 | media_attribution.csv | 图片→实体归属 | 96 |
| 11 | bridge_construction_steps.csv | 赵州桥施工步骤补全 | 8 |
| 12 | bridge_types.csv | 桥梁类型补全 | 4 |
| 13 | roof_types.csv | 屋顶类型补全 | 8 |
| 14 | person_relations.csv | 人物师承关系补全 | 36 |
| 15 | dwelling_style.csv | 民居流派与结构补全 | 274 |

### 每张工作表的列结构

- `id`：对象唯一标识
- `已有_*`：当前已有的数据，给 AI 做上下文
- `待补_*`：需要 AI 填写的空缺字段
- `AI置信度`：AI 自评（高/中/低）
- `AI依据`：AI 给出的简短理由
- `需人工复核`：是/否

### 字段风险分级

可直接采信：分类、归属、主图选择、图片类型、低精度时间范围、地点标准化、术语归类

需人工复核：精确经纬度、精确年份、学术判断、硬数值参数、版权和来源信息

---

## 使用方式

1. 拿一张工作表给网页版 AI
2. 告诉 AI 只填"待补"列，保留"已有"列不动
3. AI 输出带结果的 CSV 存入 `candidates/`
4. 人工复核后，运行回写脚本更新正式分层数据
