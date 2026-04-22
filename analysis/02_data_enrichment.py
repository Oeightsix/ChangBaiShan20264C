"""
analysis/02_data_enrichment.py
步骤 1.5b - 1.9：合并人工审核 → 建材推断 → SHP坐标匹配 → 栅格采样 → 气候分区 → 导出
"""
from __future__ import annotations

import sys
import json
import logging
from pathlib import Path

import pandas as pd
import numpy as np
import geopandas as gpd
from shapely.geometry import Point
import rasterio

# ── 路径 ──────────────────────────────────────────────────────
ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "analysis"))

CONFIRMED_CSV  = ROOT / "data/processed/confirmed_v2.csv"   # 高置信自动分类
MANUAL_CSV     = ROOT / "data/processed/alreadyclass.csv"   # 人工审核（bld_type 已直接填写）
SHP_PATH       = ROOT / "数据/01_国保单位/CulRelPro_China_1961-2019shp/CulRelPro_China_1961-2019.shp"
DEM_PATH       = ROOT / "数据/06_DEM数字地形图/2019年中国30米ASTER GDEM V3拼接数据集-01/中国DEM.tif"
BIO1_PATH      = ROOT / "数据/07_年均降水量/温度栅格/wc2.1_2.5m_bio_1.tif"
BIO12_PATH     = ROOT / "数据/07_年均降水量/温度栅格/wc2.1_2.5m_bio_12.tif"

OUT_DIR     = ROOT / "data/processed"
OUT_CSV     = OUT_DIR / "buildings.csv"
OUT_GEOJSON = OUT_DIR / "buildings.geojson"
QUALITY_JSON = OUT_DIR / "data_quality_report.json"

# ── 日志 ──────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger(__name__)


# ══════════════════════════════════════════════════════════════
# 步骤 1.5b  合并人工审核结果（新流程）
# ══════════════════════════════════════════════════════════════
def merge_manual_review() -> pd.DataFrame:
    """
    新流程：
      confirmed_v2.csv  → 高置信度自动分类（type_conf >= 0.8，非候补审核）
      alreadyclass.csv  → 人工审核结果，bld_type 已直接填写（type_conf=1.0）
    两者纵向拼接后，去掉 bld_type=='排除' 的条目。
    """
    log.info("=== 步骤 1.5b：合并人工审核结果（新流程）===")

    # ── 读取高置信自动分类 ──
    df_confirm = pd.read_csv(CONFIRMED_CSV, encoding="utf-8-sig")
    log.info(f"  → confirmed_v2.csv: {len(df_confirm)} 条（高置信自动分类）")

    # ── 读取人工审核结果 ──
    df_manual = pd.read_csv(MANUAL_CSV, encoding="utf-8-sig")
    log.info(f"  → alreadyclass.csv: {len(df_manual)} 条（人工审核）")

    # 统一 source_tag
    df_confirm["source_tag"] = df_confirm.get("source_tag", "自动分类")
    df_manual["source_tag"]  = "人工审核"

    # 拼接（取两个文件公共列的并集，缺失列填 NaN）
    df = pd.concat([df_confirm, df_manual], ignore_index=True, sort=False)
    log.info(f"  → 拼接后总数: {len(df)} 条")

    # 排除不合规类型（bld_type == '排除'）
    before = len(df)
    df = df[df["bld_type"] != "排除"].copy()
    excluded = before - len(df)
    log.info(f"  → 排除 '排除' 类: {excluded} 条，保留: {len(df)} 条")

    # 也排除仍标为 '待审核' 的（理论上不应有，但兜底）
    leftover = (df["bld_type"] == "待审核").sum()
    if leftover > 0:
        log.warning(f"  ⚠ 仍有 {leftover} 条 bld_type='待审核'，将一并排除")
        df = df[df["bld_type"] != "待审核"].copy()

    # 最终类型分布
    type_counts = df["bld_type"].value_counts()
    log.info(f"  → 最终类型分布：\n{type_counts.to_string()}")

    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.6  建材推断
