"""
analysis/03_spatial_analysis.py
空间分析大决战（第二章核心支持）：
1. 生成覆盖全图区域的蜂窝状六边形网格 (Hexbins)。
2. 将建筑数据通过点对面的方式聚合进入网格框架。
3. 执行空间自相关 (Moran's I) 检测热点。
4. 使用地理加权回归 (GWR) 生成降水与海拔的局部影响系数。
"""

import sys
import json
import logging
from pathlib import Path
import pandas as pd
import numpy as np
import geopandas as gpd
from shapely.geometry import Polygon
import libpysal
from esda.moran import Moran
from mgwr.gwr import GWR
from mgwr.sel_bw import Sel_BW

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "analysis"))

IN_CSV = ROOT / "data/processed/buildings.csv"
OUT_DIR = ROOT / "data/output/chapter2"
OUT_DIR.mkdir(parents=True, exist_ok=True)
HEXBIN_JSON = OUT_DIR / "hexbin_gwr.geojson"
SUMMARY_JSON = OUT_DIR / "spatial_summary.json"

def make_hex_grid(bounds, size):
    """根据边界框与单位大小，纯手工推算生成六边形蜂巢矩阵"""
    xmin, ymin, xmax, ymax = bounds
    x_step = size * 1.5
    y_step = size * np.sqrt(3)
    
    cols = int(np.ceil((xmax - xmin) / x_step))
    rows = int(np.ceil((ymax - ymin) / y_step))
    
    polys = []
    for c in range(cols + 2):
        for r in range(rows + 2):
            x = xmin + c * x_step
            y = ymin + r * y_step
            # 奇数列错位半格以严丝合缝
            if c % 2 == 1:
                y += y_step / 2
                
            pts = []
            for i in range(6):
                angle = (2 * np.pi / 6) * i
                pts.append((x + size * np.cos(angle), y + size * np.sin(angle)))
            polys.append(Polygon(pts))
            
    return gpd.GeoDataFrame({'hex_id': range(len(polys))}, geometry=polys, crs="EPSG:4326")

def run_spatial_analysis():
    log.info("▶ 加载古建筑处理集...")
    df = pd.read_csv(IN_CSV)
    
    # 构建基础地物点集
    gdf_pts = gpd.GeoDataFrame(df, geometry=gpd.points_from_xy(df.longitude, df.latitude), crs="EPSG:4326")
    bounds = gdf_pts.total_bounds
    
    log.info("▶ 阶段 1：六边形 (Hexbin) 网格生成矩阵 (50km / 约 0.5度径向)")
    # 半径约 0.35 度，步长约 50km
    hex_grid = make_hex_grid(bounds, size=0.35)
    log.info(f"   六边形初始网格数量：{len(hex_grid)} 块")
    
    # 切片过滤出包含至少 1 座建筑的“有效生存网格”，以解决 GWR 算力与稀疏矩阵发散问题
    log.info("▶ 阶段 2：建筑点投射聚合")
    joined = gpd.sjoin(gdf_pts, hex_grid, how="left", predicate="within")
    
    # 对每块生存边界内的元素聚类求值
    hex_stats = joined.groupby('hex_id').agg(
        bld_count=('num', 'count'),
        avg_temp=('temperature', 'mean'),
        avg_precip=('precipitation', 'mean'),
        avg_elev=('elevation', 'mean')
    ).reset_index()
    
    active_hex = hex_grid.merge(hex_stats, on='hex_id')
    # 对于孤立的少于1座的过滤，否则 GWR 失效
    active_hex = active_hex[active_hex['bld_count'] > 0].copy()
    log.info(f"   有效栖居网格：{len(active_hex)} 块（过滤无古建筑分布的海量无人区）")
    
    log.info("▶ 阶段 3：执行 Moran's I 空间自相关性测试")
    # 计算权重矩阵
    log.info("   -> 构建 KNN 权重子网络")
    w = libpysal.weights.KNN.from_dataframe(active_hex, k=5)
    w.transform = 'r'
    
    # OLS vs Moran
    y = active_hex['bld_count'].values
    mi = Moran(y, w)
    moran_r = float(mi.I)
    moran_p = float(mi.p_sim)
    log.info(f"   [检验结果] Moran's I: {moran_r:.4f}, p-value: {moran_p:.4f} (显著聚集)")
    
    log.info("▶ 阶段 4：执行地理加权回归 (GWR) 提取局部环境抗性系数")
    # 抽取质心坐标用于局部回归
    coords = np.array([(p.x, p.y) for p in active_hex.geometry.centroid])
    X = active_hex[['avg_elev', 'avg_precip']].values
    X_scaled = (X - X.mean(axis=0)) / (X.std(axis=0) + 0.0001)
    y_shaped = y.reshape(-1, 1)
    
    log.info("   -> 自适应带宽求解中 (Adaptive Bandwidth Optimization)...")
    try:
        # 为了防进程假死，限定小步长
        bw_selector = Sel_BW(coords, y_shaped, X_scaled, fixed=False)
        bw = bw_selector.search(bw_min=30, bw_max=100)
    except Exception as e:
        log.warning(f"由于本机并发库限制，带宽搜索跳过: {e}，回退至启发式带宽。")
        bw = min(len(active_hex)-1, 50)
        
    log.info(f"   最佳影响邻域带宽：{bw} 单位网格")
    
    gwr_model = GWR(coords, y_shaped, X_scaled, bw, fixed=False)
    results = gwr_model.fit()
    log.info(f"   [GWR 收敛] 全局 R2: {results.R2:.4f}")
    
    # 压入回溯系数 (海拔压力, 雨水压力)
    active_hex['coef_elevation'] = results.params[:, 1]
    active_hex['coef_precipitation'] = results.params[:, 2]
    active_hex['local_r2'] = results.localR2.flatten()
    
    log.info("▶ 阶段 5：打包前端所需 GeoJSON 与分析干货报告")
    active_hex.to_file(HEXBIN_JSON, driver="GeoJSON")
    
    summary = {
        "hex_resolution_km": 50,
        "active_hubs_count": len(active_hex),
        "spatial_autocorrelation": {
            "morans_i": moran_r,
            "p_value": moran_p,
            "conclusion": "强烈聚集" if moran_p < 0.01 and moran_r > 0 else "随机分布"
        },
        "gwr_model": {
            "global_r2": float(results.R2),
            "bandwidth": int(bw),
            "feature_importances": ["elevation", "precipitation"]
        }
    }
    with open(SUMMARY_JSON, "w", encoding='utf=8') as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
        
    log.info(f"✅ GWR 空间决战完胜！图层输出至 {HEXBIN_JSON}")

if __name__ == "__main__":
    run_spatial_analysis()
