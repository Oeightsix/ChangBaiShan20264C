"""
从四层正式数据中抽取 AI 补全工作表（CSV 格式）。
每张工作表只做一种补全任务，按对象摊平，让 AI 一眼看到：
  这是谁 → 当前有什么 → 缺什么 → 已有依据是什么

输出到 data/ai_workbench/worksheets/
"""
import csv
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L1 = os.path.join(BASE, "layer1_entity")
L2 = os.path.join(BASE, "layer2_spatial")
L3 = os.path.join(BASE, "layer3_media")
L4 = os.path.join(BASE, "layer4_timeline")
WS = os.path.join(BASE, "ai_workbench", "worksheets")
os.makedirs(WS, exist_ok=True)


def load_l1(name):
    with open(os.path.join(L1, name), encoding="utf-8") as f:
        return json.load(f)


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_csv(filename, headers, rows):
    path = os.path.join(WS, filename)
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(headers)
        w.writerows(rows)
    print(f"  {filename}: {len(rows)} 行")


def join_list(lst):
    if not lst:
        return ""
    return "；".join(str(x) for x in lst)


print("生成 AI 补全工作表：\n")

# ════════════════════════════════════════════════════════════
# 工作表 01：桥梁基础信息补全
# ════════════════════════════════════════════════════════════
bridges = load_l1("bridges.json")
headers = [
    "id", "名称", "朝代", "省份", "材料", "结构类型",
    "已有_跨径m", "已有_拱数", "已有_备注",
    "待补_建造年份", "待补_全长m", "待补_宽m", "待补_高m",
    "待补_工程特征", "待补_当前状态", "待补_简介",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for b in bridges:
    rows.append([
        b["id"], b["name"], b["dynasty"], b["province"], b["material"],
        b["structure_type"],
        b.get("span_m", ""), b.get("arch_count", ""), b.get("note", ""),
        "", "", "", "",
        "", "", "",
        "", "", "",
    ])
write_csv("01_bridges_basic.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 02：桥梁坐标补全
# ════════════════════════════════════════════════════════════
headers = [
    "id", "名称", "朝代", "省份", "已有_备注",
    "待补_经度", "待补_纬度",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for b in bridges:
    rows.append([
        b["id"], b["name"], b["dynasty"], b["province"], b.get("note", ""),
        "", "",
        "", "", "",
    ])
write_csv("02_bridges_coords.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 03：衙署基础信息补全
# ════════════════════════════════════════════════════════════
yamens = load_l1("yamens.json")
headers = [
    "id", "名称", "等级", "朝代", "省份", "城市",
    "已有_长m", "已有_宽m", "已有_主要厅堂",
    "待补_总面积sqm", "待补_院落数", "待补_轴线数",
    "待补_简介", "待补_当前状态",
    "待补_经度", "待补_纬度",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for y in yamens:
    rows.append([
        y["id"], y["name"], y["level"], y["dynasty"], y["province"], y["city"],
        y.get("footprint_length_m", ""), y.get("footprint_width_m", ""),
        join_list(y.get("main_halls", [])),
        "", "", "",
        "", "",
        "", "",
        "", "", "",
    ])
write_csv("03_yamens_basic.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 04：衙署空间节点补全（县衙游览）
# ════════════════════════════════════════════════════════════
spaces = load_l1("yamen_spaces.json")
headers = [
    "id", "所属衙署", "名称", "已有_功能", "游览顺序",
    "待补_轴线位置", "待补_面积sqm", "待补_详细描述", "待补_故事",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for sp in spaces:
    rows.append([
        sp["id"], sp["yamen_id"], sp["name"], sp["function"], sp["visit_order"],
        "", "", "", "",
        "", "", "",
    ])
write_csv("04_yamen_spaces.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 05：紫禁城建筑补全
# ════════════════════════════════════════════════════════════
palaces = load_l1("palaces.json")
headers = [
    "id", "名称", "英文名", "已有_建造年", "已有_重建年",
    "已有_屋顶形式", "已有_开间", "已有_台基层", "已有_功能", "已有_礼制等级",
    "已有_面积sqm", "已有_高度m",
    "待补_简介",
    "待补_面积sqm", "待补_高度m", "待补_柱数", "待补_柱径m",
    "待补_台基高m", "待补_台基层数",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for p in palaces:
    rows.append([
        p["id"], p["name"], p["name_en"],
        p.get("built_year", ""), p.get("rebuilt_year", ""),
        p.get("roof_form", ""), p.get("bay_count", ""),
        p.get("terrace_tiers", ""), p.get("function", ""),
        p.get("ritual_rank", ""),
        p.get("building_area_sqm", ""), p.get("height_m", ""),
        "",
        "" if p.get("building_area_sqm") else "",
        "" if p.get("height_m") else "",
        "" if p.get("interior_pillars") else "",
        "" if p.get("pillar_diameter_m") else "",
        "" if p.get("platform_height_m") else "",
        "" if p.get("platform_layers") else "",
        "", "", "",
    ])
write_csv("05_palaces_basic.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 06：紫禁城事件→区域关联
# ════════════════════════════════════════════════════════════
events = load_json(os.path.join(L4, "events.json"))
fc_events = [e for e in events if e.get("complex") == "紫禁城" and e["entity_type"] == "palace"]
headers = [
    "id", "年份", "事件标题", "事件类型",
    "已有_entity_id",
    "待补_关联区域id", "待补_详细描述", "待补_来源",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for e in fc_events:
    rows.append([
        e["id"], e.get("year", ""), e["title"], e["event_type"],
        e.get("entity_id", ""),
        "", "", "",
        "", "", "",
    ])
write_csv("06_forbidden_city_events.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 07：世界宫殿对比补全
# ════════════════════════════════════════════════════════════
gp = load_l1("global_palaces.json")
headers = [
    "id", "名称", "国家", "已有_面积m2",
    "待补_建造年", "待补_完工年", "待补_风格", "待补_所在城市",
    "待补_长m", "待补_宽m", "待补_面积口径说明",
    "待补_简介", "待补_当前状态",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for g in gp:
    rows.append([
        g["id"], g["name"], g["country"], g.get("area_m2", ""),
        "", "", "", "",
        "", "", "",
        "", "",
        "", "", "",
    ])
write_csv("07_global_palaces.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 08：斗拱构件补全
# ════════════════════════════════════════════════════════════
dougong = load_l1("dougong_components.json")
headers = [
    "id", "名称", "已有_拼音", "已有_位置", "已有_功能",
    "待补_受力方向", "待补_位置序号", "待补_关联构件ids",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for d in dougong:
    rows.append([
        d["id"], d["name"], d["pinyin"], d["position"], d["function"],
        "", "", "",
        "", "", "",
    ])
write_csv("08_dougong_components.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 09：术语补全
# ════════════════════════════════════════════════════════════
terms = load_l1("terms.json")
headers = [
    "id", "术语", "已有_定义",
    "待补_拼音", "待补_分类", "待补_关联建筑类型",
    "待补_关联术语ids", "待补_出处典籍id", "待补_详细描述",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for t in terms:
    rows.append([
        t["id"], t["term"], t["definition"],
        "", "", "",
        "", "", "",
        "", "", "",
    ])
write_csv("09_terms.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 10：图片→实体归属
# ════════════════════════════════════════════════════════════
media = load_json(os.path.join(L3, "media_registry.json"))
headers = [
    "id", "模块", "文件名", "路径", "已有_用途猜测",
    "待补_entity_id", "待补_entity_name", "待补_是否主图",
    "待补_用途修正", "待补_alt文字",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for m in media:
    rows.append([
        m["id"], m["module"], m["filename"], m["path"], m["purpose"],
        "", "", "",
        "", "",
        "", "", "",
    ])
write_csv("10_media_attribution.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 11：桥梁施工步骤补全
# ════════════════════════════════════════════════════════════
steps = load_l1("bridge_construction_steps.json")
headers = [
    "id", "所属桥梁", "步骤序号", "已有_标题",
    "待补_详细描述", "待补_工期说明",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for s in steps:
    rows.append([
        s["id"], s["bridge_id"], s["step_order"], s["title"],
        "", "",
        "", "", "",
    ])
write_csv("11_bridge_construction_steps.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 12：桥梁类型补全
# ════════════════════════════════════════════════════════════
btypes = load_l1("bridge_types.json")
headers = [
    "id", "类型", "已有_结构原理",
    "待补_传力路径", "待补_典型跨径范围", "待补_典型材料",
    "待补_代表桥例ids", "待补_简介",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for bt in btypes:
    rows.append([
        bt["id"], bt["type"], bt["structure_principle"],
        "", "", "",
        "", "",
        "", "", "",
    ])
write_csv("12_bridge_types.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 13：屋顶类型补全
# ════════════════════════════════════════════════════════════
roofs = load_l1("roof_types.json")
headers = [
    "id", "名称", "已有_等级",
    "待补_适用建筑举例", "待补_简介",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for r in roofs:
    rows.append([
        r["id"], r["name"], r.get("level", ""),
        "", "",
        "", "", "",
    ])
write_csv("13_roof_types.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 14：人物师承关系补全
# ════════════════════════════════════════════════════════════
persons = load_l1("persons.json")
headers = [
    "id", "姓名", "朝代", "已有_年代文字", "已有_角色", "已有_成就",
    "待补_师从(person_ids)", "待补_弟子(person_ids)",
    "AI置信度", "AI依据", "需人工复核",
]
rows = []
for p in persons:
    rows.append([
        p["id"], p["name"], p["dynasty"],
        p.get("chronology_text", ""), p.get("role", ""),
        p.get("achievement", "")[:60],
        "", "",
        "", "", "",
    ])
write_csv("14_person_relations.csv", headers, rows)

# ════════════════════════════════════════════════════════════
# 工作表 15：建筑样本分类与风格补全
# ════════════════════════════════════════════════════════════
buildings = load_l1("buildings.json")
# 只抽取缺 style_school 的民居样本
dwelling_rows = []
for b in buildings:
    if b["type"] == "民居":
        dwelling_rows.append([
            b["id"], b["name"], b["dynasty"], b["province"],
            b.get("material", ""), b.get("climate_zone", ""),
            "", "", "",
            "", "", "",
        ])
headers = [
    "id", "名称", "朝代", "省份", "已有_材料", "已有_气候区",
    "待补_建筑流派", "待补_结构体系", "待补_简介",
    "AI置信度", "AI依据", "需人工复核",
]
write_csv("15_dwelling_style.csv", headers, dwelling_rows)

print(f"\n全部工作表生成完毕，共 15 张")
