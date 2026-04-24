from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import shapefile


ROOT = Path(__file__).resolve().parents[2]
SHAPEFILE_PATH = ROOT / "data" / "dataverse_files" / "v6_time_cnty_pts_utf_wgs84" / "v6_time_cnty_pts_utf_wgs84.shp"
CURATED_PATH = ROOT / "frontend" / "public" / "data" / "chapter3" / "yamen_time_machine.json"
OUTPUT_PATH = ROOT / "frontend" / "public" / "data" / "chapter3" / "county_network_time_machine.json"

FEATURED_SITES = [
    {
        "id": "gov-neixiang-yamen",
        "archive_id": "gov-neixiang-yamen",
        "name": "内乡县衙",
        "county_name": "内乡县",
        "province": "河南省",
        "description": "保存完整，最适合观看县衙中轴如何把礼制和日常治理压缩成一条院落路径。",
        "emphasis": "看门序如何把城市来访者逐层过滤成衙署秩序。",
        "aliases": {"内乡县衙", "内乡县"},
    },
    {
        "id": "gov-pingyao-yamen",
        "archive_id": "gov-pingyao-yamen",
        "name": "平遥县衙",
        "county_name": "平遥县",
        "province": "山西省",
        "description": "适合把县衙理解成古城治理节点，而不只是一个孤立院落。",
        "emphasis": "看县衙如何嵌进平遥古城的街巷和公共生活。",
        "aliases": {"平遥县衙", "平遥县"},
    },
    {
        "id": "gov-mixian-yamen",
        "archive_id": "gov-mixian-yamen",
        "name": "密县县衙",
        "county_name": "密县",
        "province": "河南省",
        "description": "中原腹地的县级治理节点，适合与内乡、叶县组成河南县治样本组。",
        "emphasis": "看同一省域里多个县衙如何进入同一张县治网络。",
        "aliases": {"密县县衙", "密县"},
    },
    {
        "id": "gov-yexian-yamen",
        "archive_id": "gov-yexian-yamen",
        "name": "叶县县衙",
        "county_name": "叶县",
        "province": "河南省",
        "description": "补足豫中南区域的县治样本，让县衙页不只停留在单点明星案例。",
        "emphasis": "看河南地区县治节点的时间延续与空间分布。",
        "aliases": {"叶县县衙", "叶县"},
    },
    {
        "id": "gov-fuliang-yamen",
        "archive_id": "gov-fuliang-yamen",
        "name": "浮梁县衙",
        "county_name": "浮梁县",
        "province": "江西省",
        "description": "将县治样本扩展到江西东北，补充跨区域比较视角。",
        "emphasis": "看县衙如何从中原样本扩展到更广的区域治理网络。",
        "aliases": {"浮梁县衙", "浮梁县"},
    },
    {
        "id": "gov-linjin-yamen",
        "archive_id": "gov-linjin-yamen",
        "name": "临晋县衙",
        "county_name": "临晋县",
        "province": "山西省",
        "description": "与平遥一起补足山西地区的县级治理样本组。",
        "emphasis": "看同省不同县衙如何形成更完整的横向对照。",
        "aliases": {"临晋县衙", "临晋县"},
    },
]


def clean_year(value: Any) -> int | None:
    if not isinstance(value, (int, float)):
        return None
    year = int(value)
    if year == 11911:
        return 1911
    if year < -3000 or year > 3000:
        return None
    return year


def normalize_text(value: Any) -> str:
    return value.strip() if isinstance(value, str) else ""


def year_to_dynasty(year: int | None) -> str:
    if year is None:
        return ""
    if year <= -221:
        return "先秦"
    if year <= 220:
        return "秦汉"
    if year <= 420:
        return "魏晋"
    if year <= 589:
        return "南北朝"
    if year <= 907:
        return "隋唐"
    if year <= 1279:
        return "宋元以前"
    if year <= 1368:
        return "元"
    if year <= 1644:
        return "明"
    if year <= 1911:
        return "清"
    return "近代"


def classify_status(end_year: int | None, end_change: str) -> str:
    if end_year is None:
        return "active"
    if end_change == "数据下限" or end_year >= 1911:
        return "active"
    if "更名" in end_change:
        return "renamed"
    if "迁" in end_change:
        return "moved"
    if "撤" in end_change:
        return "abolished"
    return "historical"


def classify_event(change: str, is_begin: bool) -> str:
    if "更名" in change:
        return "renamed"
    if "迁" in change:
        return "moved"
    if not is_begin and "撤" in change:
        return "abolished"
    return "established" if is_begin else "abolished"


def build_event_title(name: str, event_type: str, is_begin: bool) -> str:
    if event_type == "renamed":
        return f"{name}更名"
    if event_type == "moved":
        return f"{name}迁治"
    if event_type == "abolished":
        return f"{name}建制终止"
    return f"设置{name}" if is_begin else f"{name}终止"


def match_featured_ids(name: str) -> list[str]:
    matches: list[str] = []
    for site in FEATURED_SITES:
        if name in site["aliases"] or site["county_name"] == name:
            matches.append(site["id"])
    return matches


