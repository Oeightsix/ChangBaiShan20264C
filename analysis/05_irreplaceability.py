"""
analysis/05_irreplaceability.py

Chapter 5 数据增强：
1. 计算不可替代性指数（同省份 + 同朝代 + 同类型稀缺度）
2. 构建保护优先级矩阵（风险 × 不可替代性）
3. 产出前端直连 JSON 文件
"""

from __future__ import annotations

import json
import logging
import math
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

ROOT = Path(__file__).parent.parent
IN_BUILDINGS = ROOT / "data/processed/buildings.csv"
IN_RISK_MAP = ROOT / "data/output/chapter5/risk_map.geojson"
OUT_DIR = ROOT / "data/output/chapter5"
OUT_DIR.mkdir(parents=True, exist_ok=True)

OUT_IRREPLACEABILITY = OUT_DIR / "irreplaceability_index.json"
OUT_PRIORITY_MATRIX = OUT_DIR / "priority_matrix.json"
OUT_ENRICHED_RISK_MAP = OUT_DIR / "risk_map_enriched.geojson"


def risk_level_by_score(score: float) -> str:
    if score >= 75:
        return "极高风险"
    if score >= 55:
        return "高风险"
    if score >= 35:
        return "中风险"
    return "低风险"


def priority_level(risk_score: float, irreplaceability_score: float) -> str:
    if risk_score >= 70 and irreplaceability_score >= 70:
        return "A-立即保护"
    if risk_score >= 70 and irreplaceability_score < 70:
        return "B-先降风险"
    if risk_score < 70 and irreplaceability_score >= 70:
        return "C-重点监测"
    return "D-常态维护"


def scale_by_max_0_100(values: pd.Series) -> pd.Series:
    v_max = float(values.max())
    if math.isclose(v_max, 0.0):
        return pd.Series(np.zeros(len(values)), index=values.index)
    return (values / v_max * 100).clip(lower=0, upper=100)


def load_risk_lookup(risk_geojson_path: Path) -> tuple[dict[str, float], dict[str, str], dict]:
    with open(risk_geojson_path, "r", encoding="utf-8") as f:
        risk_geojson = json.load(f)

    risk_score_map: dict[str, float] = {}
    risk_level_map: dict[str, str] = {}
    for feature in risk_geojson.get("features", []):
        props = feature.get("properties", {})
        name = props.get("name")
        if not name:
            continue
        score = float(props.get("risk_score", 0.0))
        level = str(props.get("risk_level", risk_level_by_score(score)))
        risk_score_map[name] = score
        risk_level_map[name] = level

    return risk_score_map, risk_level_map, risk_geojson