# ══════════════════════════════════════════════════════════════
# 详细规则引擎，基于地域、朝代、名称、类型
STONE_KW = ["石桥", "石塔", "石柱", "石阙", "石殿", "石经", "石堰", "石城",
            "岩", "崖", "碉", "碉房", "碉群"]
EARTH_KW = ["土楼", "窑洞", "土堡", "围屋", "围", "夯土"]
WOOD_PROVINCES = {"福建省", "浙江省", "安徽省", "江西省", "湖南省", "贵州省", "云南省", "四川省", "广西壮族自治区"}
BRICK_WOOD_PROVINCES = {"山西省", "河北省", "河南省", "山东省", "北京市", "天津市", "陕西省", "甘肃省"}


def infer_material(row: pd.Series) -> str:
    """规则引擎推断建筑主要建材"""
    name = str(row["name"])
    province = str(row["province"])
    bld_type = str(row["bld_type"])
    dynasty = str(row["dynasty"])

    # 规则1：名称含石构关键词
    for kw in STONE_KW:
        if kw in name:
            return "石构"

    # 规则2：桥梁类
    if bld_type == "桥梁":
        if any(kw in name for kw in ["木桥", "风雨桥", "廊桥"]):
            return "木构"
        return "石构"  # 中国古桥绝大多数为石构

    # 规则3：土/砖构关键词
    for kw in EARTH_KW:
        if kw in name:
            return "土构"

    # 规则4：城墙、城池、长城类
    if any(kw in name for kw in ["城墙", "城", "长城", "关城", "卫城", "所城", "边墙"]):
        if bld_type == "官府":
            return "砖石构"

    # 规则5：皇宫类 → 砖木构（官式大木作）
    if bld_type == "皇宫":
        return "砖木构"

    # 规则6：明清以后砖构比例上升
    late_dynasties = {"明", "清"}
    if dynasty in late_dynasties:
        if bld_type == "官府":
            return "砖木构"
        if province in BRICK_WOOD_PROVINCES:
            return "砖木构"

    # 规则7：南方木构传统
    if province in WOOD_PROVINCES:
        return "木构"

    # 规则8：北方砖木构传统
    if province in BRICK_WOOD_PROVINCES:
        return "砖木构"

    # 规则9：西藏/内蒙 → 石木构或砖木构
    if province in {"西藏自治区", "内蒙古自治区", "青海省"}:
        return "石木构"

    # 默认
    return "砖木构"


