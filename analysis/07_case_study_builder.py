"""
analysis/07_case_study_builder.py

Chapter 5 命运样本库构建：
从全量样本中自动挑选 3~5 个跨章节重复出现的建筑作为叙事锚点。
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

ROOT = Path(__file__).parent.parent
IN_BUILDINGS = ROOT / "data/processed/buildings.csv"
IN_PRIORITY_MATRIX = ROOT / "data/output/chapter5/priority_matrix.json"
OUT_DIR = ROOT / "data/output/chapter5"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT_CASES = OUT_DIR / "case_studies.json"

CURRENT_YEAR = 2026
TARGET_CASE_COUNT = 5


def normalize(series: pd.Series) -> pd.Series:
    v_min = float(series.min())
    v_max = float(series.max())
    if np.isclose(v_min, v_max):
        return pd.Series(np.full(len(series), 0.5), index=series.index)
    return (series - v_min) / (v_max - v_min)


def make_storyline(row: pd.Series) -> dict[str, str]:
    dynasty = str(row["dynasty"])
    material = str(row["material"])
    climate = str(row["climate_zone"])
    bld_type = str(row["bld_type"])
    risk_score = float(row["risk_score"])
    ir_score = float(row["irreplaceability_score"])
    priority = float(row["priority_score"])

    return {
        "chapter1": f"{dynasty}样本仍被看见，说明它通过了时间筛选。",
        "chapter3": f"{material}在{climate}中的耐久表现，决定了它的损耗速度。",
        "chapter4": f"{bld_type}类型对应的制度维护条件，影响其长期可存续性。",
        "chapter5": f"风险{risk_score:.1f}、不可替代性{ir_score:.1f}、优先级{priority:.1f}，应进入重点决策清单。",
    }


def run() -> None:
    log.info("▶ 读取建筑数据与优先级矩阵…")
    buildings = pd.read_csv(IN_BUILDINGS)

    with open(IN_PRIORITY_MATRIX, "r", encoding="utf-8") as f:
        matrix_payload = json.load(f)

    points = pd.DataFrame(matrix_payload.get("points", []))
    if points.empty:
        raise ValueError("priority_matrix.json 中 points 为空，无法构建命运样本库。")

    merged = points.merge(
        buildings[["name", "climate_zone", "year_start", "province", "dynasty", "bld_type", "material"]],
        on="name",
        how="left",
        suffixes=("", "_bld"),
    )

    for col in ["province", "dynasty", "bld_type", "material"]:
        merged[col] = merged[col].fillna(merged.get(f"{col}_bld")).fillna("未知")

    merged["climate_zone"] = merged["climate_zone"].fillna("未知气候区")
    merged["year_start"] = pd.to_numeric(merged["year_start"], errors="coerce")
    merged["age"] = (CURRENT_YEAR - merged["year_start"]).clip(lower=0)
    merged["age_norm"] = normalize(merged["age"].fillna(merged["age"].median()))
    merged["priority_norm"] = normalize(merged["priority_score"])
    merged["ir_norm"] = normalize(merged["irreplaceability_score"])

    # 命运样本评分：优先级为主，叠加不可替代性与历史跨度
    merged["case_score"] = merged["priority_norm"] * 0.55 + merged["ir_norm"] * 0.3 + merged["age_norm"] * 0.15

    selected_rows = []
    selected_names: set[str] = set()

    # 先保证类型覆盖
    for bld_type, group in merged.groupby("bld_type"):
        candidate = group.sort_values(["case_score", "priority_score"], ascending=False).head(1)
        if candidate.empty:
            continue
        row = candidate.iloc[0]
        selected_rows.append(row)
        selected_names.add(str(row["name"]))

    # 再补足到目标数量
    for _, row in merged.sort_values(["case_score", "priority_score"], ascending=False).iterrows():
        name = str(row["name"])
        if name in selected_names:
            continue
        selected_rows.append(row)
        selected_names.add(name)
        if len(selected_rows) >= TARGET_CASE_COUNT:
            break

    selected = pd.DataFrame(selected_rows).head(TARGET_CASE_COUNT).copy()
    selected = selected.sort_values("priority_score", ascending=False).reset_index(drop=True)

    items = []
    for _, row in selected.iterrows():
        items.append(
            {
                "name": str(row["name"]),
                "province": str(row["province"]),
                "dynasty": str(row["dynasty"]),
                "bld_type": str(row["bld_type"]),
                "material": str(row["material"]),
                "climate_zone": str(row["climate_zone"]),
                "risk_score": float(row["risk_score"]),
                "risk_level": str(row["risk_level"]),
                "irreplaceability_score": float(row["irreplaceability_score"]),
                "priority_score": float(row["priority_score"]),
                "priority_level": str(row["priority_level"]),
                "storyline": make_storyline(row),
            }
        )

    out = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "count": len(items),
        "items": items,
    }

    with open(OUT_CASES, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    log.info("✅ 命运样本库构建完成")
    log.info(f"   - {OUT_CASES}")
    log.info(f"   - 样本数量: {len(items)}")


if __name__ == "__main__":
    run()
