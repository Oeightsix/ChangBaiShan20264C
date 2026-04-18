"""
Export buildings dataset split into 4 CSV files by bld_type.
Output: data/output/classified/
  - buildings_皇宫.csv
  - buildings_官府.csv
  - buildings_民居.csv
  - buildings_桥梁.csv
"""

import pandas as pd
from pathlib import Path

INPUT = Path("data/processed/buildings.csv")
OUTPUT_DIR = Path("data/output/classified")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(INPUT)
print(f"Total rows: {len(df)}")
print(df["bld_type"].value_counts())

for bld_type, group in df.groupby("bld_type"):
    out_path = OUTPUT_DIR / f"buildings_{bld_type}.csv"
    group.to_csv(out_path, index=False, encoding="utf-8-sig")
    print(f"  → {out_path}  ({len(group)} rows)")

print("Done.")
