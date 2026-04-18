"""
analysis/06_memory_loss_simulation.py

Chapter 5 静态记忆收缩分析：
按风险排序移除前 N 个样本，评估朝代/类型/材料/省域记忆的塌缩程度。
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

ROOT = Path(__file__).parent.parent
IN_PRIORITY_MATRIX = ROOT / "data/output/chapter5/priority_matrix.json"
OUT_DIR = ROOT / "data/output/chapter5"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT_SIMULATION = OUT_DIR / "memory_loss_simulation.json"

SCENARIO_LEVELS = [10, 30, 50, 100, 150]


def active_count(df: pd.DataFrame, col: str) -> int:
    return int(df[col].dropna().nunique())


def extinct_items(base_set: set[str], remained: pd.Series) -> list[str]:
    current = set(remained.dropna().astype(str).tolist())
    return sorted(list(base_set - current))


def run() -> None:
    log.info("▶ 读取 priority_matrix.json …")
    with open(IN_PRIORITY_MATRIX, "r", encoding="utf-8") as f:
        payload = json.load(f)

    points = payload.get("points", [])
    if not points:
        raise ValueError("priority_matrix.json 中没有 points 数据，无法执行记忆收缩模拟。")

    df = pd.DataFrame(points)
    required_cols = {"name", "risk_score", "dynasty", "bld_type", "material", "province"}
    missing = required_cols - set(df.columns)
    if missing:
        raise ValueError(f"priority_matrix.json 缺少必要字段: {', '.join(sorted(missing))}")

    df = df.sort_values("risk_score", ascending=False).reset_index(drop=True)
    total = len(df)

    base_dynasty = set(df["dynasty"].astype(str).tolist())
    base_type = set(df["bld_type"].astype(str).tolist())
    base_material = set(df["material"].astype(str).tolist())
    base_province = set(df["province"].astype(str).tolist())

    baseline = {
        "total_samples": int(total),
        "dynasty_count": len(base_dynasty),
        "type_count": len(base_type),
        "material_count": len(base_material),
        "province_count": len(base_province),
    }

    scenarios = []
    stress_curve = []

    levels = [0] + SCENARIO_LEVELS
    for n in levels:
        n_effective = min(n, total)
        remained = df.iloc[n_effective:].copy()
        removed = df.iloc[:n_effective].copy()

        extinct_dynasties = extinct_items(base_dynasty, remained["dynasty"])
        extinct_types = extinct_items(base_type, remained["bld_type"])
        extinct_materials = extinct_items(base_material, remained["material"])
        extinct_provinces = extinct_items(base_province, remained["province"])

        curve_row = {
            "n_removed": int(n_effective),
            "surviving_samples": int(len(remained)),
            "active_dynasty_count": active_count(remained, "dynasty"),
            "active_type_count": active_count(remained, "bld_type"),
            "active_material_count": active_count(remained, "material"),
            "active_province_count": active_count(remained, "province"),
        }
        stress_curve.append(curve_row)

        if n == 0:
            continue

        scenarios.append(
            {
                **curve_row,
                "removed_examples": removed["name"].head(5).astype(str).tolist(),
                "extinct_dynasties": extinct_dynasties,
                "extinct_types": extinct_types,
                "extinct_materials": extinct_materials,
                "extinct_provinces": extinct_provinces,
            }
        )

    out = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "baseline": baseline,
        "stress_curve": stress_curve,
        "scenarios": scenarios,
    }

    with open(OUT_SIMULATION, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    log.info("✅ 记忆收缩模拟完成")
    log.info(f"   - {OUT_SIMULATION}")


if __name__ == "__main__":
    run()
