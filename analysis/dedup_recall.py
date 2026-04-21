"""去重修复：删除误追加的重复行，只保留6条义仓"""
import pandas as pd, pathlib
import geopandas as gpd

ROOT     = pathlib.Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "data/processed/buildings.csv"
GEO_PATH = ROOT / "data/processed/buildings.geojson"

GRANARY_NAMES = {"解州同善义仓", "常平仓", "张掖东仓", "深州盈亿义仓", "丰图义仓", "大丰仓"}
RECALL_NUMS   = {256.0, 339.0, 472.0, 765.0, 793.0, 1222.0}

df = pd.read_csv(CSV_PATH, encoding="utf-8-sig")
print(f"读入: {len(df)} 条")

# 找出 source_tag == 人工召回 的行
recalled = df[df["source_tag"] == "人工召回"].copy()
print(f"人工召回标记行: {len(recalled)}")
for _, r in recalled[["num","name","bld_type"]].iterrows():
    print(f"  {int(r['num'])}.0  {r['name']}  [{r['bld_type']}]")

# 删除所有召回行，重新只保留正确的6条
df = df[df["source_tag"] != "人工召回"].copy()
recalled_clean = recalled[recalled["name"].isin(GRANARY_NAMES)].drop_duplicates(subset="name")
print(f"\n过滤后正确的义仓: {len(recalled_clean)} 条")
for _, r in recalled_clean[["num","name"]].iterrows():
    print(f"  {r['name']}")

df = pd.concat([df, recalled_clean], ignore_index=True, sort=False)
print(f"\n最终条数: {len(df)}")
print("类型分布:")
print(df["bld_type"].value_counts().to_string())

df.to_csv(CSV_PATH, index=False, encoding="utf-8-sig")
gdf = gpd.GeoDataFrame(
    df,
    geometry=gpd.points_from_xy(df["longitude"], df["latitude"]),
    crs="EPSG:4326",
)
gdf.to_file(GEO_PATH, driver="GeoJSON")
print("写回完成")
