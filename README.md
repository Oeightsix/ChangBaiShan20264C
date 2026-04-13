# 筑迹千年 —— 中国古建筑存亡密码

> 2026 中国大学生计算机设计大赛（4C）· 信息可视化赛道

交互式 scrollytelling 长卷网站，用数据讲述中国古建筑千年存亡的故事。

## 五章叙事

1. **时间的沉淀** — 朝代建造与留存全景
2. **山河的选择** — 地理环境与空间相关性
3. **材料的博弈** — 建材与生存率对比
4. **权力的印记** — 建筑等级与空间分布
5. **守护的未来** — 保护现状与风险优先级

## 技术栈

- **分析**：Python · GeoPandas · PySAL · lifelines · mgwr
- **前端**：React · TypeScript · Scrollama · Mapbox GL · D3.js · Framer Motion
- **后端**：FastAPI
- **部署**：Docker · Nginx

## 数据来源

- 全国重点文物保护单位名录（八批，5058 处）
- CHGIS V6 历史行政边界 + 河流水系
- ASTER GDEM V3 30m DEM
- WorldClim 2.1 气候栅格
- GS(2024)0650 合规底图
