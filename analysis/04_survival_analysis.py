"""
analysis/04_survival_analysis.py
生存与演化分析（第三、四、五章核心支持）：
1. 物质留存经验分布 (ECDF)：计算木构/石构在不同气候下的年龄分布。
2. 建筑演化桑基图 (Sankey)：整理 朝代 -> 类型 -> 材质 的流向数据。
3. 风险指数模型 (Risk Index)：综合年龄、材质脆弱性、降水/温度压力得出评分。
"""

import sys
import json
import logging
from pathlib import Path
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "analysis"))

IN_CSV = ROOT / "data/processed/buildings.csv"

# 输出路径
OUT_CH3 = ROOT / "data/output/chapter3"
OUT_CH4 = ROOT / "data/output/chapter4"
OUT_CH5 = ROOT / "data/output/chapter5"

for p in [OUT_CH3, OUT_CH4, OUT_CH5]:
    p.mkdir(parents=True, exist_ok=True)

CURRENT_YEAR = 2026

def calculate_ecdf(data):
    """计算经验累积分布函数"""
    x = np.sort(data)
    n = len(data)
    y = np.arange(1, n + 1) / n
    return x.tolist(), y.tolist()

def run_analysis():
    log.info("▶ 加载数据...")
    df = pd.read_csv(IN_CSV)
    
    # 计算建筑年龄
    df['age'] = CURRENT_YEAR - df['year_start']
    
    # ══════════════════════════════════════════════════════════════
    # 第 3 章：材质与气候的博弈 (ECDF)
    # ══════════════════════════════════════════════════════════════
    log.info("▶ 阶段 1：计算材质与气候交叉的 ECDF...")
    ecdf_results = {}
    
    # 分组：材质 x 气候区
    groups = df.groupby(['material', 'climate_zone'])
    for (mat, zone), group in groups:
        if len(group) > 5:
            x, y = calculate_ecdf(group['age'])
            key = f"{mat}_{zone}"
            ecdf_results[key] = {
                "material": mat,
                "climate_zone": zone,
                "ages": x,
                "probabilities": y,
                "count": len(group),
                "median_age": float(group['age'].median())
            }
            
    with open(OUT_CH3 / "ecdf_analysis.json", "w", encoding='utf-8') as f:
        json.dump(ecdf_results, f, ensure_ascii=False, indent=2)

    # ══════════════════════════════════════════════════════════════
    # 第 4 章：权力的印记 (Sankey Evolution)
    # ══════════════════════════════════════════════════════════════
    log.info("▶ 阶段 2：整理建筑演化桑基图数据...")
    # 路径：朝代 -> 类型 -> 材质
    # 简化朝代以减少节点
    def simplify_dynasty(d):
        if d in ['唐', '五代', '辽', '金', '宋', '北宋', '南宋']: return '唐宋辽金'
        if d in ['元']: return '元代'
        if d in ['明']: return '明代'
        if d in ['清']: return '清代'
        return '其他'
    
    df['dynasty_group'] = df['dynasty'].apply(simplify_dynasty)
    
    links = []
    # Dynasty -> Type
    d_t = df.groupby(['dynasty_group', 'bld_type']).size().reset_index(name='value')
    for _, row in d_t.iterrows():
        links.append({"source": row['dynasty_group'], "target": row['bld_type'], "value": int(row['value'])})
    
    # Type -> Material
    t_m = df.groupby(['bld_type', 'material']).size().reset_index(name='value')
    for _, row in t_m.iterrows():
        links.append({"source": row['bld_type'], "target": row['material'], "value": int(row['value'])})
        
    with open(OUT_CH4 / "sankey_data.json", "w", encoding='utf-8') as f:
        json.dump({"links": links}, f, ensure_ascii=False, indent=2)

    # ══════════════════════════════════════════════════════════════
    # 第 5 章：守护的未来 (Risk Index)
    # ══════════════════════════════════════════════════════════════
    log.info("▶ 阶段 3：计算风险指数模型...")
    
    # 1. 材质脆弱性系数 (Material Vulnerability)
    # 木构最脆弱 (1.0)，石构最坚固 (0.2)
    mat_risk = {"木构": 1.0, "砖木构": 0.7, "土砖构": 0.8, "石构": 0.2}
    df['risk_mat'] = df['material'].map(mat_risk).fillna(0.5)
    
    # 2. 气象压力系数 (Environmental Pressure)
    # 高降水 + 高温 -> 加速腐朽
    # 归一化降水与温度
    p_min, p_max = df['precipitation'].min(), df['precipitation'].max()
    t_min, t_max = df['temperature'].min(), df['temperature'].max()
    
    df['norm_p'] = (df['precipitation'] - p_min) / (p_max - p_min)
    df['norm_t'] = (df['temperature'] - t_min) / (t_max - t_min)
    df['risk_env'] = (df['norm_p'] * 0.7 + df['norm_t'] * 0.3)
    
    # 3. 历史年限系数 (Time Stress)
    # 年龄越大，结构风险通常越高
    df['norm_age'] = (df['age'] - df['age'].min()) / (df['age'].max() - df['age'].min())
    
    # 综合风险指数 (0~100)
    # 权重：材质(40%) + 环境(30%) + 年龄(30%)
    df['risk_score'] = (df['risk_mat'] * 0.4 + df['risk_env'] * 0.3 + df['norm_age'] * 0.3) * 100
    
    # 风险评级
    def get_risk_level(s):
        if s > 75: return "极高风险"
        if s > 55: return "高风险"
        if s > 35: return "中风险"
        return "低风险"
    
    df['risk_level'] = df['risk_score'].apply(get_risk_level)
    
    # 导出风险地图 GeoJSON
    import geopandas as gpd
    gdf_risk = gpd.GeoDataFrame(
        df, geometry=gpd.points_from_xy(df.longitude, df.latitude), crs="EPSG:4326"
    )
    
    # 只保留关键字段减小文件大小
    keep_cols = ['name', 'dynasty', 'bld_type', 'material', 'climate_zone', 'risk_score', 'risk_level', 'geometry']
    gdf_risk[keep_cols].to_file(OUT_CH5 / "risk_map.geojson", driver="GeoJSON")
    
    # 汇总数据
    risk_summary = {
        "avg_risk": float(df['risk_score'].mean()),
        "max_risk_building": df.loc[df['risk_score'].idxmax(), 'name'],
        "level_counts": df['risk_level'].value_counts().to_dict(),
        "top_10_risk": df.sort_values('risk_score', ascending=False).head(10)[['name', 'risk_score', 'province']].to_dict(orient='records')
    }
    
    with open(OUT_CH5 / "risk_summary.json", "w", encoding='utf-8') as f:
        json.dump(risk_summary, f, ensure_ascii=False, indent=2)

    log.info(f"✅ 生存与演化分析完成！")
    log.info(f"   Chapter 3: {OUT_CH3 / 'ecdf_analysis.json'}")
    log.info(f"   Chapter 4: {OUT_CH4 / 'sankey_data.json'}")
    log.info(f"   Chapter 5: {OUT_CH5 / 'risk_map.geojson'}")

if __name__ == "__main__":
    run_analysis()
