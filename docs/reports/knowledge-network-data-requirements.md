# 传章知识图谱 Lite 数据补录要求

> 更新日期：2026-04-24  
> 适用文件：`frontend/public/data/chapter5_relations.json`、`frontend/public/data/scientists.json`、`frontend/public/data/books.json`

## 1. 执行原则

默认按 Lite 模式补录，先保证“关系网络能稳定跑起来”。本轮数据表不再保留视觉、图片、叙事、复核类空字段。

1. 先补关系，不先补素材。
2. 先补可验证事实，不补高成本装饰字段。
3. 图片、卷目、视觉权重等增强数据以后单独建表或单独扩展，不塞回当前三张主表。

## 2. Lite 最小必填集

## 2.1 关系表（`chapter5_relations.json`）

以下字段为关系记录的必填最小集：

- `source_id`
- `source_type`（只允许：`人物`、`著作`、`建筑`）
- `target_id`
- `target_type`（只允许：`人物`、`著作`、`建筑`）
- `relation_type`
- `description`

## 2.2 人物表（`scientists.json`）

保持主表基础字段可用即可：

- `id`
- `name`
- `dynasty`
- `startYear`
- `endYear`

## 2.3 著作表（`books.json`）

保持主表基础字段可用即可：

- `id`
- `title`
- `dynasty`
- `yearStart`
- `author`

## 3. 本轮明确删除的旧结构

以下旧结构不再出现在当前三张 JSON 中：

- 人物和著作主表中的旧知识图谱扩展对象
- 关系表中的旧分组、时间锚点、视觉权重、滚动叙事和复核备注字段

## 4. 质量底线

1. 所有 JSON 必须合法，字符串必须用双引号。
2. 不确定的数据留空，不要编造。
3. `source_type` / `target_type` 不要写同义词。
4. 新增人物或著作时，同步补主表；否则图谱只能生成“端点节点”。
