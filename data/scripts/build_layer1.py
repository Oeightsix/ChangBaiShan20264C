"""
从现有数据源生成 Layer 1 实体层 JSON 文件。
空缺字段留空字符串或 null，等待后续补全。
"""
import json
import re
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L1 = os.path.join(BASE, "layer1_entity")
os.makedirs(L1, exist_ok=True)


def load(path):
    with open(os.path.join(BASE, path), encoding="utf-8") as f:
        return json.load(f)


def save(name, data):
    with open(os.path.join(L1, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"  {name}: {len(data)} 条")


def slugify(s):
    return re.sub(r"[（）()\[\]【】\s·]", "", s)[:30]


# ── 读取源数据 ──────────────────────────────────────────────
buildings_geo = load("../frontend/public/data/buildings_points.geojson")
bridges_src = load("chapter4_bridges_detail.json")
yamens_src = load("chapter2_yamen_hierarchy.json")
palace_axis_src = load("chapter3_palace_axis.json")
taihe_raw = load("add/taihe_hall.json")["taihe_hall"]
gp_src = load("add/global_palaces.json")["global_palaces"]
dougong_src = load("add/dougong_components.json")["dougong_components"]
terms_src = load("add/architecture_terms.json")["architecture_terms"]
roofs_src = load("add/roof_types.json")["roof_types"]
bridge_types_src = load("add/bridge_types.json")["bridge_types"]
yamen_layout_src = load("add/yamen_layout.json")["yamen_layout"]
bridge_steps_src = load("add/bridge_construction.json")["zhaozhou_bridge_construction"]
scientists_src = load("scientists.json")["scientists"]
books_src = load("books.json")["books"]

print("源数据加载完毕\n生成 Layer 1 实体层：")

# ── 1. buildings.json ───────────────────────────────────────
rows = []
for feat in buildings_geo["features"]:
    p = feat["properties"]
    rows.append({
        "id": f"bld-{p.get('num', '')}",
        "name": p.get("name", ""),
        "type": p.get("bld_type", ""),
        "dynasty": p.get("dynasty", ""),
        "province": p.get("province", ""),
        "material": p.get("material", ""),
        "climate_zone": p.get("climate_zone", ""),
        "year_start": p.get("year_start"),
        "year_end": p.get("year_end"),
        "build_century": p.get("build_century", ""),
        "batch": p.get("batch"),
        "type_conf": p.get("type_conf", ""),
        "elevation": p.get("elevation"),
        "temperature": p.get("temperature"),
        "precipitation": p.get("precipitation"),
        # 待补
        "style_school": "",
        "structural_system": "",
        "protection_level": "",
        "description": "",
    })
save("buildings.json", rows)

# ── 2. bridges.json ─────────────────────────────────────────
rows = []
for b in bridges_src:
    rows.append({
        "id": "bridge-" + slugify(b["name"]),
        "name": b["name"],
        "type": "桥梁",
        "dynasty": b.get("dynasty", ""),
        "province": b.get("province", ""),
        "material": b.get("material", ""),
        "batch": b.get("batch"),
        "span_m": b.get("span_m"),
        "structure_type": b.get("structure_type", ""),
        "arch_count": b.get("arch_count"),
        "note": b.get("note", ""),
        # 待补
        "total_length_m": None,
        "width_m": None,
        "height_m": None,
        "built_year": None,
        "description": "",
        "engineering_feature": "",
        "current_status": "",
    })
save("bridges.json", rows)

# ── 3. yamens.json ──────────────────────────────────────────
rows = []
for y in yamens_src:
    rows.append({
        "id": "yamen-" + slugify(y["name"]),
        "name": y["name"],
        "type": "官府",
        "level": y.get("level", ""),
        "dynasty": y.get("dynasty", ""),
        "province": y.get("province", ""),
        "city": y.get("city", ""),
        "footprint_length_m": y.get("footprint_length_m"),
        "footprint_width_m": y.get("footprint_width_m"),
        "main_halls": y.get("main_halls", []),
        "note": y.get("note", ""),
        # 待补
        "total_area_sqm": None,
        "courtyard_count": None,
        "axis_count": None,
        "description": "",
        "current_status": "",
    })
save("yamens.json", rows)

# ── 4. palaces.json (紫禁城建筑群) ─────────────────────────
rows = []
TAIHE_EXTRA_KEYS = [
    "building_area_sqm", "height_m", "total_height_with_platform_m",
    "interior_pillars", "pillar_diameter_m", "platform_height_m",
    "platform_layers", "ridge_beast_height_m", "ridge_beast_weight_t",
    "roof_beasts_count", "platform_bronze_cauldrons",
]
for p in palace_axis_src:
    entry = {
        "id": p.get("id", ""),
        "name": p.get("name_zh", ""),
        "name_en": p.get("name_en", ""),
        "type": "皇宫",
        "complex": "紫禁城",
        "dynasty": "明清",
        "built_year": p.get("built_year"),
        "rebuilt_year": p.get("rebuilt_year"),
        "roof_form": p.get("roof_form", ""),
        "bay_count": p.get("bay_count"),
        "terrace_tiers": p.get("terrace_tiers"),
        "function": p.get("function", ""),
        "ritual_rank": p.get("ritual_rank"),
        "note": p.get("note", ""),
        "description": "",
    }
    for k in TAIHE_EXTRA_KEYS:
        entry[k] = taihe_raw.get(k) if p.get("id") == "taihe" else None
    rows.append(entry)
save("palaces.json", rows)

# ── 5. global_palaces.json ──────────────────────────────────
rows = []
for gp in gp_src:
    rows.append({
        "id": "gpalace-" + slugify(gp["name"]),
        "name": gp["name"],
        "country": gp.get("country", ""),
        "area_m2": gp.get("area_m2"),
        # 待补
        "built_year": None,
        "completed_year": None,
        "style": "",
        "location_city": "",
        "footprint_length_m": None,
        "footprint_width_m": None,
        "area_scope_note": "",
        "description": "",
        "current_status": "",
    })
save("global_palaces.json", rows)

# ── 6. persons.json ─────────────────────────────────────────
rows = []
for s in scientists_src:
    rows.append({
        "id": "person-" + str(s.get("id", "")),
        "name": s.get("name", ""),
        "dynasty": s.get("dynasty", ""),
        "chronology_text": s.get("chronologyText", ""),
        "year_start": s.get("startYear"),
        "year_end": s.get("endYear"),
        "origin": s.get("origin", ""),
        "origin_province": s.get("originProvince", ""),
        "role": s.get("role", ""),
        "role_tags": s.get("roleTags", []),
        "achievement": s.get("achievement", ""),
        "projects": s.get("projects", []),
        "works": s.get("works", []),
        "status": s.get("status", ""),
        "source": s.get("source", ""),
        "focus_types": s.get("focusTypes", []),
        # 待补
        "portrait_note": "",
        "teacher_of": [],
        "student_of": [],
    })
save("persons.json", rows)

# ── 7. books.json ───────────────────────────────────────────
rows = []
for b in books_src:
    rows.append({
        "id": "book-" + str(b.get("id", "")),
        "title": b.get("title", ""),
        "era": b.get("era", ""),
        "dynasty": b.get("dynasty", ""),
        "year_start": b.get("yearStart"),
        "author": b.get("author", ""),
        "category": b.get("category", ""),
        "type_division": b.get("typeDivision", ""),
        "focus_types": b.get("focusTypes", []),
        "core_content": b.get("coreContent", ""),
        "status": b.get("status", ""),
        "version_lineage": b.get("versionLineage", ""),
        "volume_catalog": b.get("volumeCatalog", []),
        "keywords": b.get("keywords", []),
        "official_url": b.get("officialUrl", ""),
        "database": b.get("database", ""),
        "scholarly_status": b.get("scholarlyStatus", ""),
        # 待补
        "description": "",
    })
save("books.json", rows)

# ── 8. terms.json ───────────────────────────────────────────
rows = []
for i, t in enumerate(terms_src):
    rows.append({
        "id": f"term-{i+1:03d}",
        "term": t.get("term", ""),
        "definition": t.get("definition", ""),
        # 待补
        "pinyin": "",
        "category": "",
        "related_building_types": [],
        "related_term_ids": [],
        "source_book_id": "",
        "image_ref": "",
        "description": "",
    })
save("terms.json", rows)

# ── 9. dougong_components.json ──────────────────────────────
rows = []
for i, d in enumerate(dougong_src):
    rows.append({
        "id": f"dougong-{i+1:02d}",
        "name": d.get("name", ""),
        "pinyin": d.get("pinyin", ""),
        "position": d.get("position", ""),
        "function": d.get("function", ""),
        # 待补
        "force_direction": "",
        "position_index": None,
        "related_components": [],
        "image_ref": "",
    })
save("dougong_components.json", rows)

# ── 10. roof_types.json ─────────────────────────────────────
rows = []
for r in roofs_src:
    rows.append({
        "id": f"roof-{r.get('level', '')}",
        "name": r.get("name", ""),
        "level": r.get("level"),
        # 待补
        "applicable_buildings": [],
        "description": "",
        "image_ref": "",
    })
save("roof_types.json", rows)

# ── 11. bridge_types.json ───────────────────────────────────
rows = []
for i, bt in enumerate(bridge_types_src):
    rows.append({
        "id": f"btype-{i+1}",
        "type": bt.get("type", ""),
        "structure_principle": bt.get("structure", ""),
        # 待补
        "load_path": "",
        "typical_span_range": "",
        "typical_material": "",
        "representative_examples": [],
        "description": "",
        "image_ref": "",
    })
save("bridge_types.json", rows)

# ── 12. yamen_spaces.json (县衙空间节点) ────────────────────
rows = []
for i, sp in enumerate(yamen_layout_src):
    rows.append({
        "id": f"yspace-{i+1:02d}",
        "yamen_id": "yamen-内乡县衙",
        "name": sp.get("name", ""),
        "function": sp.get("function", ""),
        "visit_order": i + 1,
        # 待补
        "axis_position": "",
        "area_sqm": None,
        "description": "",
        "image_ref": "",
        "story": "",
    })
save("yamen_spaces.json", rows)

# ── 13. bridge_construction_steps.json ──────────────────────
rows = []
for i, step in enumerate(bridge_steps_src):
    rows.append({
        "id": f"bstep-{i+1:02d}",
        "bridge_id": "bridge-安济桥大石桥",
        "step_order": i + 1,
        "title": step,
        # 待补
        "description": "",
        "duration_note": "",
        "image_ref": "",
        "svg_keyframe_ref": "",
    })
save("bridge_construction_steps.json", rows)

# ── 14. relations.json (知识网络关系) ───────────────────────
rel_src = load("../frontend/public/data/chapter5_relations.json")
rows = []
for i, r in enumerate(rel_src.get("items", [])):
    rows.append({
        "id": f"rel-{i+1:03d}",
        "source_id": r.get("source_id", ""),
        "source_type": r.get("source_type", ""),
        "target_id": r.get("target_id", ""),
        "target_type": r.get("target_type", ""),
        "relation_type": r.get("relation_type", ""),
        "description": r.get("description", ""),
        # 待补
        "year_approx": None,
        "weight": None,
    })
save("relations.json", rows)

print("\nLayer 1 全部完成")