def run() -> None:
    log.info("▶ 读取建筑与风险数据…")
    buildings = pd.read_csv(IN_BUILDINGS)
    risk_score_map, risk_level_map, risk_geojson = load_risk_lookup(IN_RISK_MAP)

    base_cols = ["name", "province", "dynasty", "bld_type", "material"]
    data = buildings[base_cols].copy()
    data["material"] = data["material"].fillna("未知")
    data["risk_score"] = data["name"].map(risk_score_map)
    data["risk_level"] = data["name"].map(risk_level_map)

    if data["risk_score"].isna().any():
        fallback = float(np.nanmedian(data["risk_score"]))
        data["risk_score"] = data["risk_score"].fillna(fallback)
        data["risk_level"] = data["risk_level"].fillna(data["risk_score"].apply(risk_level_by_score))

    log.info("▶ 计算不可替代性指数（同省 + 同朝代 + 同类型）…")
    group_cols = ["province", "dynasty", "bld_type"]
    data["same_type_dynasty_province_count"] = data.groupby(group_cols)["name"].transform("count")
    # 建议公式：irreplaceability = 1 / log(count + 1)
    data["irreplaceability_raw"] = 1.0 / np.log(data["same_type_dynasty_province_count"] + 1)
    data["irreplaceability_score"] = scale_by_max_0_100(data["irreplaceability_raw"]).round(3)

    log.info("▶ 计算保护优先级分数…")
    risk_norm = (data["risk_score"].clip(0, 100) / 100).astype(float)
    ir_norm = (data["irreplaceability_score"].clip(0, 100) / 100).astype(float)
    # 几何平均：避免“单边极高”直接冲顶
    data["priority_score"] = (np.sqrt(risk_norm * ir_norm) * 100).round(3)
    data["priority_level"] = data.apply(
        lambda row: priority_level(float(row["risk_score"]), float(row["irreplaceability_score"])),
        axis=1,
    )

    data = data.sort_values(["priority_score", "risk_score"], ascending=False).reset_index(drop=True)
    timestamp = datetime.now(timezone.utc).isoformat()

    log.info("▶ 输出 irreplaceability_index.json")
    irreplaceability_payload = {
        "generated_at": timestamp,
        "formula": "irreplaceability_raw = 1 / log(same_type_dynasty_province_count + 1)",
        "count": int(len(data)),
        "items": data[
            [
                "name",
                "province",
                "dynasty",
                "bld_type",
                "material",
                "risk_score",
                "risk_level",
                "irreplaceability_raw",
                "irreplaceability_score",
                "priority_score",
                "priority_level",
                "same_type_dynasty_province_count",
            ]
        ].to_dict(orient="records"),
    }
    with open(OUT_IRREPLACEABILITY, "w", encoding="utf-8") as f:
        json.dump(irreplaceability_payload, f, ensure_ascii=False, indent=2)

    quadrants = {
        "高风险 × 高不可替代": int(((data["risk_score"] >= 70) & (data["irreplaceability_score"] >= 70)).sum()),
        "高风险 × 中低不可替代": int(((data["risk_score"] >= 70) & (data["irreplaceability_score"] < 70)).sum()),
        "中低风险 × 高不可替代": int(((data["risk_score"] < 70) & (data["irreplaceability_score"] >= 70)).sum()),
        "中低风险 × 中低不可替代": int(((data["risk_score"] < 70) & (data["irreplaceability_score"] < 70)).sum()),
    }

    log.info("▶ 输出 priority_matrix.json")
    priority_matrix_payload = {
        "generated_at": timestamp,
        "count": int(len(data)),
        "quadrants": quadrants,
        "points": data[
            [
                "name",
                "province",
                "dynasty",
                "bld_type",
                "material",
                "risk_score",
                "risk_level",
                "irreplaceability_score",
                "priority_score",
                "priority_level",
            ]
        ].to_dict(orient="records"),
        "top_priority": data[
            [
                "name",
                "province",
                "dynasty",
                "bld_type",
                "material",
                "risk_score",
                "risk_level",
                "irreplaceability_score",
                "priority_score",
                "priority_level",
            ]
        ].head(20).to_dict(orient="records"),
    }
    with open(OUT_PRIORITY_MATRIX, "w", encoding="utf-8") as f:
        json.dump(priority_matrix_payload, f, ensure_ascii=False, indent=2)

    log.info("▶ 同步输出 risk_map_enriched.geojson")
    enrich_lookup = {
        row["name"]: (
            float(row["irreplaceability_score"]),
            float(row["priority_score"]),
            str(row["priority_level"]),
        )
        for _, row in data.iterrows()
    }

    for feature in risk_geojson.get("features", []):
        props = feature.get("properties", {})
        name = props.get("name")
        if not name or name not in enrich_lookup:
            continue
        ir_score, p_score, p_level = enrich_lookup[name]
        props["irreplaceability_score"] = ir_score
        props["priority_score"] = p_score
        props["priority_level"] = p_level

    with open(OUT_ENRICHED_RISK_MAP, "w", encoding="utf-8") as f:
        json.dump(risk_geojson, f, ensure_ascii=False, indent=2)

    log.info("✅ 完成：不可替代性与优先级矩阵数据已生成")
    log.info(f"   - {OUT_IRREPLACEABILITY}")
    log.info(f"   - {OUT_PRIORITY_MATRIX}")
    log.info(f"   - {OUT_ENRICHED_RISK_MAP}")


if __name__ == "__main__":
    run()
