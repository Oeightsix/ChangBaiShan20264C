"""
analysis/00_reclassify.py
从 raw_heritage.csv 重新分类，输出：
  - data/processed/review_v2.csv         → 需要人工审核的条目（含候补审核）
  - data/processed/confirmed_v2.csv      → 高置信度自动分类（tipo_conf >= 0.8）

运行：  python analysis/00_reclassify.py
"""
from __future__ import annotations

import sys
import logging
from pathlib import Path

import pandas as pd
import numpy as np

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "analysis"))

from utils.constants import (
    DYNASTY_MAP, EXCLUDE_KEYWORDS, EXCLUDE_WHITELIST,
    SUSPECT_REVIEW_KEYWORDS, TYPE_RULES
)
from utils.dynasty import normalize_dynasty

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger(__name__)

RAW_CSV     = ROOT / "data/processed/raw_heritage.csv"
OUT_REVIEW  = ROOT / "data/processed/review_v2.csv"
OUT_CONFIRM = ROOT / "data/processed/confirmed_v2.csv"


# ══════════════════════════════════════════════════════════════
# 筛选逻辑（升级版）
# ══════════════════════════════════════════════════════════════
# 构建白名单查找表：{词: 归类}
WL_MAP: dict[str, str | None] = {}
for item in EXCLUDE_WHITELIST:
    wl_word, wl_type = item
    WL_MAP[wl_word] = wl_type


def check_name(name: str) -> tuple[str, str | None]:
    """
    返回 (决策, 预分类)
    决策：
      'keep_whitelist'  → 白名单命中，保留并预分类
      'keep_suspect'    → 候补词命中，保留但标为待审核
      'exclude'         → 排除关键词命中，排除
      'keep'            → 无关键词，正常保留
    """
    name = str(name)

    # 1. 白名单优先（从长词到短词匹配，避免短词覆盖长词）
    for wl_word in sorted(WL_MAP.keys(), key=len, reverse=True):
        if wl_word in name:
            return "keep_whitelist", WL_MAP[wl_word]

    # 2. 排除关键词检查
    for kw in EXCLUDE_KEYWORDS:
        if kw in name:
            return "exclude", None

    # 3. 候补审核词检查（不排除，但标为待审核）
    for kw in SUSPECT_REVIEW_KEYWORDS:
        if kw in name:
            return "keep_suspect", None

    return "keep", None


def classify(name: str, whitelist_type: str | None) -> tuple[str, float]:
    """对已保留的记录做类型分类"""
    name = str(name)
    if whitelist_type:
        return whitelist_type, 0.9

    scores: dict[str, int] = {}
    for bld_type, rule in TYPE_RULES.items():
        score = sum(rule["weight"] for kw in rule["kw"] if kw in name)
        if score > 0:
            scores[bld_type] = score

    if not scores:
        return "待审核", 0.0

    sorted_types = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    best_type, best_score = sorted_types[0]
    confidence = min(1.0, best_score / 10)

    if len(sorted_types) > 1:
        second_score = sorted_types[1][1]
        if best_score - second_score <= 2:
            return "待审核", 0.3

    return best_type, confidence


