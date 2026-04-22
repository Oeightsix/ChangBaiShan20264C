# 筑迹千年 · 数据审计（现行口径）

> 更新日期：2026-04-22  
> 本文用于统一“前端展示口径”与“离线清洗口径”，避免答辩时数字冲突。

---

## 1. 口径说明（必须区分）

## 1.1 前端展示主口径（当前页面真实使用）
- 主文件：`frontend/public/data/buildings_points.geojson`
- 总样本：`861`
- 四类分布：
  - 民居：`408`
  - 官府：`308`
  - 皇宫：`30`
  - 桥梁：`115`
- 覆盖朝代：`18`
- 覆盖省份：`31`

## 1.2 离线清洗主口径（分析产物）
- 主文件：`data/processed/buildings.csv`
- 总样本：`433`
- 用途：数据清洗过程、方法追溯、脚本复现实验

> 结论：前端页面与答辩截图以 **861** 为准；`433` 仅用于说明离线清洗阶段。

---

## 2. 前端关键数据文件（运行时）

| 文件 | 规模 | 备注 |
|---|---:|---|
| `frontend/public/data/buildings_points.geojson` | 861 features | 全站基础样本点 |
| `frontend/public/data/chapter1/timeline.json` | 18 朝代段 | 序章热度与堆叠 |
| `frontend/public/data/chapter2_yamen_hierarchy.json` | 4 条 | 政章层级轴 |
| `frontend/public/data/chapter3_palace_axis.json` | 8 条 | 极章中轴节点 |
| `frontend/public/data/chapter4_bridges_detail.json` | 20 条 | 跨章实测桥例 |
| `frontend/public/data/chapter7/science_knowledge.json` | 29/29/30/30 | 传章参数与术语 |
| `frontend/public/data/scientists.json` | 36 条 | 传章人物 |
| `frontend/public/data/books.json` | 91 条 | 传章著作 |
| `frontend/public/data/china-provinces.json` | 35 features | 省级边界底图 |
| `frontend/public/data/archives/*.json` | 5 章 × 各 3 条 | chapter2~6 档案 |

---

## 3. 档案数据现状

- 页面显示范围：`chapter2~chapter6`（序章档案模块已移除）
- 数据目录：`frontend/public/data/archives/`
- 当前数量：
  - `dwelling_archive.json`：3
  - `governance_archive.json`：3
  - `palace_archive.json`：3
  - `bridge_archive.json`：3
  - `tradition_archive.json`：3
- 合计：`15` 条

---

## 4. 一致性修复结果（本轮）

1. `books/scientists` 已统一口径：  
   - 前端读取路径：`/data/books.json`、`/data/scientists.json`  
   - 根目录 `data/books.json`、`data/scientists.json` 与前端版本已同步。

2. 序章档案分支已下线：  
   - 序章不再渲染档案模块；`prologue_archive.json` 已移除。

3. 规则已补充：  
   - 新增“每次新增/修改档案必须在 `progress.md` 记录来源”的强制条款。

