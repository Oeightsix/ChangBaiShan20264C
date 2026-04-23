"""
从 Layer 1 实体层 + 现有 GeoJSON 生成 Layer 2 空间层。
业务属性不重复存储，只保留 entity_id 做关联。
空缺字段留 null，等待后续补全。
"""
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L1 = os.path.join(BASE, "layer1_entity")
L2 = os.path.join(BASE, "layer2_spatial")
os.makedirs(L2, exist_ok=True)


def load(path):
    with open(os.path.join(BASE, path), encoding="utf-8") as f:
        return json.load(f)


def load_l1(name):
    with open(os.path.join(L1, name), encoding="utf-8") as f:
        return json.load(f)


def save(name, data):
    with open(os.path.join(L2, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    count = len(data.get("features", data)) if isinstance(data, dict) else len(data)
    print(f"  {name}: {count} 条")


# ── 读取源数据 ──────────────────────────────────────────────
buildings_geo = load("../frontend/public/data/buildings_points.geojson")
palaces_l1 = load_l1("palaces.json")
bridges_l1 = load_l1("bridges.json")
yamens_l1 = load_l1("yamens.json")
global_palaces_l1 = load_l1("global_palaces.json")

print("源数据加载完毕\n生成 Layer 2 空间层：")

# ── 1. building_points.geojson ──────────────────────────────
# 只保留 entity_id + 坐标，不重复业务属性
features = []
for feat in buildings_geo["features"]:
    p = feat["properties"]
    coords = feat["geometry"]["coordinates"] if feat.get("geometry") else [None, None]
    features.append({
        "type": "Feature",
        "properties": {
            "entity_id": f"bld-{p.get('num', '')}",
            "name": p.get("name", ""),
            "type": p.get("bld_type", ""),
        },
        "geometry": {
            "type": "Point",
            "coordinates": coords,
        },
    })
save("building_points.geojson", {
    "type": "FeatureCollection",
    "features": features,
})

# ── 2. bridge_points.geojson ────────────────────────────────
# 桥梁点位：现有数据无坐标，留空待补
features = []
for b in bridges_l1:
    features.append({
        "type": "Feature",
        "properties": {
            "entity_id": b["id"],
            "name": b["name"],
        },
        "geometry": {
            "type": "Point",
            "coordinates": [None, None],
        },
    })
save("bridge_points.geojson", {
    "type": "FeatureCollection",
    "features": features,
})

# ── 3. yamen_points.geojson ─────────────────────────────────
features = []
for y in yamens_l1:
    features.append({
        "type": "Feature",
        "properties": {
            "entity_id": y["id"],
            "name": y["name"],
            "level": y["level"],
        },
        "geometry": {
            "type": "Point",
            "coordinates": [None, None],
        },
    })
save("yamen_points.geojson", {
    "type": "FeatureCollection",
    "features": features,
})

# ── 4. palace_zones.geojson ─────────────────────────────────
# 紫禁城建筑区块：坐标和多边形待补
features = []
for p in palaces_l1:
    features.append({
        "type": "Feature",
        "properties": {
            "entity_id": p["id"],
            "name": p["name"],
            "zone_type": "building",
        },
        "geometry": {
            "type": "Polygon",
            "coordinates": [],
        },
    })
save("palace_zones.geojson", {
    "type": "FeatureCollection",
    "features": features,
})

# ── 5. global_palace_footprints.geojson ─────────────────────
features = []
for gp in global_palaces_l1:
    features.append({
        "type": "Feature",
        "properties": {
            "entity_id": gp["id"],
            "name": gp["name"],
            "country": gp["country"],
        },
        "geometry": {
            "type": "Polygon",
            "coordinates": [],
        },
    })
save("global_palace_footprints.geojson", {
    "type": "FeatureCollection",
    "features": features,
})

# ── 6. 背景图层占位（河流/道路/等高线）─────────────────────
# 这些需要从 source_assets 的 SHP/TIF 转换，先建空文件标记结构
for layer_name in ["rivers.geojson", "historical_roads.geojson", "contour_lines.geojson"]:
    save(layer_name, {
        "type": "FeatureCollection",
        "_note": "待从 data/source_assets 中的 SHP/TIF 转换生成",
        "features": [],
    })

print("\nLayer 2 全部完成")