# ══════════════════════════════════════════════════════════════
# 主流程
# ══════════════════════════════════════════════════════════════
def main():
    log.info("▶ 重新分类 — 从 raw_heritage.csv 出发")

    df = pd.read_csv(RAW_CSV, encoding="utf-8-sig")
    log.info(f"  原始总数: {len(df)}")

    # 只保留古建筑
    df = df[df["category"].str.contains("古建筑", na=False)].copy()
    log.info(f"  古建筑筛选后: {len(df)}")

    # 去掉民国/近现代
    dynasty_info = df["period_raw"].apply(normalize_dynasty)
    df["dynasty"]          = dynasty_info.apply(lambda x: x["dynasty"])
    df["year_start"]       = dynasty_info.apply(lambda x: x["year_start"])
    df["year_end"]         = dynasty_info.apply(lambda x: x["year_end"])
    df["build_century"]    = dynasty_info.apply(lambda x: x["build_century"])
    df["is_multi_dynasty"] = dynasty_info.apply(lambda x: x["is_multi"])

    before = len(df)
    df = df[~df["dynasty"].isin(["民国", "近现代"])].copy()
    log.info(f"  去除民国/近现代后: {len(df)}（减少 {before - len(df)} 条）")

    # 逐条判断
    decisions, pretypes = [], []
    for name in df["name"]:
        dec, pre = check_name(name)
        decisions.append(dec)
        pretypes.append(pre)

    df["_decision"]  = decisions
    df["_pretype"]   = pretypes

    # 排除
    df_excluded = df[df["_decision"] == "exclude"]
    df_kept     = df[df["_decision"] != "exclude"].copy()
    log.info(f"  排除: {len(df_excluded)} 条 | 保留: {len(df_kept)} 条")

    # 对保留的分类
    bld_types, type_confs = [], []
    for _, row in df_kept.iterrows():
        bt, tc = classify(row["name"], row["_pretype"])
        bld_types.append(bt)
        type_confs.append(tc)

    df_kept["bld_type"]  = bld_types
    df_kept["type_conf"] = type_confs

    # 标记来源：白名单/候补/正常
    df_kept["source_tag"] = df_kept["_decision"].map({
        "keep_whitelist": "白名单预分类",
        "keep_suspect":   "候补审核",
        "keep":           "自动分类",
    })

    # 分流
    # 高置信自动分类：非"待审核" 且 type_conf >= 0.8 且 source_tag != 候补审核
    mask_confirm = (
        (df_kept["bld_type"] != "待审核") &
        (df_kept["type_conf"] >= 0.8) &
        (df_kept["source_tag"] != "候补审核")
    )
    df_confirm = df_kept[mask_confirm].copy()
    df_review  = df_kept[~mask_confirm].copy()

    # 审核表加 review_note 列（供人工填写）
    df_review["review_note"] = ""  # 填: 民居/官府/皇宫/桥梁/排除

    # 输出列顺序
    review_cols = [
        "num", "name", "period_raw", "dynasty",
        "province", "city", "county", "address", "batch",
        "bld_type", "type_conf", "source_tag", "review_note",
    ]
    confirm_cols = [
        "num", "name", "period_raw", "dynasty",
        "year_start", "year_end", "build_century", "is_multi_dynasty",
        "province", "city", "county", "address", "category", "batch",
        "bld_type", "type_conf", "source_tag",
    ]

    df_review[[c for c in review_cols if c in df_review.columns]].to_csv(
        OUT_REVIEW, index=False, encoding="utf-8-sig"
    )
    df_confirm[[c for c in confirm_cols if c in df_confirm.columns]].to_csv(
        OUT_CONFIRM, index=False, encoding="utf-8-sig"
    )

    # 清除临时列（输出前）
    df_kept = df_kept.drop(columns=["_decision", "_pretype"], errors="ignore")

    # 统计报告
    log.info("")
    log.info("══════════════════════════════════════════")
    log.info(f"✅ 重分类完成")
    log.info(f"   保留总数:        {len(df_kept)}")
    log.info(f"   高置信自动入库:  {len(df_confirm)} 条 → confirmed_v2.csv")
    log.info(f"   需人工审核:      {len(df_review)} 条 → review_v2.csv")
    log.info("")
    log.info("  [自动入库] 类型分布:")
    for bt, cnt in df_confirm["bld_type"].value_counts().items():
        log.info(f"    {bt}: {cnt}")
    log.info("")
    log.info("  [待审核] source_tag 分布:")
    for tag, cnt in df_review["source_tag"].value_counts().items():
        log.info(f"    {tag}: {cnt}")
    if "bld_type" in df_review:
        log.info("  [待审核] 预分类分布:")
        for bt, cnt in df_review["bld_type"].value_counts().items():
            log.info(f"    {bt}: {cnt}")
    log.info("══════════════════════════════════════════")
    log.info("")
    log.info("📋 下一步：打开 data/processed/review_v2.csv")
    log.info("   在 review_note 列填写: 民居 / 官府 / 皇宫 / 桥梁 / 排除")
    log.info("   完成后告知，继续执行富化步骤（坐标+栅格采样）")


if __name__ == "__main__":
    main()