def step_1_6_material(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.6：建材推断 ===")
    df["material"] = df.apply(infer_material, axis=1)
    counts = df["material"].value_counts()
    for k, v in counts.items():
        log.info(f"  - {k}: {v} 条")
    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.7  SHP坐标匹配 + 栅格采样
# ══════════════════════════════════════════════════════════════
def step_1_7_spatial(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.7：SHP坐标匹配 + 栅格采样 ===")

    # ── 1. 从 SHP 提取坐标 ──
    log.info("  → 读取 SHP 文件...")
    gdf_shp = gpd.read_file(SHP_PATH)
    # SHP 列名：NameCN, LON84, LAT84, geometry
    shp_coords = gdf_shp[["NameCN", "LON84", "LAT84"]].copy()
    shp_coords["NameCN"] = shp_coords["NameCN"].astype(str).str.strip()
    # 去重（同名取第一条）
    shp_coords = shp_coords.drop_duplicates(subset="NameCN", keep="first")

    # 合并坐标
    df["_name_key"] = df["name"].astype(str).str.strip()
    df = df.merge(
        shp_coords,
        left_on="_name_key",
        right_on="NameCN",
        how="left",
    )

    matched = df["LON84"].notna().sum()
    missing = df["LON84"].isna().sum()
    log.info(f"  → 坐标匹配：{matched} 条成功，{missing} 条缺失")

    # 更新经纬度
    df["longitude"] = df["LON84"]
    df["latitude"] = df["LAT84"]
    df["coord_source"] = np.where(df["LON84"].notna(), "shp_exact", "pending")

    # 缺失坐标：用省份中心近似
    if missing > 0:
        # 用同省已有坐标的均值填充
        for idx in df[df["longitude"].isna()].index:
            prov = df.loc[idx, "province"]
            prov_mean = df[
                (df["province"] == prov) & df["longitude"].notna()
            ][["longitude", "latitude"]].mean()
            if not prov_mean.isna().any():
                df.loc[idx, "longitude"] = prov_mean["longitude"] + np.random.uniform(-0.5, 0.5)
                df.loc[idx, "latitude"] = prov_mean["latitude"] + np.random.uniform(-0.5, 0.5)
                df.loc[idx, "coord_source"] = "province_approx"
            else:
                # 全国中心
                df.loc[idx, "longitude"] = 104.0 + np.random.uniform(-2, 2)
                df.loc[idx, "latitude"] = 35.0 + np.random.uniform(-2, 2)
                df.loc[idx, "coord_source"] = "fallback"

    # 清理临时列
    df.drop(columns=["_name_key", "NameCN", "LON84", "LAT84"], inplace=True, errors="ignore")

    # ── 2. 栅格逐点采样 ──
    coords = list(zip(df["longitude"].values, df["latitude"].values))

    def sample_raster(path: Path, col_name: str, scale: float = 1.0, nodata_val: float = -3.4e38):
        """逐点采样栅格，scale 用于单位转换"""
        log.info(f"  → 采样栅格：{path.name}")
        if not path.exists():
            log.warning(f"    ⚠ 文件不存在：{path}，跳过")
            df[col_name] = np.nan
            return
        try:
            with rasterio.open(path) as src:
                vals = [v[0] for v in src.sample(coords)]
                df[col_name] = pd.to_numeric(vals, errors="coerce")
                # 替换 nodata
                df.loc[df[col_name] < -1e10, col_name] = np.nan
                # 缩放
                if scale != 1.0:
                    df[col_name] = df[col_name] * scale
                valid = df[col_name].notna().sum()
                log.info(f"    有效值：{valid}/{len(df)}")
        except Exception as e:
            log.error(f"    采样失败：{e}")
            df[col_name] = np.nan

    # DEM 海拔（原始单位 m）
    sample_raster(DEM_PATH, "elevation")
    # WorldClim Bio1 年均温度（原始单位 ℃×10 → ÷10 = ℃）
    sample_raster(BIO1_PATH, "temperature", scale=0.1)
    # WorldClim Bio12 年均降水量（原始单位 mm）
    sample_raster(BIO12_PATH, "precipitation")

    # 海拔下限
    if "elevation" in df.columns:
        df["elevation"] = df["elevation"].clip(lower=0)

    # 填充缺失：用中位数
    for col in ["elevation", "temperature", "precipitation"]:
        if col in df.columns:
            median = df[col].median()
            filled = df[col].isna().sum()
            if filled > 0:
                df[col] = df[col].fillna(median)
                log.info(f"  → {col} 缺失 {filled} 条，用中位数 {median:.1f} 填充")

    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.8  气候分区（K-means）
# ══════════════════════════════════════════════════════════════
def step_1_8_climate(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.8：气候分区 ===")

    X = df[["temperature", "precipitation"]].values.copy()
    # 标准化
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    std[std == 0] = 1.0
    X_norm = (X - mean) / std

    # K-Means（K=5）
    K = 5
    np.random.seed(42)
    indices = np.random.choice(len(X_norm), K, replace=False)
    centers = X_norm[indices].copy()

    for _ in range(100):
        dists = np.linalg.norm(X_norm[:, np.newaxis] - centers, axis=2)
        labels = np.argmin(dists, axis=1)
        new_centers = np.array([
            X_norm[labels == k].mean(axis=0) if (labels == k).sum() > 0 else centers[k]
            for k in range(K)
        ])
        if np.allclose(centers, new_centers, atol=1e-6):
            break
        centers = new_centers

    df["climate_zone_id"] = labels

    # 命名气候区：根据各聚类中心的原始温度和降水
    zone_stats = []
    for k in range(K):
        mask = labels == k
        t_mean = df.loc[mask, "temperature"].mean()
        p_mean = df.loc[mask, "precipitation"].mean()
        zone_stats.append((k, t_mean, p_mean, mask.sum()))
    zone_stats.sort(key=lambda x: x[1])  # 按温度排序

    zone_names = {}
    for rank, (k, t, p, cnt) in enumerate(zone_stats):
        if t < 5:
            name = "寒冷干燥区"
        elif t < 12 and p < 600:
            name = "温带半干旱区"
        elif t < 15:
            name = "温带季风区"
        elif p > 1200:
            name = "亚热带湿润区"
        else:
            name = "暖温带半湿润区"
        zone_names[k] = name
        log.info(f"  → 区{k} ({name}): T={t:.1f}℃ P={p:.0f}mm, {cnt}座")

    df["climate_zone"] = df["climate_zone_id"].map(zone_names)

    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.9  导出最终数据集
# ══════════════════════════════════════════════════════════════
def step_1_9_export(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.9：导出最终数据集 ===")

    # 保留核心字段
    keep_cols = [
        "num", "name", "period_raw", "dynasty", "year_start", "year_end",
        "build_century", "is_multi_dynasty",
        "province", "city", "county", "address",
        "category", "batch",
        "bld_type", "type_conf", "material",
        "longitude", "latitude", "coord_source",
        "elevation", "temperature", "precipitation",
        "climate_zone_id", "climate_zone",
    ]
    # 只保留存在的列
    keep_cols = [c for c in keep_cols if c in df.columns]
    df_out = df[keep_cols].copy()

    # CSV
    df_out.to_csv(OUT_CSV, index=False, encoding="utf-8-sig")
    log.info(f"  → CSV: {OUT_CSV} ({len(df_out)} 条)")

    # GeoJSON
    gdf = gpd.GeoDataFrame(
        df_out,
        geometry=gpd.points_from_xy(df_out["longitude"], df_out["latitude"]),
        crs="EPSG:4326",
    )
    gdf.to_file(OUT_GEOJSON, driver="GeoJSON")
    log.info(f"  → GeoJSON: {OUT_GEOJSON}")

    # 数据质量报告
    report = {
        "total": len(df_out),
        "type_distribution": df_out["bld_type"].value_counts().to_dict(),
        "dynasty_distribution": df_out["dynasty"].value_counts().to_dict(),
        "material_distribution": df_out["material"].value_counts().to_dict(),
        "climate_distribution": df_out["climate_zone"].value_counts().to_dict(),
        "coord_source": df_out["coord_source"].value_counts().to_dict(),
        "province_distribution": df_out["province"].value_counts().to_dict(),
        "stats": {
            "elevation": {
                "mean": round(df_out["elevation"].mean(), 1),
                "median": round(df_out["elevation"].median(), 1),
                "min": round(df_out["elevation"].min(), 1),
                "max": round(df_out["elevation"].max(), 1),
            },
            "temperature": {
                "mean": round(df_out["temperature"].mean(), 1),
                "median": round(df_out["temperature"].median(), 1),
                "min": round(df_out["temperature"].min(), 1),
                "max": round(df_out["temperature"].max(), 1),
            },
            "precipitation": {
                "mean": round(df_out["precipitation"].mean(), 1),
                "median": round(df_out["precipitation"].median(), 1),
                "min": round(df_out["precipitation"].min(), 1),
                "max": round(df_out["precipitation"].max(), 1),
            },
        },
    }
    with open(QUALITY_JSON, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    log.info(f"  → 质量报告: {QUALITY_JSON}")

    return df_out


# ══════════════════════════════════════════════════════════════
# 主流程
# ══════════════════════════════════════════════════════════════
def main():
    log.info("▶ 阶段一数据工程 — 步骤 1.5b ~ 1.9")

    df = merge_manual_review()       # 1.5b 合并审核
    df = step_1_6_material(df)       # 1.6 建材推断
    df = step_1_7_spatial(df)        # 1.7 坐标 + 栅格
    df = step_1_8_climate(df)        # 1.8 气候分区
    df = step_1_9_export(df)         # 1.9 导出

    log.info("")
    log.info("══════════════════════════════════════════")
    log.info(f"✅ 阶段一数据工程完成！核心数据集: {len(df)} 条古建筑")
    log.info("══════════════════════════════════════════")
    return df


if __name__ == "__main__":
    main()