def load_curated_payload() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    payload = json.loads(CURATED_PATH.read_text(encoding="utf-8-sig"))
    curated_records_raw = payload.get("records", [])
    events = payload.get("events", [])
    name_by_site_id = {record.get("site_id"): record.get("name", "") for record in curated_records_raw}
    curated_records: list[dict[str, Any]] = []
    curated_events: list[dict[str, Any]] = []

    for record in curated_records_raw:
        name = normalize_text(record.get("name"))
        site_id = normalize_text(record.get("site_id"))
        if not name or not site_id:
            continue
        curated_records.append(
            {
                "entity_id": normalize_text(record.get("entity_id")) or site_id,
                "site_id": site_id,
                "name": name,
                "level": normalize_text(record.get("level")),
                "dynasty": normalize_text(record.get("dynasty")) or year_to_dynasty(clean_year(record.get("start_year"))),
                "start_year": clean_year(record.get("start_year")),
                "end_year": clean_year(record.get("end_year")),
                "status": normalize_text(record.get("status")) or "historical",
                "coord_type": normalize_text(record.get("coord_type")) or "curated",
                "source_ref": normalize_text(record.get("source_ref")) or "Curated Yamen Dataset",
                "confidence": normalize_text(record.get("confidence")) or "high",
                "note": normalize_text(record.get("note")),
                "lon": record.get("lon"),
                "lat": record.get("lat"),
                "admin_type": normalize_text(record.get("level")),
                "record_kind": "curated_yamen",
                "present_location": "",
                "featured_site_ids": match_featured_ids(name),
            }
        )

    for event in events:
        site_id = normalize_text(event.get("site_id"))
        site_name = normalize_text(name_by_site_id.get(site_id))
        featured_site_ids = match_featured_ids(site_name)
        curated_events.append(
            {
                "entity_id": normalize_text(event.get("entity_id")),
                "site_id": site_id,
                "entity_type": normalize_text(event.get("entity_type")) or "yamen",
                "year": clean_year(event.get("year")) or 0,
                "year_end": clean_year(event.get("year_end")),
                "event_type": normalize_text(event.get("event_type")),
                "title": normalize_text(event.get("title")),
                "source": normalize_text(event.get("source")),
                "confidence": normalize_text(event.get("confidence")) or "high",
                "description": normalize_text(event.get("description")),
                "featured_site_ids": featured_site_ids,
            }
        )

    return curated_records, curated_events


def main() -> None:
    reader = shapefile.Reader(str(SHAPEFILE_PATH), encoding="utf-8")
    records: list[dict[str, Any]] = []
    events: list[dict[str, Any]] = []

    for index, shape_record in enumerate(reader.iterShapeRecords()):
        row = shape_record.record.as_dict()
        name = normalize_text(row.get("NAME_CH"))
        admin_type = normalize_text(row.get("TYPE_CH"))
        begin_year = clean_year(row.get("BEG_YR"))
        end_year = clean_year(row.get("END_YR"))

        if not name or not admin_type or begin_year is None:
            continue
        if end_year is not None and end_year < begin_year:
            continue

        coords = shape_record.shape.points[0] if shape_record.shape.points else (None, None)
        lon = coords[0] if isinstance(coords[0], (int, float)) else None
        lat = coords[1] if isinstance(coords[1], (int, float)) else None
        begin_change = normalize_text(row.get("BEG_CHG_TY"))
        end_change = normalize_text(row.get("END_CHG_TY"))
        featured_site_ids = match_featured_ids(name)
        site_id = f"chgis-cnty-{index + 1:05d}"

        record = {
            "entity_id": site_id,
            "site_id": site_id,
            "name": name,
            "level": admin_type,
            "dynasty": year_to_dynasty(begin_year),
            "start_year": begin_year,
            "end_year": end_year,
            "status": classify_status(end_year, end_change),
            "coord_type": "chgis",
            "source_ref": "CHGIS V6",
            "confidence": "medium",
            "note": "；".join(filter(None, [begin_change, end_change])),
            "lon": lon,
            "lat": lat,
            "admin_type": admin_type,
            "record_kind": "county_network",
            "present_location": normalize_text(row.get("PRES_LOC")),
            "featured_site_ids": featured_site_ids,
        }
        records.append(record)

        begin_event_type = classify_event(begin_change, True)
        events.append(
            {
                "entity_id": site_id,
                "site_id": site_id,
                "entity_type": "county_admin",
                "year": begin_year,
                "year_end": None,
                "event_type": begin_event_type,
                "title": build_event_title(name, begin_event_type, True),
                "source": "CHGIS V6",
                "confidence": "medium",
                "description": begin_change,
                "featured_site_ids": featured_site_ids,
            }
        )

        if end_year is not None and end_change != "数据下限":
            end_event_type = classify_event(end_change, False)
            events.append(
                {
                    "entity_id": site_id,
                    "site_id": site_id,
                    "entity_type": "county_admin",
                    "year": end_year,
                    "year_end": None,
                    "event_type": end_event_type,
                    "title": build_event_title(name, end_event_type, False),
                    "source": "CHGIS V6",
                    "confidence": "medium",
                    "description": end_change,
                    "featured_site_ids": featured_site_ids,
                }
            )

    curated_records, curated_events = load_curated_payload()
    all_records = records + curated_records
    all_events = events + curated_events
    years = [record["start_year"] for record in all_records if record["start_year"] is not None]
    years.extend(record["end_year"] for record in all_records if record["end_year"] is not None)

    payload = {
        "generated_at": "2026-04-24T00:00:00.000Z",
        "total_records": len(all_records),
        "total_events": len(all_events),
        "year_range": {
            "min": min(years) if years else None,
            "max": max(years) if years else None,
        },
        "featured_sites": [
            {
                "id": site["id"],
                "archive_id": site["archive_id"],
                "name": site["name"],
                "county_name": site["county_name"],
                "province": site["province"],
                "description": site["description"],
                "emphasis": site["emphasis"],
                "record_site_ids": [],
            }
            for site in FEATURED_SITES
        ],
        "records": all_records,
        "events": sorted(all_events, key=lambda item: (item["year"], item["site_id"], item["event_type"])),
    }

    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUTPUT_PATH}")
    print(f"records={len(all_records)} events={len(all_events)}")


if __name__ == "__main__":
    main()
