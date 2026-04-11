### DATA
### 1. 全部八批全国重点文物保护单位名录（5058处，最全空间版：shp + Excel + 坐标）
**最推荐来源**（数据最全版）：
- **国家地球系统科学数据中心**：中国八批5058处重点文物保护单位空间分布数据集（shp矢量 + xls属性，含批次、名称、时代、类型、地址、行政区划 + 经纬度坐标）。
- **CnOpenData / STELE开放数据**：纯属性表5058项（可补充坐标）。
- **ArcGIS FeatureServer**：在线直接导出全量（最快，无需下载文件）。

**操作步骤（推荐顺序：先ArcGIS在线导出 → 再下载shp完整包）**：

**方式A（最快，在线导出GeoJSON/Shp/CSV，5分钟）**：
1. 打开 https://services8.arcgis.com/MpJ5mLM8Jq4YQp3B/ArcGIS/rest/services/全国重点文物保护单位数据_shp/FeatureServer/0
2. 点击左侧“Query” → 在Query表单中：
   - Where: `1=1`（全选）
   - Out Fields: `*`（所有字段）
   - Return Geometry: 勾选
   - Format: 选择 **GeoJSON** 或 **CSV** 或 **Shapefile**
3. 点击“Query (GET)” → 浏览器自动下载完整5058条数据（带点位坐标）。
4. 或用QGIS添加“ArcGIS FeatureServer”图层 → 右键导出为GeoJSON/Shp。

**方式B（下载最完整离线包，推荐用于长期项目）**：
1. 打开 https://www.geodata.cn/data/datadetails.html?dataguid=54487644559514&docId=5
2. 免费注册/登录（国家地球系统科学数据中心账号，1分钟）。
3. 点击“加入订单” → 提交审核（学术用途通常秒过或几分钟）。
4. 审核通过后下载两个文件：
   - 国保单位位置矢量数据（.shp）
   - 属性数据（.xls：名称、批次、类型、时代、地址、坐标等）
5. 解压后用QGIS打开，直接叠加使用。

**方式C（纯表格补充，零门槛）**：
- 进入 http://stele.geogv.org/zhcn/dialogstatic/OPEN_DATA_HC_CN_P1 → Ctrl+A全选表格 → 复制到Excel（5058项，按批次排序，含子项、地址、标签）。
- 或 CnOpenData：https://m.cnopendata.com/pages/data?module=culture&dataKey=preservation-unit → 查看/导出Excel。

**整理建议**（10分钟）：在Excel中新增“朝代”“建材类型”“文保等级”列，后期直接做Kaplan-Meier生存分析和第1/3/4章可视化。

### 2. CHGIS历史行政区划GeoJSON（秦汉至清末全时段，最全时间序列）
**最完整来源**：Harvard CHGIS V6 Time Series（覆盖221 BCE–1911 CE，省/路/府/县边界全时段）。

**操作步骤（<10分钟）**：
1. 打开 https://chgis.fas.harvard.edu/data/chgis/v6/
2. 点击 **Download CHGIS V6 TIME SERIES Data**（推荐，全时段数据，完美匹配您第1章“时间的沉淀”动态时间轴）。
3. 下载.zip包（含.shp、.shx等多文件，坐标系WGS84）。
4. 转为GeoJSON（免费一键）：
   - 下载QGIS（https://qgis.org）
   - QGIS → 图层 → 添加矢量图层 → 选择.shp → 右键图层 → 导出 → 保存为 → 格式选**GeoJSON** → 保存。
5. （可选）下载特定切片：Time Slice (1820) 或 (1911) 用于清末对比。

数据已包含历史行政边界，可直接与文物点叠加做空间相关性分析（第2章）。

### 3. 自然资源部标准地图服务（审图号合规底图，最权威矢量版）
**最推荐**：官方+已矢量化的带审图号版本（GS(2024)0650等，精确到县）。

**操作步骤（<5分钟）**：
1. 官方在线下载：
   - 进入 http://bzdt.ch.mnr.gov.cn/
   - 选择“中国全图” → 点击右上角“下载” → 选SVG/PNG/PDF（自动带审图号，如GS(2024)0650）。
   - 使用时必须标注审图号。
2. **更方便的矢量Shp版**（已官方矢量化，推荐）：
   - 搜索下载“GS(2024)0650 中国行政区划矢量数据”（Zhihu/BBS常见分享包，含中国轮廓、省/市/县.shp、国界、九段线）。
   - 或直接用天地图API（tianditu.gov.cn）注册开发者账号 → 调用WMTS服务嵌入长卷（支持矢量，无需本地文件）。

**使用提醒**：公开项目必须保留审图号标注，南海诸岛/台湾完整。

### 4. 知网/百度学术 3-5篇古建筑分布相关学术论文（最新+高相关）
**最方便工具 + 步骤**（10分钟批量下载）：
1. 安装 **Zotero**（免费）+ 浏览器插件（Chrome）。
2. 打开 cnki.net 或 scholar.baidu.com。
3. 搜索关键词（复制以下任一）：
   - “古建筑 空间分布 GIS” OR “传统村落 空间分布 生存分析” OR “古建筑 地理环境影响 Kaplan-Meier” OR “古建筑分布规律 DEM”
4. **推荐直接下载的5篇最新高相关论文**（2019-2025，GIS+空间分析为主，与您5章高度匹配）：
   - 《中国传统村落空间分布特征分析》（《地理学报》系列，多篇2020-2024）—— 空间自相关+环境因子。
   - 彭建章等《中国142座历史文化名城空间分布数据集》（全球变化数据学报2024）—— 开放数据集+论文。
   - 《基于GIS的古建筑空间分布与保护研究》（建筑/地理期刊2022-2025）。
   - 赣州/晋商客家传统民居空间分布规律相关论文（建材+气候关联）。
5. 在知网结果页勾选 → “导出” → 选EndNote/RefWorks → Zotero自动抓全文PDF+元数据。
6. 整理成“学术界视角对比表”（分析角度：Moran’s I、Kaplan-Meier、DEM叠加等），答辩直接引用。

### 最终整合建议（项目直接可用）
1. 用QGIS加载：文物shp（5058点） + CHGIS历史边界 + 标准底图 + DEM/河流水系（国家地理信息公共服务平台补充）。
2. 导出各章地图层 → 导入Kepler.gl / Mapbox / Scrollama做scrollytelling长卷。
3. 全部数据来源已标注，可直接写入论文/答辩“数据来源”部分（学术零风险）。
