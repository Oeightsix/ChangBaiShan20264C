"""
从 Layer 1 实体层 + 现有事件数据生成 Layer 4 时间层。
所有时间事件统一管理：建造、重建、修缮、成书、任职、废止等。
空缺字段留空，等待后续补全。
"""
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L1 = os.path.join(BASE, "layer1_entity")
L4 = os.path.join(BASE, "layer4_timeline")
os.makedirs(L4, exist_ok=True)


def load(path):
    with open(os.path.join(BASE, path), encoding="utf-8") as f:
        return json.load(f)


def load_l1(name):
    with open(os.path.join(L1, name), encoding="utf-8") as f:
        return json.load(f)


def save(name, data):
    with open(os.path.join(L4, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"  {name}: {len(data)} 条")


# ── 读取源数据 ──────────────────────────────────────────────
fc_events_src = load("add/forbidden_city_events.json")["forbidden_city_events"]
palaces_l1 = load_l1("palaces.json")
bridges_l1 = load_l1("bridges.json")
persons_l1 = load_l1("persons.json")
books_l1 = load_l1("books.json")

print("源数据加载完毕\n生成 Layer 4 时间层：")

events = []
eid = 0

# ── 1. 紫禁城事件（30 条）────────────────────────────────────
for ev in fc_events_src:
    eid += 1
    events.append({
        "id": f"evt-{eid:04d}",
        "entity_id": "",
        "entity_type": "palace",
        "complex": "紫禁城",
        "year": ev.get("year"),
        "year_end": None,
        "event_type": ev.get("type", ""),
        "title": ev.get("event", ""),
        "description": "",
        "zone_id": "",
        "source": "",
    })

# ── 2. 紫禁城建筑建造/重建事件 ──────────────────────────────
for p in palaces_l1:
    if p.get("built_year"):
        eid += 1
        events.append({
            "id": f"evt-{eid:04d}",
            "entity_id": p["id"],
            "entity_type": "palace",
            "complex": "紫禁城",
            "year": p["built_year"],
            "year_end": None,
            "event_type": "construction",
            "title": f"{p['name']}建成",
            "description": "",
            "zone_id": p["id"],
            "source": "",
        })
    if p.get("rebuilt_year"):
        eid += 1
        events.append({
            "id": f"evt-{eid:04d}",
            "entity_id": p["id"],
            "entity_type": "palace",
            "complex": "紫禁城",
            "year": p["rebuilt_year"],
            "year_end": None,
            "event_type": "rebuild",
            "title": f"{p['name']}重建",
            "description": "",
            "zone_id": p["id"],
            "source": "",
        })

# ── 3. 桥梁建造事件 ─────────────────────────────────────────
for b in bridges_l1:
    if b.get("built_year"):
        eid += 1
        events.append({
            "id": f"evt-{eid:04d}",
            "entity_id": b["id"],
            "entity_type": "bridge",
            "complex": "",
            "year": b["built_year"],
            "year_end": None,
            "event_type": "construction",
            "title": f"{b['name']}建成",
            "description": "",
            "zone_id": "",
            "source": "",
        })

# ── 4. 人物生卒/任职事件 ────────────────────────────────────
for p in persons_l1:
    if p.get("year_start"):
        eid += 1
        events.append({
            "id": f"evt-{eid:04d}",
            "entity_id": p["id"],
            "entity_type": "person",
            "complex": "",
            "year": p["year_start"],
            "year_end": p.get("year_end"),
            "event_type": "lifespan",
            "title": f"{p['name']}在世",
            "description": p.get("chronology_text", ""),
            "zone_id": "",
            "source": "",
        })

# ── 5. 著作成书事件 ─────────────────────────────────────────
for b in books_l1:
    if b.get("year_start"):
        eid += 1
        events.append({
            "id": f"evt-{eid:04d}",
            "entity_id": b["id"],
            "entity_type": "book",
            "complex": "",
            "year": b["year_start"],
            "year_end": None,
            "event_type": "publication",
            "title": f"《{b['title']}》成书",
            "description": "",
            "zone_id": "",
            "source": "",
        })

save("events.json", events)

print(f"\n事件类型统计:")
from collections import Counter
type_counts = Counter(e["event_type"] for e in events)
for t, c in sorted(type_counts.items(), key=lambda x: -x[1]):
    print(f"  {t}: {c}")

entity_type_counts = Counter(e["entity_type"] for e in events)
print(f"\n实体类型统计:")
for t, c in sorted(entity_type_counts.items(), key=lambda x: -x[1]):
    print(f"  {t}: {c}")

print("\nLayer 4 全部完成")
