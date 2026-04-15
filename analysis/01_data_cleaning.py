"""
analysis/01_data_cleaning.py
步骤 1.1 - 1.5：解析国保名录 → 朝代标准化 → 坐标验证 → 筛选 → 分类
运行后在 data/processed/manual_review.csv 输出需人工审核的条目，然后暂停。
"""
from __future__ import annotations

import sys
import json
import logging
from pathlib import Path

import pandas as pd
import numpy as np

# 路径设置
ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "analysis"))

from utils.constants import DYNASTY_MAP, EXCLUDE_KEYWORDS, EXCLUDE_WHITELIST, TYPE_RULES, FIELD_MAP
from utils.dynasty import normalize_dynasty

# ── 日志 ──────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger(__name__)

# ── 路径 ──────────────────────────────────────────────────────
RAW_XLS   = ROOT / "数据/01_国保单位/CulRelPro_China_1961-2019.xls"
OUT_DIR   = ROOT / "data/processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)

RAW_CSV        = OUT_DIR / "raw_heritage.csv"
FILTERED_CSV   = OUT_DIR / "filtered_buildings.csv"
CLASSIFIED_CSV = OUT_DIR / "classified_buildings.csv"
REVIEW_CSV     = OUT_DIR / "manual_review.csv"
QUALITY_JSON   = OUT_DIR / "data_quality_report.json"


# ══════════════════════════════════════════════════════════════
# 步骤 1.1  解析 XLS → 结构化 CSV
# ══════════════════════════════════════════════════════════════
def step_1_1_parse_xls() -> pd.DataFrame:
    log.info("=== 步骤 1.1：解析国保名录 XLS ===")

    df = pd.read_excel(RAW_XLS, header=None, skiprows=4)

    cols = [
        "idx", "num", "cls_num",
        "name_cn", "name_en",
        "period_cn", "period_en",
        "addr_cn", "addr_en",
        "type_cn", "type_en",
        "batch_cn", "batch_en",
        "prov_cn", "prov_en",
        "city_cn", "city_en",
        "county_cn", "county_en",
    ]
    df.columns = cols

    # 去掉表头残留行（英文列名行）
    df = df[df["type_en"] != "Type (in English)"].copy()
    df = df[df["name_cn"].notna()].copy()
    df = df[df["name_cn"].astype(str).str.strip() != ""].copy()
    df = df.reset_index(drop=True)

    # 重命名为标准字段
    df = df.rename(columns={
        "name_cn":   "name",
        "period_cn": "period_raw",
        "addr_cn":   "address",
        "type_cn":   "category",
        "batch_cn":  "batch",
        "prov_cn":   "province",
        "city_cn":   "city",
        "county_cn": "county",
    })

    # 保留有用列
    keep = ["num", "name", "period_raw", "address", "category",
            "batch", "province", "city", "county"]
    df = df[keep].copy()

    # 清理空白
    for col in df.columns:
        df[col] = df[col].astype(str).str.strip()
        df[col] = df[col].replace("nan", "")

    df.to_csv(RAW_CSV, index=False, encoding="utf-8-sig")
    log.info(f"  → 解析完成：{len(df)} 条，保存至 {RAW_CSV.name}")
    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.2  朝代标准化
