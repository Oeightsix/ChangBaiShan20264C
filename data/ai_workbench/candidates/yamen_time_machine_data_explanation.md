# 官府点位时光机数据补充说明

> 更新时间：2026-04-23  
> 适用范围：本次由总文件 `yamen_time_machine_raw.json` 拆分写入现有数据分层的过程说明

## 1. 输入数据来源

- 输入总文件：`data/ai_workbench/candidates/yamen_time_machine_raw.json`
- 输入结构：`{ schema_version, records[] }`
- 本次记录量：`30`
- schema 版本：`v1`

本次输入数据分布：

- `status`：`abolished = 27`，`active = 3`
- `level`：`府 = 27`，`县 = 3`

## 2. 拆分写入目标

本次拆分写入到以下文件：

1. `data/layer1_entity/yamens.json`（实体层，衙署主表）
2. `data/layer2_spatial/yamen_points.geojson`（空间层，衙署点位）
3. `data/layer4_timeline/events.json`（时间层，全站事件总表）
4. `data/layer1_entity/yamen_sites.json`（新增，时光机实体专用表）
5. `data/layer2_spatial/yamen_time_points.geojson`（新增，时光机点位专用表）
6. `data/layer4_timeline/yamen_events.json`（新增，时光机事件专用表）

## 3. 字段映射规则

总文件 `records[]` 到目标分层的核心映射如下：

1. 实体层 `yamens.json`
- `site_id` -> 新增实体 `id`（规则：`yamen-${site_id}`，如无同名实体）
- `name` -> `name`
- `level` -> `level`
- `dynasty` -> `dynasty`
- `province` -> `province`
- `city` -> `city`
- `status` -> `current_status`（仅在原值为空时补）
- `note` -> `note`（仅在原值为空时补）

2. 空间层 `yamen_points.geojson`
- `site_id/name/level/dynasty/start_year/end_year/status/coord_type/source_ref/confidence` -> `properties`
- `lon/lat` -> `geometry.coordinates`
- 若 `entity_id` 已存在：更新属性与坐标
- 若不存在：新增 Feature

3. 时间层 `events.json`
- 每条记录新增 1 条 `entity_type = yamen` 的设立事件
- 若 `status = abolished` 且有 `end_year`，额外新增 1 条废止事件
- 事件 `id` 按现有 `evt-xxxx` 自动递增，不覆盖原历史事件

## 4. 合并策略（避免覆盖旧数据）

为兼容现有系统，本次采用“增量合并”策略：

1. 先按 `name` 匹配 `yamens.json` 既有实体
2. 命中时复用原 `entity_id`，避免断开旧关联
3. 未命中时新增实体并生成新 `entity_id`
4. `events.json` 通过“签名去重”避免重复写入

本次复用的既有样本包括：`内乡县衙`、`平遥县衙`。

## 5. 本次写入结果

拆分完成后统计：

1. `data/layer1_entity/yamens.json`：`32` 条（本次新增 `28`）
2. `data/layer2_spatial/yamen_points.geojson`：`32` 条（本次新增 `28`）
3. `data/layer4_timeline/events.json`：`160` 条（本次新增 `57`）
4. `events.json` 中 `entity_type = yamen`：`57` 条
5. `data/layer1_entity/yamen_sites.json`：`30` 条
6. `data/layer2_spatial/yamen_time_points.geojson`：`30` 条
7. `data/layer4_timeline/yamen_events.json`：`57` 条

注意：`yamen_points.geojson` 仍有 `2` 条旧记录坐标为空（来自历史数据，未在本次 30 条输入中覆盖）。

## 6. 新增时光机专用文件用途

1. `yamen_sites.json`
- 用途：时光机实体索引（轻量实体信息 + 时间范围）
- 适合做筛选、检索、统计

2. `yamen_time_points.geojson`
- 用途：时光机地图渲染主数据
- 适合按朝代/年份滑动进行点位显隐

3. `yamen_events.json`
- 用途：时光机事件面板、时间轴提示、事件回放
- 与全站 `events.json` 解耦，便于局部调试

## 7. 后续补数建议（下一轮）

建议优先补充以下字段，提升“官府点位时光机”可视化质量：

1. `coord_type = proxy` 的点位，升级为 `exact`
2. `level = 府/县` 之外补齐 `省/督抚` 样本
3. 补充 `event_type` 多样性：`moved`、`renamed`、`rebuild`
4. 补充 `source_ref` 的卷页级引用
5. 对同一 `site_id` 增加多时段记录，支持“迁治/改制”动态轨迹

## 8. 最小校验规则（采集时遵守）

1. 必填：`site_id,name,level,province,city,lon,lat,dynasty,start_year,end_year,status`
2. 年份规则：`start_year <= end_year`
3. 坐标规则：`lon/lat` 必须为数值
4. 来源规则：`source_ref` 不为空
5. 标识规则：`site_id` 全局唯一，不复用