# ══════════════════════════════════════════════════════════════
def step_1_2_dynasty(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.2：朝代标准化 ===")

    dynasty_info = df["period_raw"].apply(normalize_dynasty)
    df["dynasty"]       = dynasty_info.apply(lambda x: x["dynasty"])
    df["year_start"]    = dynasty_info.apply(lambda x: x["year_start"])
    df["year_end"]      = dynasty_info.apply(lambda x: x["year_end"])
    df["build_century"] = dynasty_info.apply(lambda x: x["build_century"])
    df["is_multi_dynasty"] = dynasty_info.apply(lambda x: x["is_multi"])

    unknown = (df["dynasty"] == "未知").sum()
    log.info(f"  → 朝代未识别：{unknown} 条（{unknown/len(df)*100:.1f}%）")
    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.3  坐标验证（原始数据无坐标列，标记待地理编码）
# ══════════════════════════════════════════════════════════════
def step_1_3_coordinates(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.3：坐标验证 ===")
    df["longitude"] = np.nan
    df["latitude"]  = np.nan
    df["coord_source"] = "pending_geocode"
    log.info(f"  → 原始数据无坐标列，{len(df)} 条全部标记为待地理编码")
    log.info("  ⚠ 坐标将在步骤 1.7 通过 SHP 版本匹配或地址推断")
    return df


# ══════════════════════════════════════════════════════════════
# 步骤 1.4  筛选古建筑 + 排除不合规类型（含白名单保护）
# ══════════════════════════════════════════════════════════════
def step_1_4_filter(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.4：筛选古建筑 + 排除不合规类型 ===")

    total = len(df)

    # 只保留"古建筑"类别
    df_bld = df[df["category"].str.contains("古建筑", na=False)].copy()
    log.info(f"  → 古建筑类：{len(df_bld)} 条（共 {total} 条）")

    # 排除超出时间范围（民国及以后）
    df_bld = df_bld[~df_bld["dynasty"].isin(["民国", "近现代"])].copy()
    log.info(f"  → 排除民国/近现代后：{len(df_bld)} 条")

    # 构建白名单查找表
    whitelist_map = {}
    for item in EXCLUDE_WHITELIST:
        if isinstance(item, tuple):
            wl_word, wl_type = item
        else:
            wl_word, wl_type = item, None
        whitelist_map[wl_word] = wl_type

    # 关键词排除（白名单优先保护）
    def should_exclude(name: str) -> tuple[bool, str, str | None]:
        """返回 (是否排除, 命中关键词, 白名单预分类)"""
        name = str(name)

        # 白名单优先检查
        for wl_word, wl_type in whitelist_map.items():
            if wl_word in name:
                return False, "", wl_type

        # 排除关键词检查
        for kw in EXCLUDE_KEYWORDS:
            if kw in name:
                return True, kw, None

        return False, "", None

    results = df_bld["name"].apply(should_exclude)
    exclude_mask = results.apply(lambda x: x[0])
    exclude_kw   = results.apply(lambda x: x[1])
    whitelist_type = results.apply(lambda x: x[2])

    df_excluded = df_bld[exclude_mask].copy()
    df_excluded["exclude_reason"] = exclude_kw[exclude_mask]
    df_kept = df_bld[~exclude_mask].copy()
    df_kept["_whitelist_type"] = whitelist_type[~exclude_mask]

    # 白名单命中统计
    wl_hits = df_kept["_whitelist_type"].dropna()
    if len(wl_hits) > 0:
        log.info(f"  → 白名单保护：{len(wl_hits)} 条（从排除中救回）")
        for wt, cnt in wl_hits.value_counts().items():
            log.info(f"      {wt}: {cnt} 条")

    log.info(f"  → 关键词排除：{len(df_excluded)} 条")
    log.info(f"  → 保留：{len(df_kept)} 条")

    # 排除词频统计
    kw_counts = exclude_kw[exclude_mask].value_counts()
    log.info(f"  → 排除词频 Top10：\n{kw_counts.head(10).to_string()}")

    df_kept.to_csv(FILTERED_CSV, index=False, encoding="utf-8-sig")
    log.info(f"  → 保存至 {FILTERED_CSV.name}")
    return df_kept


# ══════════════════════════════════════════════════════════════
# 步骤 1.5  建筑类型自动分类（权重评分 + 冲突检测）
# ══════════════════════════════════════════════════════════════
def step_1_5_classify(df: pd.DataFrame) -> pd.DataFrame:
    log.info("=== 步骤 1.5：建筑类型自动分类（权重评分版）===")

    def classify(name: str, whitelist_type: str | None) -> tuple[str, float]:
        """权重分类器：对所有类别打分，取最高分"""
        name = str(name)

        # 白名单预分类优先
        if whitelist_type:
            return whitelist_type, 0.90

        scores: dict[str, int] = {}

        for bld_type, rule in TYPE_RULES.items():
            score = 0
            hit_count = 0
            for kw in rule["kw"]:
                if kw in name:
                    score += rule["weight"]
                    hit_count += 1
            if hit_count > 0:
                scores[bld_type] = score

        # 无匹配
        if not scores:
            return "待审核", 0.0

        # 排序取最高分
        sorted_types = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        best_type, best_score = sorted_types[0]

        # 置信度
        confidence = min(1.0, best_score / 10)

        # 冲突检测：分差过小 → 降级为待审核
        if len(sorted_types) > 1:
            second_score = sorted_types[1][1]
            if best_score - second_score <= 2:
                return "待审核", 0.3

        return best_type, confidence

    # 使用白名单预分类（如有）
    wl_col = df["_whitelist_type"] if "_whitelist_type" in df.columns else pd.Series([None] * len(df))

    results = [classify(n, wt) for n, wt in zip(df["name"], wl_col)]

    df = df.copy()
    df["bld_type"]  = [r[0] for r in results]
    df["type_conf"] = [r[1] for r in results]

    # 清理临时列
    if "_whitelist_type" in df.columns:
        df = df.drop(columns=["_whitelist_type"])

    # 统计
    type_counts = df["bld_type"].value_counts()
    log.info(f"  → 分类结果：\n{type_counts.to_string()}")

    # 需人工审核的条目
    review = df[df["bld_type"] == "待审核"].copy()
    review["review_note"] = ""
    review_cols = [
        "num", "name", "period_raw", "dynasty",
        "province", "city", "county", "address",
        "bld_type", "review_note",
    ]
    review[review_cols].to_csv(REVIEW_CSV, index=False, encoding="utf-8-sig")

    # 已分类的保存
    df.to_csv(CLASSIFIED_CSV, index=False, encoding="utf-8-sig")

    log.info(f"  → 需人工审核：{len(review)} 条 → {REVIEW_CSV.name}")
    log.info(f"  → 已分类保存 → {CLASSIFIED_CSV.name}")
    return df


# ══════════════════════════════════════════════════════════════
# 数据质量报告
# ══════════════════════════════════════════════════════════════
def write_quality_report(raw: pd.DataFrame, filtered: pd.DataFrame, classified: pd.DataFrame):
    type_dist = classified["bld_type"].value_counts().to_dict()
    dynasty_dist = classified["dynasty"].value_counts().head(20).to_dict()

    report = {
        "total_raw":        len(raw),
        "total_ancient_bld": len(filtered),
        "total_classified": len(classified),
        "needs_review":     int((classified["bld_type"] == "待审核").sum()),
        "type_distribution": type_dist,
        "dynasty_distribution": dynasty_dist,
        "coord_status": {
            "pending_geocode": int((classified["coord_source"] == "pending_geocode").sum()),
        },
        "dynasty_unknown": int((classified["dynasty"] == "未知").sum()),
    }

    with open(QUALITY_JSON, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    log.info(f"  → 质量报告保存至 {QUALITY_JSON.name}")
    return report


# ══════════════════════════════════════════════════════════════
# 主流程
# ══════════════════════════════════════════════════════════════
def main():
    log.info("▶ 阶段一数据工程 — 步骤 1.1 ~ 1.5")

    df_raw        = step_1_1_parse_xls()
    df_dynasty    = step_1_2_dynasty(df_raw)
    df_coord      = step_1_3_coordinates(df_dynasty)
    df_filtered   = step_1_4_filter(df_coord)
    df_classified = step_1_5_classify(df_filtered)

    report = write_quality_report(df_raw, df_filtered, df_classified)

    log.info("")
    log.info("══════════════════════════════════════════")
    log.info("✅ 步骤 1.1 ~ 1.5 完成")
    log.info(f"   原始总数:     {report['total_raw']}")
    log.info(f"   古建筑筛选后: {report['total_ancient_bld']}")
    log.info(f"   自动分类后:   {report['total_classified']}")
    log.info(f"   需人工审核:   {report['needs_review']} 条")
    log.info("")
    log.info(f"📋 请打开 data/processed/manual_review.csv")
    log.info(f"   在 review_note 列填写正确类型（皇宫/官府/民居/桥梁/排除）")
    log.info(f"   完成后告知，继续执行步骤 1.6 ~ 1.9")
    log.info("══════════════════════════════════════════")


if __name__ == "__main__":
    main()
